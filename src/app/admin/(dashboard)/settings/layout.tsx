import { requireManager } from '@/lib/auth';

export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  await requireManager();
  return <>{children}</>;
}
