import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Supabase env variables missing. Cek file .env kamu.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

/**
 * Download terproteksi: wajib login + email terverifikasi,
 * mencatat hitungan download secara atomik, lalu membuat Signed URL berdurasi 60 detik.
 */
export async function triggerProtectedDownload(appId: string, filePath: string | null, webUrl: string | null) {
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData.session?.user;

  if (!user || !user.email_confirmed_at) {
    throw new Error('Wajib login dan verifikasi email terlebih dahulu untuk mengunduh.');
  }

  const { error: rpcError } = await supabase.rpc('record_app_download', {
    p_app_id: appId,
    p_user_agent: navigator.userAgent.slice(0, 250),
  });

  if (rpcError) {
    throw new Error(rpcError.message);
  }

  if (filePath) {
    const { data, error } = await supabase.storage
      .from('apkdeck-packages')
      .createSignedUrl(filePath, 60, { download: true });

    if (error || !data?.signedUrl) {
      throw new Error('Gagal membuat tautan unduhan aman.');
    }
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
    return;
  }

  if (webUrl) {
    window.open(webUrl, '_blank', 'noopener,noreferrer');
  }
}
