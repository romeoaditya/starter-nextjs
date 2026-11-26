import path from "node:path";
import { mkdir, writeFile } from "node:fs/promises";

export const MAX_UPLOAD_SIZE = 2 * 1024 * 1024; // 2MB

const ALLOWED_MIME_TO_EXT: Record<string, string[]> = {
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "application/pdf": ["pdf"],
};

function matchesMagicBytes(buf: Buffer, ext: string): boolean {
  if (ext === "jpg" || ext === "jpeg") {
    return (
      buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff
    );
  }
  if (ext === "png") {
    return (
      buf.length >= 4 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    );
  }
  if (ext === "pdf") {
    return (
      buf.length >= 4 &&
      buf[0] === 0x25 &&
      buf[1] === 0x50 &&
      buf[2] === 0x44 &&
      buf[3] === 0x46
    );
  }
  return false;
}

export async function validateAndSaveUpload(
  file: File,
  subdir: "berkas" | "pembayaran",
  filePrefix: string
): Promise<
  | { ok: true; filePath: string }
  | { ok: false; error: string; status: number }
> {
  if (file.size === 0) {
    return { ok: false, error: "File wajib dipilih.", status: 400 };
  }

  if (file.size > MAX_UPLOAD_SIZE) {
    return {
      ok: false,
      error: "Ukuran file melebihi batas maksimum 2MB.",
      status: 400,
    };
  }

  const ext = path.extname(file.name).replace(".", "").toLowerCase();
  const allowedExts = ALLOWED_MIME_TO_EXT[file.type];
  if (!allowedExts || !allowedExts.includes(ext)) {
    return {
      ok: false,
      error: "Format file hanya diperbolehkan JPG, PNG, atau PDF.",
      status: 400,
    };
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (!matchesMagicBytes(buffer, ext)) {
    return {
      ok: false,
      error: "Isi file tidak sesuai dengan format JPG, PNG, atau PDF.",
      status: 400,
    };
  }

  const uploadDir = path.join(process.cwd(), "public", "uploads", subdir);
  await mkdir(uploadDir, { recursive: true });

  const safePrefix = filePrefix.replace(/[^a-zA-Z0-9_-]/g, "_");
  const safeFileName = `${safePrefix}-${Date.now()}.${ext}`;
  const diskPath = path.join(uploadDir, safeFileName);
  await writeFile(diskPath, buffer);

  return { ok: true, filePath: `/uploads/${subdir}/${safeFileName}` };
}
