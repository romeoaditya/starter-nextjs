import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const persyaratan = await prisma.persyaratan.findMany({
    where: { is_aktif: true },
    orderBy: [{ wajib: "desc" }, { id: "asc" }],
  });

  return NextResponse.json({ persyaratan });
}
