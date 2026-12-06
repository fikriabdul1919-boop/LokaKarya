import { Heart, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ProductWithRelations } from '../types';
import { formatRupiah } from '../utils/format';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: ProductWithRelations;
  isWishlisted?: boolean;
  onToggleWishlist?: (productId: string) => void;
}

export function ProductCard({ product, isWishlisted, onToggleWishlist }: ProductCardProps) {
  const primaryImage = product.images?.find((i) => i.is_primary)?.url ?? product.images?.[0]?.url ?? null;
  const effectivePrice = product.discount_price ?? product.base_price;
  const totalStock = product.variants?.reduce((sum, v) => sum + v.stock, 0) ?? 0;

  return (
    <article className="group flex flex-col bg-white border border-zinc-200/80 rounded-lg overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/3] bg-[#F2EFE9] overflow-hidden">
        <Link to={`/produk/${product.slug}`} className="block w-full h-full">
          <SafeImage
            src={primaryImage}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>
        {onToggleWishlist && (
          <button
            type="button"
            onClick={() => onToggleWishlist(product.id)}
            aria-label={isWishlisted ? 'Hapus dari wishlist' : 'Simpan ke wishlist'}
            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 border border-zinc-200 flex items-center justify-center text-zinc-700 hover:text-red-600 transition-colors"
          >
            <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-red-600 text-red-600' : ''}`} />
          </button>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-zinc-500 mb-1.5 truncate">
            <span>{product.category?.name ?? 'Koleksi'}</span>
            {product.is_flash_sale && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-emerald-800">Flash Sale</span>
              </>
            )}
            {totalStock === 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-red-700">Stok Habis</span>
              </>
            )}
          </div>

          <Link
            to={`/produk/${product.slug}`}
            className="block text-base font-semibold text-zinc-900 leading-snug hover:text-emerald-900 transition-colors line-clamp-2"
          >
            {product.name}
          </Link>
        </div>

        <div className="flex items-baseline justify-between gap-2 pt-1 border-t border-zinc-100">
          <div className="flex items-baseline gap-2">
            <span className="font-mono-nums text-[15px] font-semibold text-zinc-900">
              {formatRupiah(effectivePrice)}
            </span>
            {product.discount_price && product.discount_price < product.base_price && (
              <span className="font-mono-nums text-xs text-zinc-400 line-through">
                {formatRupiah(product.base_price)}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 text-xs text-zinc-600 font-mono-nums shrink-0">
            <Star className="w-3.5 h-3.5 fill-amber-600 text-amber-600" />
            <span>{Number(product.rating_avg || 0).toFixed(1)}</span>
          </div>
        </div>
      </div>
    </article>
  );
}
