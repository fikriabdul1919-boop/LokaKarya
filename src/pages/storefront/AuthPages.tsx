import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { authService } from '../../services/authService';
import { useToastStore } from '../../store/toastStore';

const loginSchema = z.object({
  email: z.string().email('Format email tidak valid'),
  password: z.string().min(6, 'Kata sandi minimal 6 karakter'),
});

const registerSchema = z.object({
  full_name: z.string().min(2, 'Nama lengkap minimal 2 karakter'),
  email: z.string().email('Format email tidak valid'),
  phone: z.string().optional(),
  password: z.string().min(6, 'Kata sandi minimal 6 karakter'),
});

export function LoginPage() {
  const navigate = useNavigate();
  const pushToast = useToastStore((s) => s.push);
  const [errorMsg, setErrorMsg] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });

  async function onSubmit(values: z.infer<typeof loginSchema>) {
    setErrorMsg('');
    try {
      const user = await authService.login(values.email, values.password);
      pushToast({ type: 'success', title: `Selamat datang, ${user.full_name}` });
      navigate(user.role === 'customer' ? '/' : '/admin');
    } catch (e) {
      setErrorMsg((e as Error).message);
    }
  }

  async function handleGoogle() {
    try {
      await authService.loginWithGoogle();
    } catch (e) {
      setErrorMsg((e as Error).message);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white border border-zinc-200 rounded-lg p-7 space-y-6">
        <div>
          <h1 className="font-display text-2xl font-semibold text-zinc-900">Masuk ke LokaKarya</h1>
          <p className="text-sm text-zinc-600 mt-1">Kelola keranjang, pesanan, dan alamat pengiriman Anda.</p>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{errorMsg}</div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">Email</label>
            <input
              type="email"
              {...register('email')}
              className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-900"
              placeholder="nama@email.com"
            />
            {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-zinc-700">Kata Sandi</label>
              <Link to="/reset-password" className="text-xs text-emerald-900 hover:underline">
                Lupa sandi?
              </Link>
            </div>
            <input
              type="password"
              {...register('password')}
              className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-900"
              placeholder="Minimal 6 karakter"
            />
            {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 rounded-lg bg-emerald-900 text-white text-sm font-medium hover:bg-emerald-950 disabled:opacity-50"
          >
            {isSubmitting ? 'Memproses...' : 'Masuk'}
          </button>
        </form>

        <button
          type="button"
          onClick={handleGoogle}
          className="w-full py-2.5 rounded-lg border border-zinc-300 bg-white text-sm font-medium text-zinc-800 hover:bg-zinc-50"
        >
          Lanjutkan dengan Google
        </button>

        <div className="text-xs text-center text-zinc-600 pt-2 border-t border-zinc-100 space-y-2">
          <p>
            Belum punya akun?{' '}
            <Link to="/daftar" className="font-semibold text-emerald-900 hover:underline">
              Daftar Sekarang
            </Link>
          </p>
          <p>
            Staf atau Pengelola?{' '}
            <Link to="/admin/login" className="font-semibold text-zinc-900 hover:underline">
              Masuk Panel Admin
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const pushToast = useToastStore((s) => s.push);
  const [errorMsg, setErrorMsg] = useState('');
  const [verifyNotice, setVerifyNotice] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof registerSchema>>({ resolver: zodResolver(registerSchema) });

  async function onSubmit(values: z.infer<typeof registerSchema>) {
    setErrorMsg('');
    try {
      const res = await authService.register(values);
      if (res.needsVerification) {
        setVerifyNotice(true);
        return;
      }
      pushToast({ type: 'success', title: 'Pendaftaran berhasil', message: 'Akun Anda telah aktif.' });
      navigate('/');
    } catch (e) {
      setErrorMsg((e as Error).message);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white border border-zinc-200 rounded-lg p-7 space-y-6">
        <div>
          <h1 className="font-display text-2xl font-semibold text-zinc-900">Buat Akun Pembeli</h1>
          <p className="text-sm text-zinc-600 mt-1">Nikmati kemudahan pelacakan resi dan simpan produk favorit.</p>
        </div>

        {verifyNotice ? (
          <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
            <p className="font-semibold">Verifikasi Email Dikirim</p>
            <p className="mt-1 text-xs">Silakan cek kotak masuk email Anda dan klik tautan verifikasi sebelum login.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {errorMsg && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{errorMsg}</div>
            )}
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Nama Lengkap</label>
              <input
                type="text"
                {...register('full_name')}
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm"
                placeholder="Nama lengkap Anda"
              />
              {errors.full_name && <p className="text-xs text-red-600 mt-1">{errors.full_name.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Email</label>
              <input
                type="email"
                {...register('email')}
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm"
                placeholder="nama@email.com"
              />
              {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Nomor Telepon / WhatsApp</label>
              <input
                type="tel"
                {...register('phone')}
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm"
                placeholder="0812xxxxxxxx"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Kata Sandi</label>
              <input
                type="password"
                {...register('password')}
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm"
                placeholder="Minimal 6 karakter"
              />
              {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>}
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 rounded-lg bg-emerald-900 text-white text-sm font-medium hover:bg-emerald-950"
            >
              {isSubmitting ? 'Mendaftar...' : 'Daftar Akun'}
            </button>
          </form>
        )}

        <p className="text-xs text-center text-zinc-600 pt-2 border-t border-zinc-100">
          Sudah memiliki akun?{' '}
          <Link to="/login" className="font-semibold text-emerald-900 hover:underline">
            Masuk di sini
          </Link>
        </p>
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authService.resetPassword(email);
      setMsg(res);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white border border-zinc-200 rounded-lg p-7 space-y-5">
        <h1 className="font-display text-2xl font-semibold text-zinc-900">Atur Ulang Kata Sandi</h1>
        <p className="text-sm text-zinc-600">Masukkan email terdaftar untuk menerima tautan pemulihan akun.</p>
        {msg ? (
          <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">{msg}</div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-emerald-900 text-white text-sm font-medium"
            >
              {loading ? 'Mengirim...' : 'Kirim Tautan Pemulihan'}
            </button>
          </form>
        )}
        <Link to="/login" className="block text-center text-xs text-emerald-900 hover:underline">
          Kembali ke halaman login
        </Link>
      </div>
    </div>
  );
}
