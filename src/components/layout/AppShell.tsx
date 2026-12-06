import React, { useEffect } from 'react';
import { Send, MessageSquare, PhoneCall } from 'lucide-react';
import { FloatingPillNavbar } from './FloatingPillNavbar';
import { RadialSidebar } from './RadialSidebar';
import { SITE_CONFIG } from '../../config/site';
import { initSmoothScroll } from '../../lib/lenis';

interface AppShellProps {
  children: React.ReactNode;
  onSelectCategory?: (category: string) => void;
  activeCategory?: string;
}

export const AppShell: React.FC<AppShellProps> = ({
  children,
  onSelectCategory,
  activeCategory,
}) => {
  useEffect(() => {
    const lenis = initSmoothScroll();
    return () => {
      lenis?.destroy();
    };
  }, []);

  const { ownerContact } = SITE_CONFIG;

  return (
    <div className="min-h-screen bg-deck-bg text-deck-text flex flex-col relative overflow-x-clip">
      {/* Ambient radial depth glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(37,99,235,0.14),transparent_55%)]"
      />

      <FloatingPillNavbar />
      <RadialSidebar onSelectCategory={onSelectCategory} activeCategory={activeCategory} />

      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto pl-16 sm:pl-20 pr-4 sm:pr-8 pt-24 pb-12">
        {children}
      </main>

      {/* Footer Info Kontak Resmi Owner */}
      <footer className="relative z-10 border-t border-deck-border bg-deck-surface/70 backdrop-blur-md pl-16 sm:pl-20 pr-4 sm:pr-8 py-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-deck-muted">
          <div className="flex items-center gap-3">
            <img
              src={SITE_CONFIG.logoPath}
              alt={SITE_CONFIG.name}
              className="h-6 w-auto object-contain opacity-90"
            />
            <span>Kontak Resmi Owner & Komunitas</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={ownerContact.telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-deck-elevated border border-deck-border hover:border-blue-500/50 hover:text-deck-text transition-colors"
            >
              <Send className="w-3.5 h-3.5 text-blue-400" />
              <span>Telegram: {ownerContact.telegramHandle}</span>
            </a>

            <a
              href={ownerContact.whatsappChannelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-deck-elevated border border-deck-border hover:border-blue-500/50 hover:text-deck-text transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5 text-blue-400" />
              <span>{ownerContact.whatsappChannelName}</span>
            </a>

            <a
              href={ownerContact.whatsappDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-deck-elevated border border-deck-border hover:border-blue-500/50 hover:text-deck-text transition-colors"
            >
              <PhoneCall className="w-3.5 h-3.5 text-blue-400" />
              <span>WA: {ownerContact.whatsappNumberDisplay}</span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
