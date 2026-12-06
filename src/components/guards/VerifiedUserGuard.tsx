import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { DashboardSkeleton } from '../ui/Skeletonizer';

export const VerifiedUserGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, loading, isEmailVerified } = useAuth();
  const location = useLocation();

  if (loading) {
    return <DashboardSkeleton />;
  }

  // Belum login atau email belum terverifikasi -> lempar ke halaman pembuka
  if (!user || !isEmailVerified) {
    return <Navigate to="/" state={{ from: location, requireVerify: Boolean(user && !isEmailVerified) }} replace />;
  }

  if (profile?.is_banned) {
    return (
      <div className="min-h-screen bg-[#07090D] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl bg-[#0E131B] border border-red-500/30 p-6 text-center">
          <h1 className="text-lg font-bold text-red-400">Akun Dinonaktifkan</h1>
          <p className="mt-2 text-sm text-[#8B9BB4]">
            {profile.ban_reason || 'Akun kamu sedang dibatasi oleh administrator APKDECK.'}
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
