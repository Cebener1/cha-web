'use client';

import { useRef, useState } from 'react';
import { Loader2, Send, Sparkles } from 'lucide-react';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const STARTERS = [
  'Explain fractions in simple terms for a Primary 5 learner.',
  'Give me 5 practice questions on photosynthesis with answers.',
  'How can I improve my essay writing?',
  'Help me build a study timetable for my exams.',
];

export function TutorChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Hello! I am your CHA Study Coach. Ask me a question about any subject, or tell me what you are finding difficult. I explain ideas step by step and help you practise — I will not write your homework for you.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [offline, setOffline] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    const nextMessages: ChatMessage[] = [...messages, { role: 'user', content: trimmed }];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);
    try {
      const response = await fetch('/api/portal/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: messages.slice(-8).map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | { reply?: string; message?: string; offline?: boolean }
        | null;
      if (!response.ok || !data?.reply) {
        setMessages([
          ...nextMessages,
          { role: 'assistant', content: data?.message || 'The study coach is unavailable right now. Please try again shortly.' },
        ]);
      } else {
        setOffline(Boolean(data.offline));
        setMessages([...nextMessages, { role: 'assistant', content: data.reply }]);
      }
    } catch {
      setMessages([
        ...nextMessages,
        { role: 'assistant', content: 'Unable to reach the study coach. Check your connection and try again.' },
      ]);
    }
    setLoading(false);
    requestAnimationFrame(() => listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' }));
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
      <div className="flex min-h-[520px] flex-col rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-3.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-blueSoft text-brand-blue">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <p className="font-heading text-sm font-bold text-slate-900">CHA Study Coach</p>
            <p className="text-[11px] text-slate-500">
              {offline ? 'Offline study guidance' : 'AI-assisted learning support'} · 12 questions per day
            </p>
          </div>
        </div>

        <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto p-3 sm:p-5">
          {messages.map((m, i) => (
            <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
              <div
                className={`max-w-[88%] whitespace-pre-wrap rounded-xl sm:rounded-2xl px-4 py-3 text-sm leading-6 ${
                  m.role === 'user' ? 'bg-brand-blue text-white' : 'bg-slate-100 text-slate-800'
                }`}
              >
                {m.content}
              </div>
            </div>
          ))}
          {loading ? (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2 rounded-xl sm:rounded-2xl bg-slate-100 px-4 py-3 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" /> Thinking…
              </div>
            </div>
          ) : null}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send(input);
          }}
          className="flex items-end gap-2 border-t border-slate-100 p-3"
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void send(input);
              }
            }}
            rows={2}
            maxLength={1200}
            placeholder="Ask a study question…"
            className="admin-input min-h-[48px] flex-1 resize-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-blue text-white transition hover:bg-brand-blueDark disabled:opacity-50"
            aria-label="Send message"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>

      <aside className="space-y-3">
        <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 shadow-sm">
          <p className="font-heading text-sm font-bold text-slate-900">Try asking</p>
          <div className="mt-3 space-y-2">
            {STARTERS.map((starter) => (
              <button
                key={starter}
                type="button"
                onClick={() => void send(starter)}
                disabled={loading}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-left text-xs leading-5 text-slate-600 transition hover:border-brand-blue hover:bg-brand-blueSoft/50 hover:text-brand-blue disabled:opacity-50"
              >
                {starter}
              </button>
            ))}
          </div>
        </div>
        <div className="rounded-xl sm:rounded-2xl border border-amber-200 bg-amber-50 p-3 sm:p-4 text-xs leading-6 text-amber-900">
          <p className="font-bold">Use the coach honestly</p>
          <p className="mt-1">
            The coach is for explaining and practising, not for cheating in tests or copying homework. Always check answers
            with your teacher or textbook.
          </p>
        </div>
      </aside>
    </div>
  );
}
