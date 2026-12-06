import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { adminService } from '../../services/adminService';
import { useToastStore } from '../../store/toastStore';
import { formatDateTimeID } from '../../utils/format';

export function AdminInventoryPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const { data } = useQuery({
    queryKey: ['admin-inventory'],
    queryFn: () => adminService.getInventory(),
  });

  const [variantId, setVariantId] = useState('');
  const [movementType, setMovementType] = useState<'in' | 'out' | 'adjustment'>('in');
  const [qty, setQty] = useState(5);
  const [note, setNote] = useState('Restok gudang');

  async function handleAdjust(e: React.FormEvent) {
    e.preventDefault();
    const targetId = variantId || data?.variants?.[0]?.id;
    if (!targetId) return;
    const signedDelta = movementType === 'out' ? -Math.abs(qty) : qty;
    await adminService.adjustStock({ variant_id: targetId, movement_type: movementType, quantity_change: signedDelta, note });
    queryClient.invalidateQueries({ queryKey: ['admin-inventory'] });
    queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['catalog'] });
    pushToast({ type: 'success', title: 'Mutasi stok dicatat' });
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdjust} className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end text-xs">
        <div className="sm:col-span-2">
          <label className="block font-semibold text-slate-700 mb-1">Pilih SKU / Varian</label>
          <select
            value={variantId || data?.variants?.[0]?.id || ''}
            onChange={(e) => setVariantId(e.target.value)}
            className="w-full px-3 py-2 rounded border border-slate-300 bg-white"
          >
            {(data?.variants ?? []).map((v) => (
              <option key={v.id} value={v.id}>
                {v.sku} — {v.product_name} ({v.name}) [Stok: {v.stock}]
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Jenis Mutasi</label>
          <select
            value={movementType}
            onChange={(e) => setMovementType(e.target.value as 'in' | 'out' | 'adjustment')}
            className="w-full px-3 py-2 rounded border border-slate-300 bg-white"
          >
            <option value="in">Stok Masuk (+)</option>
            <option value="out">Stok Keluar (-)</option>
            <option value="adjustment">Penyesuaian</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Jumlah</label>
          <input
            type="number"
            required
            value={qty}
            onChange={(e) => setQty(Number(e.target.value))}
            className="w-full px-3 py-2 rounded border border-slate-300 font-mono-nums"
          />
        </div>
        <button type="submit" className="py-2 px-4 rounded bg-slate-900 text-white font-medium">
          Catat Mutasi
        </button>
        <div className="sm:col-span-5">
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan mutasi stok..."
            className="w-full px-3 py-2 rounded border border-slate-300"
          />
        </div>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 text-sm font-semibold text-slate-900">
            Status Stok Per Varian
          </div>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="py-2.5 px-4">SKU &amp; Produk</th>
                <th className="py-2.5 px-4 text-right">Stok</th>
                <th className="py-2.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.variants ?? []).map((v) => (
                <tr key={v.id}>
                  <td className="py-2.5 px-4">
                    <p className="font-medium text-slate-900">{v.product_name}</p>
                    <p className="font-mono text-slate-500">{v.sku} · {v.name}</p>
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono-nums font-semibold">{v.stock}</td>
                  <td className="py-2.5 px-4">
                    <span className={v.stock <= v.min_stock_alert ? 'text-amber-700 font-semibold' : 'text-emerald-700'}>
                      {v.stock <= v.min_stock_alert ? 'Stok Menipis' : 'Aman'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 text-sm font-semibold text-slate-900">
            Riwayat Mutasi Stok
          </div>
          <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
            {(data?.movements ?? []).map((m) => (
              <div key={m.id} className="p-3.5 flex items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-medium text-slate-900">
                    {m.product_name} ({m.sku})
                  </p>
                  <p className="text-slate-500">{m.note} · {formatDateTimeID(m.created_at)}</p>
                </div>
                <div className="text-right font-mono-nums shrink-0">
                  <p className={m.quantity_change >= 0 ? 'text-emerald-700 font-bold' : 'text-red-700 font-bold'}>
                    {m.quantity_change >= 0 ? `+${m.quantity_change}` : m.quantity_change}
                  </p>
                  <p className="text-slate-400">
                    {m.stock_before} → {m.stock_after}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
