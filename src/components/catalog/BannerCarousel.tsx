import React, { useEffect, useState, useCallback } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Layers } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { isValidHttpUrl } from '../../lib/security';
import type { Banner } from '../../types/database';
import { BannerSkeleton } from '../ui/Skeletonizer';

export const BannerCarousel: React.FC = () => {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeIdx, setActiveIdx] = useState(0);

  const loadBanners = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('banners')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (!error && data) {
      setBanners(data as Banner[]);
      setActiveIdx(0);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadBanners();

    const channel = supabase
      .channel('banners-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'banners' }, () => {
        loadBanners();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadBanners]);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % banners.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [banners.length]);

  if (loading) {
    return <BannerSkeleton />;
  }

  // Kosong di awal sampai ditambahkan melalui Admin Panel
  if (banners.length === 0) {
    return (
      <div className="w-full h-36 sm:h-48 md:h-52 rounded-2xl border border-dashed border-deck-border bg-deck-surface/60 flex flex-col items-center justify-center text-center px-4">
        <Layers className="w-6 h-6 text-blue-400/70 mb-2" />
        <p className="text-sm font-medium text-deck-text">Belum ada banner balok aktif</p>
        <p className="text-xs text-deck-muted mt-0.5">
          Banner persegi panjang akan tampil di sini setelah ditambahkan dari Admin Panel.
        </p>
      </div>
    );
  }

  const current = banners[activeIdx] ?? banners[0];
  const safeTarget = current.target_url && isValidHttpUrl(current.target_url) ? current.target_url : null;

  return (
    <section aria-label="Banner Promosi" className="relative w-full">
      <div className="relative w-full h-40 sm:h-52 md:h-60 rounded-2xl overflow-hidden border border-deck-border bg-deck-surface shadow-depth">
        <img
          src={current.image_url}
          alt={current.title}
          className="w-full h-full object-cover object-center transition-all duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#07090D]/90 via-[#07090D]/45 to-transparent flex flex-col justify-end p-5 sm:p-7">
          <h2 className="text-lg sm:text-2xl font-bold text-white max-w-xl leading-snug">
            {current.title}
          </h2>
          {current.subtitle && (
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-lg line-clamp-2">
              {current.subtitle}
            </p>
          )}
          {safeTarget && (
            <a
              href={safeTarget}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 w-fit px-4 py-1.5 rounded-full text-xs font-semibold bg-deck-blue hover:bg-deck-blueBright text-white transition-colors"
            >
              <span>Lihat Detail</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        {banners.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Banner sebelumnya"
              onClick={() => setActiveIdx((prev) => (prev - 1 + banners.length) % banners.length)}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-deck-bg/75 hover:bg-deck-bg text-white border border-deck-border flex items-center justify-center"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Banner berikutnya"
              onClick={() => setActiveIdx((prev) => (prev + 1) % banners.length)}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-deck-bg/75 hover:bg-deck-bg text-white border border-deck-border flex items-center justify-center"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <div className="absolute bottom-3 right-5 flex items-center gap-1.5">
              {banners.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  aria-label={`Pilih banner ${i + 1}`}
                  onClick={() => setActiveIdx(i)}
                  className={`h-1.5 rounded-full transition-all ${
                    i === activeIdx ? 'w-6 bg-blue-400' : 'w-2 bg-white/35'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
};
