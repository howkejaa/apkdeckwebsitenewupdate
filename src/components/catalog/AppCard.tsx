import React from 'react';
import { BadgeCheck, Download, Smartphone, Globe } from 'lucide-react';
import type { AppItem } from '../../types/database';
import { formatBytes } from '../../lib/security';
import { DepthCard } from '../ui/DepthCard';

interface AppCardProps {
  app: AppItem;
  onSelect: (app: AppItem) => void;
}

export const AppCard: React.FC<AppCardProps> = ({ app, onSelect }) => {
  const studioName = app.developer?.studio_name || app.developer?.display_name || 'Developer';
  const verified = Boolean(app.developer?.is_verified_badge);

  return (
    <DepthCard
      onClick={() => onSelect(app)}
      className="cursor-pointer rounded-2xl bg-deck-surface/90 border border-deck-border hover:border-blue-500/45 p-4 transition-colors shadow-depth"
    >
      <div className="flex items-start gap-3.5">
        <img
          src={app.icon_url}
          alt={app.name}
          className="w-14 h-14 rounded-2xl object-cover border border-deck-border bg-deck-elevated shrink-0"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-sm sm:text-base text-deck-text truncate">{app.name}</h3>
            <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-blue-500/15 text-blue-300 border border-blue-500/30">
              {app.app_type === 'webapk' ? (
                <>
                  <Globe className="w-3 h-3" /> WebAPK
                </>
              ) : (
                <>
                  <Smartphone className="w-3 h-3" /> APK
                </>
              )}
            </span>
          </div>

          <div className="mt-1 flex items-center gap-1 text-xs text-deck-muted truncate">
            <span className="truncate">{studioName}</span>
            {verified && <BadgeCheck className="w-3.5 h-3.5 text-blue-400 shrink-0" />}
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-deck-muted line-clamp-2 leading-relaxed">
        {app.short_desc || app.description}
      </p>

      {app.tags && app.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {app.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="px-2 py-0.5 rounded-md text-[11px] bg-deck-elevated text-slate-300 border border-deck-border/80"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      <div className="mt-4 pt-3 border-t border-deck-border/70 flex items-center justify-between text-[11px] text-deck-muted font-mono">
        <span>v{app.version_name}</span>
        <span>{formatBytes(app.file_size_bytes)}</span>
        <span className="inline-flex items-center gap-1 text-blue-300">
          <Download className="w-3 h-3" />
          {app.downloads_count.toLocaleString('id-ID')}
        </span>
      </div>
    </DepthCard>
  );
};
