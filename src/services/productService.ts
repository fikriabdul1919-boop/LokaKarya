import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  Banner,
  Brand,
  Category,
  ProductWithRelations,
  ReviewWithUser,
  StoreSettings,
  Voucher,
} from '../types';
import { apiFetch } from './apiClient';

export interface CatalogBundle {
  products: ProductWithRelations[];
  categories: Category[];
  brands: Brand[];
  banners: Banner[];
  vouchers: Voucher[];
  settings: StoreSettings;
}

export const productService = {
  async getCatalog(): Promise<CatalogBundle> {
    if (isSupabaseConfigured && supabase) {
      const [prodRes, catRes, brandRes, bannerRes, voucherRes, setRes] = await Promise.all([
        supabase
          .from('products')
          .select('*, category:categories(*), brand:brands(*), variants:product_variants(*), images:product_images(*)')
          .eq('is_active', true)
          .order('created_at', { ascending: false }),
        supabase.from('categories').select('*').eq('is_active', true).order('sort_order'),
        supabase.from('brands').select('*').eq('is_active', true).order('sort_order'),
        supabase.from('banners').select('*').eq('is_active', true).order('sort_order'),
        supabase.from('vouchers').select('*').eq('is_active', true),
        supabase.from('store_settings').select('*').eq('id', 1).single(),
      ]);
      if (prodRes.error) throw new Error(prodRes.error.message);
      return {
        products: (prodRes.data ?? []) as unknown as ProductWithRelations[],
        categories: (catRes.data ?? []) as Category[],
        brands: (brandRes.data ?? []) as Brand[],
        banners: (bannerRes.data ?? []) as Banner[],
        vouchers: (voucherRes.data ?? []) as Voucher[],
        settings: setRes.data as StoreSettings,
      };
    }

    return apiFetch<CatalogBundle>('/api/catalog');
  },

  async searchProductsFullText(queryText: string): Promise<ProductWithRelations[]> {
    if (isSupabaseConfigured && supabase && queryText.trim()) {
      const { data, error } = await supabase
        .from('products')
        .select('*, category:categories(*), brand:brands(*), variants:product_variants(*), images:product_images(*)')
        .eq('is_active', true)
        .textSearch('search_vector', queryText.trim(), { type: 'websearch', config: 'indonesian' });
      if (!error && data) return data as unknown as ProductWithRelations[];
    }
    const bundle = await this.getCatalog();
    const q = queryText.trim().toLowerCase();
    if (!q) return bundle.products;
    return bundle.products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.short_description ?? '').toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.category?.name ?? '').toLowerCase().includes(q),
    );
  },

  async getProductBySlug(
    slug: string,
  ): Promise<{ product: ProductWithRelations; reviews: ReviewWithUser[]; related: ProductWithRelations[] }> {
    if (isSupabaseConfigured && supabase) {
      const { data: prod, error } = await supabase
        .from('products')
        .select('*, category:categories(*), brand:brands(*), variants:product_variants(*), images:product_images(*)')
        .eq('slug', slug)
        .single();
      if (error || !prod) throw new Error('Produk tidak ditemukan');
      const product = prod as unknown as ProductWithRelations;

      const [revRes, relRes] = await Promise.all([
        supabase
          .from('reviews')
          .select('*, user:profiles(full_name, avatar_url)')
          .eq('product_id', product.id)
          .eq('is_approved', true)
          .order('created_at', { ascending: false }),
        supabase
          .from('products')
          .select('*, category:categories(*), brand:brands(*), variants:product_variants(*), images:product_images(*)')
          .neq('id', product.id)
          .eq('is_active', true)
          .limit(3),
      ]);

      return {
        product,
        reviews: (revRes.data ?? []) as unknown as ReviewWithUser[],
        related: (relRes.data ?? []) as unknown as ProductWithRelations[],
      };
    }

    return apiFetch(`/api/products/${encodeURIComponent(slug)}`);
  },
};
