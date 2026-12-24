import cloudinary from "./cloudinary.js";

const maxBytes = 5 * 1024 * 1024;
const maxEncodedLength = 4 * Math.ceil(maxBytes / 3);

const formats = {
  png: (data) => data.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")),
  jpeg: (data) => data.subarray(0, 3).equals(Buffer.from("ffd8ff", "hex")),
  webp: (data) => data.toString("ascii", 0, 4) === "RIFF" && data.toString("ascii", 8, 12) === "WEBP",
};

export function decodeImage(value) {
  if (typeof value !== "string" || value.length > maxEncodedLength + 32) return null;
  const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match || match[2].length % 4 !== 0) return null;

  const bytes = Buffer.from(match[2], "base64");
  return bytes.length <= maxBytes && formats[match[1]](bytes) ? bytes : null;
}

export function uploadImage(bytes, options) {
  return new Promise((resolve, reject) => {
    const upload = cloudinary.uploader.upload_stream({
      resource_type: "image",
      allowed_formats: ["jpg", "jpeg", "png", "webp"],
      transformation: { width: 1280, height: 1280, crop: "limit", angle: "exif" },
      ...options,
    }, (error, result) => error ? reject(error) : resolve(result));
    upload.on("error", reject);
    upload.end(bytes);
  });
}

export const imageError = "Choose a PNG, JPEG or WebP image up to 5 MB";
