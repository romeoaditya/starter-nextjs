import { NextResponse } from "next/server";
import { getCurrentApplicant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recomputeStatusVerifikasi } from "@/lib/pendaftaran-status";
import { validateAndSaveUpload } from "@/lib/upload";

export async function GET() {
  const ctx = await getCurrentApplicant();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [persyaratan, pendaftaran] = await Promise.all([
    prisma.persyaratan.findMany({
      where: { is_aktif: true },
      orderBy: [{ wajib: "desc" }, { id: "asc" }],
    }),
    prisma.pendaftaran.findFirst({
      where: { user_id: ctx.user.id },
      include: {
        detail_pendaftaran: {
          include: { jurusan: true },
          orderBy: { pilihan_ke: "asc" },
        },
        berkas_pendaftaran: {
          include: { persyaratan: true },
          orderBy: { uploaded_at: "desc" },
        },
      },
      orderBy: { created_at: "desc" },
    }),
  ]);

  return NextResponse.json({ persyaratan, pendaftaran });
}

export async function POST(request: Request) {
  const ctx = await getCurrentApplicant();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const pendaftaranIdRaw = formData.get("pendaftaran_id");
    const pendaftaranId = Number(pendaftaranIdRaw);

    if (!Number.isInteger(pendaftaranId)) {
      return NextResponse.json(
        { error: "ID pendaftaran tidak valid." },
        { status: 400 }
      );
    }

    const pendaftaran = await prisma.pendaftaran.findFirst({
      where: {
        id: pendaftaranId,
        user_id: ctx.user.id,
      },
      select: {
        id: true,
        no_pendaftaran: true,
      },
    });

    if (!pendaftaran) {
      return NextResponse.json(
        { error: "Data pendaftaran tidak ditemukan atau bukan milik Anda." },
        { status: 404 }
      );
    }

    // Collect either single (persyaratan_id + file) or batch (file_<persyaratanId>)
    const items: { persyaratanId: number; file: File }[] = [];
    const singlePersyaratanRaw = formData.get("persyaratan_id");
    const singleFile = formData.get("file");

    if (singlePersyaratanRaw !== null && singleFile instanceof File) {
      const pid = Number(singlePersyaratanRaw);
      if (!Number.isInteger(pid)) {
        return NextResponse.json(
          { error: "ID persyaratan tidak valid." },
          { status: 400 }
        );
      }
      items.push({ persyaratanId: pid, file: singleFile });
    } else {
      for (const [key, value] of formData.entries()) {
        if (key.startsWith("file_") && value instanceof File) {
          const pid = Number(key.slice("file_".length));
          if (Number.isInteger(pid) && pid > 0) {
            items.push({ persyaratanId: pid, file: value });
          }
        }
      }
    }

    if (items.length === 0) {
      return NextResponse.json(
        { error: "Minimal satu file berkas wajib dipilih." },
        { status: 400 }
      );
    }

    const persyaratanRows = await prisma.persyaratan.findMany({
      where: {
        id: { in: items.map((i) => i.persyaratanId) },
        is_aktif: true,
      },
    });
    const reqMap = new Map(persyaratanRows.map((p) => [p.id, p]));

    for (const item of items) {
      if (!reqMap.has(item.persyaratanId)) {
        return NextResponse.json(
          { error: "Persyaratan tidak ditemukan atau sudah tidak aktif." },
          { status: 404 }
        );
      }
    }

    const existingBerkas = await prisma.berkasPendaftaran.findMany({
      where: {
        pendaftaran_id: pendaftaran.id,
        persyaratan_id: { in: items.map((i) => i.persyaratanId) },
      },
    });
    const existingMap = new Map(
      existingBerkas.map((b) => [b.persyaratan_id, b])
    );

    const savedUploads: { persyaratanId: number; filePath: string }[] = [];
    for (const item of items) {
      const rule = reqMap.get(item.persyaratanId)!;
      const old = existingMap.get(item.persyaratanId);
      const saved = await validateAndSaveUpload(
        item.file,
        "berkas",
        `${pendaftaran.no_pendaftaran}-${rule.kode}`,
        {
          allowedFormats: rule.format,
          maxSizeMb: rule.ukuran_maks_mb,
          replaceFilePath: old?.file_path ?? null,
        }
      );

      if (!saved.ok) {
        return NextResponse.json(
          { error: `${rule.nama}: ${saved.error}` },
          { status: saved.status }
        );
      }

      savedUploads.push({
        persyaratanId: item.persyaratanId,
        filePath: saved.filePath,
      });
    }

    const updatedResult = await prisma.$transaction(async (tx) => {
      const berkasRecords = [];
      for (const up of savedUploads) {
        const rec = await tx.berkasPendaftaran.upsert({
          where: {
            pendaftaran_id_persyaratan_id: {
              pendaftaran_id: pendaftaran.id,
              persyaratan_id: up.persyaratanId,
            },
          },
          update: {
            file_path: up.filePath,
            status_validasi: "Menunggu",
            catatan: null,
            uploaded_at: new Date(),
          },
          create: {
            pendaftaran_id: pendaftaran.id,
            persyaratan_id: up.persyaratanId,
            file_path: up.filePath,
            status_validasi: "Menunggu",
            catatan: null,
            uploaded_at: new Date(),
          },
        });
        berkasRecords.push(rec);
      }

      const statusVerifikasi = await recomputeStatusVerifikasi(
        tx,
        pendaftaran.id
      );

      return { berkasRecords, statusVerifikasi };
    });

    return NextResponse.json(
      {
        message: "Berkas berhasil diunggah.",
        berkas: updatedResult.berkasRecords,
        status_verifikasi: updatedResult.statusVerifikasi,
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
