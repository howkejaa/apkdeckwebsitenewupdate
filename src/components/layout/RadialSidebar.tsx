import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Compass, Layers, ShieldCheck, UserCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface RadialSidebarProps {
  onSelectCategory?: (category: string) => void;
  activeCategory?: string;
}

export const RadialSidebar: React.FC<RadialSidebarProps> = ({
  onSelectCategory,
  activeCategory = 'Semua',
}) => {
  const [expanded, setExpanded] = useState(false);
  const { isVerifiedDeveloper } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const quickActions = [
    {
      label: 'Semua',
      icon: Compass,
      onClick: () => {
        if (location.pathname !== '/dashboard') navigate('/dashboard');
        onSelectCategory?.('Semua');
      },
      active: location.pathname === '/dashboard' && activeCategory === 'Semua',
    },
    {
      label: 'Games',
      icon: Sparkles,
      onClick: () => {
        if (location.pathname !== '/dashboard') navigate('/dashboard');
        onSelectCategory?.('Games');
      },
      active: location.pathname === '/dashboard' && activeCategory === 'Games',
    },
    {
      label: 'WebAPK',
      icon: Layers,
      onClick: () => {
        if (location.pathname !== '/dashboard') navigate('/dashboard');
        onSelectCategory?.('WebAPK');
      },
      active: location.pathname === '/dashboard' && activeCategory === 'WebAPK',
    },
    ...(isVerifiedDeveloper
      ? [
          {
            label: 'Upload',
            icon: ShieldCheck,
            onClick: () => navigate('/developer'),
            active: location.pathname === '/developer',
          },
        ]
      : [
          {
            label: 'Aktivasi Dev',
            icon: UserCheck,
            onClick: () => navigate('/profile'),
            active: location.pathname === '/profile',
          },
        ]),
  ];

  return (
    <aside
      aria-label="Radial Sidebar"
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
      className="fixed left-3 sm:left-5 top-1/2 -translate-y-1/2 z-30 flex flex-col items-center gap-3 p-2 rounded-[2rem] bg-deck-surface/85 backdrop-blur-xl border border-deck-border shadow-depth transition-all duration-300"
    >
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-10 h-10 rounded-full bg-deck-blue/20 border border-blue-500/40 text-blue-300 flex items-center justify-center text-xs font-bold tracking-tight hover:bg-deck-blue hover:text-white transition-colors"
        title="Radial Menu"
      >
        RAD
      </button>

      <div className="flex flex-col items-center gap-2">
        {quickActions.map((item, idx) => {
          const Icon = item.icon;
          // Sedikit offset radial halus saat expanded
          const radialShift = expanded ? Math.sin((idx + 1) * 0.9) * 8 : 0;
          return (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              style={{ transform: `translateX(${radialShift.toFixed(1)}px)` }}
              className={`group relative w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 border ${
                item.active
                  ? 'bg-deck-blue text-white border-blue-400 shadow-md'
                  : 'bg-deck-elevated/90 text-deck-muted border-deck-border hover:text-white hover:border-blue-500/50'
              }`}
              title={item.label}
            >
              <Icon className="w-4 h-4" />
              <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-12 whitespace-nowrap px-2.5 py-1 rounded-lg text-xs font-medium bg-deck-elevated text-deck-text border border-deck-border shadow-lg">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
};
