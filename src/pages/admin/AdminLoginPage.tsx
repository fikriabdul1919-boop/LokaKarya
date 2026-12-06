import { useQuery } from '@tanstack/react-query';
import { ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authService } from '../../services/authService';
import { useToastStore } from '../../store/toastStore';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const pushToast = useToastStore((s) => s.push);

  const { data: bootstrap, refetch } = useQuery({
    queryKey: ['admin-bootstrap-status'],
    queryFn: () => authService.getAdminBootstrapStatus(),
  });

  const [fullName, setFullName] = useState('Administrator Utama');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const needsFirstClaim = bootstrap && !bootstrap.hasAdmin && !bootstrap.hasEnvPasscode;

  async function handleClaimAdmin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await authService.claimFirstAdmin({ full_name: fullName, email, password });
      await refetch();
      pushToast({ type: 'success', title: 'Akun Admin Utama dibuat' });
      navigate('/admin');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await authService.login(email, password);
      if (!['admin', 'staff'].includes(user.role)) {
        await authService.logout();
        setError('Akun ini bukan akun staf atau administrator.');
        return;
      }
      pushToast({ type: 'success', title: `Masuk sebagai ${user.full_name}` });
      navigate('/admin');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-7 space-y-6 shadow-2xl">
        <div className="flex items-center gap-2.5 text-slate-900">
          <ShieldCheck className="w-6 h-6 text-emerald-700" />
          <div>
            <h1 className="text-xl font-bold">{needsFirstClaim ? 'Klaim Akun Admin Pertama' : 'Portal Admin LokaKarya'}</h1>
            <p className="text-xs text-slate-500">
              {needsFirstClaim
                ? 'Buat kredensial administrator utama untuk mengelola toko.'
                : 'Masuk dengan akun staf atau administrator.'}
            </p>
          </div>
        </div>

        {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}

        <form onSubmit={needsFirstClaim ? handleClaimAdmin : handleLogin} className="space-y-4">
          {needsFirstClaim && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Administrator</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@lokakarya.id"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Kata Sandi</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-50"
          >
            {loading ? 'Memproses...' : needsFirstClaim ? 'Aktifkan Akun Admin' : 'Masuk Dashboard'}
          </button>
        </form>

        <div className="text-center pt-2 border-t border-slate-100">
          <Link to="/" className="text-xs text-slate-600 hover:text-slate-900">
            ← Kembali ke Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
