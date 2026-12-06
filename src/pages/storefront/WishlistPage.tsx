import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ProductCard } from '../../components/ProductCard';
import { ProductGridSkeleton } from '../../components/Skeletons';
import { wishlistService } from '../../services/wishlistService';
import { useAuthStore } from '../../store/authStore';

export function WishlistPage() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['wishlist', user?.id],
    queryFn: () => wishlistService.getWishlist(),
    enabled: Boolean(user),
  });

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-semibold text-zinc-900">Wishlist Saya</h1>
        <p className="text-sm text-zinc-600 mt-2">Masuk untuk melihat daftar produk yang Anda simpan.</p>
        <Link to="/login" className="inline-block mt-4 px-5 py-2.5 rounded-lg bg-emerald-900 text-white text-sm">
          Masuk Sekarang
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="font-display text-3xl font-semibold text-zinc-900 mb-8">Wishlist Tersimpan</h1>
      {isLoading ? (
        <ProductGridSkeleton count={3} />
      ) : !data?.products.length ? (
        <div className="bg-white border border-zinc-200 rounded-lg py-16 text-center">
          <p className="text-sm text-zinc-600">Belum ada produk di wishlist Anda.</p>
          <Link to="/katalog" className="inline-block mt-4 px-5 py-2.5 rounded-lg bg-zinc-900 text-white text-sm">
            Jelajahi Katalog
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {data.products.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              isWishlisted={true}
              onToggleWishlist={async (id) => {
                await wishlistService.toggle(id);
                queryClient.invalidateQueries({ queryKey: ['wishlist'] });
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
