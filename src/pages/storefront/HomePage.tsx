import { useQueryClient } from '@tanstack/react-query';
import { ArrowRight, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ProductCard } from '../../components/ProductCard';
import { SafeImage } from '../../components/SafeImage';
import { ProductGridSkeleton } from '../../components/Skeletons';
import { useCatalog } from '../../hooks/useCatalog';
import { wishlistService } from '../../services/wishlistService';
import { useAuthStore } from '../../store/authStore';
import { useToastStore } from '../../store/toastStore';

export function HomePage() {
  const { data: catalog, isLoading, isError } = useCatalog();
  const user = useAuthStore((s) => s.user);
  const pushToast = useToastStore((s) => s.push);
  const queryClient = useQueryClient();

  const heroBanner = catalog?.banners?.[0];
  const featuredProducts = (catalog?.products ?? []).filter((p) => p.is_featured).slice(0, 6);
  const flashProducts = (catalog?.products ?? []).filter((p) => p.is_flash_sale).slice(0, 3);

  async function handleToggleWishlist(productId: string) {
    if (!user) {
      pushToast({ type: 'info', title: 'Masuk diperlukan', message: 'Silakan masuk untuk menyimpan ke wishlist.' });
      return;
    }
    try {
      const added = await wishlistService.toggle(productId);
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      pushToast({ type: 'success', title: added ? 'Disimpan ke wishlist' : 'Dihapus dari wishlist' });
    } catch (e) {
      pushToast({ type: 'error', title: 'Gagal', message: (e as Error).message });
    }
  }

  return (
    <div>
      {/* 1. Split Hero Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center py-4 lg:py-10">
            <p className="text-xs font-semibold tracking-wider text-emerald-900 uppercase mb-3">
              Kurasi Pengrajin Nusantara
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-zinc-900 leading-[1.12] text-balance">
              {heroBanner?.title ?? 'Karya Pengrajin Lokal untuk Ruang Harian Anda'}
            </h1>
            <p className="text-base text-zinc-600 mt-4 leading-relaxed max-w-lg">
              {heroBanner?.subtitle ??
                'Koleksi terbatas keramik stoneware, pencahayaan kuningan, kulit nabati, dan kriya kayu jati pilihan.'}
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-7">
              <Link
                to="/katalog"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-emerald-900 text-white text-sm font-medium hover:bg-emerald-950 transition-colors whitespace-nowrap"
              >
                <span>{heroBanner?.cta_label ?? 'Jelajahi Koleksi'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/katalog?flash=1"
                className="inline-flex items-center px-5 py-3 rounded-lg border border-zinc-300 bg-white text-sm font-medium text-zinc-900 hover:bg-zinc-50 transition-colors whitespace-nowrap"
              >
                Penawaran Flash Sale
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 min-h-[320px] lg:min-h-[460px] rounded-lg overflow-hidden bg-[#F2EFE9]">
            <SafeImage
              src={heroBanner?.image_url ?? '/src/assets/images/hero_lokakarya_living_1796536167175.jpg'}
              alt="Ruang interior dengan kurasi furnitur jati dan keramik LokaKarya"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Full-width value strip below hero split */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-10 pt-8 border-t border-zinc-200/80">
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-emerald-900 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-zinc-900">Karya Studio Independen</p>
              <p className="text-xs text-zinc-600 mt-0.5">Diproduksi langsung oleh pengrajin di Bandung, Garut, Jepara, dan Bali.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Truck className="w-5 h-5 text-emerald-900 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-zinc-900">Pengiriman Terlacak</p>
              <p className="text-xs text-zinc-600 mt-0.5">Perhitungan ongkir otomatis via JNE, J&amp;T, SiCepat, dan AnterAja.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-900 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-zinc-900">Pembayaran Aman</p>
              <p className="text-xs text-zinc-600 mt-0.5">Virtual Account, QRIS instan, e-wallet, atau transfer bank terverifikasi.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Featured Collection Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 border-t border-zinc-200/70">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-900">Koleksi Pilihan</h2>
            <p className="text-sm text-zinc-600 mt-1">Produk unggulan dengan ketersediaan stok terpantau real-time.</p>
          </div>
          <Link
            to="/katalog"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-900 hover:underline whitespace-nowrap"
          >
            <span>Lihat semua produk</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Category Filter Links */}
        {catalog?.categories && catalog.categories.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mb-7">
            <Link
              to="/katalog"
              className="px-3.5 py-1.5 rounded-lg bg-zinc-900 text-white text-xs font-medium whitespace-nowrap"
            >
              Semua Kategori
            </Link>
            {catalog.categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/katalog?kategori=${cat.slug}`}
                className="px-3.5 py-1.5 rounded-lg bg-white border border-zinc-200 text-xs font-medium text-zinc-700 hover:border-zinc-400 transition-colors whitespace-nowrap"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        )}

        {isLoading ? (
          <ProductGridSkeleton count={6} />
        ) : isError ? (
          <div className="py-12 text-center bg-white border border-zinc-200 rounded-lg">
            <p className="text-sm text-red-700">Gagal memuat katalog produk. Silakan muat ulang halaman.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} onToggleWishlist={handleToggleWishlist} />
            ))}
          </div>
        )}
      </section>

      {/* 3. Flash Sale & Editorial Highlight */}
      {flashProducts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 border-t border-zinc-200/70">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-900">Harga Khusus Minggu Ini</h2>
              <p className="text-sm text-zinc-600 mt-1">Potongan harga langsung untuk edisi terbatas studio pilihan.</p>
            </div>
            <Link
              to="/katalog?flash=1"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-900 hover:underline whitespace-nowrap"
            >
              <span>Semua promo</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {flashProducts.map((product) => (
              <ProductCard key={product.id} product={product} onToggleWishlist={handleToggleWishlist} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
