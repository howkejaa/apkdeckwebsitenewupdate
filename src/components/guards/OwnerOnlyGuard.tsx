import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { DashboardSkeleton } from '../ui/Skeletonizer';

export const OwnerOnlyGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading, isEmailVerified } = useAuth();
  const [verifiedOwner, setVerifiedOwner] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;

    async function verifyOwnerFromDb() {
      if (!user || !isEmailVerified) {
        if (active) setVerifiedOwner(false);
        return;
      }

      // Verifikasi langsung ke database (anti manipulasi client state)
      const { data, error } = await supabase
        .from('profiles')
        .select('role, is_banned')
        .eq('id', user.id)
        .single();

      if (!active) return;
      if (error || !data || data.is_banned || data.role !== 'owner') {
        setVerifiedOwner(false);
      } else {
        setVerifiedOwner(true);
      }
    }

    if (!loading) {
      verifyOwnerFromDb();
    }

    return () => {
      active = false;
    };
  }, [user, isEmailVerified, loading]);

  if (loading || verifiedOwner === null) {
    return <DashboardSkeleton />;
  }

  // Jika bukan owner / belum login -> langsung kembalikan ke halaman pembuka tanpa bocorkan info admin
  if (!verifiedOwner) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};
