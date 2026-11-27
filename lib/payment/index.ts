import { ManualPaymentProvider } from "@/lib/payment/manual-provider";
import type { PaymentMethod, PaymentProvider } from "@/lib/payment/types";

export type {
  PaymentConfirmStatus,
  PaymentMethod,
  PaymentProvider,
  PaymentRecord,
} from "@/lib/payment/types";
export { ManualPaymentProvider } from "@/lib/payment/manual-provider";

export function getPaymentProvider(
  method: PaymentMethod = "manual"
): PaymentProvider {
  if (method === "manual" || method === "qris") {
    return new ManualPaymentProvider(method);
  }
  throw new Error(`Provider pembayaran "${method}" belum diaktifkan.`);
}
