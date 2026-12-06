import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Send, Clock, CheckCircle2, XCircle, Code2 } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { sanitizeText } from '../lib/security';
import type { DeveloperRequest } from '../types/database';

interface DownloadRow {
  id: string;
  app_version: string;
  downloaded_at: string;
  apps: { name: string; app_type: string } | null;
}

export default function ProfilePage() {
  const { user, profile, isVerifiedDeveloper, refreshProfile } = useAuth();
  const [latestRequest, setLatestRequest] = useState<DeveloperRequest | null>(null);
  const [history, setHistory] = useState<DownloadRow[]>([]);
  const [studioName, setStudioName] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadUserActivity = useCallback(async () => {
    if (!user?.id) return;

    const { data: reqData } = await supabase
      .from('developer_requests')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (reqData) {
      setLatestRequest(reqData as DeveloperRequest);
    }

    const { data: dlData } = await supabase
      .from('download_history')
      .select('id, app_version, downloaded_at, apps(name, app_type)')
      .eq('user_id', user.id)
      .order('downloaded_at', { ascending: false })
      .limit(15);

    if (dlData) {
      setHistory(dlData as unknown as DownloadRow[]);
    }
  }, [user?.id]);

  useEffect(() => {
    if (profile?.studio_name && !studioName) {
      setStudioName(profile.studio_name);
    }
  }, [profile?.studio_name, studioName]);

  useEffect(() => {
    loadUserActivity();

    if (!user?.id) return;
    const channel = supabase
      .channel(`my-dev-req-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'developer_requests',
          filter: `user_id=eq.${user.id}`,
        },
        async () => {
          await loadUserActivity();
          await refreshProfile();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, loadUserActivity, refreshProfile]);

  const handleSubmitDeveloperRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setAlert(null);

    const { error } = await supabase.rpc('submit_developer_request', {
      p_studio_name: sanitizeText(studioName, 80),
      p_portfolio_or_github: sanitizeText(portfolioUrl, 180),
      p_reason: sanitizeText(reason, 600),
    });

    setSubmitting(false);

    if (error) {
      setAlert({ type: 'err', text: error.message });
      return;
    }

    setAlert({
      type: 'ok',
      text: 'Pengajuan aktivasi developer terkirim. Status akan diperbarui otomatis setelah ditinjau owner.',
    });
    setReason('');
    await loadUserActivity();
    await refreshProfile();
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Kartu Profil */}
        <section className="rounded-3xl bg-deck-surface border border-deck-border p-6 shadow-depth flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold">
                {profile?.display_name || 'Pengguna APKDECK'}
              </h1>
              {profile?.is_verified_badge && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/15 text-blue-300 border border-blue-500/30">
                  <BadgeCheck className="w-3.5 h-3.5 text-blue-400" />
                  Developer Terverifikasi
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-deck-muted mt-1">{user?.email}</p>
            <p className="text-xs font-mono text-deck-muted mt-1">
              Role: {profile?.role || 'user'} • Status Dev: {profile?.developer_status || 'none'}
              {profile?.studio_name ? ` • Studio: ${profile.studio_name}` : ''}
            </p>
          </div>

          {isVerifiedDeveloper && (
            <Link
              to="/developer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-deck-blue hover:bg-deck-blueBright text-white text-xs sm:text-sm font-bold transition-colors"
            >
              <Code2 className="w-4 h-4" />
              <span>Buka Developer Panel</span>
            </Link>
          )}
        </section>

        {/* Aktivasi Akun Developer */}
        <section className="rounded-3xl bg-deck-surface border border-deck-border p-6 shadow-depth space-y-4">
          <h2 className="text-lg font-bold">Aktivasi Akun Developer</h2>

          {alert && (
            <div
              className={`p-3.5 rounded-xl text-xs sm:text-sm border ${
                alert.type === 'ok'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-red-500/10 border-red-500/30 text-red-300'
              }`}
            >
              {alert.text}
            </div>
          )}

          {latestRequest && (
            <div className="p-4 rounded-2xl bg-deck-elevated border border-deck-border flex items-start justify-between gap-3 text-xs sm:text-sm">
              <div className="space-y-1">
                <p className="font-semibold text-deck-text">
                  Pengajuan Terbaru: {latestRequest.studio_name}
                </p>
                <p className="text-deck-muted">{latestRequest.reason}</p>
                {latestRequest.admin_note && (
                  <p className="text-blue-300">Catatan Owner: {latestRequest.admin_note}</p>
                )}
              </div>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-deck-surface border border-deck-border shrink-0">
                {latestRequest.status === 'approved' && (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Disetujui
                  </>
                )}
                {latestRequest.status === 'rejected' && (
                  <>
                    <XCircle className="w-3.5 h-3.5 text-red-400" /> Ditolak
                  </>
                )}
                {latestRequest.status === 'pending' && (
                  <>
                    <Clock className="w-3.5 h-3.5 text-amber-400" /> Menunggu
                  </>
                )}
              </span>
            </div>
          )}

          {!isVerifiedDeveloper && latestRequest?.status !== 'pending' && (
            <form onSubmit={handleSubmitDeveloperRequest} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-deck-muted mb-1.5">
                    Nama Studio / Developer
                  </label>
                  <input
                    type="text"
                    required
                    value={studioName}
                    onChange={(e) => setStudioName(e.target.value)}
                    placeholder="Contoh: HowKeJaa Studio"
                    className="w-full px-4 py-2.5 rounded-xl bg-deck-elevated border border-deck-border text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-deck-muted mb-1.5">
                    Link GitHub / Portofolio (Opsional)
                  </label>
                  <input
                    type="text"
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                    placeholder="https://github.com/username"
                    className="w-full px-4 py-2.5 rounded-xl bg-deck-elevated border border-deck-border text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-deck-muted mb-1.5">
                  Alasan & Rencana Aplikasi APK / WebAPK
                </label>
                <textarea
                  required
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Jelaskan aplikasi/game yang ingin kamu publikasikan (minimal 10 karakter)..."
                  className="w-full px-4 py-2.5 rounded-xl bg-deck-elevated border border-deck-border text-sm focus:outline-none focus:border-blue-500"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-deck-blue hover:bg-deck-blueBright disabled:opacity-50 text-white text-xs sm:text-sm font-bold transition-colors"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Mengirim...' : 'Ajukan Aktivasi Developer'}</span>
              </button>
            </form>
          )}
        </section>

        {/* Riwayat Unduhan */}
        <section className="rounded-3xl bg-deck-surface border border-deck-border p-6 shadow-depth space-y-3">
          <h2 className="text-lg font-bold">Riwayat Unduhan</h2>
          {history.length === 0 ? (
            <p className="text-xs sm:text-sm text-deck-muted">Belum ada riwayat unduhan.</p>
          ) : (
            <div className="divide-y divide-deck-border">
              {history.map((row) => (
                <div key={row.id} className="py-3 flex items-center justify-between text-xs sm:text-sm">
                  <span className="font-medium">{row.apps?.name || 'Aplikasi'}</span>
                  <span className="font-mono text-deck-muted">
                    v{row.app_version} • {new Date(row.downloaded_at).toLocaleDateString('id-ID')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
