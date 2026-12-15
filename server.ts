import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  hashPassword,
  requireAuth,
  signSessionToken,
  toPublicUser,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth';
import { generateId, mutateDb, readDb } from './server/db';
import {
  askAcademicQuestion,
  extractDocumentTextWithSarvamVision,
  generateQuizQuestions,
  generateStructuredNotes,
  isSarvamConfigured,
  SarvamConfigError,
  synthesizeSpeechWithBulbul,
  transcribeAudioWithSaaras,
  translateWithSarvam,
} from './server/sarvam';

const PORT = Number(process.env.PORT) || 3000;

const ALLOWED_AUDIO_EXTENSIONS = new Set(['.wav', '.mp3', '.webm', '.ogg', '.m4a', '.mp4', '.flac', '.aac', '.opus']);
const ALLOWED_DOC_EXTENSIONS = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.tiff', '.tif', '.txt', '.md']);

const audioUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (file.mimetype.startsWith('audio/') || ALLOWED_AUDIO_EXTENSIONS.has(ext) || file.mimetype === 'video/webm') {
      cb(null, true);
    } else {
      cb(new Error('Unsupported audio format. Upload WAV, MP3, WebM, OGG, M4A, or FLAC audio.'));
    }
  },
});

const docUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (
      ALLOWED_DOC_EXTENSIONS.has(ext) ||
      file.mimetype === 'application/pdf' ||
      file.mimetype.startsWith('image/') ||
      file.mimetype.startsWith('text/')
    ) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported document format. Upload PDF, PNG, JPG, TIFF, TXT, or MD files.'));
    }
  },
});

function formatApiError(err: unknown): { status: number; message: string } {
  if (err instanceof SarvamConfigError) {
    return { status: err.statusCode, message: err.message };
  }
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return { status: 400, message: 'Uploaded file exceeds the maximum allowed size limit.' };
    }
    return { status: 400, message: err.message };
  }
  const errObj = err as { statusCode?: number; status?: number; body?: { message?: string; error?: { message?: string } }; message?: string };
  const statusCode = errObj?.statusCode || errObj?.status;
  if (statusCode === 401 || statusCode === 403) {
    return { status: 502, message: 'Sarvam AI rejected the API subscription key. Please verify SARVAM_API_KEY.' };
  }
  if (statusCode === 429) {
    return { status: 429, message: 'Sarvam AI rate limit reached. Please wait a moment and try again.' };
  }
  const detail = errObj?.body?.error?.message || errObj?.body?.message || errObj?.message || 'An unexpected server error occurred.';
  return { status: statusCode && statusCode >= 400 && statusCode < 600 ? statusCode : 500, message: detail };
}

async function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  // Health & config status (does not expose any secrets)
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      sarvamConfigured: isSarvamConfigured(),
      models: {
        llm: 'sarvam-105b',
        stt: 'saaras:v4',
        tts: 'bulbul:v4-flash',
        translate: 'sarvam-translate:v1',
        vision: 'sarvam-vision-v1',
      },
    });
  });

  // ---------------------------------------------------------------------------
  // Authentication Routes
  // ---------------------------------------------------------------------------
  app.post('/api/auth/register', async (req: Request, res: Response) => {
    try {
      const { name, email, password, college, branch, preferredLanguage } = req.body as Record<string, unknown>;
      const cleanName = typeof name === 'string' ? name.trim() : '';
      const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
      const cleanPassword = typeof password === 'string' ? password : '';
      const cleanCollege = typeof college === 'string' ? college.trim() : '';
      const cleanBranch = typeof branch === 'string' ? branch.trim() : '';
      const cleanLang = typeof preferredLanguage === 'string' ? preferredLanguage.trim() : 'en-IN';

      if (cleanName.length < 2 || cleanName.length > 80) {
        res.status(400).json({ error: 'Please enter your full name (2–80 characters).' });
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        res.status(400).json({ error: 'Please enter a valid college or personal email address.' });
        return;
      }
      if (cleanPassword.length < 6 || cleanPassword.length > 128) {
        res.status(400).json({ error: 'Password must be at least 6 characters long.' });
        return;
      }

      const existingDb = readDb();
      if (existingDb.users.some((u) => u.email === cleanEmail)) {
        res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
        return;
      }

      const newUser = await mutateDb((db) => {
        const record = {
          id: generateId('stu'),
          name: cleanName,
          email: cleanEmail,
          college: cleanCollege || 'Indian Institute of Technology / College',
          branch: cleanBranch || 'Computer Science & Engineering',
          preferredLanguage: cleanLang || 'en-IN',
          passwordHash: hashPassword(cleanPassword),
          createdAt: new Date().toISOString(),
        };
        db.users.push(record);
        return record;
      });

      const token = signSessionToken(newUser);
      res.status(201).json({ token, user: toPublicUser(newUser) });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const { email, password } = req.body as Record<string, unknown>;
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanPassword = typeof password === 'string' ? password : '';

    if (!cleanEmail || !cleanPassword) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const db = readDb();
    const user = db.users.find((u) => u.email === cleanEmail);
    if (!user || !verifyPassword(cleanPassword, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signSessionToken(user);
    res.json({ token, user: toPublicUser(user) });
  });

  app.post('/api/auth/demo', async (_req: Request, res: Response) => {
    try {
      const demoUser = await mutateDb((db) => {
        const guestId = generateId('demo');
        const record = {
          id: guestId,
          name: 'Aarav Kulkarni',
          email: `${guestId}@student.edumitra.local`,
          college: 'Pune Institute of Computer Technology',
          branch: 'B.E. Computer Engineering',
          preferredLanguage: 'mr-IN',
          passwordHash: '',
          isDemo: true,
          createdAt: new Date().toISOString(),
        };
        db.users.push(record);
        return record;
      });

      const token = signSessionToken(demoUser);
      res.json({ token, user: toPublicUser(demoUser) });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.user });
  });

  app.patch('/api/auth/profile', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user!.id;
      const { name, college, branch, preferredLanguage } = req.body as Record<string, unknown>;
      const updated = await mutateDb((db) => {
        const user = db.users.find((u) => u.id === userId);
        if (!user) return null;
        if (typeof name === 'string' && name.trim().length >= 2) user.name = name.trim().slice(0, 80);
        if (typeof college === 'string') user.college = college.trim().slice(0, 120);
        if (typeof branch === 'string') user.branch = branch.trim().slice(0, 120);
        if (typeof preferredLanguage === 'string' && preferredLanguage.trim()) {
          user.preferredLanguage = preferredLanguage.trim();
        }
        return toPublicUser(user);
      });

      if (!updated) {
        res.status(404).json({ error: 'Student profile not found.' });
        return;
      }
      res.json({ user: updated });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // ---------------------------------------------------------------------------
  // A. AI Study Assistant (Sarvam-105B)
  // ---------------------------------------------------------------------------
  app.post('/api/assistant/ask', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user!.id;
      const { question, subject, language, history } = req.body as {
        question?: string;
        subject?: string;
        language?: string;
        history?: Array<{ role: 'user' | 'assistant'; content: string }>;
      };

      const cleanQuestion = typeof question === 'string' ? question.trim() : '';
      const cleanSubject = typeof subject === 'string' ? subject.trim().slice(0, 100) : 'General Studies';
      const cleanLanguage = typeof language === 'string' ? language.trim() : req.user!.preferredLanguage || 'en-IN';

      if (cleanQuestion.length < 3 || cleanQuestion.length > 3000) {
        res.status(400).json({ error: 'Please enter an academic question between 3 and 3,000 characters.' });
        return;
      }

      const result = await askAcademicQuestion({
        question: cleanQuestion,
        subject: cleanSubject,
        language: cleanLanguage,
        history: Array.isArray(history) ? history : [],
      });

      const savedRecord = await mutateDb((db) => {
        const record = {
          id: generateId('q'),
          userId,
          subject: cleanSubject,
          question: cleanQuestion,
          answer: result.answer,
          language: cleanLanguage,
          keyTakeaways: result.keyTakeaways,
          createdAt: new Date().toISOString(),
        };
        db.questions.unshift(record);
        return record;
      });

      res.json({
        record: savedRecord,
        model: result.model,
      });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // ---------------------------------------------------------------------------
  // B. Voice Learning (Saaras v4 STT + Sarvam-105B + Bulbul v4 Flash TTS)
  // ---------------------------------------------------------------------------
  app.post(
    '/api/voice/transcribe',
    requireAuth,
    audioUpload.single('audio'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        if (!req.file) {
          res.status(400).json({ error: 'Please record or upload an audio clip.' });
          return;
        }
        const languageCode = typeof req.body.language === 'string' ? req.body.language.trim() : 'unknown';
        const mode = (typeof req.body.mode === 'string' ? req.body.mode.trim() : 'transcribe') as
          | 'transcribe'
          | 'translate'
          | 'verbatim'
          | 'translit'
          | 'codemix';

        const stt = await transcribeAudioWithSaaras({
          buffer: req.file.buffer,
          originalName: req.file.originalname || 'recording.webm',
          languageCode,
          mode,
        });

        res.json(stt);
      } catch (err) {
        const { status, message } = formatApiError(err);
        res.status(status).json({ error: message });
      }
    },
  );

  app.post('/api/voice/speak', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { text, language, speaker, pace } = req.body as {
        text?: string;
        language?: string;
        speaker?: string;
        pace?: number;
      };

      const cleanText = typeof text === 'string' ? text.trim() : '';
      if (!cleanText) {
        res.status(400).json({ error: 'Text is required to generate spoken audio.' });
        return;
      }

      const tts = await synthesizeSpeechWithBulbul({
        text: cleanText,
        languageCode: typeof language === 'string' ? language.trim() : 'en-IN',
        speaker: typeof speaker === 'string' ? speaker.trim() : undefined,
        pace: typeof pace === 'number' ? pace : 1.0,
      });

      res.json(tts);
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post(
    '/api/voice/ask',
    requireAuth,
    audioUpload.single('audio'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const userId = req.user!.id;
        if (!req.file) {
          res.status(400).json({ error: 'No audio recording was received.' });
          return;
        }

        const language = typeof req.body.language === 'string' ? req.body.language.trim() : 'mr-IN';
        const subject = typeof req.body.subject === 'string' ? req.body.subject.trim() : 'Voice Tutoring';
        const speaker = typeof req.body.speaker === 'string' ? req.body.speaker.trim() : undefined;
        const sttMode = (typeof req.body.mode === 'string' ? req.body.mode.trim() : 'transcribe') as
          | 'transcribe'
          | 'codemix';

        // Step 1: Saaras v4 Speech-to-Text
        const stt = await transcribeAudioWithSaaras({
          buffer: req.file.buffer,
          originalName: req.file.originalname || 'voice.webm',
          languageCode: language,
          mode: sttMode,
        });

        if (!stt.transcript) {
          res.status(400).json({ error: 'Could not hear clear speech in your recording. Please try speaking closer to the microphone.' });
          return;
        }

        // Step 2: Sarvam-105B Academic Explanation in target language
        const replyLang = language === 'unknown' ? stt.languageCode || 'en-IN' : language;
        const aiReply = await askAcademicQuestion({
          question: stt.transcript,
          subject,
          language: replyLang,
        });

        // Step 3: Bulbul v4 Flash Text-to-Speech
        const tts = await synthesizeSpeechWithBulbul({
          text: aiReply.answer,
          languageCode: replyLang,
          speaker,
          pace: 1.0,
        });

        const sessionRecord = await mutateDb((db) => {
          const voiceRec = {
            id: generateId('voice'),
            userId,
            transcript: stt.transcript,
            answer: aiReply.answer,
            language: replyLang,
            mode: sttMode,
            createdAt: new Date().toISOString(),
          };
          db.voiceSessions.unshift(voiceRec);
          db.questions.unshift({
            id: generateId('q'),
            userId,
            subject,
            question: stt.transcript,
            answer: aiReply.answer,
            language: replyLang,
            keyTakeaways: aiReply.keyTakeaways,
            createdAt: new Date().toISOString(),
          });
          return voiceRec;
        });

        res.json({
          session: sessionRecord,
          transcript: stt.transcript,
          detectedLanguage: stt.languageCode,
          answer: aiReply.answer,
          keyTakeaways: aiReply.keyTakeaways,
          audioBase64: tts.audioBase64,
          mimeType: tts.mimeType,
          speaker: tts.speaker,
          models: {
            stt: stt.model,
            llm: aiReply.model,
            tts: tts.model,
          },
        });
      } catch (err) {
        const { status, message } = formatApiError(err);
        res.status(status).json({ error: message });
      }
    },
  );

  // ---------------------------------------------------------------------------
  // C. Sarvam Vision OCR + Smart Notes Generator
  // ---------------------------------------------------------------------------
  app.post(
    '/api/vision/extract',
    requireAuth,
    docUpload.single('file'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        if (!req.file) {
          res.status(400).json({ error: 'Please select a PDF, image, or text document to scan.' });
          return;
        }
        const language = typeof req.body.language === 'string' ? req.body.language.trim() : 'en-IN';
        const extracted = await extractDocumentTextWithSarvamVision({
          buffer: req.file.buffer,
          originalName: req.file.originalname,
          mimeType: req.file.mimetype,
          language,
        });
        res.json({
          fileName: req.file.originalname,
          ...extracted,
        });
      } catch (err) {
        const { status, message } = formatApiError(err);
        res.status(status).json({ error: message });
      }
    },
  );

  app.post(
    '/api/notes/generate',
    requireAuth,
    docUpload.single('file'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const userId = req.user!.id;
        const titleInput = typeof req.body.title === 'string' ? req.body.title.trim() : '';
        const language = typeof req.body.language === 'string' ? req.body.language.trim() : req.user!.preferredLanguage || 'en-IN';
        const rawTextInput = typeof req.body.text === 'string' ? req.body.text.trim() : '';

        let extractedText = rawTextInput;
        let sourceFileName = 'Pasted Study Text';
        let visionModel = 'text-input';

        if (req.file) {
          sourceFileName = req.file.originalname;
          const visionResult = await extractDocumentTextWithSarvamVision({
            buffer: req.file.buffer,
            originalName: req.file.originalname,
            mimeType: req.file.mimetype,
            language,
          });
          extractedText = rawTextInput
            ? `${visionResult.extractedText}\n\n${rawTextInput}`
            : visionResult.extractedText;
          visionModel = visionResult.model;
        }

        if (!extractedText || extractedText.length < 30) {
          res.status(400).json({
            error: 'Please upload a study file (PDF, image, TXT) or paste at least 30 characters of lecture notes.',
          });
          return;
        }

        const noteTitle = titleInput || sourceFileName.replace(/\.[^.]+$/, '') || 'Study Notes';
        const generated = await generateStructuredNotes({
          sourceText: extractedText,
          title: noteTitle,
          language,
        });

        const savedNote = await mutateDb((db) => {
          const noteRec = {
            id: generateId('note'),
            userId,
            title: noteTitle,
            sourceFileName,
            extractedText: extractedText.slice(0, 20000),
            shortNotes: generated.shortNotes,
            definitions: generated.definitions,
            keyPoints: generated.keyPoints,
            summary: generated.summary,
            revisionNotes: generated.revisionNotes,
            language,
            createdAt: new Date().toISOString(),
          };
          db.notes.unshift(noteRec);
          return noteRec;
        });

        res.json({
          note: savedNote,
          models: {
            vision: visionModel,
            llm: 'sarvam-105b',
          },
        });
      } catch (err) {
        const { status, message } = formatApiError(err);
        res.status(status).json({ error: message });
      }
    },
  );

  // ---------------------------------------------------------------------------
  // D. Language Translator (Sarvam Translate / Mayura)
  // ---------------------------------------------------------------------------
  app.post('/api/translate', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user!.id;
      const { text, sourceLanguage, targetLanguage, mode } = req.body as {
        text?: string;
        sourceLanguage?: string;
        targetLanguage?: string;
        mode?: 'formal' | 'modern-colloquial' | 'classic-colloquial' | 'code-mixed';
      };

      const cleanText = typeof text === 'string' ? text.trim() : '';
      const src = typeof sourceLanguage === 'string' ? sourceLanguage.trim() : 'auto';
      const tgt = typeof targetLanguage === 'string' ? targetLanguage.trim() : 'hi-IN';

      if (!cleanText || cleanText.length > 8000) {
        res.status(400).json({ error: 'Please provide between 1 and 8,000 characters of educational content to translate.' });
        return;
      }
      if (!tgt) {
        res.status(400).json({ error: 'Target language code is required.' });
        return;
      }

      const result = await translateWithSarvam({
        text: cleanText,
        sourceLanguageCode: src,
        targetLanguageCode: tgt,
        mode: mode || 'formal',
      });

      const saved = await mutateDb((db) => {
        const rec = {
          id: generateId('tr'),
          userId,
          sourceText: cleanText.slice(0, 4000),
          translatedText: result.translatedText,
          sourceLang: result.detectedSourceLanguage,
          targetLang: tgt,
          model: result.model,
          createdAt: new Date().toISOString(),
        };
        db.translations.unshift(rec);
        return rec;
      });

      res.json({
        record: saved,
        detectedSourceLanguage: result.detectedSourceLanguage,
        model: result.model,
      });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // ---------------------------------------------------------------------------
  // E. AI Quiz Generator & Scorer (Sarvam-105B)
  // ---------------------------------------------------------------------------
  app.post('/api/quiz/generate', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user!.id;
      const { topic, sourceText, noteId, language, numQuestions, difficulty } = req.body as {
        topic?: string;
        sourceText?: string;
        noteId?: string;
        language?: string;
        numQuestions?: number;
        difficulty?: 'easy' | 'medium' | 'hard';
      };

      let material = typeof sourceText === 'string' ? sourceText.trim() : '';
      let resolvedTopic = typeof topic === 'string' ? topic.trim() : '';

      if (noteId) {
        const db = readDb();
        const note = db.notes.find((n) => n.id === noteId && n.userId === userId);
        if (!note) {
          res.status(404).json({ error: 'Selected saved note was not found in your account.' });
          return;
        }
        material = [note.shortNotes, note.summary, note.revisionNotes, note.extractedText]
          .filter(Boolean)
          .join('\n\n');
        if (!resolvedTopic) resolvedTopic = note.title;
      }

      if (!material || material.length < 30) {
        res.status(400).json({ error: 'Please select a saved note or provide at least 30 characters of study material.' });
        return;
      }

      const cleanLang = typeof language === 'string' ? language.trim() : req.user!.preferredLanguage || 'en-IN';
      const cleanDifficulty = difficulty === 'easy' || difficulty === 'hard' ? difficulty : 'medium';
      const count = typeof numQuestions === 'number' ? numQuestions : 5;

      const questions = await generateQuizQuestions({
        sourceText: material,
        topic: resolvedTopic || 'College Assessment',
        language: cleanLang,
        numQuestions: count,
        difficulty: cleanDifficulty,
      });

      const savedQuiz = await mutateDb((db) => {
        const rec = {
          id: generateId('quiz'),
          userId,
          title: `${resolvedTopic || 'Study'} Quiz`,
          topic: resolvedTopic || 'General Studies',
          language: cleanLang,
          questions,
          totalQuestions: questions.length,
          createdAt: new Date().toISOString(),
        };
        db.quizzes.unshift(rec);
        return rec;
      });

      res.json({ quiz: savedQuiz, model: 'sarvam-105b' });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/quiz/:quizId/submit', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user!.id;
      const quizId = String(req.params.quizId);
      const { answers } = req.body as { answers?: number[] };

      if (!Array.isArray(answers)) {
        res.status(400).json({ error: 'Submitted answers must be an array of option indices.' });
        return;
      }

      const dbBefore = readDb();
      const target = dbBefore.quizzes.find((q) => q.id === quizId && q.userId === userId);
      if (!target) {
        res.status(404).json({ error: 'Quiz not found for your account.' });
        return;
      }

      let score = 0;
      target.questions.forEach((q, idx) => {
        if (answers[idx] === q.correctIndex) score += 1;
      });

      const updatedQuiz = await mutateDb((db) => {
        const quiz = db.quizzes.find((q) => q.id === quizId && q.userId === userId);
        if (!quiz) return null;
        quiz.userAnswers = answers.slice(0, quiz.questions.length);
        quiz.score = score;
        quiz.completedAt = new Date().toISOString();
        return quiz;
      });

      res.json({ quiz: updatedQuiz });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // ---------------------------------------------------------------------------
  // F. Student Dashboard & Record Management
  // ---------------------------------------------------------------------------
  app.get('/api/dashboard', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;
    const db = readDb();

    const questions = db.questions.filter((q) => q.userId === userId).slice(0, 30);
    const notes = db.notes.filter((n) => n.userId === userId).slice(0, 30);
    const quizzes = db.quizzes.filter((qz) => qz.userId === userId).slice(0, 30);
    const translations = db.translations.filter((t) => t.userId === userId).slice(0, 30);
    const voiceSessions = db.voiceSessions.filter((v) => v.userId === userId).slice(0, 30);

    const completedQuizzes = quizzes.filter((q) => typeof q.score === 'number' && q.totalQuestions > 0);
    const avgAccuracy =
      completedQuizzes.length > 0
        ? Math.round(
            (completedQuizzes.reduce((acc, q) => acc + (q.score || 0) / q.totalQuestions, 0) /
              completedQuizzes.length) *
              100,
          )
        : null;

    res.json({
      stats: {
        totalQuestions: questions.length,
        totalNotes: notes.length,
        totalQuizzes: quizzes.length,
        completedQuizzes: completedQuizzes.length,
        avgAccuracy,
        totalTranslations: translations.length,
        totalVoiceSessions: voiceSessions.length,
      },
      questions,
      notes,
      quizzes,
      translations,
      voiceSessions,
    });
  });

  app.delete('/api/records/:type/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;
    const recordType = String(req.params.type);
    const id = String(req.params.id);

    const removed = await mutateDb((db) => {
      const filterOut = <T extends { id: string; userId: string }>(arr: T[]): { next: T[]; deleted: boolean } => {
        const next = arr.filter((item) => !(item.id === id && item.userId === userId));
        return { next, deleted: next.length !== arr.length };
      };

      if (recordType === 'question') {
        const r = filterOut(db.questions);
        db.questions = r.next;
        return r.deleted;
      }
      if (recordType === 'note') {
        const r = filterOut(db.notes);
        db.notes = r.next;
        return r.deleted;
      }
      if (recordType === 'quiz') {
        const r = filterOut(db.quizzes);
        db.quizzes = r.next;
        return r.deleted;
      }
      if (recordType === 'translation') {
        const r = filterOut(db.translations);
        db.translations = r.next;
        return r.deleted;
      }
      return false;
    });

    if (!removed) {
      res.status(404).json({ error: 'Record not found or already deleted.' });
      return;
    }
    res.json({ ok: true });
  });

  // Error handler for multer / JSON errors on /api/*
  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  });

  // Vite dev middleware or production static serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EduMitra AI server running on http://0.0.0.0:${PORT}`);
  });
}

createApp();
