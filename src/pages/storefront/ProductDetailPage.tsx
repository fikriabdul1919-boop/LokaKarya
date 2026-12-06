import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Heart, Minus, Plus, ShoppingBag, Star, ZoomIn } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ProductCard } from '../../components/ProductCard';
import { SafeImage } from '../../components/SafeImage';
import { cartService } from '../../services/cartService';
import { productService } from '../../services/productService';
import { wishlistService } from '../../services/wishlistService';
import { useAuthStore } from '../../store/authStore';
import { useToastStore } from '../../store/toastStore';
import { useUiStore } from '../../store/uiStore';
import { formatDateID, formatRupiah } from '../../utils/format';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const user = useAuthStore((s) => s.user);
  const pushToast = useToastStore((s) => s.push);
  const setCartDrawerOpen = useUiStore((s) => s.setCartDrawerOpen);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['product', slug],
    queryFn: () => productService.getProductBySlug(slug!),
    enabled: Boolean(slug),
  });

  const { data: wishlistData } = useQuery({
    queryKey: ['wishlist', user?.id],
    queryFn: () => wishlistService.getWishlist(),
    enabled: Boolean(user),
  });

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [zoomed, setZoomed] = useState(false);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (data?.product?.variants?.length) {
      setSelectedVariantId(data.product.variants[0].id);
      setQuantity(1);
      setSelectedImageIdx(0);
    }
  }, [data?.product?.id]);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 animate-pulse">
        <div className="lg:col-span-7 aspect-[4/3] bg-zinc-200 rounded-lg" />
        <div className="lg:col-span-5 space-y-4">
          <div className="h-4 w-32 bg-zinc-200 rounded" />
          <div className="h-8 w-3/4 bg-zinc-200 rounded" />
          <div className="h-6 w-1/3 bg-zinc-200 rounded" />
          <div className="h-24 w-full bg-zinc-200 rounded" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-semibold text-zinc-900">Produk tidak ditemukan</h1>
        <Link to="/katalog" className="inline-block mt-4 px-5 py-2.5 rounded-lg bg-emerald-900 text-white text-sm">
          Kembali ke Katalog
        </Link>
      </div>
    );
  }

  const { product, reviews, related } = data;
  const images = product.images?.length ? product.images : [];
  const activeImage = images[selectedImageIdx]?.url ?? null;
  const activeVariant = product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];
  const isWishlisted = wishlistData?.productIds.includes(product.id);

  async function handleAddToCart() {
    if (!user) {
      pushToast({ type: 'info', title: 'Masuk diperlukan', message: 'Silakan masuk untuk menambahkan produk ke keranjang.' });
      navigate('/login');
      return;
    }
    if (!activeVariant || activeVariant.stock <= 0) return;
    setAdding(true);
    try {
      await cartService.addItem(product.id, activeVariant.id, quantity);
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      pushToast({ type: 'success', title: 'Ditambahkan ke keranjang', message: `${product.name} (${activeVariant.name})` });
      setCartDrawerOpen(true);
    } catch (e) {
      pushToast({ type: 'error', title: 'Gagal menambahkan', message: (e as Error).message });
    } finally {
      setAdding(false);
    }
  }

  async function handleWishlist() {
    if (!user) {
      navigate('/login');
      return;
    }
    const added = await wishlistService.toggle(product.id);
    queryClient.invalidateQueries({ queryKey: ['wishlist'] });
    pushToast({ type: 'success', title: added ? 'Disimpan ke wishlist' : 'Dihapus dari wishlist' });
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="text-xs text-zinc-500 mb-6 flex items-center gap-2">
        <Link to="/" className="hover:text-zinc-900">Beranda</Link>
        <span>/</span>
        <Link to="/katalog" className="hover:text-zinc-900">Katalog</Link>
        <span>/</span>
        <span className="text-zinc-900 font-medium truncate">{product.name}</span>
      </div>

      {/* Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Gallery Left */}
        <div className="lg:col-span-7 space-y-3 lg:sticky lg:top-24">
          <div
            onClick={() => setZoomed((z) => !z)}
            className="relative aspect-[4/3] bg-[#F2EFE9] rounded-lg overflow-hidden cursor-zoom-in border border-zinc-200/70"
          >
            <SafeImage
              src={activeImage}
              alt={product.name}
              className={`w-full h-full object-cover transition-transform duration-300 ${
                zoomed ? 'scale-150 cursor-zoom-out' : 'scale-100'
              }`}
            />
            <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded bg-white/90 border border-zinc-200 text-xs text-zinc-700 inline-flex items-center gap-1">
              <ZoomIn className="w-3.5 h-3.5" />
              <span>{zoomed ? 'Perkecil' : 'Perbesar'}</span>
            </span>
          </div>

          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`w-20 h-20 rounded-lg overflow-hidden border-2 shrink-0 ${
                    selectedImageIdx === idx ? 'border-emerald-900' : 'border-transparent'
                  }`}
                >
                  <SafeImage src={img.url} alt={img.alt_text || product.name} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Purchase Info Right */}
        <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-lg p-6 space-y-5">
          <div>
            <div className="flex items-center gap-2 text-xs text-zinc-500">
              <span>{product.category?.name ?? 'Koleksi'}</span>
              <span aria-hidden="true">·</span>
              <span>{product.brand?.name ?? 'LokaKarya Studio'}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-900 mt-1.5 leading-snug">
              {product.name}
            </h1>
            <div className="flex items-center gap-3 mt-2 text-xs text-zinc-600">
              <span className="inline-flex items-center gap-1 font-mono-nums">
                <Star className="w-3.5 h-3.5 fill-amber-600 text-amber-600" />
                {Number(product.rating_avg || 0).toFixed(1)} ({product.review_count} ulasan)
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-nums">{product.sold_count} terjual</span>
            </div>
          </div>

          <div className="pt-3 border-t border-zinc-100 flex items-baseline gap-3">
            <span className="font-mono-nums text-2xl font-bold text-zinc-900">
              {formatRupiah(activeVariant?.price ?? product.discount_price ?? product.base_price)}
            </span>
            {product.discount_price && product.discount_price < product.base_price && (
              <span className="font-mono-nums text-sm text-zinc-400 line-through">
                {formatRupiah(product.base_price)}
              </span>
            )}
          </div>

          <p className="text-sm text-zinc-700 leading-relaxed">{product.description}</p>

          {/* Variant Selector */}
          <div className="space-y-2.5 pt-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-800">Pilih Varian / Ukuran</span>
              <span className="font-mono-nums text-zinc-500">
                Stok: {activeVariant ? activeVariant.stock : 0} unit
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  disabled={v.stock <= 0}
                  onClick={() => {
                    setSelectedVariantId(v.id);
                    setQuantity(1);
                  }}
                  className={`px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors ${
                    activeVariant?.id === v.id
                      ? 'border-emerald-900 bg-emerald-900 text-white'
                      : v.stock <= 0
                        ? 'border-zinc-200 bg-zinc-100 text-zinc-400 cursor-not-allowed'
                        : 'border-zinc-300 bg-white text-zinc-800 hover:border-zinc-500'
                  }`}
                >
                  {v.name} {v.stock <= 0 ? '(Habis)' : ''}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity & Actions */}
          <div className="pt-2 space-y-3">
            <div className="flex items-center gap-4">
              <span className="text-xs font-semibold text-zinc-700">Jumlah</span>
              <div className="inline-flex items-center border border-zinc-300 rounded-lg">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2 text-zinc-600 hover:bg-zinc-100"
                  aria-label="Kurangi"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-4 text-sm font-mono-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(activeVariant?.stock ?? 1, q + 1))}
                  className="p-2 text-zinc-600 hover:bg-zinc-100"
                  aria-label="Tambah"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <span className="text-xs text-zinc-500 font-mono-nums">
                Berat {product.weight_grams}g · SKU {activeVariant?.sku}
              </span>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                disabled={adding || !activeVariant || activeVariant.stock <= 0}
                onClick={handleAddToCart}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-lg bg-emerald-900 text-white text-sm font-medium hover:bg-emerald-950 disabled:opacity-50 transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{activeVariant && activeVariant.stock > 0 ? 'Tambah ke Keranjang' : 'Stok Habis'}</span>
              </button>
              <button
                type="button"
                onClick={handleWishlist}
                aria-label="Wishlist"
                className="px-4 py-3 rounded-lg border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
              >
                <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-red-600 text-red-600' : ''}`} />
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-zinc-100 space-y-1.5 text-xs text-zinc-600">
            <p className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-emerald-700" />
              <span>Garansi pengemasan aman dengan perlindungan ekstra</span>
            </p>
            <p className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-emerald-700" />
              <span>Dapat dikembalikan dalam 7 hari jika rusak saat pengiriman</span>
            </p>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="mt-16 pt-10 border-t border-zinc-200">
        <h2 className="font-display text-2xl font-semibold text-zinc-900 mb-6">
          Ulasan Pembeli ({reviews.length})
        </h2>
        {reviews.length === 0 ? (
          <p className="text-sm text-zinc-500 bg-white border border-zinc-200 rounded-lg p-6">
            Belum ada ulasan untuk produk ini.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {reviews.map((rev) => (
              <div key={rev.id} className="bg-white border border-zinc-200 rounded-lg p-5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-zinc-900">{rev.user?.full_name ?? 'Pembeli'}</span>
                  <span className="text-xs text-zinc-400">{formatDateID(rev.created_at)}</span>
                </div>
                <div className="flex items-center gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${i < rev.rating ? 'fill-amber-600 text-amber-600' : 'text-zinc-300'}`}
                    />
                  ))}
                </div>
                <p className="text-sm text-zinc-700 leading-relaxed">{rev.comment}</p>
                {rev.admin_reply && (
                  <div className="bg-zinc-50 border border-zinc-200 rounded p-3 text-xs text-zinc-700">
                    <span className="font-semibold text-zinc-900">Balasan Penjual: </span>
                    {rev.admin_reply}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-16 pt-10 border-t border-zinc-200">
          <h2 className="font-display text-2xl font-semibold text-zinc-900 mb-6">Karya Terkait</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
