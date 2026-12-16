import crypto from "crypto";

const DRIVE_API_BASE = "https://www.googleapis.com/drive/v3";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive";

const MEDIA_EXTENSIONS = new Set([
  ".mp4",
  ".mov",
  ".m4v",
  ".webm",
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
]);

const TEXT_EXTENSIONS = new Set([".txt", ".md", ".json"]);

let cachedToken = null;
let cachedTokenExpiresAt = 0;

function base64UrlEncode(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(input, "utf8");
  return buf
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function getServiceAccountCredentials() {
  if (process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
    try {
      const parsed = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
      if (parsed.client_email && parsed.private_key) {
        return {
          clientEmail: parsed.client_email,
          privateKey: parsed.private_key.replace(/\\n/g, "\n"),
        };
      }
    } catch (err) {
      throw new Error(`Invalid GOOGLE_SERVICE_ACCOUNT_JSON: ${err.message}`);
    }
  }

  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const rawKey = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY;

  if (!clientEmail || !rawKey) {
    throw new Error(
      "Missing Google Service Account credentials. Set GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY (or GOOGLE_SERVICE_ACCOUNT_JSON)."
    );
  }

  return {
    clientEmail,
    privateKey: rawKey.replace(/\\n/g, "\n"),
  };
}

/**
 * Generates and caches an OAuth2 access token using a Google Service Account JWT.
 */
export async function getDriveAccessToken() {
  if (cachedToken && Date.now() < cachedTokenExpiresAt - 120_000) {
    return cachedToken;
  }

  const { clientEmail, privateKey } = getServiceAccountCredentials();
  const nowSec = Math.floor(Date.now() / 1000);

  const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64UrlEncode(
    JSON.stringify({
      iss: clientEmail,
      scope: DRIVE_SCOPE,
      aud: TOKEN_URL,
      iat: nowSec,
      exp: nowSec + 3600,
    })
  );

  const unsignedJwt = `${header}.${payload}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(unsignedJwt);
  signer.end();
  const signature = base64UrlEncode(signer.sign(privateKey));
  const assertion = `${unsignedJwt}.${signature}`;

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Service Account auth failed: ${errText}`);
  }

  const data = await res.json();
  cachedToken = data.access_token;
  cachedTokenExpiresAt = Date.now() + (data.expires_in || 3600) * 1000;
  return cachedToken;
}

function getExtension(filename = "") {
  const idx = filename.lastIndexOf(".");
  return idx >= 0 ? filename.slice(idx).toLowerCase() : "";
}

function getBaseName(filename = "") {
  const idx = filename.lastIndexOf(".");
  return idx >= 0 ? filename.slice(0, idx) : filename;
}

/**
 * Lists files inside a Google Drive folder sorted in natural filename order
 * (e.g., Part 1, Part 2, ..., Part 10), falling back to oldest createdTime on ties.
 */
export async function listQueueFiles(folderId, pageSize = 200) {
  if (!folderId) {
    throw new Error("Google Drive folder ID is not configured.");
  }

  const token = await getDriveAccessToken();
  const query = `'${folderId}' in parents and trashed = false and mimeType != 'application/vnd.google-apps.folder'`;
  const params = new URLSearchParams({
    q: query,
    orderBy: "createdTime asc",
    pageSize: String(pageSize),
    fields: "files(id,name,mimeType,size,createdTime,parents)",
    supportsAllDrives: "true",
    includeItemsFromAllDrives: "true",
  });

  const res = await fetch(`${DRIVE_API_BASE}/files?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to list Google Drive folder ${folderId}: ${errText}`);
  }

  const data = await res.json();
  const files = data.files || [];

  return files.sort((a, b) => {
    const nameCompare = (a.name || "").localeCompare(b.name || "", undefined, {
      numeric: true,
      sensitivity: "base",
    });
    if (nameCompare !== 0) return nameCompare;
    return new Date(a.createdTime || 0).getTime() - new Date(b.createdTime || 0).getTime();
  });
}

/**
 * Downloads a Google Drive file's raw bytes as a Buffer.
 */
export async function downloadFileBuffer(fileId) {
  const token = await getDriveAccessToken();
  const res = await fetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to download Google Drive file ${fileId}: ${errText}`);
  }

  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

/**
 * Parses an optional sidecar caption file (.txt, .md, or .json).
 */
function parseSidecarContent(rawText, ext) {
  if (!rawText) return { text: "", title: "", hashtags: [] };

  if (ext === ".json") {
    try {
      const parsed = JSON.parse(rawText);
      return {
        title: parsed.title || "",
        text: parsed.description || parsed.caption || parsed.text || "",
        hashtags: Array.isArray(parsed.hashtags) ? parsed.hashtags : [],
        topic: parsed.topic || "",
      };
    } catch {
      return { text: rawText.trim(), title: "", hashtags: [] };
    }
  }

  // Plain text / markdown: optional first line "Title: ..."
  const lines = rawText.trim().split(/\r?\n/);
  let title = "";
  let bodyLines = lines;

  if (lines[0] && /^title\s*:/i.test(lines[0])) {
    title = lines[0].replace(/^title\s*:/i, "").trim();
    bodyLines = lines.slice(1);
  }

  return {
    title,
    text: bodyLines.join("\n").trim(),
    hashtags: [],
  };
}

/**
 * Splits a multi-day text file containing "Day 1", "Day 2", etc. headers into individual post sections.
 * Returns null if fewer than 2 Day headers are found (treat as a single normal post).
 */
export function splitDailySections(rawText = "") {
  const lines = rawText.split(/\r?\n/);
  const dayHeaderRegex = /^\s*day\s+(\d+)\b[:\-–—.]?\s*(.*)$/i;
  const sections = [];
  let current = null;

  for (const line of lines) {
    const match = line.match(dayHeaderRegex);
    if (match) {
      if (current) {
        current.text = current.lines.join("\n").trim();
        sections.push(current);
      }
      const dayNumber = Number(match[1]);
      const inlineTitle = (match[2] || "").trim();
      current = {
        dayNumber,
        keySuffix: `day-${dayNumber}`,
        title: inlineTitle,
        lines: [],
      };
    } else if (current) {
      current.lines.push(line);
    }
  }

  if (current) {
    current.text = current.lines.join("\n").trim();
    sections.push(current);
  }

  const validSections = sections.filter((s) => s.text.length > 0 || s.title.length > 0);
  if (validSections.length < 2) {
    return null;
  }

  return validSections;
}

/**
 * Extracts a specific card's title, verbatim caption, and hashtags from a shared
 * batch captions.md file (e.g. "## Card 01: ...\n- **File:** `01_...png`\n...### Ready-to-Paste ...").
 */
export function parseBatchCaptionsMarkdown(rawMarkdown, targetFilename) {
  if (!rawMarkdown || !targetFilename) return null;

  const normalized = rawMarkdown.replace(/\r\n/g, "\n");
  const sections = normalized.split(/(?=^##\s+)/m);
  const targetLower = targetFilename.trim().toLowerCase();

  for (const section of sections) {
    if (!section.startsWith("##")) continue;

    // Match `- **File:** `filename.png`` or `- File: filename.png`
    const fileMatch = section.match(/^\s*[-*]\s*\*?\*?File\s*:\*?\*?\s*`?([^`\n]+)`?/im);
    if (!fileMatch) continue;

    const listedFile = fileMatch[1].trim().toLowerCase();
    if (listedFile !== targetLower) continue;

    // Extract title from "## Card 01: <Title>" or "## <Title>"
    const headingLine = section.split("\n")[0] || "";
    const title = headingLine
      .replace(/^##\s*/i, "")
      .replace(/^Card\s+\d+\s*:\s*/i, "")
      .trim();

    // Extract body after "### Ready-to-Paste..." (or any "### ..." subheading)
    const subheadingMatch = section.match(/^###\s+[^\n]*\n([\s\S]*)$/m);
    let captionBlock = subheadingMatch ? subheadingMatch[1] : "";

    // Trim trailing horizontal rule ("---") if present
    captionBlock = captionBlock.replace(/\n---\s*$/, "").trim();

    if (!captionBlock) continue;

    const hashtags = captionBlock.match(/#[A-Za-z0-9_]+/g) || [];
    return {
      title,
      text: captionBlock,
      hashtags,
    };
  }

  return null;
}

/**
 * Picks the next unposted item from a Drive Queue folder.
 * Supports:
 * - "text" mode: picks oldest .txt/.md/.json file (or next unposted "Day N" section inside a multi-day file)
 * - "reel" / "image" mode: picks next video/image file + optional matching sidecar or shared captions.md
 */
export async function pickNextQueueItem(queueFolderId, mode = "image", alreadyPostedKeys = new Set()) {
  const files = await listQueueFiles(queueFolderId);
  if (files.length === 0) return null;

  const isTextMode = mode === "text";

  const candidates = files.filter((file) => {
    if (alreadyPostedKeys.has(file.id)) return false;
    const ext = getExtension(file.name);
    const mime = file.mimeType || "";

    if (isTextMode) {
      return TEXT_EXTENSIONS.has(ext) || mime.startsWith("text/") || mime === "application/json";
    }
    if (mode === "reel") {
      return mime.startsWith("video/") || ext === ".mp4" || ext === ".mov" || ext === ".m4v" || ext === ".webm";
    }
    // image mode
    return mime.startsWith("image/") || [".jpg", ".jpeg", ".png", ".webp"].includes(ext);
  });

  if (candidates.length === 0) return null;

  if (isTextMode) {
    for (const textFile of candidates) {
      const ext = getExtension(textFile.name);
      const buf = await downloadFileBuffer(textFile.id);
      const rawText = buf.toString("utf8");

      if (ext === ".txt" || ext === ".md") {
        const sections = splitDailySections(rawText);
        if (sections) {
          const remaining = sections.filter(
            (s) => !alreadyPostedKeys.has(`${textFile.id}#${s.keySuffix}`)
          );
          if (remaining.length === 0) {
            continue; // All Day N sections in this file are already posted
          }
          const nextSection = remaining[0];
          return {
            primaryFile: textFile,
            sidecarFile: null,
            mediaBuffer: null,
            mediaMimeType: null,
            mediaType: "text",
            entryKey: `${textFile.id}#${nextSection.keySuffix}`,
            dayLabel: `Day ${nextSection.dayNumber}`,
            hasMoreSectionsAfterThis: remaining.length > 1,
            sidecarData: {
              title: nextSection.title,
              text: nextSection.text,
              hashtags: [],
            },
          };
        }
      }

      const parsed = parseSidecarContent(rawText, ext);
      return {
        primaryFile: textFile,
        sidecarFile: null,
        mediaBuffer: null,
        mediaMimeType: null,
        mediaType: "text",
        entryKey: textFile.id,
        hasMoreSectionsAfterThis: false,
        sidecarData: parsed,
      };
    }

    return null;
  }

  const primaryFile = candidates[0];
  const primaryExt = getExtension(primaryFile.name);
  const primaryBase = getBaseName(primaryFile.name);
  const remainingCandidateCount = candidates.length - 1;

  // 1. Look for matching per-file sidecar (.txt, .md, .json) with the same base name
  const sidecarFile = files.find((f) => {
    if (f.id === primaryFile.id) return false;
    const ext = getExtension(f.name);
    return TEXT_EXTENSIONS.has(ext) && getBaseName(f.name) === primaryBase;
  });

  let sidecarData = { title: "", text: "", hashtags: [] };
  let batchCaptionFile = null;

  if (sidecarFile) {
    const sidecarBuf = await downloadFileBuffer(sidecarFile.id);
    sidecarData = parseSidecarContent(sidecarBuf.toString("utf8"), getExtension(sidecarFile.name));
  } else {
    // 2. Fallback: look for a shared batch captions markdown file (e.g. captions.md, captions_2026-12-15.md)
    const batchFiles = files.filter(
      (f) => f.id !== primaryFile.id && /^captions.*\.md$/i.test(f.name)
    );
    for (const bf of batchFiles) {
      const batchBuf = await downloadFileBuffer(bf.id);
      const parsedBatch = parseBatchCaptionsMarkdown(batchBuf.toString("utf8"), primaryFile.name);
      if (parsedBatch) {
        sidecarData = parsedBatch;
        batchCaptionFile = bf;
        break;
      }
    }
  }

  const mediaBuffer = await downloadFileBuffer(primaryFile.id);
  const isVideo =
    (primaryFile.mimeType || "").startsWith("video/") ||
    [".mp4", ".mov", ".m4v", ".webm"].includes(primaryExt);

  return {
    primaryFile,
    sidecarFile: sidecarFile || null,
    batchCaptionFile,
    remainingCandidateCount,
    mediaBuffer,
    mediaMimeType: primaryFile.mimeType || (isVideo ? "video/mp4" : "image/jpeg"),
    mediaType: isVideo ? "video" : "image",
    entryKey: primaryFile.id,
    hasMoreSectionsAfterThis: false,
    sidecarData,
  };
}

/**
 * Moves a file in Google Drive from Queue/ to Posted/.
 */
export async function moveFileToPosted(fileId, fromFolderId, toFolderId) {
  if (!fileId || !toFolderId) return null;

  const token = await getDriveAccessToken();
  const params = new URLSearchParams({
    addParents: toFolderId,
    supportsAllDrives: "true",
    fields: "id,name,parents",
  });
  if (fromFolderId) {
    params.set("removeParents", fromFolderId);
  }

  const res = await fetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?${params.toString()}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to move Drive file ${fileId} to Posted folder: ${errText}`);
  }

  return await res.json();
}
