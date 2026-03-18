import { v2 as cloudinary } from "cloudinary";
import { env } from "../config/env.js";
import { logger } from "./logger.js";

// Safe Cloudinary Configuration
try {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
  });
  
  if (env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY) {
    logger.info("Cloudinary configured successfully (Cloud: " + env.CLOUDINARY_CLOUD_NAME + ")", "CloudinaryService");
  }
} catch (error) {
  logger.error("Cloudinary configuration failed", "CloudinaryService");
}

export async function uploadImage(
  fileBuffer: Buffer,
  folder: string,
): Promise<{ secureUrl: string; publicId: string }> {
  // Fallback for development mode
  if (env.NODE_ENV === "development" && env.CLOUDINARY_CLOUD_NAME === "dev") {
    logger.info("Dev Mode: Mocking image upload", "CloudinaryService");
    return {
      secureUrl: "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?q=80&w=400&h=300&auto=format&fit=crop",
      publicId: "mock-id-" + Date.now(),
    };
  }

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder, resource_type: "auto" },
      (error, result) => {
        if (error) {
          logger.error("Cloudinary upload failed", "CloudinaryService", error);
          return reject(error);
        }
        resolve({
          secureUrl: result!.secure_url,
          publicId: result!.public_id,
        });
      },
    );
    uploadStream.end(fileBuffer);
  });
}

export async function deleteImage(publicId: string): Promise<void> {
  if (env.CLOUDINARY_CLOUD_NAME === "dev") return;
  
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    logger.error("Cloudinary delete failed", "CloudinaryService", {
      publicId,
    });
  }
}

export { cloudinary };
