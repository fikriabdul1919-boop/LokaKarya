import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Copy, QrCode, Upload } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { OrderStatusText } from '../../components/StatusText';
import { useCatalog } from '../../hooks/useCatalog';
import { orderService } from '../../services/orderService';
import { useToastStore } from '../../store/toastStore';
import { PAYMENT_METHOD_LABELS } from '../../types';
import { formatRupiah } from '../../utils/format';

export function PaymentPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const { data: catalog } = useCatalog();

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => orderService.getOrderById(orderId!),
    enabled: Boolean(orderId),
  });

  const [bankName, setBankName] = useState('BCA');
  const [accountName, setAccountName] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);

  if (isLoading) {
    return <div className="max-w-2xl mx-auto px-4 py-16 h-64 bg-zinc-200/50 rounded-lg animate-pulse my-10" />;
  }

  if (!order) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <p className="text-base font-semibold">Pesanan tidak ditemukan</p>
        <Link to="/pesanan" className="inline-block mt-4 text-sm text-emerald-900 underline">
          Daftar Pesanan
        </Link>
      </div>
    );
  }

  const payment = order.payment;
  const isManual = payment?.payment_method === 'manual_transfer';

  async function handleGatewayPay() {
    setProcessing(true);
    try {
      await orderService.paySandboxGateway(order!.id);
      queryClient.invalidateQueries({ queryKey: ['order', orderId] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      pushToast({ type: 'success', title: 'Pembayaran berhasil dikonfirmasi' });
      navigate(`/pesanan/${order!.id}`);
    } catch (e) {
      pushToast({ type: 'error', title: 'Gagal memproses pembayaran', message: (e as Error).message });
    } finally {
      setProcessing(false);
    }
  }

  async function handleUploadProof(e: React.FormEvent) {
    e.preventDefault();
    if (!proofFile) {
      pushToast({ type: 'error', title: 'Pilih file bukti transfer terlebih dahulu' });
      return;
    }
    setProcessing(true);
    try {
      await orderService.uploadPaymentProof(order!.id, proofFile, bankName, accountName);
      queryClient.invalidateQueries({ queryKey: ['order', orderId] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      pushToast({ type: 'success', title: 'Bukti transfer diunggah', message: 'Tim admin akan memverifikasi pembayaran Anda.' });
      navigate(`/pesanan/${order!.id}`);
    } catch (err) {
      pushToast({ type: 'error', title: 'Gagal mengunggah bukti', message: (err as Error).message });
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white border border-zinc-200 rounded-lg p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-zinc-100">
          <div>
            <p className="text-xs text-zinc-500 font-mono">{order.order_number}</p>
            <h1 className="font-display text-2xl font-semibold text-zinc-900 mt-0.5">Selesaikan Pembayaran</h1>
          </div>
          <OrderStatusText status={order.status} />
        </div>

        <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-600">Total yang harus dibayar</p>
            <p className="font-mono-nums text-2xl font-bold text-zinc-900 mt-0.5">{formatRupiah(order.total_amount)}</p>
          </div>
          <span className="text-xs font-medium text-zinc-700">
            {payment ? PAYMENT_METHOD_LABELS[payment.payment_method] : '-'}
          </span>
        </div>

        {payment?.status === 'paid' ? (
          <div className="p-5 rounded-lg bg-emerald-50 border border-emerald-200 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-700 mx-auto" />
            <p className="font-semibold text-emerald-950">Pembayaran Sudah Lunas</p>
            <Link
              to={`/pesanan/${order.id}`}
              className="inline-block mt-2 px-5 py-2 rounded-lg bg-emerald-900 text-white text-sm font-medium"
            >
              Lihat Detail Pesanan
            </Link>
          </div>
        ) : isManual ? (
          <div className="space-y-5">
            <div className="space-y-2">
              <p className="text-sm font-semibold text-zinc-900">Rekening Tujuan Transfer</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(catalog?.settings?.bank_accounts ?? []).map((acc) => (
                  <div key={acc.account_number} className="p-3.5 rounded-lg border border-zinc-200 bg-zinc-50">
                    <p className="text-xs font-semibold text-zinc-900">{acc.bank}</p>
                    <p className="font-mono-nums text-base font-bold text-zinc-900 mt-1">{acc.account_number}</p>
                    <p className="text-xs text-zinc-600">a.n. {acc.account_name}</p>
                  </div>
                ))}
              </div>
            </div>

            <form onSubmit={handleUploadProof} className="space-y-4 pt-4 border-t border-zinc-100">
              <p className="text-sm font-semibold text-zinc-900">Unggah Bukti Transfer</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="Bank Pengirim (mis. BCA)"
                  className="px-3 py-2 rounded-lg border border-zinc-300 text-sm"
                />
                <input
                  required
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="Nama Pemilik Rekening"
                  className="px-3 py-2 rounded-lg border border-zinc-300 text-sm"
                />
              </div>
              <label className="flex flex-col items-center justify-center border border-dashed border-zinc-300 rounded-lg p-6 cursor-pointer hover:bg-zinc-50">
                <Upload className="w-5 h-5 text-zinc-500 mb-1.5" />
                <span className="text-xs text-zinc-700 font-medium">
                  {proofFile ? proofFile.name : 'Pilih foto / tangkapan layar bukti transfer (JPG/PNG)'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setProofFile(e.target.files?.[0] ?? null)}
                />
              </label>
              <button
                type="submit"
                disabled={processing}
                className="w-full py-3 rounded-lg bg-emerald-900 text-white text-sm font-medium hover:bg-emerald-950 disabled:opacity-50"
              >
                {processing ? 'Mengunggah...' : 'Kirim Bukti Pembayaran'}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-5">
            {payment?.va_number && (
              <div className="p-4 rounded-lg border border-zinc-200 flex items-center justify-between">
                <div>
                  <p className="text-xs text-zinc-500">Nomor Virtual Account</p>
                  <p className="font-mono-nums text-lg font-bold text-zinc-900 mt-0.5">{payment.va_number}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(payment.va_number!);
                    pushToast({ type: 'success', title: 'Nomor VA disalin' });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-300 text-xs font-medium"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin</span>
                </button>
              </div>
            )}

            {payment?.qris_payload && (
              <div className="p-5 rounded-lg border border-zinc-200 text-center space-y-2">
                <QrCode className="w-24 h-24 mx-auto text-zinc-900 stroke-[1.25]" />
                <p className="text-xs text-zinc-600">Pindai kode QRIS dengan aplikasi bank atau e-wallet Anda</p>
                <p className="text-[11px] font-mono text-zinc-400 break-all">{payment.qris_payload}</p>
              </div>
            )}

            <button
              type="button"
              disabled={processing}
              onClick={handleGatewayPay}
              className="w-full py-3 rounded-lg bg-emerald-900 text-white text-sm font-medium hover:bg-emerald-950 disabled:opacity-50"
            >
              {processing ? 'Memverifikasi Pembayaran...' : 'Konfirmasi Pembayaran Gateway (Sandbox)'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
