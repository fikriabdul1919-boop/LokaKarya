import { useState } from 'react';
import { useToastStore } from '../../store/toastStore';

export function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="font-display text-3xl sm:text-4xl font-semibold text-zinc-900">Tentang LokaKarya</h1>
      <p className="text-base text-zinc-700 leading-relaxed">
        LokaKarya mempertemukan pengrajin kriya, studio keramik, penjahit linen, dan bengkel kayu Nusantara dengan penikmat desain harian di seluruh Indonesia. Setiap produk melalui kurasi ketat atas keaslian material, ketahanan pakai, dan keadilan rantai pasok lokal.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-zinc-200">
        <div>
          <p className="font-mono-nums text-2xl font-bold text-emerald-900">24+</p>
          <p className="text-sm text-zinc-600 mt-1">Studio pengrajin mitra di Jawa &amp; Bali</p>
        </div>
        <div>
          <p className="font-mono-nums text-2xl font-bold text-emerald-900">100%</p>
          <p className="text-sm text-zinc-600 mt-1">Material alami tersertifikasi &amp; ramah lingkungan</p>
        </div>
        <div>
          <p className="font-mono-nums text-2xl font-bold text-emerald-900">7 Hari</p>
          <p className="text-sm text-zinc-600 mt-1">Garansi retur bila terjadi kendala pengiriman</p>
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const pushToast = useToastStore((s) => s.push);
  const [sent, setSent] = useState(false);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="font-display text-3xl font-semibold text-zinc-900">Hubungi Kami</h1>
      <p className="text-sm text-zinc-600">
        Butuh bantuan terkait pesanan, kolaborasi studio, atau pengadaan korporat? Tim kami siap membantu Senin–Sabtu, 09.00–17.00 WIB.
      </p>
      <div className="bg-white border border-zinc-200 rounded-lg p-6 space-y-4">
        <div className="text-sm text-zinc-700 space-y-1">
          <p><strong>Email:</strong> halo@lokakarya.id</p>
          <p><strong>Telepon:</strong> +62 21 5088 9210</p>
          <p><strong>Studio Showroom:</strong> Jl. Kemang Raya No. 48, Jakarta Selatan</p>
        </div>
        {sent ? (
          <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
            Pesan Anda telah kami terima. Tim dukungan akan merespons dalam 1 hari kerja.
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSent(true);
              pushToast({ type: 'success', title: 'Pesan terkirim' });
            }}
            className="space-y-3 pt-4 border-t border-zinc-100"
          >
            <input required placeholder="Nama Anda" className="w-full px-3.5 py-2 rounded-lg border border-zinc-300 text-sm" />
            <input required type="email" placeholder="Email Anda" className="w-full px-3.5 py-2 rounded-lg border border-zinc-300 text-sm" />
            <textarea required rows={4} placeholder="Pesan atau pertanyaan Anda..." className="w-full px-3.5 py-2 rounded-lg border border-zinc-300 text-sm" />
            <button type="submit" className="px-5 py-2.5 rounded-lg bg-emerald-900 text-white text-sm font-medium">
              Kirim Pesan
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function FaqPage() {
  const faqs = [
    { q: 'Berapa lama waktu pengemasan pesanan?', a: 'Pesanan yang terverifikasi sebelum pukul 14.00 WIB akan dikemas dan diserahkan ke kurir di hari kerja yang sama.' },
    { q: 'Bagaimana cara melacak nomor resi?', a: 'Masuk ke halaman Pesanan Saya dan pilih nomor pesanan Anda. Nomor resi beserta riwayat kurir tampil otomatis setelah dikirim.' },
    { q: 'Apakah produk keramik aman dikirim ke luar kota?', a: 'Ya, seluruh produk pecah belah dikemas menggunakan kayu pelindung atau double-wall bubble wrap bergaransi.' },
    { q: 'Bagaimana prosedur pengajuan retur?', a: 'Setelah pesanan tiba, klik tombol Ajukan Retur pada detail pesanan maksimal 7 hari setelah diterima dengan melampirkan deskripsi kendala.' },
  ];
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="font-display text-3xl font-semibold text-zinc-900">Pertanyaan Umum (FAQ)</h1>
      <div className="divide-y divide-zinc-200 bg-white border border-zinc-200 rounded-lg">
        {faqs.map((f) => (
          <div key={f.q} className="p-5">
            <h2 className="text-sm font-semibold text-zinc-900">{f.q}</h2>
            <p className="text-sm text-zinc-600 mt-1.5 leading-relaxed">{f.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-4">
      <h1 className="font-display text-3xl font-semibold text-zinc-900">Syarat &amp; Ketentuan</h1>
      <p className="text-sm text-zinc-700 leading-relaxed">
        Dengan melakukan pemesanan di LokaKarya, pembeli menyetujui ketepatan informasi alamat pengiriman, batas waktu pembayaran 1×24 jam, serta kebijakan pengembalian barang rusak dalam 7 hari kalender sejak barang diterima.
      </p>
      <p className="text-sm text-zinc-700 leading-relaxed">
        Harga seluruh produk tertera dalam mata uang Rupiah (IDR) dan dikenakan Pajak Pertambahan Nilai (PPN) sesuai ketentuan perpajakan yang berlaku di Indonesia.
      </p>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-4">
      <h1 className="font-display text-3xl font-semibold text-zinc-900">Kebijakan Privasi</h1>
      <p className="text-sm text-zinc-700 leading-relaxed">
        LokaKarya melindungi data pribadi Anda termasuk nama, alamat pengiriman, nomor telepon, dan riwayat transaksi menggunakan enkripsi standar industri dan Row Level Security (RLS) pada basis data PostgreSQL.
      </p>
      <p className="text-sm text-zinc-700 leading-relaxed">
        Kami tidak pernah menjual data pribadi pelanggan kepada pihak ketiga dan hanya membagikan detail pengiriman kepada mitra kurir resmi yang Anda pilih saat checkout.
      </p>
    </div>
  );
}
