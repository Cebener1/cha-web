import { requireManager } from '@/lib/auth';

export default async function MessagesLayout({ children }: { children: React.ReactNode }) {
  await requireManager();
  return <>{children}</>;
}
