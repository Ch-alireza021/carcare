import "server-only";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 32, { N: 2 ** 17, r: 8, p: 1, maxmem: 160 * 1024 ** 2 }, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const digest = await derive(password, salt);
  return `${salt.toString("hex")}:${digest.toString("hex")}`;
}

export async function verifyPassword(password: string, encoded?: string) {
  const [saltHex, digestHex] = encoded?.split(":") ?? [];
  const salt = saltHex ? Buffer.from(saltHex, "hex") : Buffer.alloc(16);
  const expected = digestHex ? Buffer.from(digestHex, "hex") : Buffer.alloc(32);
  const actual = await derive(password, salt);
  return expected.length === actual.length && timingSafeEqual(expected, actual) && Boolean(encoded);
}
