import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { adminService } from '../../services/adminService';
import { useToastStore } from '../../store/toastStore';
import type { UserRole } from '../../types';
import { ROLE_LABELS } from '../../types';

const PERMISSION_KEYS = ['products', 'orders', 'returns', 'inventory', 'reviews', 'reports', 'staff', 'settings', 'audit'];

export function AdminStaffPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const { data } = useQuery({
    queryKey: ['admin-staff'],
    queryFn: () => adminService.listStaff(),
  });

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('staff');

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    try {
      await adminService.addStaff({ full_name: fullName, email, password, role });
      setFullName('');
      setEmail('');
      setPassword('');
      queryClient.invalidateQueries({ queryKey: ['admin-staff'] });
      pushToast({ type: 'success', title: 'Akun staf ditambahkan' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Gagal menambah staf', message: (err as Error).message });
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end text-xs">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Nama Staf</label>
          <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-3 py-2 rounded border border-slate-300" />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Email</label>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 rounded border border-slate-300" />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Kata Sandi</label>
          <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3 py-2 rounded border border-slate-300" />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Peran</label>
          <select value={role} onChange={(e) => setRole(e.target.value as UserRole)} className="w-full px-3 py-2 rounded border border-slate-300 bg-white">
            <option value="staff">Staf Operasional</option>
            <option value="admin">Administrator</option>
          </select>
        </div>
        <button type="submit" className="py-2 px-4 rounded bg-slate-900 text-white font-medium">
          Tambah Staf
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <th className="py-3 px-4">Nama &amp; Email</th>
              <th className="py-3 px-4">Role</th>
              <th className="py-3 px-4">Izin Modul</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(data?.staff ?? []).map((s) => (
              <tr key={s.id}>
                <td className="py-3 px-4">
                  <p className="font-semibold text-slate-900">{s.full_name}</p>
                  <p className="text-slate-500">{s.email}</p>
                </td>
                <td className="py-3 px-4">
                  <select
                    value={s.role}
                    onChange={async (e) => {
                      await adminService.updateStaff(s.id, { role: e.target.value as UserRole });
                      queryClient.invalidateQueries({ queryKey: ['admin-staff'] });
                      pushToast({ type: 'success', title: 'Role staf diperbarui' });
                    }}
                    className="px-2.5 py-1 rounded border border-slate-300 bg-white"
                  >
                    <option value="staff">{ROLE_LABELS.staff}</option>
                    <option value="admin">{ROLE_LABELS.admin}</option>
                  </select>
                </td>
                <td className="py-3 px-4">
                  <div className="flex flex-wrap gap-3">
                    {PERMISSION_KEYS.map((key) => {
                      const checked = s.role === 'admin' ? true : Boolean(s.permissions?.[key]);
                      return (
                        <label key={key} className="inline-flex items-center gap-1 capitalize">
                          <input
                            type="checkbox"
                            disabled={s.role === 'admin'}
                            checked={checked}
                            onChange={async (e) => {
                              await adminService.updateStaff(s.id, {
                                permissions: { ...(s.permissions ?? {}), [key]: e.target.checked },
                              });
                              queryClient.invalidateQueries({ queryKey: ['admin-staff'] });
                            }}
                          />
                          <span>{key}</span>
                        </label>
                      );
                    })}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
