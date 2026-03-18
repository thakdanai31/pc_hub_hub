import multer from "multer";
import { errors } from "../lib/errors.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

// 📸 Use Memory Storage for Cloudinary uploads
const memoryStorage = multer.memoryStorage();

// File filter for image uploads
function imageFileFilter(
  _req: any,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback,
): void {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      errors.badRequest(
        `Invalid file type: ${file.mimetype}. Allowed: jpg, jpeg, png, webp`,
      ) as any,
    );
  }
}

// Single image upload middleware
export const uploadSingleImage = (req: any, res: any, next: any) => {
  console.log(`[Backend] Processing single image upload for field: "image" (Max: 10MB)`);
  return multer({
    storage: memoryStorage,
    fileFilter: imageFileFilter,
    limits: { fileSize: MAX_FILE_SIZE },
  }).single("image")(req, res, next);
};

// Multiple images upload middleware (max 10)
export const uploadMultipleImages = multer({
  storage: memoryStorage,
  fileFilter: imageFileFilter,
  limits: { fileSize: MAX_FILE_SIZE },
}).array("images", 10);
