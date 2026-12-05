import { describe, expect, it } from "vitest";
import {
  hashPassword,
  verifyPassword,
} from "@/features/auth/services/password";

describe("Argon2id password hashing", () => {
  it("generates unique salted PHC hashes for identical passwords", () => {
    const hashA = hashPassword("SecretPass123!");
    const hashB = hashPassword("SecretPass123!");

    expect(hashA).toMatch(/^\$argon2id\$v=19\$m=65536,t=3,p=1\$[^$]+\$[^$]+$/);
    expect(hashA).not.toBe(hashB);
  });

  it("verifies matching passwords and rejects wrong passwords", () => {
    const hash = hashPassword("CorrectHorseBatteryStaple!");

    expect(verifyPassword("CorrectHorseBatteryStaple!", hash)).toBe(true);
    expect(verifyPassword("WrongPassword!", hash)).toBe(false);
    expect(verifyPassword("", hash)).toBe(false);
  });

  it("returns false safely for malformed or corrupted hash strings", () => {
    const valid = hashPassword("Pass1234!");
    const corrupted = `${valid.slice(0, -4)}AAAA`;

    expect(verifyPassword("Pass1234!", "")).toBe(false);
    expect(verifyPassword("Pass1234!", "not-a-hash")).toBe(false);
    expect(verifyPassword("Pass1234!", "$bcrypt$v=1$m=10$salt$hash")).toBe(
      false
    );
    expect(verifyPassword("Pass1234!", "$argon2id$v=19$m=0,t=3,p=1$abc$def")).toBe(
      false
    );
    expect(verifyPassword("Pass1234!", corrupted)).toBe(false);
  });
});
