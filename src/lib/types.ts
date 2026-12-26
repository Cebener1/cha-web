export type AppRole =
  | 'super_admin'
  | 'website_admin'
  | 'content_editor'
  | 'school_admin'
  | 'registrar'
  | 'accountant'
  | 'teacher'
  | 'librarian'
  | 'parent'
  | 'student';

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  role: AppRole;
  phone?: string | null;
  title?: string | null;
  avatar_url?: string | null;
  active?: boolean;
  division?: 'nursery_primary' | 'high_school' | 'all' | null;
  created_at: string;
  updated_at: string;
}

export interface SiteSettings {
  id: number;
  school_name: string;
  tagline: string | null;
  address: string | null;
  phone_primary: string | null;
  phone_secondary: string | null;
  email: string | null;
  whatsapp: string | null;
  facebook_url: string | null;
  instagram_url: string | null;
  twitter_url: string | null;
  youtube_url: string | null;
  map_embed_url: string | null;
  logo_url: string | null;
  footer_text: string | null;
  seo_title: string | null;
  seo_description: string | null;
  og_image_url: string | null;
  updated_at?: string;
}

export interface BlockItem {
  title: string;
  text: string;
  /** Optional hero-slider extras; ignored by other content sections. */
  image_url?: string;
  /** Hero slider: typing speed in milliseconds per character. */
  type_ms?: number;
  /** Hero slider: pause after typing finishes, in milliseconds, before the next slide. */
  hold_ms?: number;
}

export interface ContentBlock {
  id: string;
  page: string;
  block_key: string;
  title: string | null;
  subtitle: string | null;
  body: string | null;
  image_url: string | null;
  items: BlockItem[];
  sort_order: number;
  published: boolean;
  updated_at?: string;
}

export interface AcademicProgramme {
  id: string;
  title: string;
  description: string | null;
  age_range: string | null;
  objectives: string[];
  image_url: string | null;
  sort_order: number;
  published: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface LeadershipProfile {
  id: string;
  name: string;
  role_title: string | null;
  bio: string | null;
  photo_url: string | null;
  sort_order: number;
  published: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface StudentLifeActivity {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  image_url: string | null;
  sort_order: number;
  published: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface GalleryCategory {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
  created_at?: string;
}

export interface GalleryImage {
  id: string;
  category_id: string | null;
  title: string | null;
  caption: string | null;
  image_url: string;
  alt_text: string | null;
  is_placeholder: boolean;
  sort_order: number;
  published: boolean;
  created_at?: string;
  updated_at?: string;
}

export type NewsStatus = 'draft' | 'scheduled' | 'published';

export interface NewsPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  body: string | null;
  featured_image_url: string | null;
  category: string | null;
  status: NewsStatus;
  published_at: string | null;
  seo_title: string | null;
  seo_description: string | null;
  created_by?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface Testimonial {
  id: string;
  name: string;
  role: string | null;
  quote: string;
  photo_url: string | null;
  sort_order: number;
  published: boolean;
  created_at?: string;
  updated_at?: string;
}

export type EnquiryStatus = 'new' | 'contacted' | 'under_review' | 'assessment' | 'offered' | 'accepted' | 'declined' | 'closed';

export interface AdmissionEnquiry {
  id: string;
  parent_name: string;
  phone: string;
  email: string | null;
  student_name: string;
  intended_class: string | null;
  message: string | null;
  status: EnquiryStatus;
  admin_notes?: string | null;
  created_at: string;
  updated_at?: string;
}

export type MessageStatus = 'new' | 'read' | 'replied' | 'closed';

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string;
  status: MessageStatus;
  created_at: string;
}

export interface ActionState {
  ok: boolean;
  message: string;
}
