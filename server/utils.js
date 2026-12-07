import fs from "node:fs/promises";

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_PATTERN = /^[0-9+\-() ]{6,20}$/;

export function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export function readId(value, label = "id") {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw httpError(400, `Invalid ${label}`);
  }
  return id;
}

export async function cleanupFiles(files) {
  const list = Array.isArray(files) ? files : files ? [files] : [];
  await Promise.all(
    list
      .filter((file) => file?.path)
      .map((file) => fs.unlink(file.path).catch(() => {}))
  );
}
