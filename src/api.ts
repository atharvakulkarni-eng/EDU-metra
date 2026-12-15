import type {
  DashboardData,
  NoteRecord,
  QuestionRecord,
  QuizRecord,
  TranslationRecord,
  UserProfile,
  VoiceSessionRecord,
} from './types';

// Keep session Bearer token strictly in JS memory rather than localStorage/sessionStorage.
let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : { error: await res.text() };

  if (!res.ok) {
    throw new Error(data?.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}

export interface HealthStatus {
  ok: boolean;
  sarvamConfigured: boolean;
  models: Record<string, string>;
}

export const api = {
  health: () => apiRequest<HealthStatus>('/api/health'),

  register: (payload: {
    name: string;
    email: string;
    password: string;
    college: string;
    branch: string;
    preferredLanguage: string;
  }) =>
    apiRequest<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    apiRequest<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  demoLogin: () =>
    apiRequest<{ token: string; user: UserProfile }>('/api/auth/demo', {
      method: 'POST',
    }),

  updateProfile: (payload: Partial<Pick<UserProfile, 'name' | 'college' | 'branch' | 'preferredLanguage'>>) =>
    apiRequest<{ user: UserProfile }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  askAssistant: (payload: {
    question: string;
    subject: string;
    language: string;
    history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  }) =>
    apiRequest<{ record: QuestionRecord; model: string }>('/api/assistant/ask', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  transcribeAudio: (formData: FormData) =>
    apiRequest<{ transcript: string; languageCode: string; model: string }>('/api/voice/transcribe', {
      method: 'POST',
      body: formData,
    }),

  speakText: (payload: { text: string; language: string; speaker?: string; pace?: number }) =>
    apiRequest<{ audioBase64: string; mimeType: string; speaker: string; model: string }>('/api/voice/speak', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  voiceAsk: (formData: FormData) =>
    apiRequest<{
      session: VoiceSessionRecord;
      transcript: string;
      detectedLanguage: string;
      answer: string;
      keyTakeaways: string[];
      audioBase64: string;
      mimeType: string;
      speaker: string;
      models: { stt: string; llm: string; tts: string };
    }>('/api/voice/ask', {
      method: 'POST',
      body: formData,
    }),

  extractDocument: (formData: FormData) =>
    apiRequest<{ fileName: string; extractedText: string; pagesProcessed: number; model: string }>(
      '/api/vision/extract',
      {
        method: 'POST',
        body: formData,
      },
    ),

  generateNotes: (formData: FormData) =>
    apiRequest<{ note: NoteRecord; models: { vision: string; llm: string } }>('/api/notes/generate', {
      method: 'POST',
      body: formData,
    }),

  translate: (payload: {
    text: string;
    sourceLanguage: string;
    targetLanguage: string;
    mode: 'formal' | 'modern-colloquial' | 'classic-colloquial' | 'code-mixed';
  }) =>
    apiRequest<{ record: TranslationRecord; detectedSourceLanguage: string; model: string }>('/api/translate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  generateQuiz: (payload: {
    topic: string;
    sourceText?: string;
    noteId?: string;
    language: string;
    numQuestions: number;
    difficulty: 'easy' | 'medium' | 'hard';
  }) =>
    apiRequest<{ quiz: QuizRecord; model: string }>('/api/quiz/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  submitQuiz: (quizId: string, answers: number[]) =>
    apiRequest<{ quiz: QuizRecord }>(`/api/quiz/${encodeURIComponent(quizId)}/submit`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    }),

  getDashboard: () => apiRequest<DashboardData>('/api/dashboard'),

  deleteRecord: (type: 'question' | 'note' | 'quiz' | 'translation', id: string) =>
    apiRequest<{ ok: boolean }>(`/api/records/${type}/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};
