import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Download, BadgeCheck, Tag } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { DashboardSkeleton } from '../components/ui/Skeletonizer';
import { MagneticPill } from '../components/ui/MagneticPill';
import { supabase, triggerProtectedDownload } from '../lib/supabase';
import { formatBytes } from '../lib/security';
import type { AppItem } from '../types/database';

export default function AppDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [app, setApp] = useState<AppItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPreview, setSelectedPreview] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const loadApp = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    const { data } = await supabase
      .from('apps')
      .select(
        `
        *,
        developer:profiles!apps_developer_id_fkey (
          id,
          display_name,
          studio_name,
          is_verified_badge,
          username
        )
      `
      )
      .eq('slug', slug)
      .eq('status', 'published')
      .single();

    if (data) {
      const item = data as unknown as AppItem;
      setApp(item);
      setSelectedPreview(item.screenshots?.[0] || null);
    }
    setLoading(false);
  }, [slug]);

  useEffect(() => {
    loadApp();
  }, [loadApp]);

  if (loading) {
    return (
      <AppShell>
        <DashboardSkeleton />
      </AppShell>
    );
  }

  if (!app) {
    return (
      <AppShell>
        <div className="rounded-2xl bg-deck-surface border border-deck-border p-8 text-center space-y-3">
          <p className="text-base font-bold">Aplikasi tidak ditemukan atau belum dipublikasikan.</p>
          <Link to="/dashboard" className="inline-block text-sm text-blue-400 hover:underline">
            Kembali ke Dashboard
          </Link>
        </div>
      </AppShell>
    );
  }

  const studioName = app.developer?.studio_name || app.developer?.display_name || 'Developer';

  const handleDownload = async () => {
    setDownloading(true);
    setMessage(null);
    try {
      await triggerProtectedDownload(app.id, app.file_path, app.web_url);
      setMessage('Unduhan dimulai.');
      await loadApp();
    } catch (err: unknown) {
      setMessage(err instanceof Error ? err.message : 'Gagal mengunduh.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-xs sm:text-sm text-deck-muted hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Katalog</span>
        </Link>

        <div className="rounded-3xl bg-deck-surface border border-deck-border p-6 sm:p-8 space-y-6 shadow-depth">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <img
                src={app.icon_url}
                alt={app.name}
                className="w-20 h-20 rounded-2xl object-cover border border-deck-border"
              />
              <div>
                <h1 className="text-2xl font-extrabold">{app.name}</h1>
                <div className="mt-1 flex items-center gap-1.5 text-sm text-blue-300">
                  <span>{studioName}</span>
                  {app.developer?.is_verified_badge && (
                    <BadgeCheck className="w-4 h-4 text-blue-400" />
                  )}
                </div>
                <p className="mt-1 text-xs font-mono text-deck-muted">
                  Versi {app.version_name} ({app.version_code}) • {formatBytes(app.file_size_bytes)} •{' '}
                  {app.downloads_count.toLocaleString('id-ID')} unduhan
                </p>
              </div>
            </div>

            <MagneticPill
              disabled={downloading}
              onClick={handleDownload}
              className="px-6 py-3 bg-deck-blue hover:bg-deck-blueBright text-white text-sm gap-2"
            >
              <Download className="w-4 h-4" />
              <span>{downloading ? 'Memproses...' : 'Download'}</span>
            </MagneticPill>
          </div>

          {message && (
            <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-xs text-blue-200">
              {message}
            </div>
          )}

          {/* Minimal 2 Preview Gambar */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold">Preview Aplikasi</h2>
            {selectedPreview && (
              <div className="w-full h-64 sm:h-80 rounded-2xl overflow-hidden border border-deck-border bg-[#05070A]">
                <img
                  src={selectedPreview}
                  alt={app.name}
                  className="w-full h-full object-contain"
                />
              </div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(app.screenshots || []).map((url, i) => (
                <button
                  key={`${url}-${i}`}
                  type="button"
                  onClick={() => setSelectedPreview(url)}
                  className={`h-24 rounded-xl overflow-hidden border ${
                    selectedPreview === url ? 'border-blue-400' : 'border-deck-border opacity-75'
                  }`}
                >
                  <img src={url} alt={`Preview ${i + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-sm font-bold">Deskripsi</h2>
            <p className="text-sm text-deck-muted whitespace-pre-line leading-relaxed">
              {app.description}
            </p>
          </div>

          {app.tags?.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <Tag className="w-4 h-4 text-blue-400" />
              {app.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 rounded-full text-xs bg-deck-elevated border border-deck-border text-blue-200"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
