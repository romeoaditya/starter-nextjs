import Link from "next/link";
import type { ReactNode } from "react";

interface AuthCardShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footerText: string;
  footerLinkText: string;
  footerHref: string;
}

const CAMPUS_VIEWPORT_BG = {
  backgroundImage: "url('/smktm2.png')",
  backgroundSize: "cover",
  backgroundPosition: "center",
  backgroundAttachment: "fixed",
} as const;

const CAMPUS_PANEL_BG = {
  backgroundImage: "url('/smktm2.png')",
  backgroundSize: "cover",
  backgroundPosition: "48% 58%",
} as const;

export function AuthCardShell({
  title,
  subtitle,
  children,
  footerText,
  footerLinkText,
  footerHref,
}: AuthCardShellProps) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f8fafc] px-4 py-8 sm:px-6 sm:py-12">
      {/* SVG clipPath for slanted right edge with smooth rounded corners */}
      <svg className="pointer-events-none absolute h-0 w-0" aria-hidden="true">
        <defs>
          <clipPath id="auth-panel-slant" clipPathUnits="objectBoundingBox">
            <path d="M 0.055,0 L 0.945,0 Q 1,0 0.994,0.045 L 0.876,0.955 Q 0.870,1 0.815,1 L 0.055,1 Q 0,1 0,0.963 L 0,0.037 Q 0,0 0.055,0 Z" />
          </clipPath>
        </defs>
      </svg>

      {/* Full-screen background anchored to viewport, softened with frosted veil */}
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={CAMPUS_VIEWPORT_BG}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-slate-50/75 backdrop-blur-[2px]"
        aria-hidden="true"
      />

      {/* Centered Split-Layout Card with white outer frame */}
      <div className="relative z-10 flex w-full max-w-[460px] overflow-hidden rounded-[28px] border border-slate-200/80 bg-white p-3 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.14)] sm:p-4 md:h-[640px] md:max-w-[980px]">
        {/* Left Photo Panel (~43%) centered directly on the main school facade */}
        <div
          className="relative hidden md:flex md:w-[43%] md:shrink-0 md:flex-col md:justify-between md:overflow-hidden"
          style={{
            ...CAMPUS_PANEL_BG,
            clipPath: "url(#auth-panel-slant)",
          }}
        >
          {/* Subtle top-only dark scrim so text is legible while campus photo stays vivid */}
          <div
            className="absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-slate-950/75 via-slate-950/35 to-transparent"
            aria-hidden="true"
          />

          {/* Top Content: Eyebrow + Title + Subtitle on left, SMK Tunas Media logo on right */}
          <div className="relative z-10 flex items-start justify-between gap-3 p-6 pr-8 sm:p-7 sm:pr-9">
            <div className="text-left drop-shadow-xs">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/95">
                Tahun Akademik 2026/2027
              </p>
              <h2 className="mt-1.5 text-[28px] font-extrabold leading-[1.12] tracking-tight text-white">
                SPMB SMK
                <br />
                Tunas Media
              </h2>
              <p className="mt-2.5 max-w-[235px] text-xs font-medium leading-relaxed text-white/95">
                Penerimaan Murid Baru SMK Tunas Media. Pilih jurusan keahlian,
                unggah berkas, dan cetak kartu peserta online.
              </p>
            </div>

            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/80 bg-white/95 p-1.5 shadow-sm backdrop-blur-xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logotm.png"
                alt="Logo SMK Tunas Media"
                className="h-full w-auto object-contain"
              />
            </div>
          </div>
        </div>

        {/* Right Form Panel (~57%) */}
        <div className="flex w-full flex-col justify-center bg-white px-4 py-5 sm:px-7 sm:py-8 md:w-[57%] md:overflow-y-auto md:px-12 md:py-10">
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-[#1e293b]">
              {title}
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>
          </div>

          {children}

          <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
            {footerText}{" "}
            <Link
              href={footerHref}
              className="font-semibold text-cyan-600 transition hover:text-cyan-700 hover:underline"
            >
              {footerLinkText}
            </Link>
          </div>

          <p className="mt-5 text-center text-xs text-slate-400">
            &copy; 2026 Panitia SPMB SMK Tunas Media
          </p>
        </div>
      </div>
    </main>
  );
}
