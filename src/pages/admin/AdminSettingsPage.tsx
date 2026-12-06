import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { useToastStore } from '../../store/toastStore';

export function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const { data: settings } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => adminService.getSettings(),
  });

  const [storeName, setStoreName] = useState('LokaKarya');
  const [tagline, setTagline] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [taxRate, setTaxRate] = useState(11);
  const [couriers, setCouriers] = useState<string[]>(['jne', 'jnt', 'sicepat', 'anteraja']);

  useEffect(() => {
    if (settings) {
      setStoreName(settings.store_name);
      setTagline(settings.tagline);
      setEmail(settings.email);
      setPhone(settings.phone);
      setAddress(settings.address);
      setTaxRate(settings.tax_rate);
      setCouriers(settings.enabled_couriers ?? []);
    }
  }, [settings]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    await adminService.updateSettings({
      store_name: storeName,
      tagline,
      email,
      phone,
      address,
      tax_rate: Number(taxRate),
      enabled_couriers: couriers,
    });
    queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
    queryClient.invalidateQueries({ queryKey: ['catalog'] });
    pushToast({ type: 'success', title: 'Pengaturan toko disimpan' });
  }

  return (
    <form onSubmit={handleSave} className="max-w-2xl bg-white border border-slate-200 rounded-lg p-6 space-y-4 text-sm">
      <h2 className="text-base font-semibold text-slate-900">Profil &amp; Konfigurasi Toko</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Toko</label>
          <input value={storeName} onChange={(e) => setStoreName(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">PPN (%)</label>
          <input type="number" step="0.5" value={taxRate} onChange={(e) => setTaxRate(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono-nums" />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Tagline</label>
          <input value={tagline} onChange={(e) => setTagline(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Email Resmi</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Telepon</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Alamat Gudang / Studio</label>
          <textarea rows={2} value={address} onChange={(e) => setAddress(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold text-slate-700 mb-2">Kurir Aktif</p>
        <div className="flex flex-wrap gap-4 text-xs">
          {['jne', 'jnt', 'sicepat', 'anteraja'].map((c) => (
            <label key={c} className="inline-flex items-center gap-1.5 uppercase">
              <input
                type="checkbox"
                checked={couriers.includes(c)}
                onChange={(e) =>
                  setCouriers(e.target.checked ? [...couriers, c] : couriers.filter((x) => x !== c))
                }
              />
              <span>{c}</span>
            </label>
          ))}
        </div>
      </div>

      <button type="submit" className="px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800">
        Simpan Pengaturan
      </button>
    </form>
  );
}
