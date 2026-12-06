import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { SafeImage } from '../../components/SafeImage';
import { TableSkeleton } from '../../components/Skeletons';
import { useCatalog } from '../../hooks/useCatalog';
import { adminService } from '../../services/adminService';
import { useToastStore } from '../../store/toastStore';
import type { ProductWithRelations } from '../../types';
import { exportToCSV, formatRupiah, slugify } from '../../utils/format';

export function AdminProductsPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const { data: catalog } = useCatalog();
  const { data: products = [], isLoading } = useQuery({
    queryKey: ['admin-products'],
    queryFn: () => adminService.listProducts(),
  });

  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<ProductWithRelations | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [brandId, setBrandId] = useState('');
  const [shortDesc, setShortDesc] = useState('');
  const [description, setDescription] = useState('');
  const [basePrice, setBasePrice] = useState(0);
  const [discountPrice, setDiscountPrice] = useState<string>('');
  const [weightGrams, setWeightGrams] = useState(500);
  const [minStockAlert, setMinStockAlert] = useState(5);
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(true);
  const [isFlashSale, setIsFlashSale] = useState(false);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [variants, setVariants] = useState<Array<{ sku: string; name: string; price: number; stock: number }>>([]);
  const [saving, setSaving] = useState(false);

  function openNew() {
    setEditing(null);
    setName('');
    setSlug('');
    setCategoryId(catalog?.categories?.[0]?.id ?? '');
    setBrandId(catalog?.brands?.[0]?.id ?? '');
    setShortDesc('');
    setDescription('');
    setBasePrice(350000);
    setDiscountPrice('');
    setWeightGrams(600);
    setMinStockAlert(5);
    setIsActive(true);
    setIsFeatured(true);
    setIsFlashSale(false);
    setImageUrls([]);
    setVariants([{ sku: `LK-${Date.now().toString().slice(-5)}`, name: 'Standard', price: 350000, stock: 10 }]);
    setModalOpen(true);
  }

  function openEdit(p: ProductWithRelations) {
    setEditing(p);
    setName(p.name);
    setSlug(p.slug);
    setCategoryId(p.category_id ?? '');
    setBrandId(p.brand_id ?? '');
    setShortDesc(p.short_description ?? '');
    setDescription(p.description);
    setBasePrice(p.base_price);
    setDiscountPrice(p.discount_price ? String(p.discount_price) : '');
    setWeightGrams(p.weight_grams);
    setMinStockAlert(p.min_stock_alert);
    setIsActive(p.is_active);
    setIsFeatured(p.is_featured);
    setIsFlashSale(p.is_flash_sale);
    setImageUrls(p.images.map((i) => i.url));
    setVariants(p.variants.map((v) => ({ sku: v.sku, name: v.name, price: v.price, stock: v.stock })));
    setModalOpen(true);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await adminService.uploadProductImage(file);
      setImageUrls((prev) => [...prev, url]);
    } catch (err) {
      pushToast({ type: 'error', title: 'Gagal unggah gambar', message: (err as Error).message });
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await adminService.saveProduct(editing?.id ?? null, {
        name,
        slug: slug || slugify(name),
        category_id: categoryId || null,
        brand_id: brandId || null,
        short_description: shortDesc,
        description,
        base_price: Number(basePrice),
        discount_price: discountPrice ? Number(discountPrice) : null,
        weight_grams: Number(weightGrams),
        min_stock_alert: Number(minStockAlert),
        is_active: isActive,
        is_featured: isFeatured,
        is_flash_sale: isFlashSale,
        image_urls: imageUrls,
        variants,
      });
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      queryClient.invalidateQueries({ queryKey: ['catalog'] });
      setModalOpen(false);
      pushToast({ type: 'success', title: editing ? 'Produk diperbarui' : 'Produk ditambahkan' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Gagal menyimpan produk', message: (err as Error).message });
    } finally {
      setSaving(false);
    }
  }

  async function handleImportCSV(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
    let imported = 0;
    for (let i = 1; i < lines.length; i++) {
      const [csvName, csvPrice, csvStock, csvSku] = lines[i].split(',').map((c) => c.replace(/^"|"$/g, '').trim());
      if (!csvName) continue;
      await adminService.saveProduct(null, {
        name: csvName,
        slug: `${slugify(csvName)}-${Date.now().toString().slice(-4)}`,
        category_id: catalog?.categories?.[0]?.id ?? null,
        brand_id: catalog?.brands?.[0]?.id ?? null,
        short_description: csvName,
        description: csvName,
        base_price: Number(csvPrice || 100000),
        discount_price: null,
        weight_grams: 500,
        min_stock_alert: 5,
        is_active: true,
        is_featured: false,
        is_flash_sale: false,
        image_urls: [],
        variants: [{ sku: csvSku || `IMP-${Date.now()}-${i}`, name: 'Standard', price: Number(csvPrice || 100000), stock: Number(csvStock || 10) }],
      });
      imported++;
    }
    queryClient.invalidateQueries({ queryKey: ['admin-products'] });
    queryClient.invalidateQueries({ queryKey: ['catalog'] });
    pushToast({ type: 'success', title: `${imported} produk diimpor dari CSV` });
  }

  const filtered = products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama produk..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>Impor CSV</span>
            <input type="file" accept=".csv" className="hidden" onChange={handleImportCSV} />
          </label>
          <button
            type="button"
            onClick={() =>
              exportToCSV(
                'produk-lokakarya.csv',
                products.map((p) => ({
                  Nama: p.name,
                  Kategori: p.category?.name ?? '-',
                  Harga_Normal: p.base_price,
                  Harga_Diskon: p.discount_price ?? '',
                  Total_Stok: p.variants.reduce((s, v) => s + v.stock, 0),
                  Terjual: p.sold_count,
                  Status: p.is_active ? 'Aktif' : 'Nonaktif',
                })),
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor CSV</span>
          </button>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Produk</span>
          </button>
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-3 px-4 font-semibold">Produk</th>
                  <th className="py-3 px-4 font-semibold">Kategori</th>
                  <th className="py-3 px-4 font-semibold text-right">Harga</th>
                  <th className="py-3 px-4 font-semibold text-right">Stok</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => {
                  const totalStock = p.variants.reduce((s, v) => s + v.stock, 0);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-3">
                          <SafeImage src={p.images[0]?.url} alt={p.name} className="w-10 h-10 rounded object-cover shrink-0" />
                          <div>
                            <p className="font-semibold text-slate-900">{p.name}</p>
                            <p className="text-[11px] text-slate-500 font-mono">{p.variants.length} varian</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">{p.category?.name ?? '-'}</td>
                      <td className="py-2.5 px-4 text-right font-mono-nums font-medium text-slate-900">
                        {formatRupiah(p.discount_price ?? p.base_price)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-nums">{totalStock}</td>
                      <td className="py-2.5 px-4">
                        <span className={p.is_active ? 'text-emerald-700 font-medium' : 'text-slate-400'}>
                          {p.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right space-x-2">
                        <button type="button" onClick={() => openEdit(p)} className="text-emerald-700 font-medium hover:underline">
                          Edit
                        </button>
                        <button type="button" onClick={() => setDeleteId(p.id)} className="text-red-600 hover:underline">
                          Hapus
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Add/Edit */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">{editing ? 'Edit Produk' : 'Tambah Produk Baru'}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Produk</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (!editing) setSlug(slugify(e.target.value));
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Slug URL</label>
                  <input
                    required
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
                  <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white">
                    {(catalog?.categories ?? []).map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Brand</label>
                  <select value={brandId} onChange={(e) => setBrandId(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white">
                    {(catalog?.brands ?? []).map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Harga Normal (Rp)</label>
                  <input type="number" required value={basePrice} onChange={(e) => setBasePrice(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono-nums" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Harga Diskon (Opsional)</label>
                  <input type="number" value={discountPrice} onChange={(e) => setDiscountPrice(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono-nums" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Berat (gram)</label>
                  <input type="number" required value={weightGrams} onChange={(e) => setWeightGrams(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono-nums" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Batas Stok Minimum</label>
                  <input type="number" required value={minStockAlert} onChange={(e) => setMinStockAlert(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono-nums" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Deskripsi Produk</label>
                <textarea rows={3} required value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
              </div>

              {/* Multi-image */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">Galeri Foto Produk</label>
                <div className="flex flex-wrap gap-2">
                  {imageUrls.map((url, idx) => (
                    <div key={idx} className="relative w-16 h-16 rounded border border-slate-200 overflow-hidden">
                      <SafeImage src={url} alt="Preview" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setImageUrls(imageUrls.filter((_, i) => i !== idx))}
                        className="absolute top-0.5 right-0.5 bg-black/60 text-white rounded-full p-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  <label className="w-16 h-16 rounded border border-dashed border-slate-300 flex items-center justify-center cursor-pointer hover:bg-slate-50">
                    <Plus className="w-4 h-4 text-slate-500" />
                    <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                  </label>
                </div>
              </div>

              {/* Variants */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">Varian &amp; SKU</label>
                  <button
                    type="button"
                    onClick={() =>
                      setVariants([...variants, { sku: `LK-${Date.now().toString().slice(-4)}`, name: 'Varian Baru', price: basePrice, stock: 5 }])
                    }
                    className="text-xs text-emerald-700 font-medium"
                  >
                    + Tambah Varian
                  </button>
                </div>
                <div className="space-y-2">
                  {variants.map((v, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        placeholder="SKU"
                        value={v.sku}
                        onChange={(e) => {
                          const copy = [...variants];
                          copy[idx].sku = e.target.value;
                          setVariants(copy);
                        }}
                        className="col-span-3 px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono"
                      />
                      <input
                        placeholder="Nama Varian"
                        value={v.name}
                        onChange={(e) => {
                          const copy = [...variants];
                          copy[idx].name = e.target.value;
                          setVariants(copy);
                        }}
                        className="col-span-4 px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                      />
                      <input
                        type="number"
                        placeholder="Harga"
                        value={v.price}
                        onChange={(e) => {
                          const copy = [...variants];
                          copy[idx].price = Number(e.target.value);
                          setVariants(copy);
                        }}
                        className="col-span-2 px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-nums"
                      />
                      <input
                        type="number"
                        placeholder="Stok"
                        value={v.stock}
                        onChange={(e) => {
                          const copy = [...variants];
                          copy[idx].stock = Number(e.target.value);
                          setVariants(copy);
                        }}
                        className="col-span-2 px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-nums"
                      />
                      <button
                        type="button"
                        onClick={() => setVariants(variants.filter((_, i) => i !== idx))}
                        className="col-span-1 text-red-500 flex justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-5 pt-2">
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
                  <span>Produk Aktif</span>
                </label>
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
                  <span>Tampilkan di Pilihan Utama</span>
                </label>
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={isFlashSale} onChange={(e) => setIsFlashSale(e.target.checked)} />
                  <span>Masuk Flash Sale</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-lg text-xs font-medium">
                  Batal
                </button>
                <button type="submit" disabled={saving} className="px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-medium">
                  {saving ? 'Menyimpan...' : 'Simpan Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Hapus Produk?"
        description="Produk beserta varian dan gambarnya akan dihapus permanen dari katalog."
        confirmLabel="Hapus Produk"
        onConfirm={async () => {
          if (deleteId) {
            await adminService.deleteProduct(deleteId);
            queryClient.invalidateQueries({ queryKey: ['admin-products'] });
            queryClient.invalidateQueries({ queryKey: ['catalog'] });
            pushToast({ type: 'info', title: 'Produk dihapus' });
          }
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
