import { NextResponse } from "next/server";
import { checkAdminApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parsePersyaratanPayload } from "@/lib/validation";

export async function GET() {
  const auth = await checkAdminApiAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const persyaratan = await prisma.persyaratan.findMany({
    orderBy: [{ wajib: "desc" }, { id: "asc" }],
  });

  return NextResponse.json({ persyaratan });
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

    const parsed = parsePersyaratanPayload(body as Record<string, unknown>);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const created = await prisma.persyaratan.create({ data: parsed.data });
    return NextResponse.json({ persyaratan: created }, { status: 201 });
  } catch (err: unknown) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? (err as { code?: string }).code
        : undefined;
    if (code === "P2002") {
      return NextResponse.json(
        { error: "Kode persyaratan sudah terdaftar." },
        { status: 409 }
      );
    }
    console.error("Create persyaratan error:", err);
    return NextResponse.json(
      { error: "Gagal menambah persyaratan." },
      { status: 500 }
    );
  }
}
