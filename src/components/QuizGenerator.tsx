import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  Loader2,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { api } from '../api';
import {
  getLanguageName,
  SUPPORTED_LANGUAGES,
  type NoteRecord,
  type QuizRecord,
} from '../types';

interface QuizGeneratorProps {
  defaultLanguage: string;
  savedNotes: NoteRecord[];
  preselectedNote: NoteRecord | null;
  onClearPreselectedNote: () => void;
  onRecordSaved: () => void;
}

export const QuizGenerator: React.FC<QuizGeneratorProps> = ({
  defaultLanguage,
  savedNotes,
  preselectedNote,
  onClearPreselectedNote,
  onRecordSaved,
}) => {
  const [sourceMode, setSourceMode] = useState<'note' | 'text'>(
    preselectedNote || savedNotes.length > 0 ? 'note' : 'text',
  );
  const [selectedNoteId, setSelectedNoteId] = useState<string>(
    preselectedNote?.id || savedNotes[0]?.id || '',
  );
  const [topic, setTopic] = useState(preselectedNote?.title || '');
  const [customText, setCustomText] = useState('');
  const [language, setLanguage] = useState(defaultLanguage || 'en-IN');
  const [numQuestions, setNumQuestions] = useState(5);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');

  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeQuiz, setActiveQuiz] = useState<QuizRecord | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);

  useEffect(() => {
    if (preselectedNote) {
      setSourceMode('note');
      setSelectedNoteId(preselectedNote.id);
      setTopic(preselectedNote.title);
      setLanguage(preselectedNote.language || defaultLanguage || 'en-IN');
    }
  }, [preselectedNote, defaultLanguage]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (sourceMode === 'note' && !selectedNoteId) {
      setError('Select a saved note or switch to Paste Study Text.');
      return;
    }
    if (sourceMode === 'text' && customText.trim().length < 30) {
      setError('Paste at least 30 characters of study material to generate quiz questions.');
      return;
    }

    setGenerating(true);
    try {
      const res = await api.generateQuiz({
        topic: topic.trim() || 'College Practice Quiz',
        noteId: sourceMode === 'note' ? selectedNoteId : undefined,
        sourceText: sourceMode === 'text' ? customText.trim() : undefined,
        language,
        numQuestions,
        difficulty,
      });

      setActiveQuiz(res.quiz);
      setAnswers(new Array(res.quiz.questions.length).fill(-1));
      onClearPreselectedNote();
      onRecordSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate quiz.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSelectOption = (qIndex: number, optIndex: number) => {
    if (typeof activeQuiz?.score === 'number') return;
    setAnswers((prev) => {
      const next = [...prev];
      next[qIndex] = optIndex;
      return next;
    });
  };

  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;
    if (answers.some((a) => a === -1)) {
      setError('Please answer all questions before submitting your quiz.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const res = await api.submitQuiz(activeQuiz.id, answers);
      if (res.quiz) {
        setActiveQuiz(res.quiz);
        onRecordSaved();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit quiz answers.');
    } finally {
      setSubmitting(false);
    }
  };

  const isCompleted = typeof activeQuiz?.score === 'number';
  const scorePct =
    isCompleted && activeQuiz && activeQuiz.totalQuestions > 0
      ? Math.round(((activeQuiz.score || 0) / activeQuiz.totalQuestions) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Builder Card */}
      {!activeQuiz && (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <p className="font-mono text-xs font-medium text-blue-700">sarvam-105b</p>
          <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
            AI Quiz Generator
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Generate exam-style multiple-choice quizzes from your saved Smart Notes or pasted
            syllabus chapters, complete with instant grading and explanations.
          </p>

          <form onSubmit={handleGenerate} className="mt-6 space-y-5 border-t border-slate-100 pt-5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setSourceMode('note')}
                  disabled={savedNotes.length === 0}
                  className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                    sourceMode === 'note'
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  From Saved Notes ({savedNotes.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSourceMode('text')}
                  className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    sourceMode === 'text'
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Paste Study Text
                </button>
              </div>
            </div>

            {sourceMode === 'note' ? (
              <div>
                <label htmlFor="quiz-note-select" className="block text-sm font-medium text-slate-700">
                  Select Saved Note
                </label>
                <select
                  id="quiz-note-select"
                  value={selectedNoteId}
                  onChange={(e) => {
                    setSelectedNoteId(e.target.value);
                    const found = savedNotes.find((n) => n.id === e.target.value);
                    if (found) setTopic(found.title);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  {savedNotes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.title} ({getLanguageName(n.language)})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label htmlFor="quiz-topic" className="block text-sm font-medium text-slate-700">
                    Quiz Topic
                  </label>
                  <input
                    id="quiz-topic"
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g., TCP Congestion Control & Sliding Window"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="quiz-text" className="block text-sm font-medium text-slate-700">
                    Study Material
                  </label>
                  <textarea
                    id="quiz-text"
                    rows={5}
                    value={customText}
                    onChange={(e) => setCustomText(e.target.value)}
                    placeholder="Paste your lecture notes or textbook section here..."
                    className="mt-1.5 w-full rounded-xl border border-slate-300 p-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="quiz-lang" className="block text-xs font-medium text-slate-600">
                  Quiz Language
                </label>
                <select
                  id="quiz-lang"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.name} — {l.nativeName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="quiz-count" className="block text-xs font-medium text-slate-600">
                  Number of Questions
                </label>
                <select
                  id="quiz-count"
                  value={numQuestions}
                  onChange={(e) => setNumQuestions(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value={3}>3 Questions (Quick Check)</option>
                  <option value={5}>5 Questions (Standard)</option>
                  <option value={8}>8 Questions (Chapter Test)</option>
                  <option value={10}>10 Questions (Full Review)</option>
                </select>
              </div>

              <div>
                <label htmlFor="quiz-diff" className="block text-xs font-medium text-slate-600">
                  Difficulty Level
                </label>
                <select
                  id="quiz-diff"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value="easy">Easy (Foundational)</option>
                  <option value="medium">Medium (Exam Standard)</option>
                  <option value="hard">Hard (Conceptual &amp; Applied)</option>
                </select>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={generating}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Generating Questions...</span>
                  </>
                ) : (
                  <>
                    <HelpCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Generate Quiz</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Active Quiz Session */}
      {activeQuiz && (
        <div className="space-y-5">
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-medium text-slate-500">
                <span>{activeQuiz.topic}</span>
                <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
                <span>{getLanguageName(activeQuiz.language)}</span>
                <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
                <span className="tabular-nums">{activeQuiz.totalQuestions} Questions</span>
              </p>
              <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
                {activeQuiz.title}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => {
                setActiveQuiz(null);
                setAnswers([]);
                setError(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Create New Quiz</span>
            </button>
          </div>

          {isCompleted && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-semibold text-blue-800">Quiz Result Summary</p>
                  <h3 className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
                    Score: {activeQuiz.score} / {activeQuiz.totalQuestions} ({scorePct}%)
                  </h3>
                </div>
                <p className="text-sm font-medium text-slate-700">
                  {scorePct >= 80
                    ? 'Strong mastery — ready for exam revision.'
                    : scorePct >= 50
                      ? 'Good progress — review the highlighted explanations below.'
                      : 'Keep practicing — revisit the explanations and Smart Notes.'}
                </p>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-4">
            {activeQuiz.questions.map((q, qIdx) => {
              const selected = isCompleted ? activeQuiz.userAnswers?.[qIdx] : answers[qIdx];
              const isCorrect = isCompleted && selected === q.correctIndex;

              return (
                <div
                  key={qIdx}
                  className="rounded-xl border border-slate-200 bg-white p-6"
                >
                  <div className="flex items-start justify-between gap-4">
                    <p className="font-display text-base font-semibold text-slate-900">
                      <span className="mr-2 font-mono text-sm text-blue-700 tabular-nums">
                        Q{qIdx + 1}.
                      </span>
                      {q.question}
                    </p>
                    {isCompleted && (
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                          isCorrect ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {isCorrect ? (
                          <>
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            <span>Correct</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="h-4 w-4" aria-hidden="true" />
                            <span>Incorrect</span>
                          </>
                        )}
                      </span>
                    )}
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {q.options.map((opt, optIdx) => {
                      const isChosen = selected === optIdx;
                      const isRightOpt = isCompleted && q.correctIndex === optIdx;
                      const isWrongChosen = isCompleted && isChosen && !isRightOpt;

                      let btnStyle =
                        'border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-blue-50/30';
                      if (!isCompleted && isChosen) {
                        btnStyle = 'border-blue-600 bg-blue-50 text-blue-900 font-semibold';
                      } else if (isRightOpt) {
                        btnStyle = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold';
                      } else if (isWrongChosen) {
                        btnStyle = 'border-red-400 bg-red-50 text-red-900';
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={isCompleted}
                          onClick={() => handleSelectOption(qIdx, optIdx)}
                          className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors cursor-pointer disabled:cursor-default ${btnStyle}`}
                        >
                          <span className="font-mono text-xs font-semibold text-slate-500">
                            {String.fromCharCode(65 + optIdx)}.
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {isCompleted && (
                    <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                      <span className="font-semibold text-slate-900">Explanation: </span>
                      {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {!isCompleted && (
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-sm text-slate-600 tabular-nums">
                Answered {answers.filter((a) => a !== -1).length} of {activeQuiz.questions.length}
              </p>
              <button
                type="button"
                onClick={handleSubmitQuiz}
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Grading Quiz...</span>
                  </>
                ) : (
                  <span>Submit &amp; View Score</span>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
