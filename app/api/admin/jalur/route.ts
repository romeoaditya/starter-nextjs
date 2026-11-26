import { NextResponse } from "next/server";
import { checkAdminApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function parseJalurPayload(body: Record<string, unknown>) {
  const kode_jalur =
    typeof body.kode_jalur === "string" ? body.kode_jalur.trim().toUpperCase() : "";
  const nama_jalur =
    typeof body.nama_jalur === "string" ? body.nama_jalur.trim() : "";
  const tahun_akademik =
    typeof body.tahun_akademik === "string" ? body.tahun_akademik.trim() : "";
  const biaya_pendaftaran = Number(body.biaya_pendaftaran);
  const tanggal_buka = new Date(String(body.tanggal_buka ?? ""));
  const tanggal_tutup = new Date(String(body.tanggal_tutup ?? ""));
  const is_aktif = body.is_aktif === undefined ? true : Boolean(body.is_aktif);

  if (!kode_jalur || !nama_jalur || !tahun_akademik) {
    return { ok: false as const, error: "Kode, nama jalur, dan tahun akademik wajib diisi." };
  }
  if (!Number.isInteger(biaya_pendaftaran) || biaya_pendaftaran < 0) {
    return { ok: false as const, error: "Biaya pendaftaran harus berupa angka >= 0." };
  }
  if (Number.isNaN(tanggal_buka.getTime()) || Number.isNaN(tanggal_tutup.getTime())) {
    return { ok: false as const, error: "Tanggal buka dan tanggal tutup harus valid." };
  }
  if (tanggal_tutup < tanggal_buka) {
    return { ok: false as const, error: "Tanggal tutup harus setelah tanggal buka." };
  }

  return {
    ok: true as const,
    data: {
      kode_jalur,
      nama_jalur,
      tahun_akademik,
      biaya_pendaftaran,
      tanggal_buka,
      tanggal_tutup,
      is_aktif,
    },
  };
}

export async function GET() {
  const auth = await checkAdminApiAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const jalur = await prisma.jalurSeleksi.findMany({
    orderBy: { id: "asc" },
  });

  return NextResponse.json({ jalur });
}

export async function POST(request: Request) {
  const auth = await checkAdminApiAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
    }

    const parsed = parseJalurPayload(body as Record<string, unknown>);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const created = await prisma.jalurSeleksi.create({ data: parsed.data });
    return NextResponse.json({ jalur: created }, { status: 201 });
  } catch (err: unknown) {
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: string }).code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Kode jalur sudah terdaftar." },
        { status: 409 }
      );
    }
    console.error("Create jalur error:", err);
    return NextResponse.json({ error: "Gagal menambah jalur seleksi." }, { status: 500 });
  }
}
