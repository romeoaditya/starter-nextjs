"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  Award,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  CreditCard,
  Database,
  FileCheck2,
  FileUp,
  LayoutDashboard,
  Lock,
  Menu,
  Route,
  Search,
  Settings,
  Sparkles,
  UserCircle2,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { LogoutButton } from "@/components/auth/LogoutButton";

export type NavIconKey =
  | "dashboard"
  | "biodata"
  | "jalur"
  | "berkas"
  | "pembayaran"
  | "status"
  | "pendaftaran"
  | "master"
  | "verifikasi"
  | "nilai"
  | "pengaturan";

const ICON_MAP = {
  dashboard: LayoutDashboard,
  biodata: UserRound,
  jalur: Route,
  berkas: FileUp,
  pembayaran: CreditCard,
  status: ClipboardCheck,
  pendaftaran: Users,
  master: Database,
  verifikasi: FileCheck2,
  nilai: Award,
  pengaturan: Settings,
};

export interface DashboardNavItem {
  href: string;
  label: string;
  icon: NavIconKey;
  badge?: number | string;
  exact?: boolean;
  disabled?: boolean;
  lockedReason?: string;
}

export interface DashboardPageHeader {
  title: string;
  subtitle?: string;
}

interface DashboardShellProps {
  children: ReactNode;
  brandTitle: string;
  brandSubtitle: string;
  userName: string;
  userEmail: string;
  navItems: DashboardNavItem[];
  pageHeaders?: Record<string, DashboardPageHeader>;
  profileHref?: string;
  profileLabel?: string;
  searchConfig?: {
    actionPath: string;
    placeholder: string;
  };
  sidebarCardTitle?: string;
  sidebarCardDesc?: string;
  sidebarCardHref?: string;
  sidebarCardCta?: string;
}

export function DashboardShell({
  children,
  brandTitle,
  brandSubtitle,
  userName,
  userEmail,
  navItems,
  pageHeaders,
  profileHref = "/daftar/profil",
  profileLabel = "Profil Saya",
  searchConfig,
  sidebarCardTitle = "Butuh Panduan?",
  sidebarCardDesc = "Pantau berkas dan hasil seleksi langsung dari panel status.",
  sidebarCardHref = "/daftar/status",
  sidebarCardCta = "Cek Status",
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const activePageHeader =
    pageHeaders?.[pathname] ??
    (pathname.startsWith("/admin/pendaftaran/")
      ? {
          title: "Detail Pendaftaran",
          subtitle:
            "Periksa biodata, validasi berkas, konfirmasi pembayaran, dan input nilai seleksi.",
        }
      : undefined);

  function handleSearchSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!searchConfig) return;
    const trimmed = searchTerm.trim();
    const url = trimmed
      ? `${searchConfig.actionPath}?q=${encodeURIComponent(trimmed)}`
      : searchConfig.actionPath;
    router.push(url);
  }
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        profileRef.current &&
        !profileRef.current.contains(e.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setProfileMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const initials = (userName || userEmail || "SP")
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  function renderNavLinks(isCompact: boolean, onNavigate?: () => void) {
    return navItems.map((item) => {
      const isActive = item.exact
        ? pathname === item.href
        : pathname.startsWith(item.href);
      const Icon = ICON_MAP[item.icon];

      if (item.disabled) {
        return (
          <div
            key={item.href}
            aria-disabled="true"
            title={item.lockedReason || "Selesaikan langkah sebelumnya terlebih dahulu"}
            className={`group relative flex cursor-not-allowed items-center rounded-2xl py-3 text-sm font-semibold text-slate-500/70 ${
              isCompact ? "justify-center px-0" : "justify-between gap-3 px-4"
            }`}
          >
            <span className={`flex items-center ${isCompact ? "" : "gap-3"}`}>
              <Icon
                className="h-[18px] w-[18px] shrink-0 text-slate-500/70"
                aria-hidden="true"
              />
              {!isCompact && <span>{item.label}</span>}
            </span>

            {!isCompact && (
              <Lock
                className="h-3.5 w-3.5 shrink-0 text-slate-500/70"
                aria-hidden="true"
              />
            )}

            {isCompact && (
              <span
                role="tooltip"
                className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-xl border border-slate-700 bg-[#0f172a] px-3 py-1.5 text-xs font-semibold text-slate-300 opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100"
              >
                {item.label} (Terkunci:{" "}
                {item.lockedReason || "Lengkapi tahap sebelumnya"})
              </span>
            )}
          </div>
        );
      }

      return (
        <Link
          key={item.href}
          href={item.href}
          onClick={onNavigate}
          aria-label={item.label}
          className={`group relative flex items-center rounded-2xl py-3 text-sm font-semibold transition ${
            isCompact ? "justify-center px-0" : "justify-between gap-3 px-4"
          } ${
            isActive
              ? "bg-gradient-to-r from-[#22d3ee] to-[#06b6d4] text-[#0f172a] shadow-xs"
              : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
          }`}
        >
          <span className={`flex items-center ${isCompact ? "" : "gap-3"}`}>
            <Icon
              className={`h-[18px] w-[18px] shrink-0 ${
                isActive
                  ? "text-[#0f172a]"
                  : "text-slate-400 group-hover:text-cyan-300"
              }`}
              aria-hidden="true"
            />
            {!isCompact && <span>{item.label}</span>}
          </span>

          {!isCompact && item.badge !== undefined && (
            <span
              className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
                isActive
                  ? "bg-[#0f172a]/15 text-[#0f172a]"
                  : "bg-cyan-500/20 text-cyan-300"
              }`}
            >
              {item.badge}
            </span>
          )}

          {isCompact && item.badge !== undefined && (
            <span className="absolute right-1.5 top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-cyan-400 px-1 text-[10px] font-bold text-[#0f172a]">
              {item.badge}
            </span>
          )}

          {/* Tooltip when collapsed */}
          {isCompact && (
            <span
              role="tooltip"
              className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-xl border border-slate-700 bg-[#0f172a] px-3 py-1.5 text-xs font-semibold text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100"
            >
              {item.label}
              {item.badge !== undefined ? ` (${item.badge})` : ""}
            </span>
          )}
        </Link>
      );
    });
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#1e293b] print:min-h-0 print:bg-white">
      {/* Fixed Desktop Dark Rounded Sidebar */}
      <aside
        className={`fixed bottom-4 left-4 top-4 z-30 hidden flex-col justify-between rounded-3xl bg-[#1e293b] text-white shadow-lg transition-all duration-200 lg:flex print:hidden ${
          collapsed ? "w-[82px] p-3.5" : "w-[248px] p-5"
        }`}
      >
        {/* Floating Edge Toggle Button (straddling sidebar & dashboard) */}
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
          className="group absolute -right-3.5 top-7 z-40 flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-md transition hover:scale-105 hover:border-cyan-400 hover:text-cyan-600 cursor-pointer"
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          )}
          <span
            role="tooltip"
            className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-xl border border-slate-700 bg-[#0f172a] px-3 py-1.5 text-xs font-semibold text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100"
          >
            {collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          </span>
        </button>

        <div>
          {/* Brand */}
          <div
            className={`mb-7 flex items-center ${
              collapsed ? "justify-center" : "px-1"
            }`}
          >
            <Link
              href={navItems[0]?.href ?? "/"}
              className={`flex items-center ${collapsed ? "justify-center" : "gap-3 min-w-0"}`}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 shadow-xs">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo-oxford.svg"
                  alt="Logo"
                  className="h-full w-auto object-contain"
                />
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <span className="block truncate text-base font-extrabold tracking-tight text-white">
                    {brandTitle}
                  </span>
                  <span className="block truncate text-[11px] font-medium text-slate-400">
                    {brandSubtitle}
                  </span>
                </div>
              )}
            </Link>
          </div>

          {/* Menu */}
          <nav className="space-y-1.5" aria-label="Navigasi Utama">
            {renderNavLinks(collapsed)}
          </nav>
        </div>

        {/* Bottom Accent Card */}
        <div className="mt-6">
          {collapsed ? (
            <Link
              href={sidebarCardHref}
              aria-label={sidebarCardCta}
              className="group relative mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#22d3ee] to-[#0891b2] text-[#0f172a] shadow-xs transition hover:brightness-105"
            >
              <Sparkles className="h-5 w-5" aria-hidden="true" />
              <span
                role="tooltip"
                className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-xl border border-slate-700 bg-[#0f172a] px-3 py-1.5 text-xs font-semibold text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100"
              >
                {sidebarCardTitle} &mdash; {sidebarCardCta}
              </span>
            </Link>
          ) : (
            <div className="rounded-2xl bg-gradient-to-br from-[#22d3ee] via-[#06b6d4] to-[#0891b2] p-4 text-[#0f172a]">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/85 text-[#0e7490]">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </span>
                <p className="text-xs font-extrabold tracking-tight">
                  {sidebarCardTitle}
                </p>
              </div>
              <p className="mt-2 text-[11px] font-medium leading-relaxed text-slate-900/85">
                {sidebarCardDesc}
              </p>
              <Link
                href={sidebarCardHref}
                className="mt-3 inline-flex w-full items-center justify-center rounded-xl bg-[#1e293b] px-3 py-2 text-xs font-bold text-white transition hover:bg-slate-900"
              >
                {sidebarCardCta}
              </Link>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-[270px] flex-col justify-between bg-[#1e293b] p-5 text-white shadow-2xl">
            <div>
              <div className="mb-6 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white p-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/logo-oxford.svg"
                      alt="Logo"
                      className="h-full w-auto object-contain"
                    />
                  </div>
                  <div>
                    <span className="block text-sm font-extrabold text-white">
                      {brandTitle}
                    </span>
                    <span className="block text-[11px] text-slate-400">
                      {brandSubtitle}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Tutup menu"
                  className="rounded-xl p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="space-y-1.5" aria-label="Menu Mobile">
                {renderNavLinks(false, () => setMobileOpen(false))}
              </nav>
            </div>
          </aside>
        </div>
      )}

      {/* Right Workspace Content (offset by fixed sidebar on desktop) */}
      <div
        className={`flex min-h-screen flex-col p-4 transition-all duration-200 sm:p-5 lg:py-5 lg:pr-6 print:min-h-0 print:p-0 ${
          collapsed ? "lg:pl-[116px]" : "lg:pl-[284px]"
        }`}
      >
        {/* Top Bar */}
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-2xs hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              {activePageHeader ? (
                <>
                  <h1 className="text-xl font-extrabold tracking-tight text-[#1e293b] sm:text-2xl">
                    {activePageHeader.title}
                  </h1>
                  {activePageHeader.subtitle && (
                    <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                      {activePageHeader.subtitle}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <p className="text-xl font-extrabold tracking-tight text-[#1e293b] sm:text-2xl">
                    Selamat datang, {userName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {userEmail} &bull; Tahun Akademik 2026/2027
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {searchConfig && (
              <form
                onSubmit={handleSearchSubmit}
                className="hidden h-11 items-center gap-2.5 rounded-full border border-slate-200 bg-white px-4 shadow-2xs transition focus-within:border-cyan-400 md:flex"
              >
                <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={searchConfig.placeholder}
                  className="w-48 bg-transparent text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none lg:w-64"
                />
              </form>
            )}

            {/* Profile Dropdown */}
            <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileMenuOpen((prev) => !prev)}
              aria-expanded={profileMenuOpen}
              aria-haspopup="menu"
              aria-label={`Menu profil ${userName}`}
              title={userName}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white p-1 shadow-2xs transition hover:border-cyan-300 cursor-pointer"
            >
              <span className="flex h-full w-full items-center justify-center rounded-full bg-[#1e293b] text-xs font-bold text-white">
                {initials}
              </span>
            </button>

            {profileMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 z-40 mt-2 w-60 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg"
              >
                <div className="border-b border-slate-100 px-3 py-2.5">
                  <p className="truncate text-sm font-bold text-[#1e293b]">
                    {userName}
                  </p>
                  <p className="truncate text-xs text-slate-500">{userEmail}</p>
                </div>

                <div className="py-1.5">
                  <Link
                    href={profileHref}
                    role="menuitem"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-[#1e293b]"
                  >
                    <UserCircle2 className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    {profileLabel}
                  </Link>
                </div>

                <div className="border-t border-slate-100 pt-2">
                  <LogoutButton variant="red" />
                </div>
              </div>
            )}
          </div>
          </div>
        </header>

        {/* Main Route Content */}
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
