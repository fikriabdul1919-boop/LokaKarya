import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FileDown, RotateCcw, Star, Truck } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { SafeImage } from '../../components/SafeImage';
import { OrderStatusText, PaymentStatusText } from '../../components/StatusText';
import { orderService } from '../../services/orderService';
import { reviewService } from '../../services/reviewService';
import { useToastStore } from '../../store/toastStore';
import { PAYMENT_METHOD_LABELS } from '../../types';
import { downloadOrderInvoicePDF, formatDateTimeID, formatRupiah } from '../../utils/format';

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', id],
    queryFn: () => orderService.getOrderById(id!),
    enabled: Boolean(id),
  });

  const [cancelOpen, setCancelOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [returnReason, setReturnReason] = useState('Produk rusak saat pengiriman');
  const [returnDesc, setReturnDesc] = useState('');
  const [reviewTarget, setReviewTarget] = useState<{ productId: string; productName: string } | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  if (isLoading) {
    return <div className="max-w-4xl mx-auto px-4 py-12 h-72 bg-zinc-200/50 rounded-lg animate-pulse my-8" />;
  }

  if (!order) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <p className="font-semibold text-zinc-900">Pesanan tidak ditemukan</p>
        <Link to="/pesanan" className="inline-block mt-4 text-sm text-emerald-900 underline">
          Kembali ke Pesanan
        </Link>
      </div>
    );
  }

  async function handleCancel() {
    await orderService.cancelOrder(order!.id, 'Dibatalkan oleh pembeli');
    setCancelOpen(false);
    queryClient.invalidateQueries({ queryKey: ['order', id] });
    queryClient.invalidateQueries({ queryKey: ['orders'] });
    pushToast({ type: 'info', title: 'Pesanan dibatalkan' });
  }

  async function handleConfirmReceived() {
    await orderService.confirmReceived(order!.id);
    queryClient.invalidateQueries({ queryKey: ['order', id] });
    queryClient.invalidateQueries({ queryKey: ['orders'] });
    pushToast({ type: 'success', title: 'Pesanan diselesaikan', message: 'Sekarang Anda dapat menulis ulasan produk.' });
  }

  async function handleSubmitReturn(e: React.FormEvent) {
    e.preventDefault();
    await orderService.requestReturn({ order_id: order!.id, reason: returnReason, description: returnDesc });
    setReturnOpen(false);
    pushToast({ type: 'success', title: 'Pengajuan retur dikirim', message: 'Tim kami akan meninjau dalam 1×24 jam.' });
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewTarget) return;
    await reviewService.createReview({
      product_id: reviewTarget.productId,
      order_id: order!.id,
      rating,
      comment,
    });
    setReviewTarget(null);
    setComment('');
    pushToast({ type: 'success', title: 'Ulasan berhasil dikirim' });
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to="/pesanan" className="text-xs text-emerald-900 hover:underline">
            ← Kembali ke Riwayat Pesanan
          </Link>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-900 mt-1 font-mono">
            {order.order_number}
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">Dibuat pada {formatDateTimeID(order.created_at)}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => downloadOrderInvoicePDF(order)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-zinc-300 bg-white text-xs font-medium text-zinc-800 hover:bg-zinc-50"
          >
            <FileDown className="w-4 h-4" />
            <span>Unduh Invoice PDF</span>
          </button>

          {order.status === 'pending_payment' && (
            <Link
              to={`/pembayaran/${order.id}`}
              className="px-4 py-2 rounded-lg bg-emerald-900 text-white text-xs font-medium hover:bg-emerald-950"
            >
              Bayar Sekarang
            </Link>
          )}

          {['pending_payment', 'waiting_verification'].includes(order.status) && (
            <button
              type="button"
              onClick={() => setCancelOpen(true)}
              className="px-3.5 py-2 rounded-lg border border-red-200 text-red-700 text-xs font-medium hover:bg-red-50"
            >
              Batalkan
            </button>
          )}

          {['shipped', 'delivered'].includes(order.status) && (
            <button
              type="button"
              onClick={handleConfirmReceived}
              className="px-4 py-2 rounded-lg bg-emerald-900 text-white text-xs font-medium hover:bg-emerald-950"
            >
              Konfirmasi Diterima
            </button>
          )}

          {['delivered', 'completed'].includes(order.status) && (
            <button
              type="button"
              onClick={() => setReturnOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-zinc-300 text-xs font-medium text-zinc-800 hover:bg-zinc-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Ajukan Retur</span>
            </button>
          )}
        </div>
      </div>

      {/* Status & Tracking */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-zinc-200 rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">Status Pesanan</span>
            <OrderStatusText status={order.status} />
          </div>
          {order.payment && (
            <div className="flex items-center justify-between pt-2 border-t border-zinc-100">
              <span className="text-xs text-zinc-600">{PAYMENT_METHOD_LABELS[order.payment.payment_method]}</span>
              <PaymentStatusText status={order.payment.status} />
            </div>
          )}
          <div className="pt-2 border-t border-zinc-100 text-xs text-zinc-600 space-y-1">
            <p className="font-semibold text-zinc-900">Alamat Pengiriman</p>
            <p>
              {order.shipping_address.recipient_name} ({order.shipping_address.phone})
            </p>
            <p>
              {order.shipping_address.full_address}, {order.shipping_address.district}, {order.shipping_address.city_name},{' '}
              {order.shipping_address.province_name} {order.shipping_address.postal_code}
            </p>
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500 flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5" />
              <span>Pelacakan Pengiriman</span>
            </span>
            <span className="text-xs font-mono font-semibold text-zinc-900">
              {order.shipment?.tracking_number || 'Menunggu Resi'}
            </span>
          </div>
          <p className="text-xs text-zinc-600">
            Kurir: {order.shipment?.courier_name} {order.shipment?.service_name} ({order.shipment?.estimated_days})
          </p>
          <div className="space-y-2 pt-2 border-t border-zinc-100 max-h-40 overflow-y-auto">
            {order.shipment?.tracking_history?.length ? (
              order.shipment.tracking_history.map((step, idx) => (
                <div key={idx} className="text-xs">
                  <p className="font-medium text-zinc-900">{step.description}</p>
                  <p className="text-zinc-500">
                    {step.location} · {formatDateTimeID(step.timestamp)}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-xs text-zinc-500">Belum ada riwayat pelacakan kurir.</p>
            )}
          </div>
        </div>
      </div>

      {/* Items */}
      <div className="bg-white border border-zinc-200 rounded-lg p-5 space-y-4">
        <h2 className="text-sm font-semibold text-zinc-900">Rincian Produk</h2>
        <div className="divide-y divide-zinc-100">
          {order.items.map((item) => (
            <div key={item.id} className="py-3 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <SafeImage src={item.image_url} alt={item.product_name} className="w-14 h-14 rounded object-cover shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-900 truncate">{item.product_name}</p>
                  <p className="text-xs text-zinc-500">
                    {item.variant_name} · {item.quantity} × {formatRupiah(item.unit_price)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono-nums text-sm font-semibold text-zinc-900">{formatRupiah(item.subtotal)}</span>
                {order.status === 'completed' && item.product_id && (
                  <button
                    type="button"
                    onClick={() => setReviewTarget({ productId: item.product_id!, productName: item.product_name })}
                    className="px-2.5 py-1 rounded border border-zinc-300 text-xs font-medium hover:bg-zinc-50"
                  >
                    Ulas
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="pt-4 border-t border-zinc-200 max-w-xs ml-auto space-y-1.5 text-sm">
          <div className="flex justify-between text-zinc-600">
            <span>Subtotal</span>
            <span className="font-mono-nums">{formatRupiah(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-zinc-600">
            <span>Ongkos Kirim</span>
            <span className="font-mono-nums">{formatRupiah(order.shipping_cost)}</span>
          </div>
          {order.discount_amount > 0 && (
            <div className="flex justify-between text-emerald-800">
              <span>Diskon</span>
              <span className="font-mono-nums">-{formatRupiah(order.discount_amount)}</span>
            </div>
          )}
          <div className="flex justify-between text-zinc-600">
            <span>PPN</span>
            <span className="font-mono-nums">{formatRupiah(order.tax_amount)}</span>
          </div>
          <div className="flex justify-between font-bold text-zinc-900 pt-2 border-t border-zinc-200">
            <span>Total</span>
            <span className="font-mono-nums">{formatRupiah(order.total_amount)}</span>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        title="Batalkan Pesanan?"
        description={`Pesanan ${order.order_number} akan dibatalkan dan tidak dapat dilanjutkan kembali.`}
        confirmLabel="Ya, Batalkan"
        onConfirm={handleCancel}
        onCancel={() => setCancelOpen(false)}
      />

      {returnOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <form onSubmit={handleSubmitReturn} className="bg-white rounded-lg max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-semibold text-zinc-900">Ajukan Pengembalian (Retur)</h3>
            <select
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm bg-white"
            >
              <option>Produk rusak saat pengiriman</option>
              <option>Produk tidak sesuai pesanan</option>
              <option>Ukuran atau varian tidak cocok</option>
            </select>
            <textarea
              required
              rows={3}
              value={returnDesc}
              onChange={(e) => setReturnDesc(e.target.value)}
              placeholder="Jelaskan kondisi produk yang ingin diretur..."
              className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setReturnOpen(false)} className="px-4 py-2 text-sm border rounded-lg">
                Batal
              </button>
              <button type="submit" className="px-4 py-2 text-sm bg-emerald-900 text-white rounded-lg">
                Kirim Pengajuan
              </button>
            </div>
          </form>
        </div>
      )}

      {reviewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <form onSubmit={handleSubmitReview} className="bg-white rounded-lg max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-semibold text-zinc-900">Ulas {reviewTarget.productName}</h3>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button key={star} type="button" onClick={() => setRating(star)}>
                  <Star className={`w-6 h-6 ${star <= rating ? 'fill-amber-500 text-amber-500' : 'text-zinc-300'}`} />
                </button>
              ))}
            </div>
            <textarea
              required
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Ceritakan pengalaman Anda menggunakan produk ini..."
              className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setReviewTarget(null)} className="px-4 py-2 text-sm border rounded-lg">
                Batal
              </button>
              <button type="submit" className="px-4 py-2 text-sm bg-emerald-900 text-white rounded-lg">
                Kirim Ulasan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
