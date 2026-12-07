"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Eye, Users } from "lucide-react";
import { ringkasDeskripsiJS } from "@/lib/spmb";
import type { JurusanItem } from "@/components/daftar/JurusanCatalogClient";

export function PublicJurusanGrid({
  initialJurusan,
}: {
  initialJurusan: JurusanItem[];
}) {
  const [jurusanList, setJurusanList] = useState<JurusanItem[]>(initialJurusan);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const res = await fetch("/api/jurusan");
        if (!res.ok) return;
        const json = await res.json();
        if (active && Array.isArray(json?.jurusan)) {
          setJurusanList(json.jurusan);
        }
      } catch {
        // fallback ke SSR initialJurusan
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {jurusanList.map((jurusan) => (
        <article
          key={jurusan.id}
          className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-2xs transition hover:border-slate-300"
        >
          <Link
            href={`/jurusan/${jurusan.id}`}
            className="relative block aspect-video w-full overflow-hidden bg-slate-900"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={jurusan.foto_url}
              alt={jurusan.nama_jurusan}
              className="h-full w-full object-cover transition duration-300 hover:scale-[1.02]"
            />
            <span className="absolute left-3 top-3 rounded-lg bg-[#1e293b]/90 px-2.5 py-1 font-mono text-[11px] font-bold text-cyan-300">
              {jurusan.kode_jurusan}
            </span>
          </Link>

          <div className="flex flex-1 flex-col justify-between p-5">
            <div>
              <h3 className="text-base font-extrabold text-[#1e293b]">
                {jurusan.nama_jurusan}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {ringkasDeskripsiJS(jurusan.deskripsi, 110)}
              </p>
            </div>

            <div className="mt-4 space-y-3 border-t border-slate-100 pt-3.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                Kuota: {jurusan.kuota} siswa
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href={`/jurusan/${jurusan.id}`}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-cyan-400 hover:text-cyan-700"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Detail
                </Link>
                <Link
                  href={`/daftar/jurusan/${jurusan.id}`}
                  className="btn-primary inline-flex flex-1 items-center justify-center gap-1 px-3 py-2 text-xs font-semibold"
                >
                  Daftar
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
