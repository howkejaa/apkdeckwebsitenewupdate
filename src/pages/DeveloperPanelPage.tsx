import React, { useEffect, useState, useCallback } from 'react';
import { Navigate } from 'react-router-dom';
import { UploadCloud, ShieldAlert, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import {
  sanitizeText,
  validatePackageFile,
  validateImageFile,
  isValidHttpUrl,
} from '../lib/security';
import { SITE_CONFIG } from '../config/site';
import type { AppItem, AppType } from '../types/database';

function toSlug(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  const rand = Math.random().toString(36).slice(2, 7);
  return `${base || 'app'}-${rand}`;
}

export default function DeveloperPanelPage() {
  const { user, profile, isVerifiedDeveloper } = useAuth();
  const [myApps, setMyApps] = useState<AppItem[]>([]);
  const [name, setName] = useState('');
  const [packageName, setPackageName] = useState('');
  const [versionName, setVersionName] = useState('1.0.0');
  const [versionCode, setVersionCode] = useState(1);
  const [appType, setAppType] = useState<AppType>('apk');
  const [category, setCategory] = useState('Games');
  const [tagsInput, setTagsInput] = useState('');
  const [webUrl, setWebUrl] = useState('');
  const [shortDesc, setShortDesc] = useState('');
  const [description, setDescription] = useState('');
  const [iconFile, setIconFile] = useState<File | null>(null);
  const [previewFiles, setPreviewFiles] = useState<File[]>([]);
  const [packageFile, setPackageFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadMyApps = useCallback(async () => {
    if (!user?.id) return;
    const { data } = await supabase
      .from('apps')
      .select('*')
      .eq('developer_id', user.id)
      .order('created_at', { ascending: false });
    if (data) setMyApps(data as AppItem[]);
  }, [user?.id]);

  useEffect(() => {
    if (isVerifiedDeveloper) {
      loadMyApps();
    }
  }, [isVerifiedDeveloper, loadMyApps]);

  if (!isVerifiedDeveloper) {
    return <Navigate to="/profile" replace />;
  }

  const uploadToAssets = async (file: File, folder: string): Promise<string> => {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const path = `${user!.id}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const { error } = await supabase.storage.from('apkdeck-assets').upload(path, file, {
      upsert: false,
      contentType: file.type,
    });
    if (error) throw new Error(`Upload gambar gagal: ${error.message}`);
    const { data } = supabase.storage.from('apkdeck-assets').getPublicUrl(path);
    return data.publicUrl;
  };

  const handlePublishRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;
    setSubmitting(true);
    setFeedback(null);

    try {
      if (!iconFile) throw new Error('Logo/ikon aplikasi wajib diunggah.');
      const iconErr = validateImageFile(iconFile, 5);
      if (iconErr) throw new Error(iconErr);

      if (previewFiles.length < SITE_CONFIG.minScreenshots) {
        throw new Error(`Minimal wajib mengunggah ${SITE_CONFIG.minScreenshots} gambar preview aplikasi.`);
      }
      for (const pf of previewFiles) {
        const pErr = validateImageFile(pf, 5);
        if (pErr) throw new Error(pErr);
      }

      let uploadedPackagePath: string | null = null;
      let fileSizeBytes = 0;

      if (packageFile) {
        const pkgErr = validatePackageFile(packageFile);
        if (pkgErr) throw new Error(pkgErr);
        const safeName = packageFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        uploadedPackagePath = `${user.id}/${Date.now()}-${safeName}`;
        const { error: pkgUploadErr } = await supabase.storage
          .from('apkdeck-packages')
          .upload(uploadedPackagePath, packageFile, {
            upsert: false,
          });
        if (pkgUploadErr) throw new Error(`Upload paket gagal: ${pkgUploadErr.message}`);
        fileSizeBytes = packageFile.size;
      }

      const cleanWebUrl = sanitizeText(webUrl, 250);
      if (appType === 'apk' && !uploadedPackagePath) {
        throw new Error('Aplikasi tipe APK wajib menyertakan file .apk (maksimal 70 MB).');
      }
      if (appType === 'webapk' && !uploadedPackagePath && !isValidHttpUrl(cleanWebUrl)) {
        throw new Error('WebAPK wajib menyertakan URL HTTPS/HTTP valid atau file paket.');
      }

      const iconUrl = await uploadToAssets(iconFile, 'icons');
      const screenshotUrls: string[] = [];
      for (const pf of previewFiles) {
        screenshotUrls.push(await uploadToAssets(pf, 'previews'));
      }

      const parsedTags = tagsInput
        .split(',')
        .map((t) => sanitizeText(t.replace(/^#/, ''), 24).toLowerCase())
        .filter(Boolean)
        .slice(0, 8);

      const cleanName = sanitizeText(name, 80);
      const { error: insertErr } = await supabase.from('apps').insert({
        developer_id: user.id,
        name: cleanName,
        slug: toSlug(cleanName),
        package_name: sanitizeText(packageName, 120) || null,
        version_name: sanitizeText(versionName, 24) || '1.0.0',
        version_code: Math.max(1, Number(versionCode) || 1),
        app_type: appType,
        category: sanitizeText(category, 40) || 'Games',
        short_desc: sanitizeText(shortDesc, 160) || null,
        description: sanitizeText(description, 3000),
        icon_url: iconUrl,
        screenshots: screenshotUrls,
        tags: parsedTags,
        file_path: uploadedPackagePath,
        web_url: cleanWebUrl || null,
        file_size_bytes: fileSizeBytes,
        status: 'pending_review', // Menunggu persetujuan owner di Admin Panel
      });

      if (insertErr) throw new Error(insertErr.message);

      setFeedback({
        type: 'ok',
        text: 'Pengajuan publish terkirim! Aplikasi belum langsung tayang dan sedang menunggu persetujuan owner di Admin Panel.',
      });
      setName('');
      setPackageName('');
      setShortDesc('');
      setDescription('');
      setTagsInput('');
      setWebUrl('');
      setIconFile(null);
      setPreviewFiles([]);
      setPackageFile(null);
      await loadMyApps();
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal mengajukan publish.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <section className="rounded-3xl bg-deck-surface border border-deck-border p-6 shadow-depth">
          <h1 className="text-xl sm:text-2xl font-extrabold">Developer Panel</h1>
          <p className="text-xs sm:text-sm text-deck-muted mt-1">
            Studio: <strong className="text-deck-text">{profile?.studio_name || profile?.display_name}</strong> •
            Batas paket: <strong className="text-blue-300">{SITE_CONFIG.maxUploadLabel}</strong> •
            Minimal <strong className="text-blue-300">{SITE_CONFIG.minScreenshots} gambar preview</strong>.
            Setelah klik Publish, aplikasi masuk antrean persetujuan owner.
          </p>
        </section>

        <form
          onSubmit={handlePublishRequest}
          className="rounded-3xl bg-deck-surface border border-deck-border p-6 shadow-depth space-y-5"
        >
          <h2 className="text-lg font-bold">Unggah & Ajukan Publish Aplikasi</h2>

          {feedback && (
            <div
              className={`flex items-start gap-2 p-3.5 rounded-xl text-xs sm:text-sm border ${
                feedback.type === 'ok'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-red-500/10 border-red-500/30 text-red-300'
              }`}
            >
              {feedback.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-deck-muted mb-1.5">
                Nama Aplikasi / Game *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-deck-elevated border border-deck-border text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-deck-muted mb-1.5">
                Tipe Paket *
              </label>
              <select
                value={appType}
                onChange={(e) => setAppType(e.target.value as AppType)}
                className="w-full px-4 py-2.5 rounded-xl bg-deck-elevated border border-deck-border text-sm"
              >
                <option value="apk">APK (.apk)</option>
                <option value="webapk">WebAPK (.webapk / URL / .zip)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-deck-muted mb-1.5">
                Versi (Contoh: 1.0.0) *
              </label>
              <input
                type="text"
                required
                value={versionName}
                onChange={(e) => setVersionName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-deck-elevated border border-deck-border text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-deck-muted mb-1.5">
                Kategori *
              </label>
              <input
                type="text"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Games, Tools, Utilities..."
                className="w-full px-4 py-2.5 rounded-xl bg-deck-elevated border border-deck-border text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-deck-muted mb-1.5">
                Package Name (Opsional)
              </label>
              <input
                type="text"
                value={packageName}
                onChange={(e) => setPackageName(e.target.value)}
                placeholder="com.studio.namaapp"
                className="w-full px-4 py-2.5 rounded-xl bg-deck-elevated border border-deck-border text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-deck-muted mb-1.5">
                Tag Aplikasi (Pisahkan dengan koma)
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="offline, ringan, android, action"
                className="w-full px-4 py-2.5 rounded-xl bg-deck-elevated border border-deck-border text-sm"
              />
            </div>
          </div>

          {appType === 'webapk' && (
            <div>
              <label className="block text-xs font-semibold text-deck-muted mb-1.5">
                URL WebAPK (jika tidak upload file paket)
              </label>
              <input
                type="url"
                value={webUrl}
                onChange={(e) => setWebUrl(e.target.value)}
                placeholder="https://contoh-webapk.app"
                className="w-full px-4 py-2.5 rounded-xl bg-deck-elevated border border-deck-border text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-deck-muted mb-1.5">
              Ringkasan Singkat
            </label>
            <input
              type="text"
              value={shortDesc}
              onChange={(e) => setShortDesc(e.target.value)}
              placeholder="Kalimat singkat mengenai aplikasi..."
              className="w-full px-4 py-2.5 rounded-xl bg-deck-elevated border border-deck-border text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-deck-muted mb-1.5">
              Deskripsi Lengkap *
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-deck-elevated border border-deck-border text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-deck-muted mb-1.5">
                Logo Aplikasi *
              </label>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                required
                onChange={(e) => setIconFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-deck-muted"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-deck-muted mb-1.5">
                Preview Gambar (Minimal 2) *
              </label>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                required
                onChange={(e) => setPreviewFiles(Array.from(e.target.files || []))}
                className="w-full text-xs text-deck-muted"
              />
              <span className="text-[11px] text-deck-muted">
                Dipilih: {previewFiles.length} file
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-deck-muted mb-1.5">
                File Paket (Maks {SITE_CONFIG.maxUploadLabel}) {appType === 'apk' ? '*' : ''}
              </label>
              <input
                type="file"
                accept=".apk,.webapk,.zip,application/vnd.android.package-archive,application/zip"
                required={appType === 'apk'}
                onChange={(e) => setPackageFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-deck-muted"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-deck-blue hover:bg-deck-blueBright disabled:opacity-50 text-white text-sm font-bold transition-colors"
          >
            <UploadCloud className="w-4 h-4" />
            <span>{submitting ? 'Mengunggah...' : 'Publish (Ajukan Persetujuan Owner)'}</span>
          </button>
        </form>

        {/* Daftar Kiriman Aplikasi Developer */}
        <section className="rounded-3xl bg-deck-surface border border-deck-border p-6 shadow-depth space-y-3">
          <h2 className="text-lg font-bold">Status Aplikasi Saya</h2>
          {myApps.length === 0 ? (
            <p className="text-xs sm:text-sm text-deck-muted">Belum ada aplikasi yang diajukan.</p>
          ) : (
            <div className="divide-y divide-deck-border">
              {myApps.map((item) => (
                <div
                  key={item.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm"
                >
                  <div>
                    <span className="font-bold">{item.name}</span>{' '}
                    <span className="font-mono text-deck-muted">v{item.version_name}</span>
                    {item.moderation_note && (
                      <p className="text-xs text-amber-300 mt-0.5">Catatan: {item.moderation_note}</p>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-deck-elevated border border-deck-border">
                    {item.status === 'published' && (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Terpublikasi
                      </>
                    )}
                    {item.status === 'pending_review' && (
                      <>
                        <Clock className="w-3.5 h-3.5 text-amber-400" /> Menunggu Persetujuan Owner
                      </>
                    )}
                    {(item.status === 'rejected' || item.status === 'blocked') && (
                      <>
                        <XCircle className="w-3.5 h-3.5 text-red-400" /> {item.status}
                      </>
                    )}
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
