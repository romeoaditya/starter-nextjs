export type PaymentMethod = "manual" | "qris" | "midtrans";
export type PaymentConfirmStatus = "lunas" | "gagal";

export interface PaymentRecord {
  id: number;
  pendaftaran_id: number;
  kode_invoice: string;
  jumlah_bayar: number;
  metode_pembayaran: string;
  bukti_bayar_path: string | null;
  status_bayar: string;
  waktu_bayar: Date | null;
  created_at: Date;
}

export interface PaymentProvider {
  readonly method: PaymentMethod;
  createPayment(pendaftaranId: number, jumlah: number): Promise<PaymentRecord>;
  confirmPayment(
    pembayaranId: number,
    status: PaymentConfirmStatus
  ): Promise<PaymentRecord>;
}
