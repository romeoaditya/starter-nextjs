"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function PrintButton({ label = "Cetak Kartu Peserta" }: { label?: string }) {
  return (
    <Button
      type="button"
      variant="primary"
      onClick={() => window.print()}
      className="gap-2 print:hidden"
    >
      <Printer className="h-4 w-4" aria-hidden="true" />
      {label}
    </Button>
  );
}
