import { prisma } from "@/lib/prisma";
import { syncPendaftaranAfterApprovalOrPayment } from "@/lib/pendaftaran-status";
import type {
  PaymentConfirmStatus,
  PaymentProvider,
  PaymentRecord,
} from "@/lib/payment/types";

async function generateKodeInvoice(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `INV-${year}-`;

  const latest = await prisma.pembayaran.findFirst({
    where: {
      kode_invoice: { startsWith: prefix },
    },
    orderBy: { id: "desc" },
    select: { kode_invoice: true },
  });

  let nextSeq = 1;
  if (latest) {
    const tail = latest.kode_invoice.slice(prefix.length);
    const parsed = Number.parseInt(tail, 10);
    if (!Number.isNaN(parsed)) {
      nextSeq = parsed + 1;
    }
  }

  return `${prefix}${String(nextSeq).padStart(6, "0")}`;
}

export class ManualPaymentProvider implements PaymentProvider {
  readonly method: "manual" | "qris";

  constructor(method: "manual" | "qris" = "manual") {
    this.method = method;
  }

  async createPayment(
    pendaftaranId: number,
    jumlah: number
  ): Promise<PaymentRecord> {
    for (let attempt = 0; attempt < 3; attempt++) {
      const kodeInvoice = await generateKodeInvoice();
      try {
        return await prisma.pembayaran.create({
          data: {
            pendaftaran_id: pendaftaranId,
            kode_invoice: kodeInvoice,
            jumlah_bayar: jumlah,
            metode_pembayaran: this.method,
            status_bayar: "pending",
          },
        });
      } catch (err: unknown) {
        const isUniqueErr =
          typeof err === "object" &&
          err !== null &&
          "code" in err &&
          (err as { code?: string }).code === "P2002";
        if (!isUniqueErr || attempt === 2) {
          throw err;
        }
      }
    }

    throw new Error("Gagal membuat kode invoice unik.");
  }

  async confirmPayment(
    pembayaranId: number,
    status: PaymentConfirmStatus
  ): Promise<PaymentRecord> {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.pembayaran.update({
        where: { id: pembayaranId },
        data: {
          status_bayar: status,
          waktu_bayar: status === "lunas" ? new Date() : null,
        },
      });

      if (status === "lunas") {
        await syncPendaftaranAfterApprovalOrPayment(tx, updated.pendaftaran_id);
      }

      return updated;
    });
  }
}
