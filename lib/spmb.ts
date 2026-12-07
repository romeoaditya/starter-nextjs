export const BIAYA_PER_JURUSAN = 50000;
export const MAX_JURUSAN_PILIHAN = 2;
export const PAYMENT_TIMEOUT_MS = 10 * 60 * 1000; // 10 menit sesuai rubrik

export function hitungTotalBayar(jumlahJurusan: number): number {
  return Math.max(0, jumlahJurusan) * BIAYA_PER_JURUSAN;
}

/**
 * Simulasi Generative AI Peringkas Profil (Tahap 6):
 * Meringkas deskripsi jurusan yang panjang menggunakan JavaScript
 * dengan mengekstrak kalimat kunci utama secara ringkas.
 */
export function ringkasDeskripsiJS(
  deskripsi: string,
  maxChars = 165
): string {
  const clean = deskripsi.replace(/\s+/g, " ").trim();
  if (clean.length <= maxChars) {
    return clean;
  }

  const sentences = clean
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (sentences.length > 0 && sentences[0].length <= maxChars) {
    return sentences[0];
  }

  const truncated = clean.slice(0, maxChars);
  const lastSpace = truncated.lastIndexOf(" ");
  return `${lastSpace > 40 ? truncated.slice(0, lastSpace) : truncated}...`;
}

export interface JurusanKeywordCandidate {
  id: number;
  kode_jurusan: string;
  nama_jurusan: string;
  deskripsi: string;
  kata_kunci: string;
  foto_url: string;
  kuota: number;
}

export interface RecommendedJurusanItem extends JurusanKeywordCandidate {
  matchedKeywords: string[];
  score: number;
}

/**
 * Simulasi AI Rekomendasi Jurusan (Tahap 6):
 * Merekomendasikan N jurusan lain berdasarkan kesamaan kata kunci minat.
 */
export function rekomendasiJurusanByKeywords(
  target: { id: number; kata_kunci: string },
  candidates: JurusanKeywordCandidate[],
  limit = 2
): RecommendedJurusanItem[] {
  const targetKeywords = new Set(
    target.kata_kunci
      .split(",")
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean)
  );

  return candidates
    .filter((item) => item.id !== target.id)
    .map((item) => {
      const itemKeywords = item.kata_kunci
        .split(",")
        .map((k) => k.trim().toLowerCase())
        .filter(Boolean);
      const matched = itemKeywords.filter((kw) => targetKeywords.has(kw));
      return {
        ...item,
        matchedKeywords: matched,
        score: matched.length,
      };
    })
    .sort((a, b) => b.score - a.score || a.id - b.id)
    .slice(0, limit);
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

export function toEmbedVideoUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "";

  const watchMatch = trimmed.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{6,})/
  );
  if (watchMatch) {
    return `https://www.youtube.com/embed/${watchMatch[1]}`;
  }
  return trimmed;
}
