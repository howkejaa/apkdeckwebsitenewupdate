import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Search, PackageOpen } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { BannerCarousel } from '../components/catalog/BannerCarousel';
import { AppCard } from '../components/catalog/AppCard';
import { AppDetailModal } from '../components/catalog/AppDetailModal';
import { AppGridSkeleton } from '../components/ui/Skeletonizer';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import type { AppItem } from '../types/database';

export default function DashboardPage() {
  const { user } = useAuth();
  const [apps, setApps] = useState<AppItem[]>([]);
  const [bookmarks, setBookmarks] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [selectedApp, setSelectedApp] = useState<AppItem | null>(null);

  const fetchPublishedApps = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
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
      .eq('status', 'published')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setApps(data as unknown as AppItem[]);
    }
    setLoading(false);
  }, []);

  const fetchBookmarks = useCallback(async () => {
    if (!user?.id) return;
    const { data } = await supabase
      .from('bookmarks')
      .select('app_id')
      .eq('user_id', user.id);

    if (data) {
      setBookmarks(new Set(data.map((row) => row.app_id as string)));
    }
  }, [user?.id]);

  useEffect(() => {
    fetchPublishedApps();
    fetchBookmarks();

    const channel = supabase
      .channel('dashboard-apps-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'apps' }, () => {
        fetchPublishedApps();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchPublishedApps, fetchBookmarks]);

  const handleToggleBookmark = async (appId: string) => {
    if (!user?.id) return;
    if (bookmarks.has(appId)) {
      await supabase.from('bookmarks').delete().eq('user_id', user.id).eq('app_id', appId);
      setBookmarks((prev) => {
        const next = new Set(prev);
        next.delete(appId);
        return next;
      });
    } else {
      await supabase.from('bookmarks').insert({ user_id: user.id, app_id: appId });
      setBookmarks((prev) => {
        const next = new Set(prev);
        next.add(appId);
        return next;
      });
    }
  };

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return apps.filter((item) => {
      const matchesCat =
        selectedCategory === 'Semua' ||
        (selectedCategory === 'WebAPK' && item.app_type === 'webapk') ||
        item.category.toLowerCase() === selectedCategory.toLowerCase();

      if (!matchesCat) return false;
      if (!q) return true;

      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (item.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [apps, searchQuery, selectedCategory]);

  return (
    <AppShell activeCategory={selectedCategory} onSelectCategory={setSelectedCategory}>
      <div className="space-y-6">
        {/* Search Bar */}
        <div className="relative max-w-xl mx-auto">
          <Search className="w-4 h-4 text-deck-muted absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari game, aplikasi APK, WebAPK, atau tag..."
            className="w-full pl-11 pr-4 py-3 rounded-full bg-deck-surface border border-deck-border text-sm text-deck-text placeholder:text-deck-muted focus:outline-none focus:border-blue-500 shadow-depth"
          />
        </div>

        {/* Banner Balok (Kosong di awal) */}
        <BannerCarousel />

        {/* Header Katalog */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-deck-text">
              Katalog Aplikasi & Game
            </h1>
            <p className="text-xs sm:text-sm text-deck-muted">
              Semua rilis telah melewati persetujuan publikasi owner.
            </p>
          </div>
          <span className="text-xs font-mono text-deck-muted px-3 py-1.5 rounded-full bg-deck-surface border border-deck-border">
            {filteredApps.length} Item
          </span>
        </div>

        {/* Daftar Aplikasi / Game */}
        {loading ? (
          <AppGridSkeleton count={6} />
        ) : filteredApps.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-deck-border bg-deck-surface/60 p-10 text-center space-y-2">
            <PackageOpen className="w-8 h-8 text-blue-400/70 mx-auto" />
            <h2 className="text-base font-bold text-deck-text">Belum ada game atau aplikasi</h2>
            <p className="text-xs sm:text-sm text-deck-muted max-w-md mx-auto">
              Daftar aplikasi masih kosong di awal. Aplikasi akan muncul otomatis di sini setelah
              diunggah developer dan disetujui publish oleh owner.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredApps.map((item) => (
              <AppCard key={item.id} app={item} onSelect={(app) => setSelectedApp(app)} />
            ))}
          </div>
        )}
      </div>

      {/* Detail Aplikasi Modal Ala Play Store */}
      <AppDetailModal
        app={selectedApp}
        isBookmarked={selectedApp ? bookmarks.has(selectedApp.id) : false}
        onToggleBookmark={handleToggleBookmark}
        onClose={() => setSelectedApp(null)}
        onDownloaded={fetchPublishedApps}
      />
    </AppShell>
  );
}
