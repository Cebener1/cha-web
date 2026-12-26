import { requirePortal } from '@/lib/portal/auth';

export default async function ReadingLayout({ children }: { children: React.ReactNode }) {
  await requirePortal('reading');
  return <>{children}</>;
}
