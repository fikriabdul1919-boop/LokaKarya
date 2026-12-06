import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { adminService } from '../../services/adminService';
import { useToastStore } from '../../store/toastStore';
import { formatDateID, formatRupiah } from '../../utils/format';

export function AdminPromosPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const { data } = useQuery({
    queryKey: ['admin-promos'],
    queryFn: () => adminService.listPromos(),
  });

  const [vForm, setVForm] = useState({
    code: '',
    name: '',
    discount_type: 'percentage' as 'percentage' | 'fixed',
    discount_value: 10,
    min_purchase: 250000,
    max_discount: 100000,
    quota: 50,
  });

  const [bForm, setBForm] = useState({
    title: '',
    subtitle: '',
    image_url: '/src/assets/images/hero_lokakarya_living_1796536167175.jpg',
    cta_label: 'Jelajahi Koleksi',
    cta_link: '/katalog',
  });

  async function addVoucher(e: React.FormEvent) {
    e.preventDefault();
    await adminService.createVoucher({ ...vForm, is_active: true });
    setVForm({ ...vForm, code: '', name: '' });
    queryClient.invalidateQueries({ queryKey: ['admin-promos'] });
    queryClient.invalidateQueries({ queryKey: ['catalog'] });
    pushToast({ type: 'success', title: 'Voucher dibuat' });
  }

  async function addBanner(e: React.FormEvent) {
    e.preventDefault();
    await adminService.createBanner({ ...bForm, position: 'hero', sort_order: 1, is_active: true });
    setBForm({ ...bForm, title: '', subtitle: '' });
    queryClient.invalidateQueries({ queryKey: ['admin-promos'] });
    queryClient.invalidateQueries({ queryKey: ['catalog'] });
    pushToast({ type: 'success', title: 'Banner ditambahkan' });
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Vouchers */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">Manajemen Voucher Diskon</h2>
        <form onSubmit={addVoucher} className="grid grid-cols-2 gap-2.5 text-xs">
          <input
            required
            placeholder="Kode (mis. AKHIRTAHUN)"
            value={vForm.code}
            onChange={(e) => setVForm({ ...vForm, code: e.target.value.toUpperCase() })}
            className="px-3 py-2 rounded border border-slate-300 font-mono uppercase"
          />
          <input
            required
            placeholder="Nama Promo"
            value={vForm.name}
            onChange={(e) => setVForm({ ...vForm, name: e.target.value })}
            className="px-3 py-2 rounded border border-slate-300"
          />
          <select
            value={vForm.discount_type}
            onChange={(e) => setVForm({ ...vForm, discount_type: e.target.value as 'percentage' | 'fixed' })}
            className="px-3 py-2 rounded border border-slate-300 bg-white"
          >
            <option value="percentage">Persentase (%)</option>
            <option value="fixed">Nominal Tetap (Rp)</option>
          </select>
          <input
            type="number"
            required
            placeholder="Nilai Diskon"
            value={vForm.discount_value}
            onChange={(e) => setVForm({ ...vForm, discount_value: Number(e.target.value) })}
            className="px-3 py-2 rounded border border-slate-300 font-mono-nums"
          />
          <input
            type="number"
            placeholder="Min. Belanja"
            value={vForm.min_purchase}
            onChange={(e) => setVForm({ ...vForm, min_purchase: Number(e.target.value) })}
            className="px-3 py-2 rounded border border-slate-300 font-mono-nums"
          />
          <input
            type="number"
            placeholder="Kuota"
            value={vForm.quota}
            onChange={(e) => setVForm({ ...vForm, quota: Number(e.target.value) })}
            className="px-3 py-2 rounded border border-slate-300 font-mono-nums"
          />
          <button type="submit" className="col-span-2 py-2 rounded bg-slate-900 text-white font-medium">
            Buat Voucher
          </button>
        </form>

        <div className="divide-y divide-slate-100">
          {(data?.vouchers ?? []).map((v) => (
            <div key={v.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-mono font-bold text-slate-900">
                  {v.code} · {v.name}
                </p>
                <p className="text-slate-500">
                  {v.discount_type === 'percentage' ? `${v.discount_value}%` : formatRupiah(v.discount_value)} · Min{' '}
                  {formatRupiah(v.min_purchase)} · Terpakai {v.used_count}/{v.quota} · s.d. {formatDateID(v.ends_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await adminService.deleteVoucher(v.id);
                  queryClient.invalidateQueries({ queryKey: ['admin-promos'] });
                }}
                className="p-1.5 text-slate-400 hover:text-red-600"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Banners */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">Banner Etalase</h2>
        <form onSubmit={addBanner} className="space-y-2.5 text-xs">
          <input
            required
            placeholder="Judul Banner"
            value={bForm.title}
            onChange={(e) => setBForm({ ...bForm, title: e.target.value })}
            className="w-full px-3 py-2 rounded border border-slate-300"
          />
          <input
            placeholder="Subjudul"
            value={bForm.subtitle}
            onChange={(e) => setBForm({ ...bForm, subtitle: e.target.value })}
            className="w-full px-3 py-2 rounded border border-slate-300"
          />
          <input
            required
            placeholder="URL Gambar Banner"
            value={bForm.image_url}
            onChange={(e) => setBForm({ ...bForm, image_url: e.target.value })}
            className="w-full px-3 py-2 rounded border border-slate-300 font-mono"
          />
          <button type="submit" className="w-full py-2 rounded bg-slate-900 text-white font-medium">
            Tambah Banner
          </button>
        </form>

        <div className="divide-y divide-slate-100">
          {(data?.banners ?? []).map((b) => (
            <div key={b.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-semibold text-slate-900">{b.title}</p>
                <p className="text-slate-500 line-clamp-1">{b.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await adminService.deleteBanner(b.id);
                  queryClient.invalidateQueries({ queryKey: ['admin-promos'] });
                }}
                className="p-1.5 text-slate-400 hover:text-red-600"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
