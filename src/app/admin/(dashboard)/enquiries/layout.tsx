import { requireManager } from '@/lib/auth';

export default async function EnquiriesLayout({ children }: { children: React.ReactNode }) {
  await requireManager();
  return <>{children}</>;
}
