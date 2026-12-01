const multer = require("multer");
const sharp = require("sharp");
const crypto = require("crypto");
const path = require("path");
const fs = require("fs");
const ImageRegistry = require("../models/imageRegistry");

// Keep memory usage predictable on shared hosting (cPanel)
sharp.concurrency(1);

const PROJECT_ROOT = path.resolve(__dirname, "..");

/**
 * Sanitize original filename into a clean, URL-safe ASCII base name.
 * Falls back to 'img' when the original name has no ASCII characters (e.g. Bangla).
 */
const sanitizeFilename = (filename) => {
    const cleaned = String(filename || "")
        .replace(/[^a-zA-Z0-9\-_]+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^[-_]+|[-_]+$/g, "")
        .slice(0, 60);
    return cleaned || "img";
};

// Use memory storage for in-memory file processing
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/jpg", "image/webp", "image/gif"];
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error("Only .jpg, .jpeg, .png, .webp and .gif formats allowed!"), false);
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit (increased for GIFs)
});

/**
 * Process a single uploaded file: convert to WebP (except GIF), compute SHA-256,
 * and deduplicate against both the current request and existing ImageRegistry entries.
 */
async function processUploadedFile(file, { subdir, diskUploadDir, relUploadDir, seenInRequest }) {
    const originalName = path.parse(file.originalname).name;
    const cleanBase = sanitizeFilename(originalName);
    const isGif = file.mimetype === "image/gif";
    const ext = isGif ? "gif" : "webp";

    const outputBuffer = isGif
        ? file.buffer
        : await sharp(file.buffer).webp({ quality: 80 }).toBuffer();

    const fileHash = crypto.createHash("sha256").update(outputBuffer).digest("hex");
    const shortHash = fileHash.slice(0, 12);

    // 1. Check in-request duplicates (e.g., same image uploaded in leadImage + thumbImage + metaImage)
    if (seenInRequest.has(fileHash)) {
        const existing = seenInRequest.get(fileHash);
        file.filename = existing.filename;
        file.path = existing.relPath;
        file.originalname = existing.filename;
        file.size = outputBuffer.length;
        file.fileHash = fileHash;
        file.isDuplicate = true;
        return file;
    }

    // 2. Check existing ImageRegistry records with the same SHA-256 hash in this target folder
    try {
        const existingRecords = await ImageRegistry.findAll({
            where: { fileHash },
            order: [["id", "ASC"]],
        });

        for (const rec of existingRecords) {
            const normRelPath = String(rec.filePath || "").replace(/\\/g, "/").replace(/^\/+/, "");
            const inSameDir = subdir
                ? normRelPath.startsWith(`${relUploadDir}/`)
                : !normRelPath.includes("/", "uploads/".length);
            if (!inSameDir) continue;

            const existingDiskPath = path.join(PROJECT_ROOT, normRelPath);
            if (fs.existsSync(existingDiskPath)) {
                const existingFilename = path.basename(normRelPath);
                seenInRequest.set(fileHash, { filename: existingFilename, relPath: normRelPath });
                file.filename = existingFilename;
                file.path = normRelPath;
                file.originalname = existingFilename;
                file.size = outputBuffer.length;
                file.fileHash = fileHash;
                file.isDuplicate = true;
                return file;
            }
        }
    } catch (lookupErr) {
        console.warn("Image deduplication lookup skipped:", lookupErr.message);
    }

    // 3. Deterministic hash-based filename; write only if not already on disk
    const filename = `${cleanBase}-${shortHash}.${ext}`;
    const diskOutputPath = path.join(diskUploadDir, filename);
    const relOutputPath = `${relUploadDir}/${filename}`;

    if (!fs.existsSync(diskOutputPath)) {
        fs.writeFileSync(diskOutputPath, outputBuffer);
        file.isDuplicate = false;
    } else {
        file.isDuplicate = true;
    }

    seenInRequest.set(fileHash, { filename, relPath: relOutputPath });
    file.filename = filename;
    file.path = relOutputPath;
    file.originalname = filename;
    file.size = outputBuffer.length;
    file.fileHash = fileHash;
    return file;
}

// Middleware to convert uploaded image to WebP - WITH SUBDIRECTORY & DEDUPLICATION SUPPORT
const convertToWebp = (subdir = "") => async (req, res, next) => {
    try {
        const relUploadDir = subdir ? `uploads/${subdir}` : "uploads";
        const diskUploadDir = subdir
            ? path.join(PROJECT_ROOT, "uploads", subdir)
            : path.join(PROJECT_ROOT, "uploads");

        if (!fs.existsSync(diskUploadDir)) {
            fs.mkdirSync(diskUploadDir, { recursive: true });
        }

        const seenInRequest = new Map();
        const ctx = { subdir, diskUploadDir, relUploadDir, seenInRequest };

        if (req.file) {
            await processUploadedFile(req.file, ctx);
        } else if (req.files) {
            const filesToProcess = Array.isArray(req.files)
                ? req.files
                : Object.values(req.files).flat();

            const processedFiles = [];
            for (const file of filesToProcess) {
                processedFiles.push(await processUploadedFile(file, ctx));
            }

            if (!Array.isArray(req.files)) {
                const groupedFiles = {};
                processedFiles.forEach((file) => {
                    const fieldName = file.fieldname;
                    if (!groupedFiles[fieldName]) groupedFiles[fieldName] = [];
                    groupedFiles[fieldName].push(file);
                });
                req.files = groupedFiles;
            } else {
                req.files = processedFiles;
            }
        }

        next();
    } catch (err) {
        console.error("Image conversion failed:", err);
        next(err);
    }
};

module.exports = { upload, convertToWebp, sanitizeFilename };
