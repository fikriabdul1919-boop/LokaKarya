import { useQuery } from '@tanstack/react-query';
import { FileDown, FileSpreadsheet } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { adminService } from '../../services/adminService';
import { downloadSalesReportPDF, exportToExcel, formatDateID, formatRupiah } from '../../utils/format';

export function AdminReportsPage() {
  const { data: dashboard } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => adminService.getDashboard(),
  });
  const { data: products = [] } = useQuery({
    queryKey: ['admin-products'],
    queryFn: () => adminService.listProducts(),
  });
  const { data: customers = [] } = useQuery({
    queryKey: ['admin-customers'],
    queryFn: () => adminService.listCustomers(),
  });

  const salesRows = (dashboard?.sales_chart ?? []).map((s) => ({
    label: formatDateID(s.day),
    orders: s.order_count,
    revenue: s.revenue,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-lg p-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Laporan Penjualan, Produk &amp; Pelanggan</h2>
          <p className="text-xs text-slate-500 mt-0.5">Ekspor data analitik toko dalam format Excel (.xlsx) atau PDF.</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              exportToExcel(
                'laporan-penjualan-lokakarya.xlsx',
                'Penjualan',
                salesRows.map((r) => ({ Tanggal: r.label, Pesanan: r.orders, Omzet_IDR: r.revenue })),
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium hover:bg-slate-50"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
            <span>Ekspor Penjualan (Excel)</span>
          </button>
          <button
            type="button"
            onClick={() =>
              exportToExcel(
                'laporan-produk-lokakarya.xlsx',
                'Produk',
                products.map((p) => ({
                  Produk: p.name,
                  Terjual: p.sold_count,
                  Rating: p.rating_avg,
                  Stok_Total: p.variants.reduce((s, v) => s + v.stock, 0),
                })),
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium hover:bg-slate-50"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
            <span>Ekspor Produk (Excel)</span>
          </button>
          <button
            type="button"
            onClick={() => downloadSalesReportPDF('Laporan Penjualan 14 Hari', salesRows)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800"
          >
            <FileDown className="w-4 h-4" />
            <span>Unduh Laporan PDF</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Volume Omzet Harian</h3>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dashboard?.sales_chart ?? []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} tickFormatter={(v) => String(v).slice(5)} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`} />
              <Tooltip formatter={(val: unknown) => [formatRupiah(Number(val)), 'Omzet']} />
              <Bar dataKey="revenue" fill="#0f172a" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Kinerja Produk</h3>
          <div className="divide-y divide-slate-100 text-xs">
            {products.map((p) => (
              <div key={p.id} className="py-2 flex justify-between">
                <span className="text-slate-800 font-medium">{p.name}</span>
                <span className="font-mono-nums text-slate-600">{p.sold_count} terjual</span>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Pelanggan Teratas</h3>
          <div className="divide-y divide-slate-100 text-xs">
            {customers.map((c) => (
              <div key={c.id} className="py-2 flex justify-between">
                <span className="text-slate-800 font-medium">{c.full_name}</span>
                <span className="font-mono-nums text-slate-600">{formatRupiah(c.total_spent)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
