import { requirePortal } from '@/lib/portal/auth';

export default async function AdmissionsLayout({ children }: { children: React.ReactNode }) {
  await requirePortal('admissions');
  return <>{children}</>;
}
