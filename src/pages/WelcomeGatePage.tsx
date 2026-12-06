import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  MailCheck,
  ShieldAlert,
  Send,
  MessageSquare,
  PhoneCall,
  ArrowRight,
  Lock,
} from 'lucide-react';
import { motion } from 'motion/react';
import { supabase } from '../lib/supabase';
import { sanitizeText } from '../lib/security';
import { SITE_CONFIG } from '../config/site';
import { useAuth } from '../context/AuthContext';
import { MagneticPill } from '../components/ui/MagneticPill';
import { PhysicsBadgeCanvas } from '../components/ui/PhysicsBadgeCanvas';
import { DashboardSkeleton } from '../components/ui/Skeletonizer';

export default function WelcomeGatePage() {
  const { user, loading, isEmailVerified } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const state = location.state as { requireVerify?: boolean } | null;
  const [mode, setMode] = useState<'welcome' | 'login' | 'register'>('welcome');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err' | 'warn'; text: string } | null>(
    state?.requireVerify
      ? {
          type: 'warn',
          text: 'Email akun kamu belum terverifikasi. Cek kotak masuk/spam email lalu klik tautan verifikasi untuk masuk ke Dashboard.',
        }
      : null
  );

  // Jika sudah login DAN email sudah terverifikasi, langsung arahkan ke Dashboard
  useEffect(() => {
    if (!loading && user && isEmailVerified) {
      navigate('/dashboard', { replace: true });
    }
  }, [loading, user, isEmailVerified, navigate]);

  if (loading) {
    return <DashboardSkeleton />;
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    const cleanEmail = sanitizeText(email, 120).toLowerCase();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    setSubmitting(false);

    if (error) {
      setFeedback({ type: 'err', text: error.message });
      return;
    }

    if (!data.user?.email_confirmed_at) {
      await supabase.auth.signOut();
      setFeedback({
        type: 'warn',
        text: 'Akun belum diverifikasi melalui email. Silakan verifikasi tautan di email kamu terlebih dahulu agar akses Dashboard & download terbuka.',
      });
      return;
    }

    navigate('/dashboard', { replace: true });
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    const cleanEmail = sanitizeText(email, 120).toLowerCase();
    const cleanName = sanitizeText(displayName, 60);

    if (password.length < 8) {
      setSubmitting(false);
      setFeedback({ type: 'err', text: 'Password minimal 8 karakter demi keamanan akun.' });
      return;
    }

    const { error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
        data: {
          full_name: cleanName || cleanEmail.split('@')[0],
        },
      },
    });

    setSubmitting(false);

    if (error) {
      setFeedback({ type: 'err', text: error.message });
      return;
    }

    setFeedback({
      type: 'ok',
      text: 'Pendaftaran berhasil. Kami telah mengirim tautan verifikasi ke email kamu—wajib klik verifikasi email sebelum login dan mengakses Dashboard.',
    });
    setMode('login');
  };

  const { ownerContact } = SITE_CONFIG;

  return (
    <div className="min-h-screen bg-deck-bg text-deck-text relative overflow-x-clip flex flex-col justify-between">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_15%,rgba(37,99,235,0.2),transparent_60%)]"
      />

      {/* Top Floating Pill Gate Bar */}
      <header className="relative z-20 pt-5 px-4 flex justify-center">
        <div className="flex items-center justify-between gap-4 px-4 py-2.5 rounded-full bg-deck-surface/90 backdrop-blur-xl border border-deck-border shadow-pill w-full max-w-4xl">
          <img
            src={SITE_CONFIG.logoPath}
            alt={SITE_CONFIG.name}
            className="h-7 sm:h-8 w-auto object-contain"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setFeedback(null);
                setMode('login');
              }}
              className="px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold text-deck-text hover:bg-deck-elevated border border-deck-border transition-colors"
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setFeedback(null);
                setMode('register');
              }}
              className="px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold bg-deck-blue hover:bg-deck-blueBright text-white transition-colors"
            >
              Daftar
            </button>
          </div>
        </div>
      </header>

      {/* Main Pembuka */}
      <main className="relative z-10 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="lg:col-span-7 space-y-5"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium bg-blue-500/10 text-blue-300 border border-blue-500/30">
            <Lock className="w-3.5 h-3.5" />
            <span>Akses Terkunci • Wajib Login & Verifikasi Email</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            Portal APK & WebAPK Terkurasi dengan Keamanan Berlapis.
          </h1>

          <p className="text-sm sm:text-base text-deck-muted max-w-xl leading-relaxed">
            Untuk menjaga keamanan platform dan mencegah akun bot, akses ke Dashboard Utama serta
            unduhan paket aplikasi hanya terbuka setelah mendaftar, memverifikasi email, dan login.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <MagneticPill
              onClick={() => {
                setFeedback(null);
                setMode('register');
              }}
              className="px-6 py-3 bg-deck-blue hover:bg-deck-blueBright text-white text-sm gap-2 shadow-lg"
            >
              <span>Daftar Sekarang</span>
              <ArrowRight className="w-4 h-4" />
            </MagneticPill>

            <MagneticPill
              onClick={() => {
                setFeedback(null);
                setMode('login');
              }}
              className="px-6 py-3 bg-deck-surface hover:bg-deck-elevated text-deck-text border border-deck-border text-sm"
            >
              Masuk ke Akun
            </MagneticPill>
          </div>

          <div className="pt-2 rounded-2xl bg-deck-surface/70 border border-deck-border p-3">
            <PhysicsBadgeCanvas />
          </div>
        </motion.div>

        {/* Kartu Form Daftar / Login / Info Keamanan */}
        <div className="lg:col-span-5 rounded-3xl bg-deck-surface/95 border border-deck-border p-6 shadow-depth space-y-5">
          <div className="flex rounded-full p-1 bg-deck-elevated border border-deck-border">
            <button
              type="button"
              onClick={() => {
                setFeedback(null);
                setMode('login');
              }}
              className={`flex-1 py-2 rounded-full text-xs font-bold transition-colors ${
                mode === 'login' ? 'bg-deck-blue text-white' : 'text-deck-muted hover:text-white'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setFeedback(null);
                setMode('register');
              }}
              className={`flex-1 py-2 rounded-full text-xs font-bold transition-colors ${
                mode === 'register' ? 'bg-deck-blue text-white' : 'text-deck-muted hover:text-white'
              }`}
            >
              Daftar Akun
            </button>
          </div>

          {feedback && (
            <div
              className={`flex items-start gap-2.5 p-3.5 rounded-2xl text-xs leading-relaxed border ${
                feedback.type === 'ok'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : feedback.type === 'warn'
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                  : 'bg-red-500/10 border-red-500/30 text-red-300'
              }`}
            >
              {feedback.type === 'ok' ? (
                <MailCheck className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {mode === 'welcome' ? (
            <div className="space-y-4 text-xs sm:text-sm text-deck-muted">
              <p className="font-semibold text-deck-text">Langkah Akses APKDECK:</p>
              <ol className="space-y-2 list-decimal list-inside">
                <li>Klik tombol <strong className="text-deck-text">Daftar</strong> atau <strong className="text-deck-text">Login</strong>.</li>
                <li>Wajib klik tautan <strong className="text-deck-text">verifikasi email</strong> untuk mengaktifkan akun.</li>
                <li>Masuk ke Dashboard untuk menjelajah & mengunduh APK/WebAPK terkurasi.</li>
              </ol>
            </div>
          ) : (
            <form
              onSubmit={mode === 'login' ? handleLogin : handleRegister}
              className="space-y-4"
            >
              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-semibold text-deck-muted mb-1.5">
                    Nama Tampilan
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Contoh: Keja"
                    className="w-full px-4 py-2.5 rounded-xl bg-deck-elevated border border-deck-border text-sm text-deck-text focus:outline-none focus:border-blue-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-deck-muted mb-1.5">
                  Alamat Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full px-4 py-2.5 rounded-xl bg-deck-elevated border border-deck-border text-sm text-deck-text focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-deck-muted mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="w-full px-4 py-2.5 rounded-xl bg-deck-elevated border border-deck-border text-sm text-deck-text focus:outline-none focus:border-blue-500"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-full bg-deck-blue hover:bg-deck-blueBright disabled:opacity-50 text-white text-sm font-bold transition-colors"
              >
                {submitting
                  ? 'Memproses...'
                  : mode === 'login'
                  ? 'Masuk ke Dashboard'
                  : 'Daftar & Kirim Verifikasi Email'}
              </button>
            </form>
          )}
        </div>
      </main>

      {/* Informasi Kontak Owner di Halaman Pembuka */}
      <footer className="relative z-10 border-t border-deck-border bg-deck-surface/75 px-4 py-5">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-deck-muted">
          <span>{SITE_CONFIG.name} — Kontak Resmi Owner</span>
          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={ownerContact.telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-deck-elevated border border-deck-border hover:border-blue-500/50 hover:text-white transition-colors"
            >
              <Send className="w-3.5 h-3.5 text-blue-400" />
              <span>Telegram: {ownerContact.telegramHandle}</span>
            </a>
            <a
              href={ownerContact.whatsappChannelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-deck-elevated border border-deck-border hover:border-blue-500/50 hover:text-white transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5 text-blue-400" />
              <span>{ownerContact.whatsappChannelName}</span>
            </a>
            <a
              href={ownerContact.whatsappDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-deck-elevated border border-deck-border hover:border-blue-500/50 hover:text-white transition-colors"
            >
              <PhoneCall className="w-3.5 h-3.5 text-blue-400" />
              <span>WA: {ownerContact.whatsappNumberDisplay}</span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
