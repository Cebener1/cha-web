import type { SiteSettings } from '@/lib/types';
import { CHA_IMAGES } from '@/lib/images';

export const DEFAULT_SETTINGS: SiteSettings = {
  id: 1,
  school_name: 'Creative Hands Academy',
  tagline: 'Nurturing creativity, character and academic excellence',
  address: 'Km 4, CHA Arena, Oye-Are Road, Oye-Ekiti, Ekiti State, Nigeria.',
  phone_primary: '0806 091 5447',
  phone_secondary: '0815 585 7170',
  email: null,
  whatsapp: '2348060915447',
  facebook_url: 'https://www.facebook.com/creativehandsacademy',
  instagram_url: null,
  twitter_url: null,
  youtube_url: null,
  map_embed_url:
    'https://www.google.com/maps?q=Creative+Hands+Academy,+Oye-Ekiti,+Ekiti+State,+Nigeria&output=embed',
  logo_url: CHA_IMAGES.logo,
  footer_text: 'Creative Hands Academy — a caring learning community in Oye-Ekiti, Ekiti State, Nigeria.',
  seo_title: 'Creative Hands Academy | Oye-Ekiti, Ekiti State',
  seo_description:
    'Creative Hands Academy is a caring learning community in Oye-Ekiti, Ekiti State, Nigeria, providing an innovative, encouraging and character-based learning environment.',
  og_image_url: CHA_IMAGES.hero,
};

export const ADMIN_PAGES = [
  { slug: 'home', label: 'Homepage' },
  { slug: 'about', label: 'About Us' },
  { slug: 'academics', label: 'Academics intro' },
  { slug: 'admissions', label: 'Admissions' },
  { slug: 'boarding', label: 'Boarding' },
  { slug: 'student-life', label: 'Student Life' },
  { slug: 'gallery', label: 'Gallery intro' },
  { slug: 'news', label: 'News intro' },
  { slug: 'contact', label: 'Contact intro' },
] as const;

export const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super Administrator',
  website_admin: 'Website Administrator',
  content_editor: 'Content Editor',
  school_admin: 'School Administrator',
  registrar: 'Registrar',
  accountant: 'Accountant',
  teacher: 'Teacher',
  librarian: 'Librarian',
  parent: 'Parent / Guardian',
  student: 'Student',
};

export const ADMIN_NAV_GROUPS = ['Website', 'Communications', 'Administration'] as const;
export type AdminNavGroup = (typeof ADMIN_NAV_GROUPS)[number];

/** Group used by the collapsible Admin CMS sidebar. Dashboard is pinned separately. */
export function adminNavGroup(href: string): AdminNavGroup {
  if (href === '/admin/enquiries' || href === '/admin/messages') return 'Communications';
  if (href === '/admin/settings' || href === '/admin/users') return 'Administration';
  return 'Website';
}

export const ADMIN_NAV = [
  { href: '/admin', label: 'Dashboard', icon: 'layout-dashboard', minRole: 'content_editor' },
  { href: '/admin/pages/home', label: 'Website pages', icon: 'file-text', minRole: 'content_editor' },
  { href: '/admin/academics', label: 'Programmes', icon: 'graduation-cap', minRole: 'content_editor' },
  { href: '/admin/student-life', label: 'Student life', icon: 'sparkles', minRole: 'content_editor' },
  { href: '/admin/gallery', label: 'Gallery', icon: 'images', minRole: 'content_editor' },
  { href: '/admin/news', label: 'News & events', icon: 'newspaper', minRole: 'content_editor' },
  { href: '/admin/testimonials', label: 'Testimonials', icon: 'quote', minRole: 'content_editor' },
  { href: '/admin/leadership', label: 'Leadership', icon: 'users', minRole: 'content_editor' },
  { href: '/admin/enquiries', label: 'Admission enquiries', icon: 'inbox', minRole: 'website_admin' },
  { href: '/admin/messages', label: 'Contact messages', icon: 'mail', minRole: 'website_admin' },
  { href: '/admin/settings', label: 'Site settings', icon: 'settings', minRole: 'website_admin' },
  { href: '/admin/users', label: 'Users & roles', icon: 'shield', minRole: 'super_admin' },
] as const;

export type NavMinRole = (typeof ADMIN_NAV)[number]['minRole'];

export function roleCanAccess(role: string | null | undefined, minRole: string) {
  if (!role) return false;
  if (role === 'super_admin') return true;
  if (role === 'website_admin') return minRole !== 'super_admin';
  if (role === 'content_editor') return minRole === 'content_editor';
  return false;
}
