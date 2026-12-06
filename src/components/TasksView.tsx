import React, { useMemo, useState } from 'react';
import { Check, Plus, Search, Trash2, MessageSquare } from 'lucide-react';
import type { DailyTask, TaskCategory, TaskPriority } from '../types/assistant';
import { validateTaskInput } from '../utils/assistantContext';

interface TasksViewProps {
  tasks: DailyTask[];
  onAddTask: (task: Omit<DailyTask, 'id' | 'ownerId'>) => Promise<unknown>;
  onToggleTask: (id: string) => Promise<void>;
  onDeleteTask: (id: string) => Promise<void>;
  onAskAssistant: (prompt: string) => void;
}

const CATEGORY_LABELS: Record<'all' | TaskCategory, string> = {
  all: 'Svi',
  electronics: 'Elektronika',
  electrical: 'Elektrotehnika',
  physics: 'Fizika',
  cs: 'Računarstvo',
  music: 'Glazba',
  parts: 'Nabava',
  personal: 'Osobno',
};

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  high: 'Visoki',
  medium: 'Srednji',
  low: 'Niski',
};

export const TasksView: React.FC<TasksViewProps> = ({
  tasks,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onAskAssistant,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TaskCategory>('electronics');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueLabel, setDueLabel] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [filterCat, setFilterCat] = useState<'all' | TaskCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [hideCompleted, setHideCompleted] = useState(false);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if (filterCat !== 'all' && t.category !== filterCat) return false;
      if (hideCompleted && t.completed) return false;
      if (q && !t.title.toLowerCase().includes(q) && !t.notes.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [tasks, filterCat, hideCompleted, searchQuery]);

  const openCount = tasks.filter((t) => !t.completed).length;
  const completedCount = tasks.length - openCount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateTaskInput({ title, dueLabel, notes });
    if (!check.valid) {
      setFormError(check.error || 'Neispravan unos.');
      return;
    }
    setFormError(null);
    await onAddTask({
      title: title.trim(),
      category,
      priority,
      completed: false,
      dueLabel: dueLabel.trim(),
      notes: notes.trim(),
    });
    setTitle('');
    setDueLabel('');
    setNotes('');
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Aktivni zadaci</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {openCount}
          </div>
        </div>
        <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Završeno</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {completedCount}
          </div>
        </div>
        <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Dnevni raspored</div>
            <div className="text-sm font-medium text-slate-900 dark:text-slate-100 mt-1">
              Složi redoslijed sa Sidurisom
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              onAskAssistant(
                'Pregledaj moje aktivne zadatke i predloži mi optimalan redoslijed za danas s realnim procjenama vremena.'
              )
            }
            className="px-3.5 py-2 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Planiraj dan
          </button>
        </div>
      </div>

      {/* Add Task Form */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-5 space-y-4"
      >
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Dodaj novi zadatak
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5">
            <label htmlFor="task-title" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Naziv zadatka
            </label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Npr. Izmjeriti kondenzatore za VCF filter"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="task-cat" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Kategorija
            </label>
            <select
              id="task-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as TaskCategory)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="electronics">Elektronika</option>
              <option value="electrical">Elektrotehnika</option>
              <option value="physics">Fizika</option>
              <option value="cs">Računarstvo</option>
              <option value="music">Glazba</option>
              <option value="parts">Nabava</option>
              <option value="personal">Osobno</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label htmlFor="task-priority" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Prioritet
            </label>
            <select
              id="task-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="high">Visoki</option>
              <option value="medium">Srednji</option>
              <option value="low">Niski</option>
            </select>
          </div>
          <div className="md:col-span-3">
            <label htmlFor="task-due" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Rok / Vrijeme
            </label>
            <input
              id="task-due"
              type="text"
              value={dueLabel}
              onChange={(e) => setDueLabel(e.target.value)}
              placeholder="Npr. Danas · 18:00"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
          <div className="flex-1">
            <label htmlFor="task-notes" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Detalji ili napomena (opcionalno)
            </label>
            <input
              id="task-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Vrijednosti komponenti, trgovina ili ideja..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-slate-900 dark:bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-slate-800 dark:hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Dodaj zadatak
          </button>
        </div>
        {formError && (
          <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
            {formError}
          </p>
        )}
      </form>

      {/* Filter Toolbar & List */}
      <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
            {(Object.keys(CATEGORY_LABELS) as Array<'all' | TaskCategory>).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCat(cat)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  filterCat === cat
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <label htmlFor="task-search" className="sr-only">Pretraži zadatke</label>
              <input
                id="task-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Pretraži zadatke..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>
            <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={hideCompleted}
                onChange={(e) => setHideCompleted(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              Sakrij završene
            </label>
          </div>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Nema zadataka za odabrani filtar.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Dodaj novi zadatak iznad ili promijeni kategoriju prikaza.
            </p>
          </div>
        ) : (
          <ul data-testid="tasks-list" className="divide-y divide-slate-200 dark:divide-slate-800">
            {filteredTasks.map((task) => (
              <li
                key={task.id}
                className="px-4 py-3.5 flex items-start justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => void onToggleTask(task.id)}
                    aria-label={
                      task.completed
                        ? `Označi '${task.title}' kao nezavršen`
                        : `Označi '${task.title}' kao završen`
                    }
                    className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                      task.completed
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'border-slate-300 dark:border-slate-600 hover:border-blue-500'
                    }`}
                  >
                    {task.completed && <Check className="w-3.5 h-3.5" />}
                  </button>
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-medium ${
                        task.completed
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {task.title}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1">
                      <span>{CATEGORY_LABELS[task.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          task.priority === 'high'
                            ? 'text-amber-600 dark:text-amber-400 font-medium'
                            : ''
                        }
                      >
                        Prioritet: {PRIORITY_LABELS[task.priority]}
                      </span>
                      {task.dueLabel && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{task.dueLabel}</span>
                        </>
                      )}
                    </div>
                    {task.notes && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5">
                        {task.notes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onAskAssistant(
                        `Pomozi mi riješiti ovaj zadatak: "${task.title}". ${task.notes ? `Detalji: ${task.notes}` : ''}`
                      )
                    }
                    aria-label={`Pitaj asistenta za '${task.title}'`}
                    className="px-2.5 py-1.5 text-xs text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-md transition-colors whitespace-nowrap"
                  >
                    Pitaj Siduris
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteTask(task.id)}
                    aria-label={`Obriši '${task.title}'`}
                    className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-md transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
