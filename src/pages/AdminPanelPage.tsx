import React, { useEffect, useState, useCallback } from 'react';
import { Check, X, Plus, Trash2, ShieldCheck } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { supabase } from '../lib/supabase';
import { sanitizeText, validateImageFile, isValidHttpUrl } from '../lib/security';
import { useAuth } from '../context/AuthContext';
import type { DeveloperRequest, AppItem, Banner } from '../types/database';

export default function AdminPanelPage() {
  const { user } = useAuth();
  const [devRequests, setDevRequests] = useState<DeveloperRequest[]>([]);
  const [pendingApps, setPendingApps] = useState<AppItem[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerSubtitle, setBannerSubtitle] = useState('');
  const [bannerTargetUrl, setBannerTargetUrl] = useState('');
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const loadAdminData = useCallback(async () => {
    const [reqRes, appsRes, banRes] = await Promise.all([
      supabase
        .from('developer_requests')
        .select(
          `
          *,
          profiles:profiles!developer_requests_user_id_fkey (
            id, email, username, display_name, avatar_url
          )
        `
        )
        .order('created_at', { ascending: false }),
      supabase
        .from('apps')
        .select(
          `
          *,
          developer:profiles!apps_developer_id_fkey (
            id, display_name, studio_name, is_verified_badge
          )
        `
        )
        .order('created_at', { ascending: false }),
      supabase.from('banners').select('*').order('sort_order', { ascending: true }),
    ]);

    if (reqRes.data) setDevRequests(reqRes.data as unknown as DeveloperRequest[]);
    if (appsRes.data) setPendingApps(appsRes.data as unknown as AppItem[]);
    if (banRes.data) setBanners(banRes.data as Banner[]);
  }, []);

  useEffect(() => {
    loadAdminData();

    const channel = supabase
      .channel('admin-realtime-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'developer_requests' }, () => {
        loadAdminData();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'apps' }, () => {
        loadAdminData();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'banners' }, () => {
        loadAdminData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadAdminData]);

  const handleReviewDev = async (requestId: string, decision: 'approved' | 'rejected') => {
    setBusy(true);
    setStatusNotice(null);
    const { error } = await supabase.rpc('review_developer_request', {
      p_request_id: requestId,
      p_decision: decision,
      p_admin_note: decision === 'approved' ? 'Akun developer disetujui.' : 'Pengajuan ditolak.',
    });
    setBusy(false);
    setStatusNotice(error ? error.message : `Pengajuan developer diperbarui: ${decision}.`);
    await loadAdminData();
  };

  const handleModerateApp = async (appId: string, decision: 'published' | 'rejected' | 'blocked') => {
    setBusy(true);
    setStatusNotice(null);
    const { error } = await supabase.rpc('moderate_app_publication', {
      p_app_id: appId,
      p_decision: decision,
      p_note: decision === 'published' ? 'Disetujui owner untuk dipublikasikan.' : 'Ditolak/diblokir.',
    });
    setBusy(false);
    setStatusNotice(error ? error.message : `Status aplikasi diubah menjadi ${decision}.`);
    await loadAdminData();
  };

  const handleAddBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id || !bannerFile) return;
    const imgErr = validateImageFile(bannerFile, 5);
    if (imgErr) {
      setStatusNotice(imgErr);
      return;
    }

    setBusy(true);
    setStatusNotice(null);

    try {
      const ext = bannerFile.name.split('.').pop()?.toLowerCase() || 'png';
      const path = `banners/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const { error: upErr } = await supabase.storage.from('apkdeck-assets').upload(path, bannerFile);
      if (upErr) throw new Error(upErr.message);

      const { data: urlData } = supabase.storage.from('apkdeck-assets').getPublicUrl(path);
      const cleanTarget = sanitizeText(bannerTargetUrl, 250);

      const { error: insErr } = await supabase.from('banners').insert({
        title: sanitizeText(bannerTitle, 100),
        subtitle: sanitizeText(bannerSubtitle, 200) || null,
        image_url: urlData.publicUrl,
        target_url: cleanTarget && isValidHttpUrl(cleanTarget) ? cleanTarget : null,
        sort_order: banners.length,
        is_active: true,
        created_by: user.id,
      });

      if (insErr) throw new Error(insErr.message);

      setBannerTitle('');
      setBannerSubtitle('');
      setBannerTargetUrl('');
      setBannerFile(null);
      setStatusNotice('Banner balok berhasil ditambahkan secara real-time.');
      await loadAdminData();
    } catch (err: unknown) {
      setStatusNotice(err instanceof Error ? err.message : 'Gagal menambah banner.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteBanner = async (id: string) => {
    setBusy(true);
    await supabase.from('banners').delete().eq('id', id);
    setBusy(false);
    await loadAdminData();
  };

  return (
    <AppShell>
      <div className="space-y-8">
        <section className="rounded-3xl bg-deck-surface border border-blue-500/30 p-6 shadow-depth flex items-center gap-3">
          <ShieldCheck className="w-7 h-7 text-blue-400 shrink-0" />
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold">Admin Panel (Owner)</h1>
            <p className="text-xs sm:text-sm text-deck-muted">
              Moderasi aktivasi developer, persetujuan publish aplikasi, dan banner balok secara real-time.
            </p>
          </div>
        </section>

        {statusNotice && (
          <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/30 text-xs sm:text-sm text-blue-200">
            {statusNotice}
          </div>
        )}

        {/* 1. Pengajuan Aktivasi Developer */}
        <section className="rounded-3xl bg-deck-surface border border-deck-border p-6 shadow-depth space-y-4">
          <h2 className="text-lg font-bold">Pengajuan Aktivasi Developer ({devRequests.length})</h2>
          {devRequests.length === 0 ? (
            <p className="text-xs sm:text-sm text-deck-muted">Belum ada pengajuan aktivasi developer.</p>
          ) : (
            <div className="space-y-3">
              {devRequests.map((req) => (
                <div
                  key={req.id}
                  className="p-4 rounded-2xl bg-deck-elevated border border-deck-border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 text-xs sm:text-sm">
                    <p className="font-bold text-deck-text">
                      {req.studio_name}{' '}
                      <span className="font-normal text-deck-muted">
                        ({req.profiles?.email || req.user_id})
                      </span>
                    </p>
                    <p className="text-deck-muted">{req.reason}</p>
                    <span className="inline-block font-mono text-[11px] text-blue-300">
                      Status: {req.status}
                    </span>
                  </div>

                  {req.status === 'pending' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleReviewDev(req.id, 'approved')}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                      >
                        <Check className="w-3.5 h-3.5" /> Setujui
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleReviewDev(req.id, 'rejected')}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-red-600/80 hover:bg-red-500 text-white text-xs font-bold"
                      >
                        <X className="w-3.5 h-3.5" /> Tolak
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 2. Moderasi Publikasi Aplikasi */}
        <section className="rounded-3xl bg-deck-surface border border-deck-border p-6 shadow-depth space-y-4">
          <h2 className="text-lg font-bold">Moderasi Publish Aplikasi ({pendingApps.length})</h2>
          {pendingApps.length === 0 ? (
            <p className="text-xs sm:text-sm text-deck-muted">Belum ada aplikasi yang diajukan.</p>
          ) : (
            <div className="space-y-3">
              {pendingApps.map((app) => (
                <div
                  key={app.id}
                  className="p-4 rounded-2xl bg-deck-elevated border border-deck-border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={app.icon_url}
                      alt={app.name}
                      className="w-12 h-12 rounded-xl object-cover border border-deck-border"
                    />
                    <div className="text-xs sm:text-sm">
                      <p className="font-bold">
                        {app.name}{' '}
                        <span className="font-mono text-deck-muted">
                          v{app.version_name} ({app.app_type.toUpperCase()})
                        </span>
                      </p>
                      <p className="text-deck-muted">
                        Studio: {app.developer?.studio_name || app.developer?.display_name} • Status:{' '}
                        <span className="font-mono text-blue-300">{app.status}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {app.status !== 'published' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleModerateApp(app.id, 'published')}
                        className="px-4 py-2 rounded-full bg-deck-blue hover:bg-deck-blueBright text-white text-xs font-bold"
                      >
                        Setujui Publish
                      </button>
                    )}
                    {app.status !== 'blocked' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleModerateApp(app.id, 'blocked')}
                        className="px-3 py-2 rounded-full bg-red-600/80 hover:bg-red-500 text-white text-xs font-bold"
                      >
                        Blokir
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 3. Kelola Banner Balok / Persegi Panjang */}
        <section className="rounded-3xl bg-deck-surface border border-deck-border p-6 shadow-depth space-y-5">
          <h2 className="text-lg font-bold">Banner Balok / Persegi Panjang</h2>

          <form onSubmit={handleAddBanner} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={bannerTitle}
              onChange={(e) => setBannerTitle(e.target.value)}
              placeholder="Judul banner..."
              className="px-4 py-2.5 rounded-xl bg-deck-elevated border border-deck-border text-sm"
            />
            <input
              type="text"
              value={bannerSubtitle}
              onChange={(e) => setBannerSubtitle(e.target.value)}
              placeholder="Subjudul (opsional)..."
              className="px-4 py-2.5 rounded-xl bg-deck-elevated border border-deck-border text-sm"
            />
            <input
              type="url"
              value={bannerTargetUrl}
              onChange={(e) => setBannerTargetUrl(e.target.value)}
              placeholder="URL tujuan (opsional, https://...)"
              className="px-4 py-2.5 rounded-xl bg-deck-elevated border border-deck-border text-sm"
            />
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              required
              onChange={(e) => setBannerFile(e.target.files?.[0] || null)}
              className="text-xs text-deck-muted self-center"
            />
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-deck-blue hover:bg-deck-blueBright text-white text-xs sm:text-sm font-bold"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Banner Balok</span>
              </button>
            </div>
          </form>

          {banners.length > 0 && (
            <div className="space-y-3 pt-2">
              {banners.map((b) => (
                <div
                  key={b.id}
                  className="p-3 rounded-2xl bg-deck-elevated border border-deck-border flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={b.image_url}
                      alt={b.title}
                      className="w-24 h-12 rounded-lg object-cover border border-deck-border shrink-0"
                    />
                    <span className="text-sm font-semibold truncate">{b.title}</span>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDeleteBanner(b.id)}
                    className="p-2 rounded-full text-red-400 hover:bg-deck-surface"
                    title="Hapus banner"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
