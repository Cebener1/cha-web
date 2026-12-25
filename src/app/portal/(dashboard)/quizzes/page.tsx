import { AssessmentListPage } from '@/components/portal/AssessmentViews';

export const dynamic = 'force-dynamic';

export default function WeeklyQuizzesPage() {
  return <AssessmentListPage kind="quiz" />;
}
