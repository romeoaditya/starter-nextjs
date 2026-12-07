import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { prisma } from "@/lib/prisma";
import {
  validateApplicantProfileFields,
  validateEmail,
  validatePassword,
} from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const nama =
      typeof body?.nama === "string" ? body.nama.trim() : "";
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const confirmPassword =
      typeof body?.confirmPassword === "string"
        ? body.confirmPassword
        : undefined;
    const asal_sekolah =
      typeof body?.asal_sekolah === "string"
        ? body.asal_sekolah.trim() || null
        : null;
    const no_hp =
      typeof body?.no_hp === "string" ? body.no_hp.trim() || null : null;

    if (!nama || !email || !password) {
      return NextResponse.json(
        { error: "Nama lengkap, email, dan kata sandi wajib diisi." },
        { status: 400 }
      );
    }

    const profileError = validateApplicantProfileFields({
      nama,
      asal_sekolah,
      no_hp,
    });
    if (profileError) {
      return NextResponse.json({ error: profileError }, { status: 400 });
    }

    const emailError = validateEmail(email);
    if (emailError) {
      return NextResponse.json({ error: emailError }, { status: 400 });
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return NextResponse.json(
        { error: "Konfirmasi kata sandi tidak cocok." },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      return NextResponse.json(
        {
          error:
            "Email sudah terdaftar. Silakan masuk atau gunakan email lain.",
        },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        nama,
        email,
        password: hashedPassword,
        role: "pendaftar",
        asal_sekolah,
        no_hp,
        is_active: true,
      },
      select: {
        id: true,
        nama: true,
        email: true,
        role: true,
      },
    });

    return NextResponse.json(
      {
        message: "Akun pendaftar berhasil dibuat.",
        user,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mendaftarkan akun." },
      { status: 500 }
    );
  }
}
