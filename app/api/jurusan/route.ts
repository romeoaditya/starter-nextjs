import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const jurusan = await prisma.jurusan.findMany({
    where: { is_aktif: true },
    orderBy: { id: "asc" },
  });

  return NextResponse.json({ jurusan });
}
