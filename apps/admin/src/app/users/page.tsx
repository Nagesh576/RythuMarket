'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { BadgeCheck, ShieldCheck, UserPlus } from 'lucide-react';
import { STORAGE_BUCKETS } from '@rythumarket/database';
import { getAdminSupabase } from '@/lib/supabase/client';
import { logAdminAction } from '@/lib/audit';
import { useAdmin } from '@/components/providers/AdminProvider';

function UsersManagementContent() {
  const searchParams = useSearchParams();
  const { user, isSuperAdmin, toast } = useAdmin();
  const [tab, setTab] = useState(searchParams.get('tab') ?? 'all');
  const [profiles, setProfiles] = useState<
    { id: string; full_name: string; email: string | null; phone: string | null; is_active: boolean; created_at: string }[]
  >([]);
  const [farmers, setFarmers] = useState<
    { id: string; user_id: string; farm_name: string; verification_status: string; district?: { name: string } | null }[]
  >([]);
  const [verifications, setVerifications] = useState<
    { id: string; farmer_id: string; document_type: string; storage_path: string; status: string; farmer?: { farm_name: string } | null }[]
  >([]);
  const [adminRoles, setAdminRoles] = useState<{ id: string; slug: string; name: string }[]>([]);
  const [assignedAdmins, setAssignedAdmins] = useState<
    { id: string; user_id: string; is_active: boolean; profile?: { full_name: string; email: string } | null; role?: { name: string } | null }[]
  >([]);
  const [assignUserId, setAssignUserId] = useState('');
  const [assignRoleId, setAssignRoleId] = useState('');

  const loadData = useCallback(async () => {
    const supabase = getAdminSupabase();
    if (!supabase) return;
    const [pRes, fRes, vRes, rRes, aRes] = await Promise.all([
      supabase.from('profiles').select('id, full_name, email, phone, is_active, created_at').order('created_at', { ascending: false }).limit(100),
      supabase.from('farmer_profiles').select('id, user_id, farm_name, verification_status, district:districts(name)').order('created_at', { ascending: false }),
      supabase.from('farmer_verifications').select('id, farmer_id, document_type, storage_path, status, farmer:farmer_profiles(farm_name)').order('created_at', { ascending: false }),
      supabase.from('admin_roles').select('id, slug, name').order('name'),
      supabase.from('admin_user_roles').select('id, user_id, is_active, profile:profiles(full_name, email), role:admin_roles(name)'),
    ]);
    setProfiles((pRes.data ?? []) as typeof profiles);
    setFarmers((fRes.data ?? []) as unknown as typeof farmers);
    setVerifications((vRes.data ?? []) as unknown as typeof verifications);
    const rolesList = (rRes.data ?? []) as typeof adminRoles;
    setAdminRoles(rolesList);
    if (!assignRoleId && rolesList[0]) setAssignRoleId(rolesList[0].id);
    setAssignedAdmins((aRes.data ?? []) as unknown as typeof assignedAdmins);
  }, [assignRoleId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const toggleUserActive = async (profile: { id: string; is_active: boolean; email: string | null }) => {
    const supabase = getAdminSupabase();
    if (!supabase || !user) return;
    const next = !profile.is_active;
    await supabase.from('profiles').update({ is_active: next }).eq('id', profile.id);
    await logAdminAction(supabase, {
      actorId: user.id,
      action: next ? 'reactivate_user' : 'suspend_user',
      entityType: 'profiles',
      entityId: profile.id,
      previousValue: { is_active: profile.is_active },
      updatedValue: { is_active: next },
    });
    toast(`Account ${profile.email ?? profile.id} ${next ? 'reactivated' : 'suspended'}.`);
    await loadData();
  };

  const reviewFarmer = async (verifId: string, farmerId: string, decision: 'verified' | 'rejected') => {
    const supabase = getAdminSupabase();
    if (!supabase || !user) return;
    await Promise.all([
      supabase
        .from('farmer_verifications')
        .update({ status: decision, reviewed_by: user.id, reviewed_at: new Date().toISOString() })
        .eq('id', verifId),
      supabase
        .from('farmer_profiles')
        .update({
          verification_status: decision,
          verified_at: decision === 'verified' ? new Date().toISOString() : null,
        })
        .eq('id', farmerId),
    ]);
    await logAdminAction(supabase, {
      actorId: user.id,
      action: `farmer_verification_${decision}`,
      entityType: 'farmer_profiles',
      entityId: farmerId,
      updatedValue: { verification_status: decision },
    });
    toast(`Farmer verification marked as ${decision}.`);
    await loadData();
  };

  const openSignedDoc = async (path: string) => {
    const supabase = getAdminSupabase();
    if (!supabase) return;
    const { data } = await supabase.storage
      .from(STORAGE_BUCKETS.VERIFICATION_DOCUMENTS)
      .createSignedUrl(path, 120);
    if (data?.signedUrl) window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  };

  const assignAdminRole = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getAdminSupabase();
    if (!supabase || !user || !isSuperAdmin || !assignUserId || !assignRoleId) return;
    const { error } = await supabase.from('admin_user_roles').upsert(
      { user_id: assignUserId, role_id: assignRoleId, assigned_by: user.id, is_active: true },
      { onConflict: 'user_id,role_id' }
    );
    if (error) {
      toast(error.message, 'error');
      return;
    }
    await logAdminAction(supabase, {
      actorId: user.id,
      action: 'assign_admin_role',
      entityType: 'admin_user_roles',
      entityId: assignUserId,
      updatedValue: { role_id: assignRoleId },
    });
    toast('Administrator role assigned.');
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-forest-dark dark:text-white">
          User, Farmer &amp; Administrator Management
        </h1>
        <p className="text-xs text-gray-500">
          Manage accounts, verify Telangana farmers, and provision RBAC administrators (Super Admin only)
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: `All Users (${profiles.length})` },
          { id: 'farmers', label: `Farmers (${farmers.length})` },
          { id: 'verification', label: `Verifications (${verifications.length})` },
          { id: 'admins', label: `Administrators (${assignedAdmins.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
              tab === t.id ? 'bg-forest text-white' : 'border border-forest/15 bg-white text-gray-600 dark:bg-[#102117] dark:text-gray-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'all' && (
        <div className="overflow-x-auto rounded-2xl border border-forest/10 bg-white shadow-sm dark:border-white/10 dark:bg-[#102117]">
          <table className="w-full text-left text-xs">
            <thead className="bg-forest-soft/60 uppercase text-forest-dark">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest/10">
              {profiles.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-bold">{p.full_name || '—'}</td>
                  <td className="px-4 py-3">{p.email ?? '—'}</td>
                  <td className="px-4 py-3">{p.phone ?? '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 font-bold ${p.is_active ? 'bg-forest-soft text-forest-dark' : 'bg-red-100 text-red-700'}`}>
                      {p.is_active ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleUserActive(p)}
                      className="rounded-lg border border-forest/20 px-2.5 py-1 font-bold text-forest-dark hover:bg-forest-soft"
                    >
                      {p.is_active ? 'Suspend' : 'Reactivate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'farmers' && (
        <div className="overflow-x-auto rounded-2xl border border-forest/10 bg-white shadow-sm dark:border-white/10 dark:bg-[#102117]">
          <table className="w-full text-left text-xs">
            <thead className="bg-forest-soft/60 uppercase text-forest-dark">
              <tr>
                <th className="px-4 py-3">Farm Name</th>
                <th className="px-4 py-3">District</th>
                <th className="px-4 py-3">Verification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest/10">
              {farmers.map((f) => (
                <tr key={f.id}>
                  <td className="px-4 py-3 font-bold">{f.farm_name}</td>
                  <td className="px-4 py-3">{f.district?.name ?? 'Telangana'}</td>
                  <td className="px-4 py-3 capitalize">
                    <span className="inline-flex items-center gap-1 rounded-full bg-forest-soft px-2.5 py-0.5 font-bold text-forest-dark">
                      <BadgeCheck className="h-3.5 w-3.5" /> {f.verification_status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'verification' && (
        <div className="overflow-x-auto rounded-2xl border border-forest/10 bg-white shadow-sm dark:border-white/10 dark:bg-[#102117]">
          <table className="w-full text-left text-xs">
            <thead className="bg-forest-soft/60 uppercase text-forest-dark">
              <tr>
                <th className="px-4 py-3">Farm</th>
                <th className="px-4 py-3">Document</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Protected File</th>
                <th className="px-4 py-3">Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest/10">
              {verifications.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                    No verification documents pending review.
                  </td>
                </tr>
              ) : (
                verifications.map((v) => (
                  <tr key={v.id}>
                    <td className="px-4 py-3 font-bold">{v.farmer?.farm_name ?? v.farmer_id}</td>
                    <td className="px-4 py-3 capitalize">{v.document_type.replace(/_/g, ' ')}</td>
                    <td className="px-4 py-3 capitalize">{v.status}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => openSignedDoc(v.storage_path)}
                        className="font-bold text-forest underline"
                      >
                        Signed URL (2m)
                      </button>
                    </td>
                    <td className="px-4 py-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => reviewFarmer(v.id, v.farmer_id, 'verified')}
                        className="rounded-lg bg-forest px-2.5 py-1 font-bold text-white"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => reviewFarmer(v.id, v.farmer_id, 'rejected')}
                        className="rounded-lg bg-red-600 px-2.5 py-1 font-bold text-white"
                      >
                        Reject
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'admins' && (
        <div className="space-y-5">
          {isSuperAdmin && (
            <form
              onSubmit={assignAdminRole}
              className="flex flex-wrap items-end gap-3 rounded-2xl border border-forest/15 bg-white p-5 shadow-sm dark:bg-[#102117]"
            >
              <div className="flex-1 min-w-[200px]">
                <label className="text-xs font-bold">Select Registered User</label>
                <select
                  value={assignUserId}
                  onChange={(e) => setAssignUserId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3 py-2 text-xs"
                >
                  <option value="">Choose user...</option>
                  {profiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.full_name} ({p.email})
                    </option>
                  ))}
                </select>
              </div>
              <div className="w-56">
                <label className="text-xs font-bold">Admin Role</label>
                <select
                  value={assignRoleId}
                  onChange={(e) => setAssignRoleId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3 py-2 text-xs"
                >
                  {adminRoles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-xs font-bold text-white"
              >
                <UserPlus className="h-4 w-4" /> Assign Admin Role
              </button>
            </form>
          )}

          <div className="overflow-x-auto rounded-2xl border border-forest/10 bg-white shadow-sm dark:bg-[#102117]">
            <table className="w-full text-left text-xs">
              <thead className="bg-forest-soft/60 uppercase text-forest-dark">
                <tr>
                  <th className="px-4 py-3">Administrator</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Assigned Role</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-forest/10">
                {assignedAdmins.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-3 font-bold">{a.profile?.full_name ?? a.user_id}</td>
                    <td className="px-4 py-3">{a.profile?.email ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 rounded-full bg-forest-soft px-2.5 py-0.5 font-bold text-forest-dark">
                        <ShieldCheck className="h-3.5 w-3.5" /> {a.role?.name ?? 'Admin'}
                      </span>
                    </td>
                    <td className="px-4 py-3">{a.is_active ? 'Active' : 'Inactive'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default function UsersPage() {
  return (
    <Suspense fallback={<div className="p-6">Loading User Management...</div>}>
      <UsersManagementContent />
    </Suspense>
  );
}
