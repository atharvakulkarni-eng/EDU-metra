import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  FileText,
  Globe,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  X,
} from 'lucide-react';
import { api, type HealthStatus } from '../api';
import type { DashboardData, NoteRecord, UserProfile, WorkspaceTab } from '../types';
import { LanguageTranslator } from './LanguageTranslator';
import { QuizGenerator } from './QuizGenerator';
import { SmartNotes } from './SmartNotes';
import { StudentDashboard } from './StudentDashboard';
import { StudyAssistant } from './StudyAssistant';
import { VoiceLearning } from './VoiceLearning';

interface WorkspaceShellProps {
  user: UserProfile;
  onLogout: () => void;
}

const NAV_ITEMS: Array<{
  id: WorkspaceTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Student Dashboard', icon: LayoutDashboard },
  { id: 'assistant', label: 'AI Study Assistant', icon: BookOpen },
  { id: 'voice', label: 'Voice Learning', icon: Mic },
  { id: 'notes', label: 'Smart Notes & OCR', icon: FileText },
  { id: 'translator', label: 'Language Translator', icon: Globe },
  { id: 'quiz', label: 'AI Quiz Generator', icon: HelpCircle },
];

export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loadingDashboard, setLoadingDashboard] = useState(true);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [quizPreselectNote, setQuizPreselectNote] = useState<NoteRecord | null>(null);

  const fetchDashboard = useCallback(async () => {
    setLoadingDashboard(true);
    try {
      const res = await api.getDashboard();
      setDashboardData(res);
    } catch {
      // Handled silently on initial load; active modules display detailed errors
    } finally {
      setLoadingDashboard(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
    api
      .health()
      .then((h) => setHealth(h))
      .catch(() => {});
  }, [fetchDashboard]);

  const handleCreateQuizFromNote = (note: NoteRecord) => {
    setQuizPreselectNote(note);
    setActiveTab('quiz');
    setMobileMenuOpen(false);
  };

  const activeNavLabel = NAV_ITEMS.find((n) => n.id === activeTab)?.label || 'Workspace';

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5">
      <div>
        <div className="px-2 pb-5 border-b border-slate-200">
          <p className="font-display text-lg font-bold tracking-tight text-slate-900">
            EduMitra AI
          </p>
          <p className="mt-0.5 text-xs text-slate-500 truncate">{user.college}</p>
        </div>

        <nav aria-label="Workspace modules" className="mt-5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-200 pt-4">
        <div className="px-2">
          <p className="text-sm font-semibold text-slate-900 truncate">{user.name}</p>
          <p className="text-xs text-slate-500 truncate">{user.branch}</p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="mt-3 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-red-50 hover:text-red-700 cursor-pointer"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:border-r lg:border-slate-200 lg:bg-white">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-68 max-w-[85vw] border-r border-slate-200 bg-white">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-3 top-4 rounded-lg p-2 text-slate-500 hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white px-5 py-3.5 sm:px-8">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden cursor-pointer"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
              <div className="flex items-center gap-2 text-sm min-w-0">
                <span className="hidden sm:inline text-slate-400">EduMitra Workspace</span>
                <span className="hidden sm:inline text-slate-300">/</span>
                <h1 className="font-display font-bold text-slate-900 truncate">
                  {activeNavLabel}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('assistant')}
                className="rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Ask Doubt
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-6 sm:px-8 sm:py-8">
          {health && !health.sarvamConfigured && (
            <div
              role="status"
              className="mb-6 flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm text-amber-950"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
              <div>
                <p className="font-semibold">SARVAM_API_KEY is not configured yet</p>
                <p className="mt-0.5 text-amber-900">
                  Add your official Sarvam AI subscription key as{' '}
                  <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                    SARVAM_API_KEY
                  </code>{' '}
                  in AI Studio Secrets or your server{' '}
                  <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                    .env
                  </code>{' '}
                  file, then restart the server to run live Sarvam-105B, Saaras v4, Bulbul v4 Flash,
                  Sarvam Translate, and Sarvam Vision requests.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <StudentDashboard
              data={dashboardData}
              loading={loadingDashboard}
              onNavigateTab={setActiveTab}
              onCreateQuizFromNote={handleCreateQuizFromNote}
              onRefresh={fetchDashboard}
            />
          )}

          {activeTab === 'assistant' && (
            <StudyAssistant
              defaultLanguage={user.preferredLanguage}
              onRecordSaved={fetchDashboard}
            />
          )}

          {activeTab === 'voice' && (
            <VoiceLearning
              defaultLanguage={user.preferredLanguage}
              onRecordSaved={fetchDashboard}
            />
          )}

          {activeTab === 'notes' && (
            <SmartNotes
              defaultLanguage={user.preferredLanguage}
              onRecordSaved={fetchDashboard}
              onCreateQuizFromNote={handleCreateQuizFromNote}
            />
          )}

          {activeTab === 'translator' && (
            <LanguageTranslator
              defaultLanguage={user.preferredLanguage}
              onRecordSaved={fetchDashboard}
            />
          )}

          {activeTab === 'quiz' && (
            <QuizGenerator
              defaultLanguage={user.preferredLanguage}
              savedNotes={dashboardData?.notes || []}
              preselectedNote={quizPreselectNote}
              onClearPreselectedNote={() => setQuizPreselectNote(null)}
              onRecordSaved={fetchDashboard}
            />
          )}
        </main>
      </div>
    </div>
  );
};
