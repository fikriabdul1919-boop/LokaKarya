import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { TableSkeleton } from '../../components/Skeletons';
import { adminService } from '../../services/adminService';
import { useToastStore } from '../../store/toastStore';
import { formatDateID, formatRupiah } from '../../utils/format';

export function AdminCustomersPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const { data: customers = [], isLoading } = useQuery({
    queryKey: ['admin-customers'],
    queryFn: () => adminService.listCustomers(),
  });

  const [target, setTarget] = useState<{ id: string; name: string; nextBlock: boolean } | null>(null);

  return (
    <div className="space-y-4">
      {isLoading ? (
        <TableSkeleton rows={5} cols={6} />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-3 px-4 font-semibold">Pelanggan</th>
                  <th className="py-3 px-4 font-semibold">Telepon</th>
                  <th className="py-3 px-4 font-semibold">Terdaftar</th>
                  <th className="py-3 px-4 font-semibold text-right">Pesanan</th>
                  <th className="py-3 px-4 font-semibold text-right">Total Belanja</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4">
                      <p className="font-semibold text-slate-900">{c.full_name}</p>
                      <p className="text-slate-500">{c.email}</p>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-600">{c.phone ?? '-'}</td>
                    <td className="py-2.5 px-4 text-slate-500">{formatDateID(c.created_at)}</td>
                    <td className="py-2.5 px-4 text-right font-mono-nums">{c.orders_count}</td>
                    <td className="py-2.5 px-4 text-right font-mono-nums font-medium">{formatRupiah(c.total_spent)}</td>
                    <td className="py-2.5 px-4">
                      <span className={c.is_blocked ? 'text-red-700 font-medium' : 'text-emerald-700 font-medium'}>
                        {c.is_blocked ? 'Diblokir' : 'Aktif'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setTarget({ id: c.id, name: c.full_name, nextBlock: !c.is_blocked })}
                        className={`font-medium hover:underline ${c.is_blocked ? 'text-emerald-700' : 'text-red-600'}`}
                      >
                        {c.is_blocked ? 'Aktifkan' : 'Blokir'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(target)}
        title={target?.nextBlock ? `Blokir ${target.name}?` : `Aktifkan kembali ${target?.name}?`}
        description="Perubahan status akses pelanggan akan langsung berlaku."
        confirmLabel={target?.nextBlock ? 'Blokir Akun' : 'Aktifkan Akun'}
        danger={Boolean(target?.nextBlock)}
        onConfirm={async () => {
          if (target) {
            await adminService.toggleBlockCustomer(target.id, target.nextBlock);
            queryClient.invalidateQueries({ queryKey: ['admin-customers'] });
            pushToast({ type: 'info', title: 'Status pelanggan diperbarui' });
          }
          setTarget(null);
        }}
        onCancel={() => setTarget(null)}
      />
    </div>
  );
}
