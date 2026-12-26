import { requirePortal } from '@/lib/portal/auth';

export default async function MessagesLayout({ children }: { children: React.ReactNode }) {
  await requirePortal('messages');
  return <>{children}</>;
}
