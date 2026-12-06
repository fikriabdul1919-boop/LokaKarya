import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LogOut, MapPin, Package, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { addressService } from '../../services/addressService';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { useToastStore } from '../../store/toastStore';
import { INDONESIAN_CITIES } from '../../utils/shippingData';

export function AccountPage() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);

  const [fullName, setFullName] = useState(user?.full_name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [saving, setSaving] = useState(false);

  const { data: addresses = [] } = useQuery({
    queryKey: ['addresses', user?.id],
    queryFn: () => addressService.list(),
    enabled: Boolean(user),
  });

  const [addrForm, setAddrForm] = useState({
    label: 'Rumah',
    recipient_name: user?.full_name ?? '',
    phone: user?.phone ?? '',
    city_id: '153',
    district: '',
    postal_code: '',
    full_address: '',
  });

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-semibold text-zinc-900">Akun Saya</h1>
        <p className="text-sm text-zinc-600 mt-2">Silakan masuk untuk mengelola profil dan alamat pengiriman Anda.</p>
        <Link to="/login" className="inline-block mt-4 px-5 py-2.5 rounded-lg bg-emerald-900 text-white text-sm">
          Masuk
        </Link>
      </div>
    );
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await authService.updateProfile({ full_name: fullName, phone });
      pushToast({ type: 'success', title: 'Profil diperbarui' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Gagal memperbarui profil', message: (err as Error).message });
    } finally {
      setSaving(false);
    }
  }

  async function handleAddAddress(e: React.FormEvent) {
    e.preventDefault();
    const city = INDONESIAN_CITIES.find((c) => c.city_id === addrForm.city_id) ?? INDONESIAN_CITIES[0];
    await addressService.create({
      label: addrForm.label,
      recipient_name: addrForm.recipient_name,
      phone: addrForm.phone,
      province_id: city.province_id,
      province_name: city.province_name,
      city_id: city.city_id,
      city_name: city.city_name,
      district: addrForm.district,
      postal_code: addrForm.postal_code,
      full_address: addrForm.full_address,
      is_default: addresses.length === 0,
    });
    setAddrForm({ ...addrForm, district: '', postal_code: '', full_address: '' });
    queryClient.invalidateQueries({ queryKey: ['addresses'] });
    pushToast({ type: 'success', title: 'Alamat baru ditambahkan' });
  }

  async function handleLogout() {
    await authService.logout();
    navigate('/');
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-zinc-900">Profil &amp; Alamat</h1>
          <p className="text-sm text-zinc-600 mt-1">{user.email}</p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/pesanan"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-zinc-300 bg-white text-sm font-medium text-zinc-800 hover:bg-zinc-50"
          >
            <Package className="w-4 h-4" />
            <span>Pesanan Saya</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-red-200 text-sm font-medium text-red-700 hover:bg-red-50"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form onSubmit={handleSaveProfile} className="lg:col-span-5 bg-white border border-zinc-200 rounded-lg p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900">Data Diri</h2>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">Nama Lengkap</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-zinc-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">Telepon / WhatsApp</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-zinc-300 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-lg bg-emerald-900 text-white text-sm font-medium hover:bg-emerald-950"
          >
            {saving ? 'Menyimpan...' : 'Simpan Profil'}
          </button>
        </form>

        <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-lg p-6 space-y-5">
          <div className="flex items-center gap-2 font-semibold text-zinc-900">
            <MapPin className="w-4 h-4 text-emerald-900" />
            <h2>Buku Alamat ({addresses.length})</h2>
          </div>

          <div className="space-y-3">
            {addresses.map((addr) => (
              <div key={addr.id} className="p-4 rounded-lg border border-zinc-200 flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-zinc-900">
                    {addr.label} {addr.is_default ? '· Alamat Utama' : ''}
                  </p>
                  <p className="text-sm font-medium text-zinc-800 mt-0.5">
                    {addr.recipient_name} ({addr.phone})
                  </p>
                  <p className="text-xs text-zinc-600 mt-1">
                    {addr.full_address}, {addr.district}, {addr.city_name}, {addr.province_name} {addr.postal_code}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!addr.is_default && (
                    <button
                      type="button"
                      onClick={async () => {
                        await addressService.setDefault(addr.id);
                        queryClient.invalidateQueries({ queryKey: ['addresses'] });
                      }}
                      className="text-xs text-emerald-900 hover:underline"
                    >
                      Jadikan Utama
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      await addressService.remove(addr.id);
                      queryClient.invalidateQueries({ queryKey: ['addresses'] });
                    }}
                    className="p-1.5 text-zinc-400 hover:text-red-600"
                    aria-label="Hapus alamat"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddAddress} className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-zinc-100">
            <p className="sm:col-span-2 text-xs font-semibold text-zinc-800">Tambah Alamat Baru</p>
            <input
              required
              placeholder="Label (Rumah / Kantor)"
              value={addrForm.label}
              onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
              className="px-3 py-2 rounded-lg border border-zinc-300 text-sm"
            />
            <input
              required
              placeholder="Nama Penerima"
              value={addrForm.recipient_name}
              onChange={(e) => setAddrForm({ ...addrForm, recipient_name: e.target.value })}
              className="px-3 py-2 rounded-lg border border-zinc-300 text-sm"
            />
            <input
              required
              placeholder="Nomor HP"
              value={addrForm.phone}
              onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
              className="px-3 py-2 rounded-lg border border-zinc-300 text-sm"
            />
            <select
              value={addrForm.city_id}
              onChange={(e) => setAddrForm({ ...addrForm, city_id: e.target.value })}
              className="px-3 py-2 rounded-lg border border-zinc-300 text-sm bg-white"
            >
              {INDONESIAN_CITIES.map((c) => (
                <option key={c.city_id} value={c.city_id}>
                  {c.city_name}, {c.province_name}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Kecamatan"
              value={addrForm.district}
              onChange={(e) => setAddrForm({ ...addrForm, district: e.target.value })}
              className="px-3 py-2 rounded-lg border border-zinc-300 text-sm"
            />
            <input
              required
              placeholder="Kode Pos"
              value={addrForm.postal_code}
              onChange={(e) => setAddrForm({ ...addrForm, postal_code: e.target.value })}
              className="px-3 py-2 rounded-lg border border-zinc-300 text-sm"
            />
            <textarea
              required
              rows={2}
              placeholder="Alamat Lengkap"
              value={addrForm.full_address}
              onChange={(e) => setAddrForm({ ...addrForm, full_address: e.target.value })}
              className="sm:col-span-2 px-3 py-2 rounded-lg border border-zinc-300 text-sm"
            />
            <button type="submit" className="sm:col-span-2 py-2.5 rounded-lg bg-zinc-900 text-white text-sm font-medium">
              Tambah Alamat
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
