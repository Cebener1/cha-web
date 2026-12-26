import { requireStaff } from '@/lib/auth';

export default async function AcademicsLayout({ children }: { children: React.ReactNode }) {
  await requireStaff();
  return <>{children}</>;
}
