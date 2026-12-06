export type UserRole = 'user' | 'developer' | 'owner';
export type DeveloperStatus = 'none' | 'pending' | 'approved' | 'rejected' | 'banned';
export type AppType = 'apk' | 'webapk';
export type AppStatus = 'pending_review' | 'published' | 'rejected' | 'blocked';

export interface Profile {
  id: string;
  email: string | null;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  developer_status: DeveloperStatus;
  studio_name: string | null;
  github_username: string | null;
  is_verified_badge: boolean;
  is_banned: boolean;
  ban_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface DeveloperRequest {
  id: string;
  user_id: string;
  studio_name: string;
  portfolio_or_github: string | null;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  admin_note: string | null;
  reviewed_by: string | null;
  created_at: string;
  updated_at: string;
  profiles?: Pick<Profile, 'id' | 'email' | 'username' | 'display_name' | 'avatar_url'>;
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string | null;
  image_url: string;
  target_url: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface AppItem {
  id: string;
  developer_id: string;
  name: string;
  slug: string;
  package_name: string | null;
  version_name: string;
  version_code: number;
  app_type: AppType;
  category: string;
  short_desc: string | null;
  description: string;
  icon_url: string;
  screenshots: string[]; // Minimal 2 gambar preview
  tags: string[];
  file_path: string | null;
  web_url: string | null;
  file_size_bytes: number;
  status: AppStatus;
  moderation_note: string | null;
  downloads_count: number;
  created_at: string;
  updated_at: string;
  developer?: Pick<Profile, 'id' | 'display_name' | 'studio_name' | 'is_verified_badge' | 'username'>;
}
