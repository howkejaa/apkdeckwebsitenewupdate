import React from 'react';

export const BannerSkeleton: React.FC = () => (
  <div className="w-full h-36 sm:h-48 md:h-56 rounded-2xl border border-deck-border skeleton-box" />
);

export const AppGridSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="rounded-2xl bg-deck-surface/90 border border-deck-border p-4 space-y-3"
      >
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-xl skeleton-box shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-2/3 rounded skeleton-box" />
            <div className="h-3 w-1/3 rounded skeleton-box" />
          </div>
        </div>
        <div className="h-3 w-full rounded skeleton-box" />
        <div className="h-3 w-4/5 rounded skeleton-box" />
      </div>
    ))}
  </div>
);

export const DashboardSkeleton: React.FC = () => (
  <div className="min-h-screen bg-deck-bg px-4 sm:px-8 pt-24 pb-16 max-w-6xl mx-auto space-y-6">
    <div className="h-12 w-full max-w-xl mx-auto rounded-full skeleton-box" />
    <BannerSkeleton />
    <AppGridSkeleton count={6} />
  </div>
);
