import { requirePortal } from '@/lib/portal/auth';

export default async function QuizzesLayout({ children }: { children: React.ReactNode }) {
  await requirePortal('quizzes');
  return <>{children}</>;
}
