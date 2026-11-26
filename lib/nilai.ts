export const BOBOT_NILAI = {
  rapor: 0.3,
  cbt: 0.5,
  wawancara: 0.2,
} as const;

export const PASSING_GRADE_NILAI = 75;

/**
 * Menentukan status kelulusan otomatis berdasarkan nilai akhir:
 * - >= 75 -> "lulus"
 * - < 75  -> "tidak_lulus"
 */
export function tentukanStatusKelulusan(
  nilaiAkhir: number
): "lulus" | "tidak_lulus" {
  return nilaiAkhir >= PASSING_GRADE_NILAI ? "lulus" : "tidak_lulus";
}

/**
 * Menghitung nilai akhir berbobot:
 * - nilai_rapor: 30%
 * - nilai_ujian_cbt: 50%
 * - nilai_wawancara: 20%
 * Dibulatkan ke 2 angka desimal.
 */
export function hitungNilaiAkhir(
  nilai_rapor: number,
  nilai_ujian_cbt: number,
  nilai_wawancara: number
): number {
  const raw =
    nilai_rapor * BOBOT_NILAI.rapor +
    nilai_ujian_cbt * BOBOT_NILAI.cbt +
    nilai_wawancara * BOBOT_NILAI.wawancara;

  return Math.round((raw + Number.EPSILON) * 100) / 100;
}

export function parseScoreInput(
  raw: unknown,
  fallback: number | null
): { ok: true; value: number | null } | { ok: false; error: string } {
  if (raw === undefined) {
    return { ok: true, value: fallback };
  }
  if (raw === null || raw === "") {
    return { ok: true, value: null };
  }
  const num = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(num) || num < 0 || num > 100) {
    return {
      ok: false,
      error: "Nilai harus berupa angka di rentang 0 sampai 100.",
    };
  }
  return { ok: true, value: Math.round((num + Number.EPSILON) * 100) / 100 };
}
