import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { TableSkeleton } from '../../components/Skeletons';
import { ReturnStatusText } from '../../components/StatusText';
import { adminService } from '../../services/adminService';
import { useToastStore } from '../../store/toastStore';
import type { ReturnStatus } from '../../types';
import { formatDateTimeID, formatRupiah } from '../../utils/format';

export function AdminReturnsPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const { data: returns = [], isLoading } = useQuery({
    queryKey: ['admin-returns'],
    queryFn: () => adminService.listReturns(),
  });
  const [noteById, setNoteById] = useState<Record<string, string>>({});

  async function process(id: string, status: ReturnStatus) {
    await adminService.processReturn(id, status, noteById[id] ?? '');
    queryClient.invalidateQueries({ queryKey: ['admin-returns'] });
    queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
    pushToast({ type: 'success', title: `Pengajuan retur diperbarui (${status})` });
  }

  return (
    <div className="space-y-4">
      {isLoading ? (
        <TableSkeleton rows={4} cols={5} />
      ) : returns.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-12 text-center text-sm text-slate-500">
          Belum ada pengajuan retur atau refund.
        </div>
      ) : (
        <div className="space-y-3">
          {returns.map((r) => (
            <div key={r.id} className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-slate-500">
                  <span className="font-mono font-semibold text-slate-900">{r.order?.order_number}</span>
                  <span> · {r.user?.full_name} · {formatDateTimeID(r.created_at)}</span>
                </div>
                <ReturnStatusText status={r.status} />
              </div>

              <div className="text-sm">
                <p className="font-semibold text-slate-900">{r.reason}</p>
                <p className="text-slate-600 mt-1">{r.description}</p>
                <p className="font-mono-nums text-xs text-slate-700 mt-1.5">
                  Nilai Refund: <strong>{formatRupiah(r.refund_amount)}</strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                <input
                  value={noteById[r.id] ?? r.admin_note ?? ''}
                  onChange={(e) => setNoteById({ ...noteById, [r.id]: e.target.value })}
                  placeholder="Catatan admin..."
                  className="flex-1 min-w-[200px] px-3 py-1.5 rounded border border-slate-300 text-xs"
                />
                <button
                  type="button"
                  onClick={() => process(r.id, 'approved')}
                  className="px-3 py-1.5 rounded bg-emerald-700 text-white text-xs font-medium"
                >
                  Setujui
                </button>
                <button
                  type="button"
                  onClick={() => process(r.id, 'refunded')}
                  className="px-3 py-1.5 rounded bg-slate-900 text-white text-xs font-medium"
                >
                  Tandai Refunded
                </button>
                <button
                  type="button"
                  onClick={() => process(r.id, 'rejected')}
                  className="px-3 py-1.5 rounded border border-red-200 text-red-700 text-xs font-medium"
                >
                  Tolak
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
