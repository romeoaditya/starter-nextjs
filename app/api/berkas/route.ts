import { NextResponse } from "next/server";
import { getCurrentPendaftar } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isBiodataComplete, normalizeJenisBerkas } from "@/lib/spmb";
import { validateAndSaveUpload } from "@/lib/upload";

export async function GET() {
  const ctx = await getCurrentPendaftar();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const berkas = await prisma.berkasPendaftar.findMany({
    where: {
      pendaftaran: {
        pendaftar_id: ctx.pendaftar.id,
      },
    },
    orderBy: { uploaded_at: "desc" },
  });

  return NextResponse.json({ berkas });
}

export async function POST(request: Request) {
  const ctx = await getCurrentPendaftar();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    if (!isBiodataComplete(ctx.pendaftar)) {
      return NextResponse.json(
        { error: "Lengkapi biodata terlebih dahulu sebelum mengunggah berkas." },
        { status: 400 }
      );
    }

    const formData = await request.formData();
    const pendaftaranIdRaw = formData.get("pendaftaran_id");
    const jenisBerkasRaw = formData.get("jenis_berkas");
    const fileEntry = formData.get("file");

    const pendaftaranId = Number(pendaftaranIdRaw);
    if (!Number.isInteger(pendaftaranId)) {
      return NextResponse.json(
        { error: "ID pendaftaran tidak valid." },
        { status: 400 }
      );
    }

    const jenisBerkas =
      typeof jenisBerkasRaw === "string"
        ? normalizeJenisBerkas(jenisBerkasRaw)
        : null;
    if (!jenisBerkas) {
      return NextResponse.json(
        { error: "Jenis berkas tidak valid." },
        { status: 400 }
      );
    }

    if (!(fileEntry instanceof File)) {
      return NextResponse.json(
        { error: "File berkas wajib dipilih." },
        { status: 400 }
      );
    }

    const pendaftaran = await prisma.pendaftaran.findFirst({
      where: {
        id: pendaftaranId,
        pendaftar_id: ctx.pendaftar.id,
      },
      select: {
        id: true,
        no_pendaftaran: true,
      },
    });

    if (!pendaftaran) {
      return NextResponse.json(
        { error: "Data pendaftaran tidak ditemukan." },
        { status: 404 }
      );
    }

    const saved = await validateAndSaveUpload(
      fileEntry,
      "berkas",
      `${pendaftaran.no_pendaftaran}-${jenisBerkas}`
    );
    if (!saved.ok) {
      return NextResponse.json(
        { error: saved.error },
        { status: saved.status }
      );
    }

    const berkas = await prisma.berkasPendaftar.create({
      data: {
        pendaftaran_id: pendaftaran.id,
        jenis_berkas: jenisBerkas,
        file_path: saved.filePath,
        status_validasi: "menunggu",
        uploaded_at: new Date(),
      },
    });

    return NextResponse.json(
      {
        message: "Berkas berhasil diunggah.",
        berkas,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Upload berkas error:", error);
    return NextResponse.json(
      { error: "Gagal mengunggah berkas." },
      { status: 500 }
    );
  }
}
