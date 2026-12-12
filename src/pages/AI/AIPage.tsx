import { useState } from 'react';
import { Sparkles, Send, CheckCircle2, Circle, ArrowRight, Check } from 'lucide-react';

type AIView = 'assistant' | 'analysis' | 'draft' | 'review';

interface AIPageProps {
  onNotify: (msg: string) => void;
}

const MILESTONES = [
  {
    step: '01',
    period: 'Year 1-2',
    title: 'Build foundations',
    desc: 'Learn, build projects, and develop product skills.',
  },
  {
    step: '02',
    period: 'Year 2-3',
    title: 'Validate a real problem',
    desc: 'Interview users and test a focused MVP.',
  },
  {
    step: '03',
    period: 'Year 3-5',
    title: 'Launch and grow the product',
    desc: 'Find product-market fit and improve retention.',
  },
  {
    step: '04',
    period: 'Year 5-7',
    title: 'Build a sustainable company',
    desc: 'Grow the team, operations, and revenue.',
  },
];

export function AIPage({ onNotify }: AIPageProps) {
  const [view, setView] = useState<AIView>('assistant');
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState([
    {
      sender: 'ai',
      text: "Let's turn your long-term ambition into a realistic plan. What are you working toward?",
    },
    {
      sender: 'user',
      text: 'Build my own software company within 7 years.',
    },
    {
      sender: 'ai',
      text: 'Good direction. To make the roadmap useful, I need to understand your starting point. Where are you right now?',
    },
  ]);

  const [metrics, setMetrics] = useState([
    { id: 'm1', label: 'A product people use', checked: true },
    { id: 'm2', label: 'Paying customers', checked: true },
  ]);

  const handleSend = (text: string) => {
    if (!text.trim()) return;
    setMessages((prev) => [
      ...prev,
      { sender: 'user', text: text.trim() },
      {
        sender: 'ai',
        text: 'Got it. I analyzed your capacity and prepared a milestone structure under Goal Analysis.',
      },
    ]);
    setPrompt('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xs">
        {[
          { id: 'assistant', label: '1. AI Assistant' },
          { id: 'analysis', label: '2. Goal Analysis' },
          { id: 'draft', label: '3. Roadmap Draft' },
          { id: 'review', label: '4. Weekly Review' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setView(tab.id as AIView)}
            className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition cursor-pointer ${
              view === tab.id
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {view === 'assistant' && (
        <div className="space-y-5">
          <header>
            <p className="text-xs font-semibold text-indigo-600">Khatwa • AI</p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">AI Assistant</h1>
            <p className="mt-1 text-sm text-slate-500">A planning partner that thinks ahead.</p>
          </header>

          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-600">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Proactive planning is on</span>
          </div>

          <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`rounded-2xl p-3.5 text-sm ${
                  msg.sender === 'user'
                    ? 'ml-auto max-w-md bg-indigo-50 text-indigo-950'
                    : 'max-w-lg bg-slate-50 text-slate-800'
                }`}
              >
                <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                  {msg.sender === 'user' ? 'My Goal' : 'Khatwa AI'}
                </p>
                <p>{msg.text}</p>
              </div>
            ))}

            <div className="flex flex-wrap gap-2 pt-2">
              {[
                "I'm learning the basics",
                'I can already build projects',
                'I have a business idea',
              ].map((chip) => (
                <button
                  key={chip}
                  onClick={() => handleSend(chip)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(prompt);
            }}
            className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xs"
          >
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask Khatwa anything..."
              className="flex-1 px-3 py-2 text-sm outline-none"
            />
            <button
              type="submit"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {view === 'analysis' && (
        <div className="space-y-4">
          <header>
            <p className="text-xs font-semibold text-indigo-600">Khatwa • AI</p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Understand your goal</h1>
            <p className="mt-1 text-sm text-slate-500">A clearer goal creates a stronger plan.</p>
          </header>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5">
            <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">7-YEAR VISION</p>
            <h2 className="mt-1 text-lg font-bold text-slate-900">Build a successful software company</h2>
            <p className="mt-1 text-xs text-slate-500">
              Create a useful product, find customers, and build a sustainable business.
            </p>
          </div>

          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-600">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Khatwa insight</span>
            </div>
            <p className="mt-1.5 text-sm text-slate-800">
              Your goal is ambitious and meaningful. It needs measurable milestones before we can estimate a realistic path.
            </p>
            <div className="mt-3 flex gap-2">
              <span className="rounded-md bg-white px-2.5 py-1 text-[11px] font-bold text-indigo-600">
                LONG-TERM
              </span>
              <span className="rounded-md bg-white px-2.5 py-1 text-[11px] font-bold text-indigo-600">
                NEEDS MILESTONES
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900">Define outcomes you can verify.</h3>
            {metrics.map((m) => (
              <button
                key={m.id}
                onClick={() =>
                  setMetrics((prev) =>
                    prev.map((item) => (item.id === m.id ? { ...item, checked: !item.checked } : item))
                  )
                }
                className="flex w-full items-center justify-between rounded-xl border border-slate-100 p-2.5 text-left text-sm cursor-pointer"
              >
                <span className="flex items-center gap-2 font-medium text-slate-800">
                  {m.checked ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Circle className="h-4 w-4 text-slate-300" />
                  )}
                  {m.label}
                </span>
                <span className="text-xs font-semibold text-indigo-600">Add metric +</span>
              </button>
            ))}
          </div>

          <button
            onClick={() => setView('draft')}
            className="w-full rounded-2xl bg-indigo-600 py-3.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 cursor-pointer"
          >
            Build my roadmap
          </button>
        </div>
      )}

      {view === 'draft' && (
        <div className="space-y-4">
          <header>
            <p className="text-xs font-semibold text-indigo-600">Khatwa • AI</p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Your 7-year direction</h1>
            <p className="mt-1 text-sm text-slate-500">A first draft, built around your goal.</p>
          </header>

          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-5">
            <p className="text-[11px] font-bold tracking-wider text-indigo-600 uppercase">
              AI-GENERATED DRAFT
            </p>
            <h2 className="mt-1 text-lg font-bold text-slate-900">Build a software company</h2>
            <p className="text-xs text-slate-500">4 strategic stages • Review and edit before accepting.</p>
          </div>

          <div className="space-y-2.5">
            {MILESTONES.map((item) => (
              <div key={item.step} className="rounded-2xl border border-slate-200/90 bg-white p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-indigo-600">
                  <span>{item.step}</span>
                  <span className="text-slate-400">{item.period}</span>
                  <span className="text-slate-900">• {item.title}</span>
                </div>
                <p className="mt-1 text-xs text-slate-600">{item.desc}</p>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600">
                  Edit milestone <ArrowRight className="h-3 w-3" />
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-2 pt-2">
            <button
              onClick={() => onNotify('AI 7-Year Roadmap accepted and synced to your Roadmap!')}
              className="w-full rounded-2xl bg-indigo-600 py-3.5 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              Accept roadmap
            </button>
            <button
              onClick={() => setView('assistant')}
              className="w-full rounded-2xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Adjust with AI
            </button>
          </div>
        </div>
      )}

      {view === 'review' && (
        <div className="space-y-4">
          <header>
            <p className="text-xs font-semibold text-indigo-600">Khatwa • AI</p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Weekly review</h1>
            <p className="mt-1 text-sm text-slate-500">A useful reset, not a judgement.</p>
          </header>

          <div className="grid grid-cols-3 gap-3 rounded-2xl border border-slate-200/90 bg-white p-5 text-center">
            <div>
              <p className="text-2xl font-bold text-slate-900">6</p>
              <p className="text-xs text-slate-500">Tasks done</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">2</p>
              <p className="text-xs text-slate-500">Carried over</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">4</p>
              <p className="text-xs text-slate-500">Days active</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5">
            <h2 className="text-base font-bold text-slate-900">Your plan was slightly overloaded.</h2>
            <p className="mt-1 text-xs text-slate-600">
              You completed most priority tasks, but two project tasks moved to next week. Your available time was lower than expected.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900">Make next week more realistic</h3>
            {[
              'Keep 3 priority tasks',
              'Move 2 tasks to the following week',
              'Protect one 90-minute focus block',
            ].map((tip) => (
              <div key={tip} className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <Check className="h-4 w-4 text-emerald-600" />
                <span>{tip}</span>
              </div>
            ))}
            <div className="mt-3 rounded-xl bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-700">
              This keeps your monthly goal on track.
            </div>
          </div>

          <button
            onClick={() => onNotify('Suggested weekly adjustments applied!')}
            className="w-full rounded-2xl bg-indigo-600 py-3.5 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
          >
            Apply suggested changes
          </button>
        </div>
      )}
    </div>
  );
}
