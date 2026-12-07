"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  PlayCircle,
  Sparkles,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  BIAYA_PER_JURUSAN,
  formatRupiah,
  hitungTotalBayar,
  ringkasDeskripsiJS,
  toEmbedVideoUrl,
  type RecommendedJurusanItem,
} from "@/lib/spmb";
import type { JurusanItem } from "@/components/daftar/JurusanCatalogClient";

export function JurusanDetailClient({
  initialJurusan,
  allJurusan,
  initialRecommendations,
  hasExistingPendaftaran,
  existingNoPendaftaran,
  basePath = "/daftar/jurusan",
  backHref = "/daftar/jurusan",
  isApplicantSignedIn = true,
  isAdminView = false,
  applicantCount = 0,
}: {
  initialJurusan: JurusanItem;
  allJurusan: JurusanItem[];
  initialRecommendations: RecommendedJurusanItem[];
  hasExistingPendaftaran: boolean;
  existingNoPendaftaran: string | null;
  basePath?: "/jurusan" | "/daftar/jurusan" | "/admin/master/jurusan";
  backHref?: string;
  isApplicantSignedIn?: boolean;
  isAdminView?: boolean;
  applicantCount?: number;
}) {
  const router = useRouter();
  const [jurusan, setJurusan] = useState<JurusanItem>(initialJurusan);
  const [recommendations, setRecommendations] = useState<
    RecommendedJurusanItem[]
  >(initialRecommendations);
  const [secondChoiceId, setSecondChoiceId] = useState<string>("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const res = await fetch(`/api/jurusan/${initialJurusan.id}`);
        if (!res.ok) return;
        const json = await res.json();
        if (active && json?.jurusan) {
          setJurusan(json.jurusan);
          if (Array.isArray(json.rekomendasi)) {
            setRecommendations(json.rekomendasi);
          }
        }
      } catch {
        // Fallback cleanly to SSR data
      }
    })();
    return () => {
      active = false;
    };
  }, [initialJurusan.id]);

  // Tahap 6 #2: Generative-style summary generated via JavaScript
  const aiSummary = ringkasDeskripsiJS(jurusan.deskripsi, 180);
  const keywords = jurusan.kata_kunci
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);

  const otherJurusanOptions = allJurusan.filter((j) => j.id !== jurusan.id);
  const selectedIds = secondChoiceId
    ? [jurusan.id, Number(secondChoiceId)]
    : [jurusan.id];

  const embedUrl = toEmbedVideoUrl(jurusan.video_url);
  const isDirectVideo = /\.(mp4|webm|ogg)(\?.*)?$/i.test(embedUrl);

  async function handleDaftar() {
    if (!isApplicantSignedIn) {
      router.push(`/login?callbackUrl=${encodeURIComponent(`/daftar/jurusan/${jurusan.id}`)}`);
      return;
    }

    setError("");
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/pendaftaran", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jurusan_ids: selectedIds }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Gagal membuat pendaftaran.");
        return;
      }
      router.refresh();
      router.push("/daftar/berkas");
    } catch {
      setError("Terjadi gangguan jaringan saat mengirim pendaftaran.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition hover:text-cyan-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Daftar Jurusan
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700">
          <Users className="h-3.5 w-3.5 text-cyan-600" aria-hidden="true" />
          Kuota Penerimaan: {jurusan.kuota} siswa
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Media + Details */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Media & AI Summary (7 cols) */}
        <div className="space-y-5 lg:col-span-7">
          {/* Foto Jurusan (HTML5 img) */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={jurusan.foto_url}
              alt={jurusan.nama_jurusan}
              className="aspect-video w-full object-cover"
            />
            <div className="p-5">
              <span className="inline-block rounded-lg bg-[#1e293b] px-2.5 py-1 font-mono text-xs font-bold text-cyan-300">
                {jurusan.kode_jurusan}
              </span>
              <h1 className="mt-2.5 text-2xl font-extrabold text-[#1e293b]">
                {jurusan.nama_jurusan}
              </h1>

              {/* AI Summary Box (JS Summarizer) */}
              <div className="mt-4 rounded-2xl border border-cyan-200 bg-cyan-50/70 p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-800">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Ringkasan Profil Jurusan
                </div>
                <p className="mt-1.5 text-sm font-medium leading-relaxed text-[#1e293b]">
                  {aiSummary}
                </p>
              </div>

              <div className="mt-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Deskripsi Lengkap
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {jurusan.deskripsi}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {keywords.map((kw) => (
                  <span
                    key={kw}
                    className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600"
                  >
                    #{kw}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Video Profil Jurusan (Embed / HTML5 Video) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="mb-3 flex items-center gap-2">
              <PlayCircle className="h-5 w-5 text-cyan-600" aria-hidden="true" />
              <h2 className="text-base font-bold text-[#1e293b]">
                Video Profil Jurusan
              </h2>
            </div>
            <div className="aspect-video overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
              {isDirectVideo ? (
                <video
                  src={embedUrl}
                  controls
                  className="h-full w-full object-cover"
                />
              ) : (
                <iframe
                  src={embedUrl}
                  title={`Video Profil ${jurusan.nama_jurusan}`}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              )}
            </div>
          </div>
        </div>

        {/* Right Action Card: Choose max 2 Jurusan or Admin Preview (5 cols) */}
        <div className="space-y-5 lg:col-span-5">
          {isAdminView ? (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
              <h2 className="text-base font-bold text-[#1e293b]">
                Informasi Master Jurusan
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Tampilan pratinjau halaman jurusan yang dilihat oleh calon siswa.
              </p>

              <dl className="mt-4 space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500">Kode Jurusan</dt>
                  <dd className="font-mono font-bold text-[#1e293b]">
                    {jurusan.kode_jurusan}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500">Kuota Penerimaan</dt>
                  <dd className="font-bold text-[#1e293b]">
                    {jurusan.kuota} siswa
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500">Total Pemilih Saat Ini</dt>
                  <dd className="font-bold text-cyan-700">
                    {applicantCount} pendaftar
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500">Biaya per Pilihan</dt>
                  <dd className="font-bold text-[#1e293b]">
                    {formatRupiah(BIAYA_PER_JURUSAN)}
                  </dd>
                </div>
              </dl>

              <div className="mt-4">
                <Link
                  href="/admin/master"
                  className="btn-primary inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Kembali ke Master Data
                </Link>
              </div>
            </section>
          ) : (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
            <h2 className="text-base font-bold text-[#1e293b]">
              Pendaftaran Jurusan (Maks. 2 Pilihan)
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Biaya pendaftaran sebesar{" "}
              <strong className="text-[#1e293b]">
                {formatRupiah(BIAYA_PER_JURUSAN)}
              </strong>{" "}
              per jurusan yang dipilih.
            </p>

            {hasExistingPendaftaran ? (
              <div className="mt-5 space-y-4 rounded-xl border border-cyan-200 bg-cyan-50/70 p-4 text-xs text-slate-700">
                <div className="flex items-start gap-2">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-cyan-700"
                    aria-hidden="true"
                  />
                  <span>
                    Anda sudah terdaftar pada nomor{" "}
                    <strong className="font-mono text-[#1e293b]">
                      {existingNoPendaftaran}
                    </strong>
                    . Satu akun hanya diperbolehkan memiliki 1 pendaftaran aktif.
                  </span>
                </div>
                <Link
                  href="/daftar/berkas"
                  className="btn-primary inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold"
                >
                  Lanjut ke Berkas &amp; Status
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                <div className="rounded-xl border border-cyan-200 bg-cyan-50/50 p-3.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-700">
                    Pilihan 1 (Utama)
                  </span>
                  <p className="mt-0.5 text-sm font-bold text-[#1e293b]">
                    {jurusan.kode_jurusan} &mdash; {jurusan.nama_jurusan}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="pilihan-2"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Pilihan 2 (Opsional)
                  </label>
                  <select
                    id="pilihan-2"
                    value={secondChoiceId}
                    onChange={(e) => setSecondChoiceId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
                  >
                    <option value="">
                      -- Hanya pilih 1 jurusan ({jurusan.kode_jurusan}) --
                    </option>
                    {otherJurusanOptions.map((opt) => (
                      <option key={opt.id} value={String(opt.id)}>
                        {opt.kode_jurusan} &mdash; {opt.nama_jurusan}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
                  <span className="font-medium text-slate-600">
                    Total Biaya ({selectedIds.length} jurusan)
                  </span>
                  <span className="font-mono text-base font-extrabold text-[#1e293b]">
                    {formatRupiah(hitungTotalBayar(selectedIds.length))}
                  </span>
                </div>

                <Button
                  type="button"
                  fullWidth
                  size="lg"
                  loading={isSubmitting}
                  onClick={() => void handleDaftar()}
                >
                  {isApplicantSignedIn ? "Daftar Sekarang" : "Masuk untuk Daftar"}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            )}
          </section>
          )}

          {/* AI Recommended 2 Other Jurusan (Backend keyword match) */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
            <div className="mb-3 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-cyan-600" aria-hidden="true" />
              <h2 className="text-base font-bold text-[#1e293b]">
                Rekomendasi Jurusan Terkait
              </h2>
            </div>
            <p className="mb-4 text-xs text-slate-500">
              2 jurusan lain yang direkomendasikan berdasarkan kesamaan kata
              kunci minat dengan {jurusan.nama_jurusan}.
            </p>

            <div className="space-y-3">
              {recommendations.map((rec) => (
                <Link
                  key={rec.id}
                  href={`${basePath}/${rec.id}`}
                  className="flex items-center gap-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 transition hover:border-cyan-400 hover:bg-white"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={rec.foto_url}
                    alt={rec.nama_jurusan}
                    className="h-16 w-24 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-[11px] font-bold text-cyan-700">
                      {rec.kode_jurusan}
                    </p>
                    <p className="truncate text-sm font-bold text-[#1e293b]">
                      {rec.nama_jurusan}
                    </p>
                    <p className="mt-1 truncate text-[11px] text-slate-500">
                      {rec.matchedKeywords.length > 0
                        ? `Cocok minat: ${rec.matchedKeywords.join(", ")}`
                        : ringkasDeskripsiJS(rec.deskripsi, 55)}
                    </p>
                  </div>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-slate-400"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
