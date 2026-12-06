import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import type { OrderDetailed } from '../types';
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from '../types';

export function formatRupiah(amount: number | string | null | undefined): string {
  const num = Number(amount ?? 0);
  if (Number.isNaN(num)) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDateID(dateStr: string | null | undefined): string {
  if (!dateStr) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(dateStr));
}

export function formatDateTimeID(dateStr: string | null | undefined): string {
  if (!dateStr) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(dateStr));
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function exportToCSV(filename: string, rows: Array<Record<string, unknown>>): void {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csvLines = [
    headers.join(','),
    ...rows.map((row) =>
      headers
        .map((h) => {
          const val = row[h] ?? '';
          const escaped = String(val).replace(/"/g, '""');
          return `"${escaped}"`;
        })
        .join(','),
    ),
  ];
  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportToExcel(filename: string, sheetName: string, rows: Array<Record<string, unknown>>): void {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  XLSX.writeFile(workbook, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export function downloadOrderInvoicePDF(order: OrderDetailed, storeName = 'LokaKarya'): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  let y = 52;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(storeName.toUpperCase(), 48, y);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('INVOICE RESMI PESANAN', 420, y - 4);
  y += 22;

  doc.setDrawColor(210);
  doc.line(48, y, 547, y);
  y += 22;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`No. Pesanan: ${order.order_number}`, 48, y);
  doc.setFont('helvetica', 'normal');
  doc.text(`Tanggal: ${formatDateTimeID(order.created_at)}`, 360, y);
  y += 18;
  doc.text(`Status Pesanan: ${ORDER_STATUS_LABELS[order.status]}`, 48, y);
  if (order.payment) {
    doc.text(
      `Pembayaran: ${PAYMENT_METHOD_LABELS[order.payment.payment_method]} (${PAYMENT_STATUS_LABELS[order.payment.status]})`,
      360,
      y,
      { maxWidth: 185 },
    );
  }
  y += 28;

  doc.setFont('helvetica', 'bold');
  doc.text('Tujuan Pengiriman:', 48, y);
  y += 16;
  doc.setFont('helvetica', 'normal');
  const addr = order.shipping_address;
  doc.text(`${addr.recipient_name} (${addr.phone})`, 48, y);
  y += 15;
  doc.text(`${addr.full_address}, ${addr.district}, ${addr.city_name}, ${addr.province_name} ${addr.postal_code}`, 48, y, {
    maxWidth: 480,
  });
  y += 32;

  // Table Header
  doc.setFillColor(245, 244, 240);
  doc.rect(48, y - 12, 499, 22, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Produk & Varian', 56, y + 3);
  doc.text('Qty', 340, y + 3);
  doc.text('Harga', 390, y + 3);
  doc.text('Subtotal', 475, y + 3);
  y += 24;

  doc.setFont('helvetica', 'normal');
  for (const item of order.items) {
    doc.text(`${item.product_name} — ${item.variant_name}`, 56, y, { maxWidth: 270 });
    doc.text(String(item.quantity), 344, y);
    doc.text(formatRupiah(item.unit_price), 390, y);
    doc.text(formatRupiah(item.subtotal), 475, y);
    y += 22;
  }

  y += 12;
  doc.line(320, y, 547, y);
  y += 18;

  const summaryRows = [
    ['Subtotal Produk', formatRupiah(order.subtotal)],
    ['Ongkos Kirim', formatRupiah(order.shipping_cost)],
    ['Diskon Voucher', `-${formatRupiah(order.discount_amount)}`],
    ['PPN', formatRupiah(order.tax_amount)],
  ];

  for (const [label, val] of summaryRows) {
    doc.text(label, 340, y);
    doc.text(val, 475, y);
    y += 16;
  }

  y += 4;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Total Pembayaran', 340, y);
  doc.text(formatRupiah(order.total_amount), 475, y);

  doc.save(`Invoice-${order.order_number}.pdf`);
}

export function downloadSalesReportPDF(
  title: string,
  rows: Array<{ label: string; orders: number; revenue: number }>,
): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  let y = 52;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(`LokaKarya — ${title}`, 48, y);
  y += 18;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Dicetak pada: ${formatDateTimeID(new Date().toISOString())}`, 48, y);
  y += 24;

  doc.setFillColor(245, 244, 240);
  doc.rect(48, y - 12, 499, 22, 'F');
  doc.setFont('helvetica', 'bold');
  doc.text('Periode / Kategori', 56, y + 3);
  doc.text('Jumlah Pesanan', 310, y + 3);
  doc.text('Total Omzet', 435, y + 3);
  y += 22;

  doc.setFont('helvetica', 'normal');
  for (const row of rows) {
    if (y > 760) {
      doc.addPage();
      y = 52;
    }
    doc.text(row.label, 56, y);
    doc.text(String(row.orders), 330, y);
    doc.text(formatRupiah(row.revenue), 435, y);
    y += 18;
  }

  doc.save(`${slugify(title)}.pdf`);
}
