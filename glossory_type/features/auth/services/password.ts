import { argon2Sync, randomBytes, timingSafeEqual } from "node:crypto";

const ARGON2_MEMORY = 65536; // 64 MiB
const ARGON2_PASSES = 3;
const ARGON2_PARALLELISM = 1;
const ARGON2_TAG_LENGTH = 32;
const SALT_BYTES = 16;

/**
 * Hashes a plaintext password using Node 24's native Argon2id implementation.
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(SALT_BYTES);
  const derivedKey = argon2Sync("argon2id", {
    message: password,
    nonce: salt,
    parallelism: ARGON2_PARALLELISM,
    tagLength: ARGON2_TAG_LENGTH,
    memory: ARGON2_MEMORY,
    passes: ARGON2_PASSES,
  });

  return `$argon2id$v=19$m=${ARGON2_MEMORY},t=${ARGON2_PASSES},p=${ARGON2_PARALLELISM}$${salt.toString("base64")}$${derivedKey.toString("base64")}`;
}

/**
 * Constant-time verification of a password against a stored PHC-formatted Argon2id hash.
 * Returns `false` safely on mismatches or malformed/corrupted hash strings.
 */
export function verifyPassword(password: string, encodedHash: string): boolean {
  try {
    const parts = encodedHash.split("$");
    // Expected: ["", "argon2id", "v=19", "m=...,t=...,p=...", "<salt>", "<hash>"]
    if (parts.length !== 6 || parts[1] !== "argon2id" || parts[2] !== "v=19") {
      return false;
    }

    const paramPairs = new Map<string, number>();
    for (const segment of parts[3].split(",")) {
      const [key, rawValue] = segment.split("=");
      const num = Number(rawValue);
      if (!key || !Number.isInteger(num) || num <= 0) {
        return false;
      }
      paramPairs.set(key, num);
    }

    const memory = paramPairs.get("m");
    const passes = paramPairs.get("t");
    const parallelism = paramPairs.get("p");
    if (
      memory === undefined ||
      passes === undefined ||
      parallelism === undefined ||
      memory < 8 ||
      memory > 524288 ||
      passes > 20 ||
      parallelism > 16
    ) {
      return false;
    }

    const salt = Buffer.from(parts[4], "base64");
    const expectedHash = Buffer.from(parts[5], "base64");
    if (salt.length < 8 || expectedHash.length < 16) {
      return false;
    }

    const candidateHash = argon2Sync("argon2id", {
      message: password,
      nonce: salt,
      parallelism,
      tagLength: expectedHash.length,
      memory,
      passes,
    });

    if (candidateHash.length !== expectedHash.length) {
      return false;
    }

    return timingSafeEqual(candidateHash, expectedHash);
  } catch {
    return false;
  }
}
