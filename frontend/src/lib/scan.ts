import jsQR from "jsqr";
export function readFrame(
  source: CanvasImageSource,
  w: number,
  h: number,
  limit = 800,
) {
  const ratio = Math.min(1, limit / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w * ratio));
  canvas.height = Math.max(1, Math.round(h * ratio));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw Error("Image processing unavailable.");
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return jsQR(pixels.data, pixels.width, pixels.height)?.data;
}
export async function readFile(file: File, signal: AbortSignal) {
  if (file.size > 8 * 1024 * 1024) throw Error("Choose a file under 8 MB.");
  if(file.type==="application/pdf" || /\.pdf$/i.test(file.name)) return (await import("./pdf")).extract(file,signal);
  if (file.type === "text/plain" || file.name.endsWith(".txt"))
    return file.text();
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type))
    throw Error("Use PNG, JPEG, WebP, PDF or plain text.");
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width * bitmap.height > 24000000)
      throw Error("Choose a smaller image.");
    const qr = readFrame(bitmap, bitmap.width, bitmap.height, 1600);
    if (qr) return qr;
  } finally {
    bitmap.close();
  }
  signal.throwIfAborted();
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("eng", 1, {
    workerPath: "/ocr/worker.min.js",
    langPath: "/ocr",
    corePath: "/ocr/tesseract-core-lstm.wasm.js",
    workerBlobURL: false,
    cacheMethod: "none",
    errorHandler: () => {},
  });
  const stop = () => {
    void worker.terminate();
  };
  signal.addEventListener("abort", stop);
  try {
    signal.throwIfAborted();
    return (await worker.recognize(file)).data.text;
  } finally {
    signal.removeEventListener("abort", stop);
    stop();
  }
}
