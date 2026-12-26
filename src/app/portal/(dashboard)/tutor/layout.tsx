import { requirePortal } from '@/lib/portal/auth';

export default async function TutorLayout({ children }: { children: React.ReactNode }) {
  await requirePortal('tutor');
  return <>{children}</>;
}
