import { ChevronLeft, ChevronRight } from "lucide-react";

interface JalurPeriod {
  nama_jalur: string;
  tanggal_buka: Date;
  tanggal_tutup: Date;
}

const DAY_HEADERS = ["M", "S", "S", "R", "K", "J", "S"];

export function AdminCalendarWidget({
  periods,
}: {
  periods: JalurPeriod[];
}) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const todayDate = now.getDate();

  const monthLabel = new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
  }).format(now);

  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();

  const cells: { day: number; inMonth: boolean }[] = [];
  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    cells.push({ day: prevMonthDays - i, inMonth: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, inMonth: true });
  }
  while (cells.length % 7 !== 0) {
    cells.push({
      day: cells.length - (firstDayOfWeek + daysInMonth) + 1,
      inMonth: false,
    });
  }

  function isInActivePeriod(day: number): boolean {
    const cellStart = new Date(year, month, day, 12, 0, 0).getTime();
    return periods.some((p) => {
      const start = new Date(p.tanggal_buka).setHours(0, 0, 0, 0);
      const end = new Date(p.tanggal_tutup).setHours(23, 59, 59, 999);
      return cellStart >= start && cellStart <= end;
    });
  }

  function isBoundaryDay(day: number): boolean {
    return periods.some((p) => {
      const b = new Date(p.tanggal_buka);
      const t = new Date(p.tanggal_tutup);
      return (
        (b.getFullYear() === year &&
          b.getMonth() === month &&
          b.getDate() === day) ||
        (t.getFullYear() === year &&
          t.getMonth() === month &&
          t.getDate() === day)
      );
    });
  }

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
      <div className="mb-4 flex items-center justify-between">
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-400">
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </span>
        <h3 className="text-sm font-bold capitalize text-[#1e293b]">
          {monthLabel}
        </h3>
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-400">
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-slate-500">
        {DAY_HEADERS.map((d, idx) => (
          <span key={idx} className="py-1">
            {d}
          </span>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1 text-center text-xs">
        {cells.map((cell, idx) => {
          const isToday = cell.inMonth && cell.day === todayDate;
          const isBoundary = cell.inMonth && isBoundaryDay(cell.day);
          const inRange = cell.inMonth && isInActivePeriod(cell.day);

          return (
            <span
              key={idx}
              className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full font-semibold ${
                isToday
                  ? "bg-[#06b6d4] text-white shadow-2xs"
                  : isBoundary
                  ? "bg-[#1e293b] text-white"
                  : inRange
                  ? "bg-cyan-50 text-cyan-700"
                  : cell.inMonth
                  ? "text-slate-700"
                  : "text-slate-300"
              }`}
            >
              {cell.day}
            </span>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#06b6d4]" />
          Hari ini
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-cyan-100 border border-cyan-300" />
          Periode jalur aktif
        </span>
      </div>
    </div>
  );
}
