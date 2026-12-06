import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { OrderStatusText } from '../../components/StatusText';
import { orderService } from '../../services/orderService';
import { useAuthStore } from '../../store/authStore';
import { formatDateTimeID, formatRupiah } from '../../utils/format';

export function OrdersPage() {
  const user = useAuthStore((s) => s.user);
  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['orders', user?.id],
    queryFn: () => orderService.listMyOrders(),
    enabled: Boolean(user),
  });

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-semibold text-zinc-900">Riwayat Pesanan</h1>
        <p className="text-sm text-zinc-600 mt-2">Masuk untuk melihat status pesanan dan melacak pengiriman Anda.</p>
        <Link to="/login" className="inline-block mt-4 px-5 py-2.5 rounded-lg bg-emerald-900 text-white text-sm">
          Masuk
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <h1 className="font-display text-3xl font-semibold text-zinc-900">Riwayat Pesanan</h1>

      {isLoading ? (
        <div className="h-48 bg-zinc-200/60 rounded-lg animate-pulse" />
      ) : orders.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-lg py-16 text-center">
          <p className="text-sm text-zinc-600">Anda belum memiliki transaksi pesanan.</p>
          <Link to="/katalog" className="inline-block mt-4 px-5 py-2.5 rounded-lg bg-emerald-900 text-white text-sm">
            Belanja Sekarang
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Link
              key={order.id}
              to={`/pesanan/${order.id}`}
              className="block bg-white border border-zinc-200 rounded-lg p-5 hover:border-zinc-400 transition-colors"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-100">
                <div className="flex items-center gap-3 text-xs text-zinc-500">
                  <span className="font-mono font-semibold text-zinc-900">{order.order_number}</span>
                  <span>·</span>
                  <span>{formatDateTimeID(order.created_at)}</span>
                </div>
                <OrderStatusText status={order.status} />
              </div>

              <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-sm text-zinc-700">
                  <p className="font-medium text-zinc-900">
                    {order.items[0]?.product_name}
                    {order.items.length > 1 ? ` dan ${order.items.length - 1} produk lainnya` : ''}
                  </p>
                  {order.shipment?.tracking_number && (
                    <p className="text-xs text-zinc-500 font-mono mt-0.5">
                      Resi {order.shipment.courier_name}: {order.shipment.tracking_number}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-xs text-zinc-500">Total Pembayaran</p>
                  <p className="font-mono-nums text-base font-bold text-zinc-900">{formatRupiah(order.total_amount)}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
