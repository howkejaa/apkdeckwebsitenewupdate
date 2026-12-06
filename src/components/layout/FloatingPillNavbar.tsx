import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutGrid, User, Code2, LogOut, BadgeCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { SITE_CONFIG } from '../../config/site';
import { useAuth } from '../../context/AuthContext';

export const FloatingPillNavbar: React.FC = () => {
  const { profile, isVerifiedDeveloper, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  const navItems = [
    { to: '/dashboard', label: 'Katalog', icon: LayoutGrid },
    ...(isVerifiedDeveloper
      ? [{ to: '/developer', label: 'Dev Panel', icon: Code2 }]
      : []),
    { to: '/profile', label: 'Profil', icon: User },
  ];

  return (
    <motion.header
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="fixed top-4 inset-x-0 z-40 px-4 flex justify-center pointer-events-none"
    >
      <nav
        aria-label="Navigasi Utama"
        className="pointer-events-auto flex items-center gap-2 sm:gap-3 px-3 py-2 rounded-full bg-deck-surface/90 backdrop-blur-xl border border-deck-border shadow-pill max-w-full"
      >
        {/* Logo gabungan logo+teks buatanmu */}
        <Link
          to="/dashboard"
          className="flex items-center pl-1 pr-2 py-0.5 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <img
            src={SITE_CONFIG.logoPath}
            alt={SITE_CONFIG.name}
            className="h-7 sm:h-8 w-auto object-contain"
          />
        </Link>

        <div className="h-5 w-px bg-deck-border hidden sm:block" />

        {/* Menu Pill */}
        <div className="flex items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors ${
                  active
                    ? 'bg-deck-blue text-white shadow-sm'
                    : 'text-deck-muted hover:text-deck-text hover:bg-deck-elevated'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="hidden md:inline">{item.label}</span>
              </Link>
            );
          })}
        </div>

        {/* Badge & Keluar */}
        <div className="flex items-center gap-1.5 pl-1">
          {profile?.is_verified_badge && (
            <span
              title="Developer Terverifikasi"
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-blue-500/15 text-blue-300 border border-blue-500/30"
            >
              <BadgeCheck className="w-3.5 h-3.5 text-blue-400" />
              Verified
            </span>
          )}
          <button
            type="button"
            onClick={handleLogout}
            title="Keluar"
            className="p-2 rounded-full text-deck-muted hover:text-red-400 hover:bg-deck-elevated transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </nav>
    </motion.header>
  );
};
