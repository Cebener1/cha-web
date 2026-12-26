import { requirePortal } from '@/lib/portal/auth';

export default async function LibraryLayout({ children }: { children: React.ReactNode }) {
  await requirePortal('library');
  return <>{children}</>;
}
