import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, FileDown, Printer, Search, X } from 'lucide-react';
import { useState } from 'react';
import { SafeImage } from '../../components/SafeImage';
import { TableSkeleton } from '../../components/Skeletons';
import { OrderStatusText, PaymentStatusText } from '../../components/StatusText';
import { adminService } from '../../services/adminService';
import { useToastStore } from '../../store/toastStore';
import type { OrderDetailed, OrderStatus } from '../../types';
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS } from '../../types';
import { downloadOrderInvoicePDF, formatDateTimeID, formatRupiah } from '../../utils/format';

export function AdminOrdersPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: () => adminService.listOrders(),
  });

  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<OrderDetailed | null>(null);
  const [trackingInput, setTrackingInput] = useState('');
  const [nextStatus, setNextStatus] = useState<OrderStatus>('processing');
  const [internalNotes, setInternalNotes] = useState('');

  function openDetail(o: OrderDetailed) {
    setSelected(o);
    setTrackingInput(o.shipment?.tracking_number ?? '');
    setNextStatus(o.status);
    setInternalNotes(o.internal_notes ?? '');
  }

  async function handleUpdate(verifyPayment = false) {
    if (!selected) return;
    const updated = await adminService.updateOrder(selected.id, {
      status: verifyPayment ? 'processing' : nextStatus,
      tracking_number: trackingInput,
      internal_notes: internalNotes,
      verify_payment: verifyPayment,
    });
    setSelected(updated);
    queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
    queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    pushToast({ type: 'success', title: verifyPayment ? 'Pembayaran diverifikasi' : 'Pesanan diperbarui' });
  }

  const filtered = orders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        o.order_number.toLowerCase().includes(q) ||
        (o.customer?.full_name ?? o.shipping_address.recipient_name).toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor pesanan atau nama..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
          className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
        >
          <option value="all">Semua Status</option>
          {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
            <option key={st} value={st}>
              {ORDER_STATUS_LABELS[st]}
            </option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-3 px-4 font-semibold">No. Pesanan</th>
                  <th className="py-3 px-4 font-semibold">Tanggal</th>
                  <th className="py-3 px-4 font-semibold">Pelanggan</th>
                  <th className="py-3 px-4 font-semibold">Pembayaran</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Total</th>
                  <th className="py-3 px-4 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono font-semibold text-slate-900">{o.order_number}</td>
                    <td className="py-2.5 px-4 text-slate-500">{formatDateTimeID(o.created_at)}</td>
                    <td className="py-2.5 px-4 text-slate-800">{o.customer?.full_name ?? o.shipping_address.recipient_name}</td>
                    <td className="py-2.5 px-4">
                      {o.payment ? <PaymentStatusText status={o.payment.status} /> : '-'}
                    </td>
                    <td className="py-2.5 px-4">
                      <OrderStatusText status={o.status} />
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-nums font-semibold text-slate-900">
                      {formatRupiah(o.total_amount)}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openDetail(o)}
                        className="text-emerald-700 font-medium hover:underline"
                      >
                        Detail
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <p className="font-mono text-sm font-bold text-slate-900">{selected.order_number}</p>
                <p className="text-xs text-slate-500">{formatDateTimeID(selected.created_at)}</p>
              </div>
              <div className="flex items-center gap-2 no-print">
                <button
                  type="button"
                  onClick={() => downloadOrderInvoicePDF(selected)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 border rounded text-xs font-medium"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>Invoice PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 border rounded text-xs font-medium"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak Label</span>
                </button>
                <button type="button" onClick={() => setSelected(null)} className="p-1 text-slate-500">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Shipping Label Preview */}
            <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 text-xs space-y-1">
              <p className="font-semibold text-slate-900">
                Penerima: {selected.shipping_address.recipient_name} ({selected.shipping_address.phone})
              </p>
              <p className="text-slate-700">
                {selected.shipping_address.full_address}, {selected.shipping_address.district},{' '}
                {selected.shipping_address.city_name}, {selected.shipping_address.province_name}{' '}
                {selected.shipping_address.postal_code}
              </p>
              <p className="font-mono text-slate-600 pt-1">
                Kurir: {selected.shipment?.courier_name} {selected.shipment?.service_name}
              </p>
            </div>

            {/* Payment Verification */}
            {selected.payment && (
              <div className="p-4 rounded-lg border border-slate-200 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">
                    Pembayaran: {PAYMENT_METHOD_LABELS[selected.payment.payment_method]}
                  </span>
                  <PaymentStatusText status={selected.payment.status} />
                </div>
                {selected.payment.proof_url && (
                  <div className="flex items-center gap-3">
                    <SafeImage src={selected.payment.proof_url} alt="Bukti transfer" className="w-20 h-20 rounded object-cover border" />
                    <div>
                      <p>Bank: {selected.payment.bank_name}</p>
                      <p>Pengirim: {selected.payment.account_name}</p>
                      {selected.payment.status !== 'paid' && (
                        <button
                          type="button"
                          onClick={() => handleUpdate(true)}
                          className="mt-2 inline-flex items-center gap-1 px-3 py-1.5 rounded bg-emerald-700 text-white font-medium"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Verifikasi Pembayaran Lunas</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Status & Resi Form */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs no-print">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Ubah Status Pesanan</label>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
                    <option key={st} value={st}>
                      {ORDER_STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nomor Resi Pengiriman</label>
                <input
                  value={trackingInput}
                  onChange={(e) => setTrackingInput(e.target.value)}
                  placeholder="Contoh: JNE00881928371"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Catatan Internal Admin</label>
                <textarea
                  rows={2}
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 no-print">
              <button type="button" onClick={() => setSelected(null)} className="px-4 py-2 border rounded-lg text-xs">
                Tutup
              </button>
              <button
                type="button"
                onClick={() => handleUpdate(false)}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium"
              >
                Simpan Perubahan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
