import { NextResponse } from "next/server";
import { checkAdminApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function parseProdiPayload(body: Record<string, unknown>) {
  const kode_prodi =
    typeof body.kode_prodi === "string" ? body.kode_prodi.trim().toUpperCase() : "";
  const nama_prodi =
    typeof body.nama_prodi === "string" ? body.nama_prodi.trim() : "";
  const jenjang =
    typeof body.jenjang === "string" ? body.jenjang.trim().toUpperCase() : "";
  const fakultas =
    typeof body.fakultas === "string" ? body.fakultas.trim() : "";
  const kuota = Number(body.kuota);
  const is_aktif = body.is_aktif === undefined ? true : Boolean(body.is_aktif);

  if (!kode_prodi || !nama_prodi || !jenjang || !fakultas) {
    return {
      ok: false as const,
      error: "Kode prodi, nama prodi, jenjang, dan fakultas wajib diisi.",
    };
  }
  if (!Number.isInteger(kuota) || kuota < 1) {
    return { ok: false as const, error: "Kuota harus berupa angka minimal 1." };
  }

  return {
    ok: true as const,
    data: {
      kode_prodi,
      nama_prodi,
      jenjang,
      fakultas,
      kuota,
      is_aktif,
    },
  };
}

export async function GET() {
  const auth = await checkAdminApiAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const prodi = await prisma.programStudi.findMany({
    orderBy: { id: "asc" },
  });

  return NextResponse.json({ prodi });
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

    const parsed = parseProdiPayload(body as Record<string, unknown>);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const created = await prisma.programStudi.create({ data: parsed.data });
    return NextResponse.json({ prodi: created }, { status: 201 });
  } catch (err: unknown) {
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: string }).code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Kode program studi sudah terdaftar." },
        { status: 409 }
      );
    }
    console.error("Create prodi error:", err);
    return NextResponse.json({ error: "Gagal menambah program studi." }, { status: 500 });
  }
}
