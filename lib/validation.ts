export const VALIDATION_LIMITS = {
  namaMin: 2,
  namaMax: 100,
  emailMax: 120,
  passwordMin: 6,
  passwordMax: 72,
  asalSekolahMin: 3,
  asalSekolahMax: 100,
  noHpMin: 9,
  noHpMax: 15,
  kodeJurusanMin: 2,
  kodeJurusanMax: 10,
  namaJurusanMin: 3,
  namaJurusanMax: 100,
  deskripsiJurusanMin: 20,
  deskripsiJurusanMax: 2000,
  kataKunciMin: 2,
  kataKunciMax: 255,
  urlMax: 300,
  kuotaMin: 1,
  kuotaMax: 500,
  kodePersyaratanMin: 2,
  kodePersyaratanMax: 30,
  namaPersyaratanMin: 3,
  namaPersyaratanMax: 100,
  ukuranMaksMbMin: 1,
  ukuranMaksMbMax: 10,
  keteranganMax: 300,
  catatanTolakMin: 3,
  catatanTolakMax: 300,
  catatanAdminMax: 500,
} as const;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_DIGITS_REGEX = /^\d{9,15}$/;
const KODE_JURUSAN_REGEX = /^[A-Z0-9_-]{2,10}$/;
const KODE_PERSYARATAN_REGEX = /^[A-Z0-9_]{2,30}$/;
const ALLOWED_UPLOAD_FORMATS = new Set(["jpg", "jpeg", "png", "pdf"]);

export function isValidMediaUrl(value: string): boolean {
  if (!value || value.length > VALIDATION_LIMITS.urlMax) return false;
  if (value.startsWith("/")) return value.length > 1 && !value.startsWith("//");
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function validateEmail(email: string): string | null {
  if (!email) return "Alamat email wajib diisi.";
  if (email.length > VALIDATION_LIMITS.emailMax || !EMAIL_REGEX.test(email)) {
    return "Format alamat email tidak valid.";
  }
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return "Kata sandi wajib diisi.";
  if (password.length < VALIDATION_LIMITS.passwordMin) {
    return `Kata sandi minimal ${VALIDATION_LIMITS.passwordMin} karakter.`;
  }
  if (password.length > VALIDATION_LIMITS.passwordMax) {
    return `Kata sandi maksimal ${VALIDATION_LIMITS.passwordMax} karakter.`;
  }
  return null;
}

export function validateApplicantProfileFields(input: {
  nama: string;
  asal_sekolah: string | null;
  no_hp: string | null;
}): string | null {
  if (input.nama.length < VALIDATION_LIMITS.namaMin) {
    return `Nama lengkap minimal ${VALIDATION_LIMITS.namaMin} karakter.`;
  }
  if (input.nama.length > VALIDATION_LIMITS.namaMax) {
    return `Nama lengkap maksimal ${VALIDATION_LIMITS.namaMax} karakter.`;
  }
  if (input.asal_sekolah) {
    if (input.asal_sekolah.length < VALIDATION_LIMITS.asalSekolahMin) {
      return `Asal sekolah minimal ${VALIDATION_LIMITS.asalSekolahMin} karakter.`;
    }
    if (input.asal_sekolah.length > VALIDATION_LIMITS.asalSekolahMax) {
      return `Asal sekolah maksimal ${VALIDATION_LIMITS.asalSekolahMax} karakter.`;
    }
  }
  if (input.no_hp && !PHONE_DIGITS_REGEX.test(input.no_hp)) {
    return `Nomor HP harus berupa ${VALIDATION_LIMITS.noHpMin}–${VALIDATION_LIMITS.noHpMax} digit angka.`;
  }
  return null;
}

export function parseJurusanPayload(
  body: Record<string, unknown>,
  requireIsAktif = false
) {
  const kode_jurusan =
    typeof body.kode_jurusan === "string"
      ? body.kode_jurusan.trim().toUpperCase()
      : "";
  const nama_jurusan =
    typeof body.nama_jurusan === "string" ? body.nama_jurusan.trim() : "";
  const deskripsi =
    typeof body.deskripsi === "string" ? body.deskripsi.trim() : "";
  const kata_kunci =
    typeof body.kata_kunci === "string"
      ? body.kata_kunci
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean)
          .join(",")
      : "";
  const foto_url =
    typeof body.foto_url === "string" ? body.foto_url.trim() : "";
  const video_url =
    typeof body.video_url === "string" ? body.video_url.trim() : "";
  const kuota = Number(body.kuota);
  const is_aktif = requireIsAktif
    ? Boolean(body.is_aktif)
    : body.is_aktif === undefined
      ? true
      : Boolean(body.is_aktif);

  if (!KODE_JURUSAN_REGEX.test(kode_jurusan)) {
    return {
      ok: false as const,
      error: `Kode jurusan harus ${VALIDATION_LIMITS.kodeJurusanMin}–${VALIDATION_LIMITS.kodeJurusanMax} karakter huruf/angka.`,
    };
  }
  if (
    nama_jurusan.length < VALIDATION_LIMITS.namaJurusanMin ||
    nama_jurusan.length > VALIDATION_LIMITS.namaJurusanMax
  ) {
    return {
      ok: false as const,
      error: `Nama jurusan harus ${VALIDATION_LIMITS.namaJurusanMin}–${VALIDATION_LIMITS.namaJurusanMax} karakter.`,
    };
  }
  if (
    deskripsi.length < VALIDATION_LIMITS.deskripsiJurusanMin ||
    deskripsi.length > VALIDATION_LIMITS.deskripsiJurusanMax
  ) {
    return {
      ok: false as const,
      error: `Deskripsi jurusan harus ${VALIDATION_LIMITS.deskripsiJurusanMin}–${VALIDATION_LIMITS.deskripsiJurusanMax} karakter.`,
    };
  }
  if (
    kata_kunci.length < VALIDATION_LIMITS.kataKunciMin ||
    kata_kunci.length > VALIDATION_LIMITS.kataKunciMax
  ) {
    return {
      ok: false as const,
      error: `Kata kunci harus ${VALIDATION_LIMITS.kataKunciMin}–${VALIDATION_LIMITS.kataKunciMax} karakter.`,
    };
  }
  if (!isValidMediaUrl(foto_url)) {
    return {
      ok: false as const,
      error: "URL foto sampul harus berupa URL http(s) atau path lokal yang valid.",
    };
  }
  if (!isValidMediaUrl(video_url)) {
    return {
      ok: false as const,
      error: "URL video profil wajib diisi dan harus berupa URL http(s) atau path yang valid.",
    };
  }
  if (
    !Number.isInteger(kuota) ||
    kuota < VALIDATION_LIMITS.kuotaMin ||
    kuota > VALIDATION_LIMITS.kuotaMax
  ) {
    return {
      ok: false as const,
      error: `Kuota harus berupa bilangan bulat ${VALIDATION_LIMITS.kuotaMin}–${VALIDATION_LIMITS.kuotaMax}.`,
    };
  }

  return {
    ok: true as const,
    data: {
      kode_jurusan,
      nama_jurusan,
      deskripsi,
      kata_kunci,
      foto_url,
      video_url,
      kuota,
      is_aktif,
    },
  };
}

export function parsePersyaratanPayload(
  body: Record<string, unknown>,
  requireBooleans = false
) {
  const kode =
    typeof body.kode === "string"
      ? body.kode.trim().toUpperCase().replace(/\s+/g, "_")
      : "";
  const nama = typeof body.nama === "string" ? body.nama.trim() : "";
  const wajib = requireBooleans
    ? Boolean(body.wajib)
    : body.wajib === undefined
      ? true
      : Boolean(body.wajib);
  const formatTokens =
    typeof body.format === "string"
      ? Array.from(
          new Set(
            body.format
              .split(/[,/\s]+/)
              .map((s) => s.trim().toLowerCase().replace(/^\./, ""))
              .filter(Boolean)
          )
        )
      : [];
  const ukuran_maks_mb = Number(body.ukuran_maks_mb);
  const keterangan =
    typeof body.keterangan === "string" ? body.keterangan.trim() || null : null;
  const is_aktif = requireBooleans
    ? Boolean(body.is_aktif)
    : body.is_aktif === undefined
      ? true
      : Boolean(body.is_aktif);

  if (!KODE_PERSYARATAN_REGEX.test(kode)) {
    return {
      ok: false as const,
      error: `Kode persyaratan harus ${VALIDATION_LIMITS.kodePersyaratanMin}–${VALIDATION_LIMITS.kodePersyaratanMax} karakter (huruf, angka, atau garis bawah).`,
    };
  }
  if (
    nama.length < VALIDATION_LIMITS.namaPersyaratanMin ||
    nama.length > VALIDATION_LIMITS.namaPersyaratanMax
  ) {
    return {
      ok: false as const,
      error: `Nama persyaratan harus ${VALIDATION_LIMITS.namaPersyaratanMin}–${VALIDATION_LIMITS.namaPersyaratanMax} karakter.`,
    };
  }
  if (
    formatTokens.length === 0 ||
    formatTokens.some((ext) => !ALLOWED_UPLOAD_FORMATS.has(ext))
  ) {
    return {
      ok: false as const,
      error: "Format berkas hanya boleh memilih kombinasi jpg, jpeg, png, atau pdf.",
    };
  }
  if (
    !Number.isInteger(ukuran_maks_mb) ||
    ukuran_maks_mb < VALIDATION_LIMITS.ukuranMaksMbMin ||
    ukuran_maks_mb > VALIDATION_LIMITS.ukuranMaksMbMax
  ) {
    return {
      ok: false as const,
      error: `Ukuran maksimal harus ${VALIDATION_LIMITS.ukuranMaksMbMin}–${VALIDATION_LIMITS.ukuranMaksMbMax} MB.`,
    };
  }
  if (keterangan && keterangan.length > VALIDATION_LIMITS.keteranganMax) {
    return {
      ok: false as const,
      error: `Keterangan maksimal ${VALIDATION_LIMITS.keteranganMax} karakter.`,
    };
  }

  return {
    ok: true as const,
    data: {
      kode,
      nama,
      wajib,
      format: formatTokens.join(","),
      ukuran_maks_mb,
      keterangan,
      is_aktif,
    },
  };
}
