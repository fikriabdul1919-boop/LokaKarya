import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ArrowUpRight, ClipboardList, TrendingUp, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { TableSkeleton } from '../../components/Skeletons';
import { OrderStatusText } from '../../components/StatusText';
import { adminService } from '../../services/adminService';
import { formatDateID, formatRupiah } from '../../utils/format';

export function AdminDashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => adminService.getDashboard(),
  });

  if (isLoading || !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 bg-white border border-slate-200 rounded-lg animate-pulse" />
          ))}
        </div>
        <TableSkeleton rows={5} cols={5} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Omzet Hari Ini</span>
            <TrendingUp className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="font-mono-nums text-2xl font-bold text-slate-900 mt-2">{formatRupiah(data.daily_revenue)}</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Omzet Bulan Ini</span>
            <TrendingUp className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="font-mono-nums text-2xl font-bold text-slate-900 mt-2">{formatRupiah(data.monthly_revenue)}</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Pelanggan Aktif (30h)</span>
            <Users className="w-4 h-4 text-slate-600" />
          </div>
          <p className="font-mono-nums text-2xl font-bold text-slate-900 mt-2">{data.new_customers_30d}</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Peringatan Stok Menipis</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <p className="font-mono-nums text-2xl font-bold text-amber-700 mt-2">{data.low_stock_variants_count} SKU</p>
        </div>
      </div>

      {/* Order Status Breakdown */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-slate-600" />
            <span>Ringkasan Status Pesanan</span>
          </h2>
          <Link to="/admin/pesanan" className="text-xs font-medium text-emerald-700 hover:underline inline-flex items-center gap-1">
            <span>Kelola Pesanan</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-center">
          {[
            { label: 'Menunggu Bayar', val: data.pending_payment_count },
            { label: 'Verifikasi Bukti', val: data.waiting_verification_count },
            { label: 'Diproses', val: data.processing_count },
            { label: 'Dikirim', val: data.shipped_count },
            { label: 'Selesai', val: data.completed_count },
            { label: 'Dibatalkan', val: data.cancelled_count },
          ].map((s) => (
            <div key={s.label} className="p-3 rounded-lg bg-slate-50 border border-slate-100">
              <p className="font-mono-nums text-xl font-bold text-slate-900">{s.val}</p>
              <p className="text-xs text-slate-600 mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Sales Chart + Best Selling */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Grafik Penjualan 14 Hari Terakhir</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.sales_chart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={(v) => String(v).slice(5)}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`}
                />
                <Tooltip
                  formatter={(value: unknown) => [formatRupiah(Number(value)), 'Omzet']}
                  labelFormatter={(label) => formatDateID(String(label))}
                />
                <Area type="monotone" dataKey="revenue" stroke="#065f46" fill="#d1fae5" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Produk Terlaris</h2>
          <div className="divide-y divide-slate-100">
            {data.best_selling.map((p) => (
              <div key={p.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 truncate">{p.name}</p>
                  <p className="text-slate-500">{p.category_name} · Stok {p.total_stock}</p>
                </div>
                <span className="font-mono-nums font-semibold text-slate-900 shrink-0">{p.sold_count} terjual</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Orders & Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Pesanan Terbaru</h2>
            <Link to="/admin/pesanan" className="text-xs text-emerald-700 hover:underline">
              Semua pesanan
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-2.5 px-4 font-semibold">No. Pesanan</th>
                  <th className="py-2.5 px-4 font-semibold">Pelanggan</th>
                  <th className="py-2.5 px-4 font-semibold">Status</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recent_orders.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono font-medium text-slate-900">{o.order_number}</td>
                    <td className="py-2.5 px-4 text-slate-700">{o.customer?.full_name ?? o.shipping_address.recipient_name}</td>
                    <td className="py-2.5 px-4">
                      <OrderStatusText status={o.status} />
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-nums font-semibold text-slate-900">
                      {formatRupiah(o.total_amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Stok Menipis</h2>
            <Link to="/admin/inventaris" className="text-xs text-emerald-700 hover:underline">
              Restok
            </Link>
          </div>
          {data.low_stock_items.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">Semua stok SKU dalam batas aman.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.low_stock_items.map((item) => (
                <div key={item.variant_id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 truncate">{item.product_name}</p>
                    <p className="text-slate-500 font-mono">{item.sku} · {item.variant_name}</p>
                  </div>
                  <span className="font-mono-nums font-bold text-red-700 shrink-0">{item.stock} unit</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
