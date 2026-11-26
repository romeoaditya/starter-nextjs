"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { Loader2, LogOut } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface LogoutButtonProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  variant?: "primary" | "red";
}

export function LogoutButton({
  className = "",
  size = "sm",
  variant = "primary",
}: LogoutButtonProps) {
  const [isLoading, setIsLoading] = useState(false);

  async function handleLogout() {
    setIsLoading(true);
    await signOut({ callbackUrl: "/login" });
  }

  if (variant === "red") {
    return (
      <button
        type="button"
        disabled={isLoading}
        onClick={handleLogout}
        className={`inline-flex w-full items-center justify-start gap-2.5 rounded-xl border border-rose-200/80 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-600 transition hover:border-rose-300 hover:bg-rose-100 hover:text-rose-700 active:bg-rose-200/60 disabled:opacity-60 cursor-pointer ${className}`}
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <LogOut className="h-4 w-4" aria-hidden="true" />
        )}
        Keluar
      </button>
    );
  }

  return (
    <Button
      type="button"
      size={size}
      loading={isLoading}
      onClick={handleLogout}
      className={className}
    >
      <LogOut className="h-4 w-4" aria-hidden="true" />
      Keluar
    </Button>
  );
}
