const supportedTypes = new Set(["image/png", "image/jpeg", "image/webp"]);

export async function readChatImage(file) {
  if (!supportedTypes.has(file.type) || file.size > 5 * 1024 * 1024) {
    throw new Error("Choose a PNG, JPEG or WebP image up to 5 MB");
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read the image"));
    reader.readAsDataURL(file);
  });
}
