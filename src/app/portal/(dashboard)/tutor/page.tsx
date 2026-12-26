import { BookOpenCheck, Clock, Lightbulb, LockKeyhole, ShieldCheck, Sparkles, WifiOff } from 'lucide-react';
import { PortalPageHeader, Panel, Badge } from '@/components/portal/ui';
import { TutorChat } from '@/components/portal/TutorChat';
import { requirePortal } from '@/lib/portal/auth';

export const dynamic = 'force-dynamic';

const TIPS = [
  'Tell the coach what you already understand and where you get stuck.',
  'Ask for a hint or a similar example instead of the final answer.',
  'Try the practice question yourself before asking a follow-up.',
  'Use it to revise for quizzes, CBT tests and terminal examinations.',
];

export default async function TutorPage() {
  const session = await requirePortal('tutor');
  const role = session.profile.role;
  const isFamily = role === 'parent' || role === 'student';

  return (
    <div>
      <PortalPageHeader
        title="Study coach"
        description={
          isFamily
            ? 'Ask CHA Study Coach a schoolwork question and get a step-by-step explanation at your level. The coach helps you understand and practise — it will not write your homework or give exam answers.'
            : 'CHA Study Coach is available to families for subject explanations and study skills. Staff accounts can preview the experience here and direct learners and parents to it.'
        }
      />

      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 shadow-sm">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-slate-500"><Clock className="h-3.5 w-3.5 text-brand-blue" /> Daily question limit</p>
          <p className="mt-1.5 font-heading text-lg font-bold text-slate-900">Up to 12 questions a day</p>
          <p className="mt-1 text-xs leading-6 text-slate-500">Your daily allowance resets each day. If you reach the limit, keep practising with your notes and come back tomorrow.</p>
        </div>
        <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 shadow-sm">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-slate-500"><ShieldCheck className="h-3.5 w-3.5 text-brand-blue" /> Safe by design</p>
          <p className="mt-1.5 font-heading text-lg font-bold text-slate-900">School learning only</p>
          <p className="mt-1 text-xs leading-6 text-slate-500">The coach refuses unsafe topics, social media chat and personal details. It explains methods rather than doing homework for you.</p>
        </div>
        <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 shadow-sm">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-slate-500"><WifiOff className="h-3.5 w-3.5 text-brand-blue" /> Offline fallback</p>
          <p className="mt-1.5 font-heading text-lg font-bold text-slate-900">Guidance even without AI</p>
          <p className="mt-1 text-xs leading-6 text-slate-500">If the AI service is unavailable, the coach switches to prepared study guidance for arithmetic, fractions, photosynthesis, essay writing and study timetables.</p>
        </div>
      </div>

      <TutorChat />

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Getting the best from your study coach" description="Simple habits that make learning stick." collapsible>
          <ul className="space-y-3">
            {TIPS.map((tip) => (
              <li key={tip} className="flex items-start gap-2.5 text-xs leading-6 text-slate-600">
                <Lightbulb className="mt-1 h-3.5 w-3.5 shrink-0 text-brand-blue" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="What to ask" description="Examples of suitable schoolwork questions." collapsible defaultOpen={false}>
          <div className="flex flex-wrap gap-2">
            {['Mathematics', 'English', 'Basic Science', 'Reading comprehension', 'Social studies', 'Study skills', 'Exam revision'].map((subject) => (
              <Badge key={subject} tone="blue">{subject}</Badge>
            ))}
          </div>
          <ul className="mt-4 space-y-2.5 text-xs leading-6 text-slate-600">
            <li className="flex items-start gap-2.5"><Sparkles className="mt-1 h-3.5 w-3.5 shrink-0 text-brand-blue" /> “Explain how to add fractions with different denominators, with one example.”</li>
            <li className="flex items-start gap-2.5"><BookOpenCheck className="mt-1 h-3.5 w-3.5 shrink-0 text-brand-blue" /> “I am stuck on question 3 of my assignment. What should I try first?”</li>
            <li className="flex items-start gap-2.5"><LockKeyhole className="mt-1 h-3.5 w-3.5 shrink-0 text-brand-blue" /> Never type your full name, address, phone number, email or passwords into the chat.</li>
          </ul>
          <p className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-[11px] leading-6 text-slate-500">
            The study coach is a learning helper, not a replacement for your teacher. If a topic still feels difficult after using the coach, ask your teacher in class or speak to a parent or guardian.
          </p>
        </Panel>
      </div>
    </div>
  );
}
