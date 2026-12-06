import { useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useCatalog } from '../../hooks/useCatalog';
import { adminService } from '../../services/adminService';
import { useToastStore } from '../../store/toastStore';
import { slugify } from '../../utils/format';

export function AdminCategoriesBrandsPage() {
  const { data: catalog } = useCatalog();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);

  const [catName, setCatName] = useState('');
  const [catSort, setCatSort] = useState(1);
  const [brandName, setBrandName] = useState('');
  const [brandSort, setBrandSort] = useState(1);

  async function addCategory(e: React.FormEvent) {
    e.preventDefault();
    await adminService.saveCategory(null, { name: catName, slug: slugify(catName), sort_order: catSort, is_active: true });
    setCatName('');
    queryClient.invalidateQueries({ queryKey: ['catalog'] });
    pushToast({ type: 'success', title: 'Kategori ditambahkan' });
  }

  async function addBrand(e: React.FormEvent) {
    e.preventDefault();
    await adminService.saveBrand(null, { name: brandName, slug: slugify(brandName), sort_order: brandSort, is_active: true });
    setBrandName('');
    queryClient.invalidateQueries({ queryKey: ['catalog'] });
    pushToast({ type: 'success', title: 'Brand ditambahkan' });
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Categories */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">Kategori Produk</h2>
        <form onSubmit={addCategory} className="flex gap-2">
          <input
            required
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            placeholder="Nama kategori baru"
            className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
          <input
            type="number"
            value={catSort}
            onChange={(e) => setCatSort(Number(e.target.value))}
            className="w-16 px-2.5 py-2 rounded-lg border border-slate-300 text-sm font-mono-nums"
            title="Urutan"
          />
          <button type="submit" className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium">
            Tambah
          </button>
        </form>
        <div className="divide-y divide-slate-100">
          {(catalog?.categories ?? []).map((c) => (
            <div key={c.id} className="py-2.5 flex items-center justify-between text-sm">
              <div>
                <p className="font-medium text-slate-900">{c.name}</p>
                <p className="text-xs text-slate-500 font-mono">/{c.slug} · Urutan {c.sort_order}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await adminService.deleteCategory(c.id);
                  queryClient.invalidateQueries({ queryKey: ['catalog'] });
                }}
                className="p-1.5 text-slate-400 hover:text-red-600"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Brands */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">Studio &amp; Brand</h2>
        <form onSubmit={addBrand} className="flex gap-2">
          <input
            required
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
            placeholder="Nama brand / studio"
            className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
          <input
            type="number"
            value={brandSort}
            onChange={(e) => setBrandSort(Number(e.target.value))}
            className="w-16 px-2.5 py-2 rounded-lg border border-slate-300 text-sm font-mono-nums"
            title="Urutan"
          />
          <button type="submit" className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium">
            Tambah
          </button>
        </form>
        <div className="divide-y divide-slate-100">
          {(catalog?.brands ?? []).map((b) => (
            <div key={b.id} className="py-2.5 flex items-center justify-between text-sm">
              <div>
                <p className="font-medium text-slate-900">{b.name}</p>
                <p className="text-xs text-slate-500 font-mono">/{b.slug} · Urutan {b.sort_order}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await adminService.deleteBrand(b.id);
                  queryClient.invalidateQueries({ queryKey: ['catalog'] });
                }}
                className="p-1.5 text-slate-400 hover:text-red-600"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
