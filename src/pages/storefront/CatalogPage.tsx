import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, SlidersHorizontal } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ProductCard } from '../../components/ProductCard';
import { ProductGridSkeleton } from '../../components/Skeletons';
import { useCatalog } from '../../hooks/useCatalog';
import { wishlistService } from '../../services/wishlistService';
import { useAuthStore } from '../../store/authStore';
import { useToastStore } from '../../store/toastStore';

const PAGE_SIZE = 6;

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: catalog, isLoading } = useCatalog();
  const user = useAuthStore((s) => s.user);
  const pushToast = useToastStore((s) => s.push);
  const queryClient = useQueryClient();

  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [categorySlug, setCategorySlug] = useState(searchParams.get('kategori') ?? 'all');
  const [onlyFlash, setOnlyFlash] = useState(searchParams.get('flash') === '1');
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [minRating, setMinRating] = useState(0);
  const [maxPrice, setMaxPrice] = useState(5000000);
  const [sortBy, setSortBy] = useState<'newest' | 'bestselling' | 'price_asc' | 'price_desc'>('newest');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setCategorySlug(searchParams.get('kategori') ?? 'all');
    setOnlyFlash(searchParams.get('flash') === '1');
  }, [searchParams]);

  const { data: wishlistData } = useQuery({
    queryKey: ['wishlist', user?.id],
    queryFn: () => wishlistService.getWishlist(),
    enabled: Boolean(user),
  });

  const filtered = useMemo(() => {
    const list = [...(catalog?.products ?? [])];
    const q = query.trim().toLowerCase();

    const result = list.filter((p) => {
      if (q) {
        const hay = `${p.name} ${p.short_description ?? ''} ${p.description} ${p.category?.name ?? ''} ${p.brand?.name ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (categorySlug !== 'all' && p.category?.slug !== categorySlug) return false;
      if (onlyFlash && !p.is_flash_sale) return false;
      const totalStock = p.variants?.reduce((s, v) => s + v.stock, 0) ?? 0;
      if (onlyInStock && totalStock <= 0) return false;
      if (p.rating_avg < minRating) return false;
      const effPrice = p.discount_price ?? p.base_price;
      if (effPrice > maxPrice) return false;
      return true;
    });

    result.sort((a, b) => {
      const pa = a.discount_price ?? a.base_price;
      const pb = b.discount_price ?? b.base_price;
      if (sortBy === 'bestselling') return b.sold_count - a.sold_count;
      if (sortBy === 'price_asc') return pa - pb;
      if (sortBy === 'price_desc') return pb - pa;
      return b.created_at.localeCompare(a.created_at);
    });

    return result;
  }, [catalog?.products, query, categorySlug, onlyFlash, onlyInStock, minRating, maxPrice, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  async function handleToggleWishlist(productId: string) {
    if (!user) {
      pushToast({ type: 'info', title: 'Masuk diperlukan', message: 'Silakan masuk untuk menyimpan wishlist.' });
      return;
    }
    const added = await wishlistService.toggle(productId);
    queryClient.invalidateQueries({ queryKey: ['wishlist'] });
    pushToast({ type: 'success', title: added ? 'Disimpan ke wishlist' : 'Dihapus dari wishlist' });
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <h1 className="font-display text-3xl font-semibold text-zinc-900">Katalog Produk</h1>
          <p className="text-sm text-zinc-600 mt-1">
            Menampilkan <span className="font-mono-nums font-medium">{filtered.length}</span> karya kurasi siap kirim.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Cari keramik, kulit, linen..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-zinc-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-900"
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label="Urutkan produk"
            className="px-3 py-2 rounded-lg border border-zinc-300 bg-white text-sm text-zinc-800 focus:outline-none focus:ring-2 focus:ring-emerald-900"
          >
            <option value="newest">Terbaru</option>
            <option value="bestselling">Terlaris</option>
            <option value="price_asc">Harga Terendah</option>
            <option value="price_desc">Harga Tertinggi</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8">
        {/* Filter Sidebar */}
        <aside className="lg:col-span-3 space-y-6">
          <div className="bg-white border border-zinc-200 rounded-lg p-5 space-y-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 pb-3 border-b border-zinc-100">
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filter Katalog</span>
            </div>

            <div>
              <p className="text-xs font-semibold text-zinc-700 mb-2">Kategori</p>
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setCategorySlug('all');
                    setSearchParams({});
                    setPage(1);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded text-sm transition-colors ${
                    categorySlug === 'all' ? 'bg-emerald-900 text-white font-medium' : 'text-zinc-700 hover:bg-zinc-100'
                  }`}
                >
                  Semua Kategori
                </button>
                {(catalog?.categories ?? []).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setCategorySlug(cat.slug);
                      setSearchParams({ kategori: cat.slug });
                      setPage(1);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded text-sm transition-colors ${
                      categorySlug === cat.slug
                        ? 'bg-emerald-900 text-white font-medium'
                        : 'text-zinc-700 hover:bg-zinc-100'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-700 block mb-2">
                Maksimal Harga: <span className="font-mono-nums">Rp {maxPrice.toLocaleString('id-ID')}</span>
              </label>
              <input
                type="range"
                min={250000}
                max={5000000}
                step={50000}
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(Number(e.target.value));
                  setPage(1);
                }}
                className="w-full accent-emerald-900"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-700 block mb-2">Rating Minimal</label>
              <select
                value={minRating}
                onChange={(e) => {
                  setMinRating(Number(e.target.value));
                  setPage(1);
                }}
                className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm bg-white"
              >
                <option value={0}>Semua Rating</option>
                <option value={4}>4.0 ke atas</option>
                <option value={4.5}>4.5 ke atas</option>
                <option value={4.8}>4.8 ke atas</option>
              </select>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-zinc-100">
              <label className="flex items-center gap-2 text-sm text-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyInStock}
                  onChange={(e) => {
                    setOnlyInStock(e.target.checked);
                    setPage(1);
                  }}
                  className="rounded accent-emerald-900"
                />
                <span>Hanya stok tersedia</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyFlash}
                  onChange={(e) => {
                    setOnlyFlash(e.target.checked);
                    setPage(1);
                  }}
                  className="rounded accent-emerald-900"
                />
                <span>Sedang Flash Sale</span>
              </label>
            </div>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {isLoading ? (
            <ProductGridSkeleton count={6} />
          ) : paginated.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-lg py-16 px-6 text-center">
              <p className="text-base font-semibold text-zinc-900">Tidak ada produk yang cocok</p>
              <p className="text-sm text-zinc-600 mt-1">Coba ubah kata kunci pencarian atau reset filter kategori.</p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategorySlug('all');
                  setOnlyFlash(false);
                  setOnlyInStock(false);
                  setMinRating(0);
                  setMaxPrice(5000000);
                  setSearchParams({});
                }}
                className="mt-4 px-4 py-2 rounded-lg bg-zinc-900 text-white text-sm font-medium"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {paginated.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    isWishlisted={wishlistData?.productIds.includes(product.id)}
                    onToggleWishlist={handleToggleWishlist}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-10">
                  {Array.from({ length: totalPages }).map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setPage(idx + 1)}
                      className={`w-9 h-9 rounded-lg text-sm font-mono-nums ${
                        page === idx + 1
                          ? 'bg-emerald-900 text-white font-semibold'
                          : 'bg-white border border-zinc-300 text-zinc-700 hover:bg-zinc-50'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
