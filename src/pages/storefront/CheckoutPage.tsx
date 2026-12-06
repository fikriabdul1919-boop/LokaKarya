import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MapPin, Plus, Tag, Truck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCatalog } from '../../hooks/useCatalog';
import { addressService } from '../../services/addressService';
import { cartService } from '../../services/cartService';
import { orderService } from '../../services/orderService';
import { shippingService } from '../../services/shippingService';
import { useAuthStore } from '../../store/authStore';
import { useToastStore } from '../../store/toastStore';
import type { PaymentMethod, ShippingRate } from '../../types';
import { PAYMENT_METHOD_LABELS } from '../../types';
import { formatRupiah } from '../../utils/format';
import { INDONESIAN_CITIES } from '../../utils/shippingData';

export function CheckoutPage() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const { data: catalog } = useCatalog();

  const { data: cartItems = [] } = useQuery({
    queryKey: ['cart', user?.id],
    queryFn: () => cartService.getCart(),
    enabled: Boolean(user),
  });

  const { data: addresses = [] } = useQuery({
    queryKey: ['addresses', user?.id],
    queryFn: () => addressService.list(),
    enabled: Boolean(user),
  });

  const selectedItems = cartItems.filter((i) => i.is_selected);
  const subtotal = selectedItems.reduce((s, i) => s + i.variant.price * i.quantity, 0);
  const totalWeight = selectedItems.reduce((s, i) => s + i.product.weight_grams * i.quantity, 0);

  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [newAddr, setNewAddr] = useState({
    label: 'Rumah',
    recipient_name: user?.full_name || '',
    phone: user?.phone || '',
    city_id: '153',
    district: '',
    postal_code: '',
    full_address: '',
  });

  const [shippingRates, setShippingRates] = useState<ShippingRate[]>([]);
  const [selectedRate, setSelectedRate] = useState<ShippingRate | null>(null);
  const [voucherInput, setVoucherInput] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState<{ code: string; discount: number } | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('midtrans_va');
  const [customerNotes, setCustomerNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (addresses.length > 0 && !selectedAddressId) {
      const def = addresses.find((a) => a.is_default) ?? addresses[0];
      setSelectedAddressId(def.id);
    }
  }, [addresses, selectedAddressId]);

  const activeAddress = addresses.find((a) => a.id === selectedAddressId);

  useEffect(() => {
    const cityId = activeAddress?.city_id ?? newAddr.city_id;
    if (!cityId || selectedItems.length === 0) return;
    shippingService.calculateRates(cityId, Math.max(500, totalWeight)).then((rates) => {
      setShippingRates(rates);
      if (rates.length > 0) setSelectedRate(rates[0]);
    });
  }, [activeAddress?.city_id, newAddr.city_id, totalWeight, selectedItems.length]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-semibold text-zinc-900">Checkout</h1>
        <p className="text-sm text-zinc-600 mt-2">Silakan masuk ke akun terlebih dahulu untuk melanjutkan checkout.</p>
        <Link to="/login" className="inline-block mt-4 px-5 py-2.5 rounded-lg bg-emerald-900 text-white text-sm">
          Masuk
        </Link>
      </div>
    );
  }

  if (selectedItems.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-semibold text-zinc-900">Belum ada produk dipilih</h1>
        <p className="text-sm text-zinc-600 mt-2">Pilih produk di keranjang Anda sebelum melanjutkan ke checkout.</p>
        <Link to="/keranjang" className="inline-block mt-4 px-5 py-2.5 rounded-lg bg-emerald-900 text-white text-sm">
          Kembali ke Keranjang
        </Link>
      </div>
    );
  }

  async function handleSaveAddress(e: React.FormEvent) {
    e.preventDefault();
    const city = INDONESIAN_CITIES.find((c) => c.city_id === newAddr.city_id) ?? INDONESIAN_CITIES[0];
    try {
      const created = await addressService.create({
        label: newAddr.label,
        recipient_name: newAddr.recipient_name,
        phone: newAddr.phone,
        province_id: city.province_id,
        province_name: city.province_name,
        city_id: city.city_id,
        city_name: city.city_name,
        district: newAddr.district,
        postal_code: newAddr.postal_code,
        full_address: newAddr.full_address,
        is_default: addresses.length === 0,
      });
      await queryClient.invalidateQueries({ queryKey: ['addresses'] });
      setSelectedAddressId(created.id);
      setShowNewAddress(false);
      pushToast({ type: 'success', title: 'Alamat disimpan' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Gagal menyimpan alamat', message: (err as Error).message });
    }
  }

  async function handleApplyVoucher() {
    if (!voucherInput.trim()) return;
    try {
      const res = await shippingService.validateVoucher(voucherInput, subtotal);
      setAppliedVoucher({ code: res.voucher.code, discount: res.discount_amount });
      pushToast({ type: 'success', title: `Voucher ${res.voucher.code} diterapkan`, message: `Hemat ${formatRupiah(res.discount_amount)}` });
    } catch (e) {
      pushToast({ type: 'error', title: 'Voucher tidak valid', message: (e as Error).message });
    }
  }

  const taxRate = catalog?.settings?.tax_rate ?? 11;
  const discount = appliedVoucher?.discount ?? 0;
  const taxable = Math.max(0, subtotal - discount);
  const taxAmount = Math.round((taxable * taxRate) / 100);
  const shippingCost = selectedRate?.cost ?? 0;
  const grandTotal = taxable + taxAmount + shippingCost;

  async function handlePlaceOrder() {
    if (!activeAddress) {
      pushToast({ type: 'error', title: 'Alamat wajib dipilih', message: 'Tambahkan atau pilih alamat pengiriman.' });
      return;
    }
    if (!selectedRate) {
      pushToast({ type: 'error', title: 'Pilih kurir pengiriman' });
      return;
    }
    setSubmitting(true);
    try {
      const order = await orderService.createOrder({
        items: selectedItems.map((i) => ({ variant_id: i.variant_id, quantity: i.quantity })),
        shipping_address: {
          label: activeAddress.label,
          recipient_name: activeAddress.recipient_name,
          phone: activeAddress.phone,
          province_name: activeAddress.province_name,
          city_name: activeAddress.city_name,
          district: activeAddress.district,
          postal_code: activeAddress.postal_code,
          full_address: activeAddress.full_address,
        },
        courier: selectedRate,
        voucher_code: appliedVoucher?.code ?? null,
        payment_method: paymentMethod,
        customer_notes: customerNotes,
      });
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      navigate(`/pembayaran/${order.id}`);
    } catch (e) {
      pushToast({ type: 'error', title: 'Checkout gagal', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="font-display text-3xl font-semibold text-zinc-900 mb-8">Checkout Pesanan</h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* 1. Alamat Pengiriman */}
          <section className="bg-white border border-zinc-200 rounded-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-zinc-900">
                <MapPin className="w-4 h-4 text-emerald-900" />
                <h2>1. Alamat Pengiriman</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowNewAddress((s) => !s)}
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-900 hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Alamat Baru</span>
              </button>
            </div>

            {addresses.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {addresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => setSelectedAddressId(addr.id)}
                    className={`text-left p-4 rounded-lg border transition-colors ${
                      selectedAddressId === addr.id
                        ? 'border-emerald-900 bg-emerald-50/40'
                        : 'border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    <p className="text-xs font-semibold text-zinc-900">
                      {addr.label} {addr.is_default ? '· Utama' : ''}
                    </p>
                    <p className="text-sm font-medium text-zinc-800 mt-1">{addr.recipient_name}</p>
                    <p className="text-xs text-zinc-600 mt-0.5">{addr.phone}</p>
                    <p className="text-xs text-zinc-600 mt-1 line-clamp-2">
                      {addr.full_address}, {addr.district}, {addr.city_name}, {addr.province_name} {addr.postal_code}
                    </p>
                  </button>
                ))}
              </div>
            )}

            {(showNewAddress || addresses.length === 0) && (
              <form onSubmit={handleSaveAddress} className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-zinc-100">
                <input
                  required
                  placeholder="Label (Rumah / Kantor)"
                  value={newAddr.label}
                  onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-zinc-300 text-sm"
                />
                <input
                  required
                  placeholder="Nama Penerima"
                  value={newAddr.recipient_name}
                  onChange={(e) => setNewAddr({ ...newAddr, recipient_name: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-zinc-300 text-sm"
                />
                <input
                  required
                  placeholder="Nomor HP / WhatsApp"
                  value={newAddr.phone}
                  onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-zinc-300 text-sm"
                />
                <select
                  value={newAddr.city_id}
                  onChange={(e) => setNewAddr({ ...newAddr, city_id: e.target.value })}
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
                  value={newAddr.district}
                  onChange={(e) => setNewAddr({ ...newAddr, district: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-zinc-300 text-sm"
                />
                <input
                  required
                  placeholder="Kode Pos"
                  value={newAddr.postal_code}
                  onChange={(e) => setNewAddr({ ...newAddr, postal_code: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-zinc-300 text-sm"
                />
                <textarea
                  required
                  placeholder="Alamat lengkap (nama jalan, nomor rumah, patokan)"
                  value={newAddr.full_address}
                  onChange={(e) => setNewAddr({ ...newAddr, full_address: e.target.value })}
                  className="sm:col-span-2 px-3 py-2 rounded-lg border border-zinc-300 text-sm"
                  rows={2}
                />
                <button
                  type="submit"
                  className="sm:col-span-2 py-2 rounded-lg bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800"
                >
                  Simpan Alamat Pengiriman
                </button>
              </form>
            )}
          </section>

          {/* 2. Kurir & Ongkos Kirim */}
          <section className="bg-white border border-zinc-200 rounded-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-zinc-900">
                <Truck className="w-4 h-4 text-emerald-900" />
                <h2>2. Pilih Kurir Pengiriman</h2>
              </div>
              <span className="text-xs text-zinc-500 font-mono-nums">Berat total: {(totalWeight / 1000).toFixed(2)} kg</span>
            </div>

            <div className="space-y-2.5">
              {shippingRates.map((rate) => {
                const isSelected = selectedRate?.code === rate.code && selectedRate?.service === rate.service;
                return (
                  <button
                    key={`${rate.code}-${rate.service}`}
                    type="button"
                    onClick={() => setSelectedRate(rate)}
                    className={`w-full flex items-center justify-between p-3.5 rounded-lg border text-left transition-colors ${
                      isSelected ? 'border-emerald-900 bg-emerald-50/40' : 'border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-zinc-900">
                        {rate.name} — {rate.service}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {rate.description} · Estimasi {rate.etd}
                      </p>
                    </div>
                    <span className="font-mono-nums text-sm font-semibold text-zinc-900">
                      {formatRupiah(rate.cost)}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Metode Pembayaran */}
          <section className="bg-white border border-zinc-200 rounded-lg p-6 space-y-4">
            <h2 className="font-semibold text-zinc-900">3. Metode Pembayaran</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  className={`p-3.5 rounded-lg border text-left text-sm transition-colors ${
                    paymentMethod === method
                      ? 'border-emerald-900 bg-emerald-50/40 font-semibold text-zinc-900'
                      : 'border-zinc-200 text-zinc-700 hover:border-zinc-400'
                  }`}
                >
                  {PAYMENT_METHOD_LABELS[method]}
                </button>
              ))}
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Catatan Pesanan (Opsional)</label>
              <input
                type="text"
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                placeholder="Misal: titip ke satpam atau sertakan kartu ucapan"
                className="w-full px-3.5 py-2 rounded-lg border border-zinc-300 text-sm"
              />
            </div>
          </section>
        </div>

        {/* Summary Right */}
        <aside className="lg:col-span-4 bg-white border border-zinc-200 rounded-lg p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="text-base font-semibold text-zinc-900">Ringkasan Pembayaran</h2>

          <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1 divide-y divide-zinc-100">
            {selectedItems.map((i) => (
              <div key={i.id} className="pt-2.5 first:pt-0 flex justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-medium text-zinc-900 truncate">{i.product.name}</p>
                  <p className="text-zinc-500">
                    {i.variant.name} × {i.quantity}
                  </p>
                </div>
                <span className="font-mono-nums font-medium text-zinc-900 shrink-0">
                  {formatRupiah(i.variant.price * i.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-zinc-200 space-y-2">
            <label className="text-xs font-semibold text-zinc-700 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5" />
              <span>Kode Voucher</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={voucherInput}
                onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                placeholder="LOKA10 / HEMAT50K"
                className="flex-1 px-3 py-2 rounded-lg border border-zinc-300 text-xs font-mono uppercase"
              />
              <button
                type="button"
                onClick={handleApplyVoucher}
                className="px-3.5 py-2 rounded-lg bg-zinc-900 text-white text-xs font-medium"
              >
                Pakai
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-zinc-200 space-y-2 text-sm">
            <div className="flex justify-between text-zinc-600">
              <span>Subtotal Produk</span>
              <span className="font-mono-nums">{formatRupiah(subtotal)}</span>
            </div>
            <div className="flex justify-between text-zinc-600">
              <span>Ongkos Kirim</span>
              <span className="font-mono-nums">{formatRupiah(shippingCost)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-800">
                <span>Diskon ({appliedVoucher?.code})</span>
                <span className="font-mono-nums">-{formatRupiah(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-zinc-600">
              <span>PPN ({taxRate}%)</span>
              <span className="font-mono-nums">{formatRupiah(taxAmount)}</span>
            </div>
            <div className="flex justify-between font-bold text-zinc-900 pt-2 border-t border-zinc-200 text-base">
              <span>Total Tagihan</span>
              <span className="font-mono-nums">{formatRupiah(grandTotal)}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handlePlaceOrder}
            className="w-full py-3 rounded-lg bg-emerald-900 text-white text-sm font-medium hover:bg-emerald-950 disabled:opacity-50"
          >
            {submitting ? 'Membuat Pesanan...' : 'Buat Pesanan & Bayar'}
          </button>
        </aside>
      </div>
    </div>
  );
}
