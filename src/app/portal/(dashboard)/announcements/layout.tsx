import { requirePortal } from '@/lib/portal/auth';

export default async function AnnouncementsLayout({ children }: { children: React.ReactNode }) {
  await requirePortal('announcements');
  return <>{children}</>;
}
