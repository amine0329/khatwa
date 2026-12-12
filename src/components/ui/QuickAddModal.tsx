import { useState } from 'react';
import { X, Flame } from 'lucide-react';
import type { Goal, Task } from '../../types/khatwa';

interface QuickAddModalProps {
  isOpen: boolean;
  goals: Goal[];
  onClose: () => void;
  onAddTask: (title: string, goalId: string, isFocus: boolean, dayKey: Task['dayKey']) => void;
}

export function QuickAddModal({ isOpen, goals, onClose, onAddTask }: QuickAddModalProps) {
  const [title, setTitle] = useState('');
  const [goalId, setGoalId] = useState(goals[goals.length - 1]?.id ?? '');
  const [dayKey, setDayKey] = useState<Task['dayKey']>('tue');
  const [isFocus, setIsFocus] = useState(true);

  if (!isOpen) return null;

  const effectiveGoalId = goals.some((g) => g.id === goalId)
    ? goalId
    : (goals[goals.length - 1]?.id ?? '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !effectiveGoalId) return;
    onAddTask(title.trim(), effectiveGoalId, isFocus, dayKey);
    setTitle('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Quick Add Task</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Task title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter a task title..."
              autoFocus
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Linked Goal</label>
              <select
                value={effectiveGoalId}
                onChange={(e) => setGoalId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-600"
              >
                {goals.map((goal) => (
                  <option key={goal.id} value={goal.id}>
                    {goal.shortLabel}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Schedule Day</label>
              <select
                value={dayKey}
                onChange={(e) => setDayKey(e.target.value as Task['dayKey'])}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-600"
              >
                <option value="mon">Mon (Dec 7)</option>
                <option value="tue">Tue (Today)</option>
                <option value="wed">Wed (Dec 9)</option>
                <option value="thu">Thu (Dec 10)</option>
                <option value="fri">Fri (Dec 11)</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={isFocus}
              onChange={(e) => setIsFocus(e.target.checked)}
              className="h-4 w-4 rounded accent-indigo-600"
            />
            <Flame className="h-4 w-4 text-amber-500" />
            <span className="text-sm font-medium text-slate-700">Add to Today's Focus</span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              Add Task
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
