import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  FileText,
  Globe,
  HelpCircle,
  Loader2,
  Mic,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../api';
import {
  getLanguageName,
  type DashboardData,
  type NoteRecord,
  type WorkspaceTab,
} from '../types';
import { MarkdownRenderer } from './MarkdownRenderer';

interface StudentDashboardProps {
  data: DashboardData | null;
  loading: boolean;
  onNavigateTab: (tab: WorkspaceTab) => void;
  onCreateQuizFromNote: (note: NoteRecord) => void;
  onRefresh: () => void;
}

type HistoryFilter = 'all' | 'questions' | 'notes' | 'quizzes' | 'translations';

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  data,
  loading,
  onNavigateTab,
  onCreateQuizFromNote,
  onRefresh,
}) => {
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNote, setSelectedNote] = useState<NoteRecord | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const queryLower = searchQuery.trim().toLowerCase();

  const filteredQuestions = useMemo(
    () =>
      (data?.questions || []).filter(
        (q) =>
          !queryLower ||
          q.question.toLowerCase().includes(queryLower) ||
          q.subject.toLowerCase().includes(queryLower),
      ),
    [data?.questions, queryLower],
  );

  const filteredNotes = useMemo(
    () =>
      (data?.notes || []).filter(
        (n) =>
          !queryLower ||
          n.title.toLowerCase().includes(queryLower) ||
          n.sourceFileName.toLowerCase().includes(queryLower),
      ),
    [data?.notes, queryLower],
  );

  const filteredQuizzes = useMemo(
    () =>
      (data?.quizzes || []).filter(
        (qz) =>
          !queryLower ||
          qz.title.toLowerCase().includes(queryLower) ||
          qz.topic.toLowerCase().includes(queryLower),
      ),
    [data?.quizzes, queryLower],
  );

  const filteredTranslations = useMemo(
    () =>
      (data?.translations || []).filter(
        (tr) =>
          !queryLower ||
          tr.sourceText.toLowerCase().includes(queryLower) ||
          tr.translatedText.toLowerCase().includes(queryLower),
      ),
    [data?.translations, queryLower],
  );

  const handleDelete = async (type: 'question' | 'note' | 'quiz' | 'translation', id: string) => {
    setDeletingId(id);
    try {
      await api.deleteRecord(type, id);
      if (selectedNote?.id === id) setSelectedNote(null);
      onRefresh();
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  const stats = data?.stats || {
    totalQuestions: 0,
    totalNotes: 0,
    totalQuizzes: 0,
    completedQuizzes: 0,
    avgAccuracy: null,
    totalTranslations: 0,
    totalVoiceSessions: 0,
  };

  return (
    <div className="space-y-6">
      {/* KPI Metrics Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Questions Answered</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {stats.totalQuestions}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {stats.totalVoiceSessions} via Voice Studio
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Saved Smart Notes</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {stats.totalNotes}
          </p>
          <p className="mt-1 text-xs text-slate-500">5-part study kits</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Quizzes Taken</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {stats.completedQuizzes}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            of {stats.totalQuizzes} generated
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Average Quiz Accuracy</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-blue-700 tabular-nums">
            {stats.avgAccuracy !== null ? `${stats.avgAccuracy}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {stats.totalTranslations} translations saved
          </p>
        </div>
      </div>

      {/* Quick Launch Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <button
          type="button"
          onClick={() => onNavigateTab('assistant')}
          className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/40 cursor-pointer"
        >
          <BookOpen className="h-5 w-5 shrink-0 text-blue-700" aria-hidden="true" />
          <span className="text-sm font-semibold text-slate-800">Ask Study Doubt</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab('voice')}
          className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/40 cursor-pointer"
        >
          <Mic className="h-5 w-5 shrink-0 text-blue-700" aria-hidden="true" />
          <span className="text-sm font-semibold text-slate-800">Voice Learning</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab('notes')}
          className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/40 cursor-pointer"
        >
          <FileText className="h-5 w-5 shrink-0 text-blue-700" aria-hidden="true" />
          <span className="text-sm font-semibold text-slate-800">Smart Notes</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab('translator')}
          className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/40 cursor-pointer"
        >
          <Globe className="h-5 w-5 shrink-0 text-blue-700" aria-hidden="true" />
          <span className="text-sm font-semibold text-slate-800">Translate Text</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab('quiz')}
          className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/40 cursor-pointer col-span-2 sm:col-span-1"
        >
          <HelpCircle className="h-5 w-5 shrink-0 text-blue-700" aria-hidden="true" />
          <span className="text-sm font-semibold text-slate-800">Take AI Quiz</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-center">
          <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
            {(
              [
                ['all', 'All History'],
                ['questions', 'Recent Questions'],
                ['notes', 'Saved Notes'],
                ['quizzes', 'Quizzes'],
                ['translations', 'Translations'],
              ] as Array<[HistoryFilter, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === key
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes, topics, or doubts..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        {/* Empty State if zero records */}
        {filteredQuestions.length === 0 &&
          filteredNotes.length === 0 &&
          filteredQuizzes.length === 0 &&
          filteredTranslations.length === 0 && (
            <div className="py-12 text-center">
              <p className="font-display text-base font-bold text-slate-900">
                {searchQuery ? 'No matching study records found' : 'Your learning history starts here'}
              </p>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
                {searchQuery
                  ? 'Try clearing your search filter or switching tabs.'
                  : 'Ask your first doubt in the AI Study Assistant, record a voice question, or upload lecture slides to build your personal study library.'}
              </p>
              {!searchQuery && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('assistant')}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  <span>Ask Your First Question</span>
                </button>
              )}
            </div>
          )}

        {/* Saved Notes Section */}
        {(filter === 'all' || filter === 'notes') && filteredNotes.length > 0 && (
          <div className="mt-6">
            <h3 className="font-display text-base font-bold text-slate-900">Saved Smart Notes</h3>
            <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredNotes.map((note) => (
                <div
                  key={note.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-xs text-slate-500">
                        <span>{note.sourceFileName}</span>
                        <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
                        <span>{getLanguageName(note.language)}</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => handleDelete('note', note.id)}
                        disabled={deletingId === note.id}
                        aria-label={`Delete note ${note.title}`}
                        className="text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        {deletingId === note.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    <h4 className="mt-1.5 font-display text-base font-bold text-slate-900">
                      {note.title}
                    </h4>
                    <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">{note.shortNotes}</p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                      {formatDate(note.createdAt)}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedNote(note)}
                        className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Open Notes
                      </button>
                      <button
                        type="button"
                        onClick={() => onCreateQuizFromNote(note)}
                        className="rounded-md bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                      >
                        Start Quiz
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Questions */}
        {(filter === 'all' || filter === 'questions') && filteredQuestions.length > 0 && (
          <div className="mt-8">
            <h3 className="font-display text-base font-bold text-slate-900">Recent Questions</h3>
            <div className="mt-3 divide-y divide-slate-200 rounded-xl border border-slate-200">
              {filteredQuestions.map((q) => (
                <div key={q.id} className="p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-slate-500">
                        <span className="font-semibold text-blue-700">{q.subject}</span>
                        <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
                        <span>{getLanguageName(q.language)}</span>
                        <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
                        <span className="font-mono tabular-nums">{formatDate(q.createdAt)}</span>
                      </p>
                      <p className="mt-1 font-display text-sm font-bold text-slate-900">
                        {q.question}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete('question', q.id)}
                      disabled={deletingId === q.id}
                      aria-label="Delete question"
                      className="text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <details className="mt-2">
                    <summary className="cursor-pointer text-xs font-semibold text-blue-700 hover:underline">
                      View Tutor Answer
                    </summary>
                    <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
                      <MarkdownRenderer content={q.answer} />
                    </div>
                  </details>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quizzes History */}
        {(filter === 'all' || filter === 'quizzes') && filteredQuizzes.length > 0 && (
          <div className="mt-8">
            <h3 className="font-display text-base font-bold text-slate-900">Quiz History</h3>
            <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Quiz Title</th>
                    <th className="px-4 py-3">Language</th>
                    <th className="px-4 py-3 text-right">Score</th>
                    <th className="px-4 py-3 text-right">Date</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredQuizzes.map((qz) => {
                    const completed = typeof qz.score === 'number';
                    const pct = completed
                      ? Math.round(((qz.score || 0) / qz.totalQuestions) * 100)
                      : null;
                    return (
                      <tr key={qz.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-medium text-slate-900">{qz.title}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {getLanguageName(qz.language)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums">
                          {completed ? (
                            <span className="text-blue-700">
                              {qz.score}/{qz.totalQuestions} ({pct}%)
                            </span>
                          ) : (
                            <span className="text-slate-500">Not submitted</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs text-slate-500 tabular-nums">
                          {formatDate(qz.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDelete('quiz', qz.id)}
                            disabled={deletingId === qz.id}
                            className="text-slate-400 hover:text-red-600 cursor-pointer"
                            aria-label={`Delete quiz ${qz.title}`}
                          >
                            <Trash2 className="h-4 w-4 inline" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Translations History */}
        {(filter === 'all' || filter === 'translations') && filteredTranslations.length > 0 && (
          <div className="mt-8">
            <h3 className="font-display text-base font-bold text-slate-900">
              Recent Translations
            </h3>
            <div className="mt-3 space-y-3">
              {filteredTranslations.map((tr) => (
                <div
                  key={tr.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>
                      {getLanguageName(tr.sourceLang)} → {getLanguageName(tr.targetLang)} ·{' '}
                      <span className="font-mono">{tr.model}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete('translation', tr.id)}
                      aria-label="Delete translation"
                      className="text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="mt-2 grid grid-cols-1 gap-3 md:grid-cols-2">
                    <p className="text-sm text-slate-600 line-clamp-3">{tr.sourceText}</p>
                    <p className="text-sm font-medium text-slate-900 line-clamp-3">
                      {tr.translatedText}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Saved Note Detail Modal */}
      {selectedNote && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="note-modal-title"
        >
          <div className="max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs text-slate-500">
                  {selectedNote.sourceFileName} · {getLanguageName(selectedNote.language)}
                </p>
                <h3
                  id="note-modal-title"
                  className="mt-1 font-display text-xl font-bold text-slate-900"
                >
                  {selectedNote.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNote(null)}
                aria-label="Close note details"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 space-y-5 text-sm leading-relaxed text-slate-700">
              <div>
                <h4 className="font-display text-sm font-bold text-slate-900">Short Notes</h4>
                <p className="mt-1 whitespace-pre-line">{selectedNote.shortNotes}</p>
              </div>
              {selectedNote.definitions.length > 0 && (
                <div>
                  <h4 className="font-display text-sm font-bold text-slate-900">
                    Important Definitions
                  </h4>
                  <ul className="mt-2 space-y-2">
                    {selectedNote.definitions.map((d, i) => (
                      <li key={i} className="rounded-lg bg-slate-50 p-3">
                        <span className="font-semibold text-blue-800">{d.term}: </span>
                        <span>{d.definition}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div>
                <h4 className="font-display text-sm font-bold text-slate-900">Summary</h4>
                <p className="mt-1 whitespace-pre-line">{selectedNote.summary}</p>
              </div>
              <div>
                <h4 className="font-display text-sm font-bold text-slate-900">Revision Notes</h4>
                <p className="mt-1 whitespace-pre-line rounded-lg bg-blue-50/50 p-4 text-slate-800">
                  {selectedNote.revisionNotes}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
