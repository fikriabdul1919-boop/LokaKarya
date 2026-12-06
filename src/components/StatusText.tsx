import { AlertCircle, CheckCircle2, Clock, PackageCheck, Truck, XCircle } from 'lucide-react';
import type { OrderStatus, PaymentStatus, ReturnStatus } from '../types';
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS, RETURN_STATUS_LABELS } from '../types';

export function OrderStatusText({ status }: { status: OrderStatus }) {
  const map: Record<OrderStatus, { color: string; icon: typeof Clock }> = {
    pending_payment: { color: 'text-amber-700', icon: Clock },
    waiting_verification: { color: 'text-amber-700', icon: AlertCircle },
    processing: { color: 'text-sky-700', icon: PackageCheck },
    shipped: { color: 'text-indigo-700', icon: Truck },
    delivered: { color: 'text-emerald-700', icon: CheckCircle2 },
    completed: { color: 'text-emerald-700', icon: CheckCircle2 },
    cancelled: { color: 'text-red-700', icon: XCircle },
    refunded: { color: 'text-slate-600', icon: XCircle },
  };
  const cfg = map[status];
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${cfg.color}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{ORDER_STATUS_LABELS[status]}</span>
    </span>
  );
}

export function PaymentStatusText({ status }: { status: PaymentStatus }) {
  const color =
    status === 'paid' ? 'text-emerald-700' : status === 'pending' ? 'text-amber-700' : 'text-red-700';
  return <span className={`text-xs font-medium whitespace-nowrap ${color}`}>{PAYMENT_STATUS_LABELS[status]}</span>;
}

export function ReturnStatusText({ status }: { status: ReturnStatus }) {
  const color =
    status === 'approved' || status === 'refunded'
      ? 'text-emerald-700'
      : status === 'pending'
        ? 'text-amber-700'
        : 'text-red-700';
  return <span className={`text-xs font-medium whitespace-nowrap ${color}`}>{RETURN_STATUS_LABELS[status]}</span>;
}
