import { requireStaff } from '@/lib/auth';

export default async function GalleryLayout({ children }: { children: React.ReactNode }) {
  await requireStaff();
  return <>{children}</>;
}
