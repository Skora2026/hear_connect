import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import multer from "multer";
import { cleanupFiles, httpError } from "../utils.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOAD_DIR = path.join(__dirname, "..", "uploads");
export const PROOF_DIR = path.join(__dirname, "..", "proofs");

fs.mkdirSync(UPLOAD_DIR, { recursive: true });
fs.mkdirSync(PROOF_DIR, { recursive: true });

const ALLOWED_TYPES = new Map([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
  ["image/gif", ".gif"],
]);

function matchesSignature(mimetype, buf) {
  if (!buf || buf.length < 12) return false;
  if (mimetype === "image/jpeg") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimetype === "image/png") {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }
  if (mimetype === "image/gif") {
    const header = buf.subarray(0, 6).toString("ascii");
    return header === "GIF87a" || header === "GIF89a";
  }
  if (mimetype === "image/webp") {
    return (
      buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

async function isRealImage(file) {
  if (!file?.path || !ALLOWED_TYPES.has(file.mimetype)) return false;
  const handle = await fsp.open(file.path, "r");
  try {
    const buf = Buffer.alloc(12);
    const { bytesRead } = await handle.read(buf, 0, 12, 0);
    return bytesRead === 12 && matchesSignature(file.mimetype, buf);
  } finally {
    await handle.close();
  }
}

function fileFilter(req, file, cb) {
  if (!ALLOWED_TYPES.has(file.mimetype)) {
    return cb(httpError(400, "Only JPG, PNG, WebP or GIF images are allowed"));
  }
  cb(null, true);
}

function createUploader(dir) {
  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, dir),
    filename: (req, file, cb) => {
      cb(null, `${Date.now()}-${randomUUID().slice(0, 8)}${ALLOWED_TYPES.get(file.mimetype)}`);
    },
  });

  return multer({
    storage,
    fileFilter,
    limits: { fileSize: 5 * 1024 * 1024, files: 6 },
  });
}

/** Reject files whose content bytes do not match their declared image MIME type. */
export async function verifyUploadedImages(req, res, next) {
  const files = req.file ? [req.file] : Array.isArray(req.files) ? req.files : [];
  if (!files.length) return next();

  try {
    for (const file of files) {
      if (!(await isRealImage(file))) {
        await cleanupFiles(files);
        return next(httpError(400, "Uploaded file must be a valid JPG, PNG, WebP or GIF image"));
      }
    }
    next();
  } catch (error) {
    await cleanupFiles(files);
    next(error);
  }
}

export const proofUpload = createUploader(PROOF_DIR);
const upload = createUploader(UPLOAD_DIR);

export default upload;
