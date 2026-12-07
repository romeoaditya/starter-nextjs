import { NextResponse } from "next/server";
import { getCurrentApplicant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateApplicantProfileFields } from "@/lib/validation";

export async function PUT(request: Request) {
  const ctx = await getCurrentApplicant();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const nama = typeof body?.nama === "string" ? body.nama.trim() : "";
    const asal_sekolah =
      typeof body?.asal_sekolah === "string"
        ? body.asal_sekolah.trim() || null
        : null;
    const no_hp =
      typeof body?.no_hp === "string" ? body.no_hp.trim() || null : null;

    const validationError = validateApplicantProfileFields({
      nama,
      asal_sekolah,
      no_hp,
    });
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id: ctx.user.id },
      data: {
        nama,
        asal_sekolah,
        no_hp,
      },
      select: {
        id: true,
        nama: true,
        email: true,
        asal_sekolah: true,
        no_hp: true,
      },
    });

    return NextResponse.json({
      message: "Profil berhasil diperbarui.",
      user: updated,
    });
  } catch (error) {
    console.error("Update profil error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui profil." },
      { status: 500 }
    );
  }
}
