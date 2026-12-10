// farnoudhosseini */ Password hashing with scrypt from Node. No plain password is stored anywhere: the database
// keeps a salt and a slow hash, so a copied file does not give a working password.
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const KEY_LENGTH = 64;

export function hashPassword(plain: string): string {
  const salt = randomBytes(16).toString("hex");
  const key = scryptSync(plain, salt, KEY_LENGTH).toString("hex");

  return `scrypt$${salt}$${key}`;
}

export function verifyPassword(plain: string, stored: string): boolean {
  const [scheme, salt, key] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !key) return false;

  const expected = Buffer.from(key, "hex");
  if (expected.length === 0) return false;

  const actual = scryptSync(plain, salt, expected.length);

  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

// farnoudhosseini */ One rule for every new password, used by the admin reset and by the person himself.
export function passwordProblem(plain: string): string {
  if (plain.length < 10) return "گذرواژه باید دست‌کم ۱۰ نویسه باشد.";
  if (!/[A-Za-z]/.test(plain)) return "گذرواژه باید دست‌کم یک حرف لاتین داشته باشد.";
  if (!/[0-9]/.test(plain)) return "گذرواژه باید دست‌کم یک رقم داشته باشد.";

  return "";
}
