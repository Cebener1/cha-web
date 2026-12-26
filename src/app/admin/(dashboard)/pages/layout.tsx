import { requireStaff } from '@/lib/auth';

export default async function PagesLayout({ children }: { children: React.ReactNode }) {
  await requireStaff();
  return <>{children}</>;
}
