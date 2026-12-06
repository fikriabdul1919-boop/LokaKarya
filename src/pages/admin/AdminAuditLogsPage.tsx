import { useQuery } from '@tanstack/react-query';
import { TableSkeleton } from '../../components/Skeletons';
import { adminService } from '../../services/adminService';
import { formatDateTimeID } from '../../utils/format';

export function AdminAuditLogsPage() {
  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: () => adminService.listAuditLogs(),
  });

  if (isLoading) return <TableSkeleton rows={6} cols={5} />;

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <th className="py-3 px-4 font-semibold">Waktu</th>
              <th className="py-3 px-4 font-semibold">Aktor</th>
              <th className="py-3 px-4 font-semibold">Aksi</th>
              <th className="py-3 px-4 font-semibold">Entitas</th>
              <th className="py-3 px-4 font-semibold">Detail</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map((log) => (
              <tr key={log.id}>
                <td className="py-2.5 px-4 text-slate-500 whitespace-nowrap">{formatDateTimeID(log.created_at)}</td>
                <td className="py-2.5 px-4 text-slate-900">{log.actor_email ?? 'Sistem'}</td>
                <td className="py-2.5 px-4 font-mono font-semibold text-slate-800">{log.action}</td>
                <td className="py-2.5 px-4 font-mono text-slate-600">{log.entity_type}</td>
                <td className="py-2.5 px-4 font-mono text-slate-500 max-w-xs truncate">
                  {log.new_data ? JSON.stringify(log.new_data) : '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
