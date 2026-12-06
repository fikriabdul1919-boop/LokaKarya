import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import { useState } from 'react';
import { adminService } from '../../services/adminService';
import { useToastStore } from '../../store/toastStore';
import { formatDateTimeID } from '../../utils/format';

export function AdminReviewsPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const { data: reviews = [] } = useQuery({
    queryKey: ['admin-reviews'],
    queryFn: () => adminService.listReviews(),
  });
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  return (
    <div className="space-y-4">
      {reviews.map((r) => (
        <div key={r.id} className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <span className="font-semibold text-slate-900">{r.user?.full_name}</span>
              <span className="text-slate-500"> pada </span>
              <span className="font-medium text-slate-800">{r.product?.name ?? 'Produk'}</span>
              <span className="text-slate-400"> · {formatDateTimeID(r.created_at)}</span>
            </div>
            <button
              type="button"
              onClick={async () => {
                await adminService.moderateReview(r.id, { is_approved: !r.is_approved });
                queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
                pushToast({ type: 'info', title: r.is_approved ? 'Ulasan disembunyikan' : 'Ulasan ditampilkan' });
              }}
              className={`px-2.5 py-1 rounded border text-xs font-medium ${
                r.is_approved ? 'border-emerald-200 text-emerald-700' : 'border-slate-300 text-slate-500'
              }`}
            >
              {r.is_approved ? 'Ditampilkan' : 'Disembunyikan'}
            </button>
          </div>

          <div className="flex items-center gap-1">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} className={`w-3.5 h-3.5 ${i < r.rating ? 'fill-amber-500 text-amber-500' : 'text-slate-300'}`} />
            ))}
          </div>

          <p className="text-sm text-slate-800">{r.comment}</p>

          <div className="flex gap-2 pt-2 border-t border-slate-100">
            <input
              value={replyText[r.id] ?? r.admin_reply ?? ''}
              onChange={(e) => setReplyText({ ...replyText, [r.id]: e.target.value })}
              placeholder="Tulis balasan resmi toko..."
              className="flex-1 px-3 py-1.5 rounded border border-slate-300 text-xs"
            />
            <button
              type="button"
              onClick={async () => {
                await adminService.moderateReview(r.id, { admin_reply: replyText[r.id] ?? '' });
                queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
                pushToast({ type: 'success', title: 'Balasan ulasan disimpan' });
              }}
              className="px-3.5 py-1.5 rounded bg-slate-900 text-white text-xs font-medium"
            >
              Balas
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
