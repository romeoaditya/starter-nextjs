import path from "node:path";
import { mkdir, unlink, writeFile } from "node:fs/promises";

const EXT_TO_MIME: Record<string, string[]> = {
  jpg: ["image/jpeg"],
  jpeg: ["image/jpeg"],
  png: ["image/png"],
  pdf: ["application/pdf"],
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

export function normalizeAllowedFormats(formatStr: string): string[] {
  const raw = formatStr
    .split(/[,/\s]+/)
    .map((s) => s.trim().toLowerCase().replace(/^\./, ""))
    .filter(Boolean);
  const expanded = new Set<string>();
  for (const ext of raw) {
    if (ext === "jpg" || ext === "jpeg") {
      expanded.add("jpg");
      expanded.add("jpeg");
    } else if (ext in EXT_TO_MIME) {
      expanded.add(ext);
    }
  }
  if (expanded.size === 0) {
    return ["jpg", "jpeg", "png", "pdf"];
  }
  return Array.from(expanded);
}

export async function validateAndSaveUpload(
  file: File,
  subdir: "berkas" | "pembayaran",
  filePrefix: string,
  options?: {
    allowedFormats?: string;
    maxSizeMb?: number;
    replaceFilePath?: string | null;
  }
): Promise<
  | { ok: true; filePath: string }
  | { ok: false; error: string; status: number }
> {
  if (file.size === 0) {
    return { ok: false, error: "File wajib dipilih.", status: 400 };
  }

  const maxSizeMb =
    options?.maxSizeMb && options.maxSizeMb > 0 ? options.maxSizeMb : 2;
  const maxBytes = maxSizeMb * 1024 * 1024;
  if (file.size > maxBytes) {
    return {
      ok: false,
      error: `Ukuran file melebihi batas maksimum ${maxSizeMb}MB.`,
      status: 400,
    };
  }

  const allowedExts = normalizeAllowedFormats(
    options?.allowedFormats ?? "jpg,png,pdf"
  );
  const ext = path.extname(file.name).replace(".", "").toLowerCase();
  const validMimes = EXT_TO_MIME[ext];

  if (
    !allowedExts.includes(ext) ||
    !validMimes ||
    !validMimes.includes(file.type)
  ) {
    return {
      ok: false,
      error: `Format file harus ${allowedExts
        .filter((e) => e !== "jpeg")
        .map((e) => e.toUpperCase())
        .join(", ")}.`,
      status: 400,
    };
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (!matchesMagicBytes(buffer, ext)) {
    return {
      ok: false,
      error: "Isi file tidak cocok dengan ekstensi yang dipilih.",
      status: 400,
    };
  }

  const uploadDir = path.join(process.cwd(), "public", "uploads", subdir);
  await mkdir(uploadDir, { recursive: true });

  const safePrefix = filePrefix.replace(/[^a-zA-Z0-9_-]/g, "_");
  const safeFileName = `${safePrefix}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 7)}.${ext}`;
  const diskPath = path.join(uploadDir, safeFileName);
  await writeFile(diskPath, buffer);

  // Best-effort remove old replaced file inside /uploads/
  if (options?.replaceFilePath?.startsWith("/uploads/")) {
    const oldDiskPath = path.join(
      process.cwd(),
      "public",
      options.replaceFilePath.replace(/^\/+/, "")
    );
    try {
      await unlink(oldDiskPath);
    } catch {
      // Ignore if old file already missing
    }
  }

  return { ok: true, filePath: `/uploads/${subdir}/${safeFileName}` };
}
