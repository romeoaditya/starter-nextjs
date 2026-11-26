export interface RequiredBerkasItem {
  key: "foto" | "kartu_keluarga" | "ijazah_skl" | "akta_lahir";
  label: string;
  description: string;
  accept: string;
}

export const REQUIRED_BERKAS: RequiredBerkasItem[] = [
  {
    key: "foto",
    label: "Pas Foto Terbaru",
    description: "Pas foto formal ukuran 3x4 / 4x6 (JPG atau PNG, maks. 2MB)",
    accept: ".jpg,.jpeg,.png",
  },
  {
    key: "kartu_keluarga",
    label: "Kartu Keluarga (KK)",
    description: "Scan atau foto KK asli yang terbaca jelas (JPG, PNG, atau PDF, maks. 2MB)",
    accept: ".jpg,.jpeg,.png,.pdf",
  },
  {
    key: "ijazah_skl",
    label: "Ijazah / SKL",
    description: "Ijazah terakhir atau Surat Keterangan Lulus (JPG, PNG, atau PDF, maks. 2MB)",
    accept: ".jpg,.jpeg,.png,.pdf",
  },
  {
    key: "akta_lahir",
    label: "Akta Kelahiran",
    description: "Scan atau foto Akta Kelahiran resmi (JPG, PNG, atau PDF, maks. 2MB)",
    accept: ".jpg,.jpeg,.png,.pdf",
  },
];

const BERKAS_ALIAS_MAP: Record<string, RequiredBerkasItem["key"]> = {
  foto: "foto",
  kartu_keluarga: "kartu_keluarga",
  ijazah_skl: "ijazah_skl",
  "ijazah/skl": "ijazah_skl",
  akta_lahir: "akta_lahir",
};

export function normalizeJenisBerkas(
  raw: string
): RequiredBerkasItem["key"] | null {
  const key = raw.trim().toLowerCase();
  return BERKAS_ALIAS_MAP[key] ?? null;
}

export function getJenisBerkasLabel(jenis: string): string {
  const normalized = normalizeJenisBerkas(jenis);
  const found = REQUIRED_BERKAS.find((item) => item.key === normalized);
  return found?.label ?? jenis;
}

export interface BiodataFields {
  nik: string | null;
  nisn: string | null;
  nama_lengkap: string | null;
  jenis_kelamin: string | null;
  tempat_lahir: string | null;
  tanggal_lahir: Date | string | null;
  agama: string | null;
  no_hp: string | null;
  alamat: string | null;
  asal_sekolah: string | null;
  jurusan_sekolah: string | null;
  tahun_lulus: number | null;
  nama_ayah: string | null;
  nama_ibu: string | null;
  pekerjaan_ortu: string | null;
}

export function isBiodataComplete(pendaftar: BiodataFields | null | undefined): boolean {
  if (!pendaftar) return false;
  return Boolean(
    pendaftar.nik &&
      pendaftar.nisn &&
      pendaftar.nama_lengkap &&
      pendaftar.jenis_kelamin &&
      pendaftar.tempat_lahir &&
      pendaftar.tanggal_lahir &&
      pendaftar.agama &&
      pendaftar.no_hp &&
      pendaftar.alamat &&
      pendaftar.asal_sekolah &&
      pendaftar.jurusan_sekolah &&
      pendaftar.tahun_lulus &&
      pendaftar.nama_ayah &&
      pendaftar.nama_ibu &&
      pendaftar.pekerjaan_ortu
  );
}

export interface ValidatedBiodata {
  nik: string;
  nisn: string;
  nama_lengkap: string;
  jenis_kelamin: string;
  tempat_lahir: string;
  tanggal_lahir: Date;
  agama: string;
  no_hp: string;
  alamat: string;
  asal_sekolah: string;
  jurusan_sekolah: string;
  tahun_lulus: number;
  nama_ayah: string;
  nama_ibu: string;
  pekerjaan_ortu: string;
}

export function validateBiodataInput(input: Record<string, unknown>): {
  data?: ValidatedBiodata;
  errors?: Record<string, string>;
} {
  const errors: Record<string, string> = {};

  const str = (key: string) =>
    typeof input[key] === "string" ? input[key].trim() : "";

  const nik = str("nik");
  const nisn = str("nisn");
  const nama_lengkap = str("nama_lengkap");
  const jenis_kelamin = str("jenis_kelamin");
  const tempat_lahir = str("tempat_lahir");
  const tanggal_lahir_raw = str("tanggal_lahir");
  const agama = str("agama");
  const no_hp = str("no_hp");
  const alamat = str("alamat");
  const asal_sekolah = str("asal_sekolah");
  const jurusan_sekolah = str("jurusan_sekolah");
  const tahun_lulus_raw = input.tahun_lulus;
  const nama_ayah = str("nama_ayah");
  const nama_ibu = str("nama_ibu");
  const pekerjaan_ortu = str("pekerjaan_ortu");

  if (!/^\d{16}$/.test(nik)) {
    errors.nik = "NIK harus terdiri dari tepat 16 digit angka.";
  }

  if (!/^\d{10}$/.test(nisn)) {
    errors.nisn = "NISN harus terdiri dari tepat 10 digit angka.";
  }

  if (nama_lengkap.length < 2) {
    errors.nama_lengkap = "Nama lengkap wajib diisi.";
  }

  if (!["Laki-laki", "Perempuan"].includes(jenis_kelamin)) {
    errors.jenis_kelamin = "Pilih jenis kelamin yang valid.";
  }

  if (!tempat_lahir) {
    errors.tempat_lahir = "Tempat lahir wajib diisi.";
  }

  const tanggal_lahir = new Date(tanggal_lahir_raw);
  if (!tanggal_lahir_raw || Number.isNaN(tanggal_lahir.getTime())) {
    errors.tanggal_lahir = "Tanggal lahir tidak valid.";
  }

  if (!agama) {
    errors.agama = "Agama wajib dipilih.";
  }

  if (!/^\d{9,15}$/.test(no_hp)) {
    errors.no_hp = "Nomor HP harus berupa angka (9–15 digit).";
  }

  if (alamat.length < 5) {
    errors.alamat = "Alamat lengkap wajib diisi.";
  }

  if (!asal_sekolah) {
    errors.asal_sekolah = "Asal sekolah wajib diisi.";
  }

  if (!jurusan_sekolah) {
    errors.jurusan_sekolah = "Jurusan sekolah wajib diisi.";
  }

  const tahun_lulus = Number(tahun_lulus_raw);
  if (
    !Number.isInteger(tahun_lulus) ||
    tahun_lulus < 1990 ||
    tahun_lulus > 2030
  ) {
    errors.tahun_lulus = "Tahun lulus harus berupa angka tahun yang valid (1990–2030).";
  }

  if (!nama_ayah) {
    errors.nama_ayah = "Nama ayah wajib diisi.";
  }

  if (!nama_ibu) {
    errors.nama_ibu = "Nama ibu wajib diisi.";
  }

  if (!pekerjaan_ortu) {
    errors.pekerjaan_ortu = "Pekerjaan orang tua wajib diisi.";
  }

  if (Object.keys(errors).length > 0) {
    return { errors };
  }

  return {
    data: {
      nik,
      nisn,
      nama_lengkap,
      jenis_kelamin,
      tempat_lahir,
      tanggal_lahir,
      agama,
      no_hp,
      alamat,
      asal_sekolah,
      jurusan_sekolah,
      tahun_lulus,
      nama_ayah,
      nama_ibu,
      pekerjaan_ortu,
    },
  };
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatTanggal(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}
