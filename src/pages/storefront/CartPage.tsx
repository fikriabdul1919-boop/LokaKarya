import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SafeImage } from '../../components/SafeImage';
import { cartService } from '../../services/cartService';
import { useAuthStore } from '../../store/authStore';
import { useToastStore } from '../../store/toastStore';
import { formatRupiah } from '../../utils/format';

export function CartPage() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['cart', user?.id],
    queryFn: () => cartService.getCart(),
    enabled: Boolean(user),
  });

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-semibold text-zinc-900">Keranjang Belanja</h1>
        <p className="text-sm text-zinc-600 mt-2">Masuk ke akun Anda untuk mengelola item keranjang yang tersimpan.</p>
        <Link to="/login" className="inline-block mt-5 px-5 py-2.5 rounded-lg bg-emerald-900 text-white text-sm font-medium">
          Masuk ke Akun
        </Link>
      </div>
    );
  }

  const selectedItems = items.filter((i) => i.is_selected);
  const subtotal = selectedItems.reduce((sum, i) => sum + i.variant.price * i.quantity, 0);
  const totalWeight = selectedItems.reduce((sum, i) => sum + i.product.weight_grams * i.quantity, 0);

  async function updateItem(id: string, patch: { quantity?: number; is_selected?: boolean }) {
    try {
      await cartService.updateItem(id, patch);
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    } catch (e) {
      pushToast({ type: 'error', title: 'Gagal', message: (e as Error).message });
    }
  }

  async function removeItem(id: string) {
    await cartService.removeItem(id);
    queryClient.invalidateQueries({ queryKey: ['cart'] });
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="font-display text-3xl font-semibold text-zinc-900 mb-8">Keranjang Belanja</h1>

      {isLoading ? (
        <div className="h-48 bg-zinc-200/60 rounded-lg animate-pulse" />
      ) : items.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-lg py-16 text-center">
          <p className="text-base font-medium text-zinc-900">Keranjang Anda masih kosong</p>
          <Link to="/katalog" className="inline-block mt-4 px-5 py-2.5 rounded-lg bg-emerald-900 text-white text-sm font-medium">
            Mulai Belanja
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 bg-white border border-zinc-200 rounded-lg divide-y divide-zinc-100">
            {items.map((item) => (
              <div key={item.id} className="p-4 sm:p-5 flex items-center gap-4">
                <input
                  type="checkbox"
                  checked={item.is_selected}
                  onChange={(e) => updateItem(item.id, { is_selected: e.target.checked })}
                  aria-label={`Pilih ${item.product.name}`}
                  className="w-4 h-4 accent-emerald-900 shrink-0"
                />
                <SafeImage
                  src={item.image_url}
                  alt={item.product.name}
                  className="w-20 h-20 rounded-md object-cover bg-[#F2EFE9] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <Link to={`/produk/${item.product.slug}`} className="text-sm font-semibold text-zinc-900 hover:underline">
                    {item.product.name}
                  </Link>
                  <p className="text-xs text-zinc-500 mt-0.5">{item.variant.name} · SKU {item.variant.sku}</p>
                  <p className="font-mono-nums text-sm font-semibold text-zinc-900 mt-1">
                    {formatRupiah(item.variant.price)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center border border-zinc-300 rounded-lg">
                    <button
                      type="button"
                      onClick={() => updateItem(item.id, { quantity: Math.max(1, item.quantity - 1) })}
                      className="p-1.5 text-zinc-600 hover:bg-zinc-100"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3 text-xs font-mono-nums">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateItem(item.id, { quantity: Math.min(item.variant.stock, item.quantity + 1) })}
                      className="p-1.5 text-zinc-600 hover:bg-zinc-100"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label="Hapus produk"
                    className="p-2 text-zinc-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4 bg-white border border-zinc-200 rounded-lg p-6 space-y-4">
            <h2 className="text-base font-semibold text-zinc-900">Ringkasan Belanja</h2>
            <div className="space-y-2 text-sm border-t border-zinc-100 pt-3">
              <div className="flex justify-between text-zinc-600">
                <span>Item dipilih</span>
                <span className="font-mono-nums">{selectedItems.reduce((s, i) => s + i.quantity, 0)} barang</span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>Estimasi berat</span>
                <span className="font-mono-nums">{(totalWeight / 1000).toFixed(2)} kg</span>
              </div>
              <div className="flex justify-between font-semibold text-zinc-900 pt-2 border-t border-zinc-100">
                <span>Subtotal</span>
                <span className="font-mono-nums text-base">{formatRupiah(subtotal)}</span>
              </div>
            </div>
            <Link
              to={selectedItems.length > 0 ? '/checkout' : '#'}
              className={`block text-center w-full py-3 rounded-lg text-sm font-medium ${
                selectedItems.length > 0
                  ? 'bg-emerald-900 text-white hover:bg-emerald-950'
                  : 'bg-zinc-200 text-zinc-500 pointer-events-none'
              }`}
            >
              Lanjut ke Checkout ({selectedItems.length})
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
