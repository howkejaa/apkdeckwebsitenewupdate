import React, { useState } from 'react';
import {
  X,
  Download,
  BadgeCheck,
  Bookmark,
  BookmarkCheck,
  Tag,
  Layers,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import type { AppItem } from '../../types/database';
import { formatBytes } from '../../lib/security';
import { triggerProtectedDownload } from '../../lib/supabase';
import { MagneticPill } from '../ui/MagneticPill';

interface AppDetailModalProps {
  app: AppItem | null;
  isBookmarked: boolean;
  onToggleBookmark: (appId: string) => Promise<void>;
  onClose: () => void;
  onDownloaded?: () => void;
}

export const AppDetailModal: React.FC<AppDetailModalProps> = ({
  app,
  isBookmarked,
  onToggleBookmark,
  onClose,
  onDownloaded,
}) => {
  const [downloading, setDownloading] = useState(false);
  const [bookmarkLoading, setBookmarkLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [activePreview, setActivePreview] = useState<string | null>(null);

  if (!app) return null;

  const studioName = app.developer?.studio_name || app.developer?.display_name || 'Developer';
  const verified = Boolean(app.developer?.is_verified_badge);
  const previews = Array.isArray(app.screenshots) ? app.screenshots : [];
  const selectedPreview = activePreview || previews[0] || null;

  const handleDownload = async () => {
    setDownloading(true);
    setStatusMsg(null);
    try {
      await triggerProtectedDownload(app.id, app.file_path, app.web_url);
      setStatusMsg({ type: 'ok', text: 'Unduhan dimulai dan tercatat di riwayat akun kamu.' });
      onDownloaded?.();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal memulai unduhan.';
      setStatusMsg({ type: 'err', text: msg });
    } finally {
      setDownloading(false);
    }
  };

  const handleBookmark = async () => {
    setBookmarkLoading(true);
    try {
      await onToggleBookmark(app.id);
    } finally {
      setBookmarkLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Detail ${app.name}`}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
    >
      <div className="relative w-full max-w-3xl rounded-3xl bg-deck-surface border border-deck-border shadow-depth overflow-hidden my-auto">
        {/* Header Modal */}
        <div className="flex items-center justify-between px-5 sm:px-7 py-4 border-b border-deck-border bg-deck-elevated/50">
          <div className="flex items-center gap-2 text-xs font-mono text-deck-muted">
            <Layers className="w-4 h-4 text-blue-400" />
            <span>{app.app_type.toUpperCase()}</span>
            <span>•</span>
            <span>Versi {app.version_name}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail aplikasi"
            className="p-2 rounded-full bg-deck-elevated hover:bg-deck-border text-deck-muted hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-7 space-y-6 max-h-[82vh] overflow-y-auto">
          {/* Blok Identitas Utama Ala Play Store */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <img
                src={app.icon_url}
                alt={app.name}
                className="w-20 h-20 rounded-2xl object-cover border border-deck-border bg-deck-elevated shrink-0"
              />
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-deck-text">{app.name}</h2>
                <div className="mt-1 flex items-center gap-1.5 text-sm text-blue-300 font-medium">
                  <span>{studioName}</span>
                  {verified && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-blue-500/15 border border-blue-500/30">
                      <BadgeCheck className="w-3.5 h-3.5 text-blue-400" />
                      Terverifikasi
                    </span>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-deck-muted font-mono">
                  <span>v{app.version_name} ({app.version_code})</span>
                  <span>•</span>
                  <span>{formatBytes(app.file_size_bytes)}</span>
                  <span>•</span>
                  <span>{app.downloads_count.toLocaleString('id-ID')} unduhan</span>
                </div>
              </div>
            </div>

            {/* Tombol Download & Bookmark */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={bookmarkLoading}
                onClick={handleBookmark}
                className={`p-3 rounded-full border transition-colors ${
                  isBookmarked
                    ? 'bg-blue-500/20 border-blue-400 text-blue-300'
                    : 'bg-deck-elevated border-deck-border text-deck-muted hover:text-white'
                }`}
                title={isBookmarked ? 'Hapus bookmark' : 'Simpan bookmark'}
              >
                {isBookmarked ? (
                  <BookmarkCheck className="w-5 h-5" />
                ) : (
                  <Bookmark className="w-5 h-5" />
                )}
              </button>

              <MagneticPill
                disabled={downloading}
                onClick={handleDownload}
                className="px-6 py-3 bg-deck-blue hover:bg-deck-blueBright disabled:opacity-50 text-white text-sm gap-2 shadow-lg"
              >
                <Download className="w-4 h-4" />
                <span>{downloading ? 'Menyiapkan...' : 'Download'}</span>
              </MagneticPill>
            </div>
          </div>

          {statusMsg && (
            <div
              className={`flex items-center gap-2 px-4 py-3 rounded-xl text-xs sm:text-sm border ${
                statusMsg.type === 'ok'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-red-500/10 border-red-500/30 text-red-300'
              }`}
            >
              {statusMsg.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{statusMsg.text}</span>
            </div>
          )}

          {/* Preview Gambar Aplikasi (Minimal 2 Gambar) */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-deck-text">
              Preview Aplikasi ({previews.length} Gambar)
            </h3>
            {selectedPreview && (
              <div className="w-full h-56 sm:h-72 rounded-2xl overflow-hidden border border-deck-border bg-deck-elevated">
                <img
                  src={selectedPreview}
                  alt={`Preview ${app.name}`}
                  className="w-full h-full object-contain bg-[#05070A]"
                />
              </div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {previews.map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setActivePreview(url)}
                  className={`h-24 rounded-xl overflow-hidden border transition-all ${
                    selectedPreview === url
                      ? 'border-blue-400 ring-2 ring-blue-500/30'
                      : 'border-deck-border opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={url}
                    alt={`${app.name} preview ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Deskripsi Aplikasi */}
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-deck-text">Tentang Aplikasi</h3>
            <p className="text-sm text-deck-muted whitespace-pre-line leading-relaxed">
              {app.description}
            </p>
          </div>

          {/* Tag Aplikasi */}
          {app.tags && app.tags.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-deck-text flex items-center gap-1.5">
                <Tag className="w-4 h-4 text-blue-400" />
                <span>Tag Aplikasi</span>
              </h3>
              <div className="flex flex-wrap gap-2">
                {app.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 rounded-full text-xs font-medium bg-deck-elevated text-blue-200 border border-deck-border"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
