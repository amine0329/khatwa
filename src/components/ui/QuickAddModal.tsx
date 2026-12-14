import { useEffect } from 'react';
import { TaskComposer } from '../TaskComposer';
import type { Goal, LifeArea, NewTaskInput, Project } from '../../types/khatwa';

interface QuickAddModalProps {
  isOpen: boolean;
  goals: Goal[];
  projects?: Project[];
  lifeAreas?: LifeArea[];
  onClose: () => void;
  onAddTask: (input: NewTaskInput) => void;
}

export function QuickAddModal({
  isOpen,
  goals,
  projects = [],
  lifeAreas = [],
  onClose,
  onAddTask,
}: QuickAddModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl"
      >
        <TaskComposer
          goals={goals}
          projects={projects}
          lifeAreas={lifeAreas}
          defaultToToday={true}
          autoFocus={true}
          onSubmit={(input) => {
            onAddTask(input);
            onClose();
          }}
          onCancel={onClose}
        />
      </div>
    </div>
  );
}
