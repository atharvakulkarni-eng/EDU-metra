import AdmZip from 'adm-zip';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { SarvamAIClient, type SarvamAI } from 'sarvamai';
import type { DefinitionItem, QuizQuestion } from './db';

export const LANGUAGE_LABELS: Record<string, string> = {
  'en-IN': 'English (India)',
  'hi-IN': 'Hindi (हिन्दी)',
  'mr-IN': 'Marathi (मराठी)',
  'ta-IN': 'Tamil (தமிழ்)',
  'te-IN': 'Telugu (తెలుగు)',
  'bn-IN': 'Bengali (বাংলা)',
  'gu-IN': 'Gujarati (ગુજરાતી)',
  'kn-IN': 'Kannada (ಕನ್ನಡ)',
  'ml-IN': 'Malayalam (മലയാളം)',
  'pa-IN': 'Punjabi (ਪੰਜਾਬੀ)',
  'od-IN': 'Odia (ଓଡ଼ିଆ)',
  'ur-IN': 'Urdu (اردو)',
  'as-IN': 'Assamese (অসমীয়া)',
  'sa-IN': 'Sanskrit (संस्कृतम्)',
};

export const TTS_SPEAKER_BY_LANGUAGE: Record<string, SarvamAI.TextToSpeechSpeaker> = {
  'en-IN': 'simran_en_edtech',
  'hi-IN': 'kavya_hi_conversational',
  'mr-IN': 'shubh_enhi_companion',
  'ta-IN': 'simran_en_edtech',
  'te-IN': 'simran_en_edtech',
  'bn-IN': 'roopa_bn_conversational',
  'gu-IN': 'simran_en_edtech',
  'kn-IN': 'simran_en_edtech',
  'ml-IN': 'simran_en_edtech',
  'pa-IN': 'simran_en_edtech',
  'od-IN': 'simran_en_edtech',
};

export const VALID_TTS_SPEAKERS: SarvamAI.TextToSpeechSpeaker[] = [
  'simran_en_edtech',
  'kalpit_en_edtech',
  'aparna_en_edtech',
  'ritu_en_edtech',
  'kavya_hi_conversational',
  'shubh_enhi_companion',
  'ishita_enhi_companion',
  'roopa_bn_conversational',
];

export class SarvamConfigError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 503) {
    super(message);
    this.name = 'SarvamConfigError';
    this.statusCode = statusCode;
  }
}

function getSarvamClient(): SarvamAIClient {
  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiKey || apiKey === 'YOUR_SARVAM_API_KEY') {
    throw new SarvamConfigError(
      'SARVAM_API_KEY is not configured on the server. Add your Sarvam AI subscription key in AI Studio Secrets or .env to enable live AI responses.',
      503,
    );
  }
  return new SarvamAIClient({ apiSubscriptionKey: apiKey });
}

export function isSarvamConfigured(): boolean {
  const apiKey = process.env.SARVAM_API_KEY?.trim();
  return Boolean(apiKey && apiKey !== 'YOUR_SARVAM_API_KEY');
}

export function extractJsonObject<T>(rawText: string): T {
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fencedMatch?.[1]) {
      return JSON.parse(fencedMatch[1].trim()) as T;
    }
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1)) as T;
    }
    throw new Error('Model returned non-JSON output.');
  }
}

/**
 * 1. Sarvam-105B: Academic Study Assistant
 */
export async function askAcademicQuestion(params: {
  question: string;
  subject: string;
  language: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
}): Promise<{ answer: string; keyTakeaways: string[]; model: string }> {
  const client = getSarvamClient();
  const langLabel = LANGUAGE_LABELS[params.language] || 'English (India)';

  const systemPrompt = [
    'You are EduMitra AI, an empathetic and rigorous college academic tutor built for Indian university students.',
    `Explain concepts clearly in ${langLabel}. If a regional Indian language is selected, write naturally in that script while keeping essential technical terms accurate (you may include English technical terms in parentheses for clarity).`,
    `Subject context: ${params.subject || 'General College Studies'}.`,
    'Structure every explanation clearly with:',
    '1. Core Intuition (simple 2-3 sentence overview)',
    '2. Step-by-Step Breakdown (bulleted or numbered)',
    '3. Concrete Example or Analogy (grounded in college labs or Indian real-world context)',
    '4. Key Formulas / Exam Tip (if applicable)',
    'Keep formatting clean Markdown without fluff.',
  ].join('\n');

  const messages: SarvamAI.ChatCompletionRequestMessage[] = [
    { role: 'system', content: systemPrompt },
    ...(params.history || []).slice(-6).map((m) => ({
      role: m.role,
      content: m.content,
    })),
    { role: 'user', content: params.question },
  ];

  const completion = await client.chat.completions({
    model: 'sarvam-105b',
    messages,
    temperature: 0.4,
    max_tokens: 2600,
  });

  const answer = completion.choices?.[0]?.message?.content?.trim() || '';
  if (!answer) {
    throw new Error('Sarvam-105B returned an empty explanation.');
  }

  // Extract 3 concise takeaways from bullet lines or summary
  const lines = answer
    .split('\n')
    .map((l) => l.replace(/^[-*•\d.]+\s*/, '').replace(/\*\*/g, '').trim())
    .filter((l) => l.length > 18 && l.length < 180);
  const keyTakeaways = lines.slice(0, 3);

  return { answer, keyTakeaways, model: 'sarvam-105b' };
}

/**
 * 2. Saaras v4: Speech-to-Text
 */
export async function transcribeAudioWithSaaras(params: {
  buffer: Buffer;
  originalName: string;
  languageCode: string;
  mode?: 'transcribe' | 'translate' | 'verbatim' | 'translit' | 'codemix';
}): Promise<{ transcript: string; languageCode: string; model: string }> {
  const client = getSarvamClient();
  const ext = path.extname(params.originalName || '').toLowerCase() || '.webm';
  const tempPath = path.join(os.tmpdir(), `edumitra_audio_${crypto.randomBytes(8).toString('hex')}${ext}`);

  try {
    fs.writeFileSync(tempPath, params.buffer);
    const stream = fs.createReadStream(tempPath);
    const result = await client.speechToText.transcribe({
      file: stream,
      model: 'saaras:v4',
      mode: params.mode || 'transcribe',
      language_code: (params.languageCode || 'unknown') as SarvamAI.SpeechToTextLanguage,
    });

    const transcript = result.transcript?.trim() || '';
    return {
      transcript,
      languageCode: result.language_code || params.languageCode,
      model: 'saaras:v4',
    };
  } finally {
    if (fs.existsSync(tempPath)) {
      fs.unlinkSync(tempPath);
    }
  }
}

/**
 * 3. Bulbul v4 Flash: Text-to-Speech
 */
export async function synthesizeSpeechWithBulbul(params: {
  text: string;
  languageCode: string;
  speaker?: string;
  pace?: number;
}): Promise<{ audioBase64: string; mimeType: string; speaker: string; model: string }> {
  const client = getSarvamClient();
  const cleanText = params.text
    .replace(/[#*`>_~]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleanText) {
    throw new Error('No readable text provided for speech synthesis.');
  }

  // Bulbul v4 Flash REST API max length is 2,500 chars
  let boundedText = cleanText;
  if (boundedText.length > 2400) {
    const cut = boundedText.slice(0, 2400);
    const lastPeriod = Math.max(cut.lastIndexOf('.'), cut.lastIndexOf('।'), cut.lastIndexOf('?'));
    boundedText = lastPeriod > 400 ? cut.slice(0, lastPeriod + 1) : cut;
  }

  const langCode = (TTS_SPEAKER_BY_LANGUAGE[params.languageCode]
    ? params.languageCode
    : 'en-IN') as SarvamAI.TextToSpeechLanguage;

  const chosenSpeaker = (
    params.speaker && VALID_TTS_SPEAKERS.includes(params.speaker as SarvamAI.TextToSpeechSpeaker)
      ? params.speaker
      : TTS_SPEAKER_BY_LANGUAGE[langCode] || 'simran_en_edtech'
  ) as SarvamAI.TextToSpeechSpeaker;

  const pace = typeof params.pace === 'number' ? Math.min(2.0, Math.max(0.5, params.pace)) : 1.0;

  const response = await client.textToSpeech.convert({
    text: boundedText,
    language_code: langCode,
    model: 'bulbul:v4-flash',
    speaker: chosenSpeaker,
    pace,
    enable_preprocessing: true,
    output_audio_codec: 'wav',
  });

  const audioBase64 = response.audios?.[0];
  if (!audioBase64) {
    throw new Error('Bulbul v4 Flash returned no audio output.');
  }

  return {
    audioBase64,
    mimeType: 'audio/wav',
    speaker: chosenSpeaker,
    model: 'bulbul:v4-flash',
  };
}

/**
 * 4. Sarvam Translate (sarvam-translate:v1 / mayura:v1)
 */
function chunkTextForTranslation(text: string, maxLen = 1750): string[] {
  if (text.length <= maxLen) return [text];
  const paragraphs = text.split(/\n+/);
  const chunks: string[] = [];
  let current = '';

  for (const para of paragraphs) {
    if (para.length > maxLen) {
      if (current) {
        chunks.push(current.trim());
        current = '';
      }
      const sentences = para.split(/(?<=[.!?।])\s+/);
      let sentenceBuf = '';
      for (const s of sentences) {
        if ((sentenceBuf + ' ' + s).length > maxLen) {
          if (sentenceBuf) chunks.push(sentenceBuf.trim());
          sentenceBuf = s.slice(0, maxLen);
        } else {
          sentenceBuf = sentenceBuf ? `${sentenceBuf} ${s}` : s;
        }
      }
      if (sentenceBuf) chunks.push(sentenceBuf.trim());
    } else if ((current + '\n' + para).length > maxLen) {
      if (current) chunks.push(current.trim());
      current = para;
    } else {
      current = current ? `${current}\n${para}` : para;
    }
  }
  if (current) chunks.push(current.trim());
  return chunks;
}

export async function translateWithSarvam(params: {
  text: string;
  sourceLanguageCode: string;
  targetLanguageCode: string;
  mode?: 'formal' | 'modern-colloquial' | 'classic-colloquial' | 'code-mixed';
}): Promise<{ translatedText: string; detectedSourceLanguage: string; model: string }> {
  const client = getSarvamClient();
  let resolvedSource = params.sourceLanguageCode;

  if (!resolvedSource || resolvedSource === 'auto') {
    try {
      const identified = await client.text.identifyLanguage({
        input: params.text.slice(0, 500),
      });
      resolvedSource = identified.language_code || 'en-IN';
    } catch {
      resolvedSource = 'en-IN';
    }
  }

  const useMayura = params.mode && params.mode !== 'formal';
  const modelId: SarvamAI.TranslateModel = useMayura ? 'mayura:v1' : 'sarvam-translate:v1';
  const maxChunkSize = useMayura ? 900 : 1750;
  const chunks = chunkTextForTranslation(params.text, maxChunkSize);

  const translatedChunks: string[] = [];
  for (const chunk of chunks) {
    const res = await client.text.translate({
      input: chunk,
      source_language_code: resolvedSource as SarvamAI.TranslateSourceLanguage,
      target_language_code: params.targetLanguageCode as SarvamAI.TranslateTargetLanguage,
      model: modelId,
      mode: (useMayura ? params.mode : 'formal') as SarvamAI.TranslateMode,
    });
    translatedChunks.push(res.translated_text);
  }

  return {
    translatedText: translatedChunks.join('\n\n'),
    detectedSourceLanguage: resolvedSource,
    model: modelId,
  };
}

/**
 * 5. Sarvam Vision (sarvam-vision-v1 via Document AI Parse)
 */
export async function extractDocumentTextWithSarvamVision(params: {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  language: string;
}): Promise<{ extractedText: string; pagesProcessed: number; model: string }> {
  const ext = path.extname(params.originalName || '').toLowerCase();

  // Direct UTF-8 text extraction for plain text or markdown study files
  if (ext === '.txt' || ext === '.md' || params.mimeType === 'text/plain' || params.mimeType === 'text/markdown') {
    const text = params.buffer.toString('utf-8').trim();
    if (!text) {
      throw new Error('The uploaded text file is empty.');
    }
    return { extractedText: text, pagesProcessed: 1, model: 'utf8-text-reader' };
  }

  const client = getSarvamClient();
  const safeExt = ext || (params.mimeType.includes('pdf') ? '.pdf' : '.png');
  const tempPath = path.join(os.tmpdir(), `edumitra_doc_${crypto.randomBytes(8).toString('hex')}${safeExt}`);

  try {
    let uploadPath = tempPath;
    // Sarvam DocAI Parse expects PDF or ZIP of images (PNG/JPEG/TIFF). If a single image is uploaded, package it into a flat ZIP for Sarvam Vision!
    if (['.png', '.jpg', '.jpeg', '.tiff', '.tif'].includes(safeExt)) {
      const zip = new AdmZip();
      zip.addFile(`page_1${safeExt}`, params.buffer);
      uploadPath = tempPath.replace(safeExt, '.zip');
      zip.writeZip(uploadPath);
    } else {
      fs.writeFileSync(uploadPath, params.buffer);
    }

    const job = await client.docAi.parse({
      file: [fs.createReadStream(uploadPath)],
      language: params.language || 'en-IN',
      output_format: 'md',
      content_type: 'mixed',
      model: 'sarvam-vision-v1',
    });

    const jobId = job.job_id;
    if (!jobId) {
      throw new Error('Sarvam Vision did not return a valid document job ID.');
    }

    // Poll until terminal status (up to ~60 seconds)
    let statusRes = await client.docAi.getStatus(jobId);
    let attempts = 0;
    while (
      statusRes.status !== 'completed' &&
      statusRes.status !== 'partially_completed' &&
      statusRes.status !== 'failed' &&
      statusRes.status !== 'rejected' &&
      attempts < 35
    ) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      statusRes = await client.docAi.getStatus(jobId);
      attempts += 1;
    }

    if (statusRes.status === 'failed' || statusRes.status === 'rejected') {
      throw new Error(`Sarvam Vision document parsing ${statusRes.status}. Please check that your PDF or image is legible and under 20 pages.`);
    }

    if (statusRes.status !== 'completed' && statusRes.status !== 'partially_completed') {
      throw new Error('Sarvam Vision document parsing timed out. Try a smaller file or fewer pages.');
    }

    let extractedMarkdown = '';
    try {
      const dl = await client.docAi.getDownloadUrl(jobId);
      if (dl.url) {
        const zipResp = await fetch(dl.url);
        if (zipResp.ok) {
          const arrayBuf = await zipResp.arrayBuffer();
          const outZip = new AdmZip(Buffer.from(arrayBuf));
          const entries = outZip
            .getEntries()
            .filter((e) => !e.isDirectory && (e.entryName.endsWith('.md') || e.entryName.endsWith('.txt')))
            .sort((a, b) => a.entryName.localeCompare(b.entryName));
          extractedMarkdown = entries.map((e) => e.getData().toString('utf-8')).join('\n\n').trim();
        }
      }
    } catch {
      // Fallback to JSON blocks below
    }

    if (!extractedMarkdown) {
      const results = await client.docAi.getResults(jobId, { format: 'json' });
      const docs = (results as unknown as { documents?: Array<{ pages?: Array<{ blocks?: Array<{ text?: string }> }> }> }).documents || [];
      const blockTexts: string[] = [];
      for (const docItem of docs) {
        for (const page of docItem.pages || []) {
          for (const block of page.blocks || []) {
            if (block.text) blockTexts.push(block.text.trim());
          }
        }
      }
      extractedMarkdown = blockTexts.join('\n\n').trim();
    }

    if (!extractedMarkdown) {
      throw new Error('Sarvam Vision could not extract readable text from this document.');
    }

    const pagesTotal = (statusRes as unknown as { usage?: { pages_total?: number } }).usage?.pages_total || 1;
    return {
      extractedText: extractedMarkdown,
      pagesProcessed: pagesTotal,
      model: 'sarvam-vision-v1',
    };
  } finally {
    if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
    const zipPath = tempPath.replace(safeExt, '.zip');
    if (zipPath !== tempPath && fs.existsSync(zipPath)) fs.unlinkSync(zipPath);
  }
}

/**
 * 6. Smart Notes Generator via Sarvam-105B
 */
export async function generateStructuredNotes(params: {
  sourceText: string;
  title: string;
  language: string;
}): Promise<{
  shortNotes: string;
  definitions: DefinitionItem[];
  keyPoints: string[];
  summary: string;
  revisionNotes: string;
}> {
  const client = getSarvamClient();
  const langLabel = LANGUAGE_LABELS[params.language] || 'English (India)';
  const boundedInput = params.sourceText.slice(0, 14000);

  const completion = await client.chat.completions({
    model: 'sarvam-105b',
    temperature: 0.3,
    max_tokens: 3200,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: [
          'You are an expert academic study-notes architect for Indian college students.',
          `Generate structured study notes in ${langLabel} strictly as valid JSON matching this exact schema:`,
          '{',
          '  "shortNotes": "string (clear, student-friendly concise explanation in 2-4 paragraphs)",',
          '  "definitions": [{"term": "string", "definition": "string"}],',
          '  "keyPoints": ["string"],',
          '  "summary": "string (high-level cohesive chapter/topic summary)",',
          '  "revisionNotes": "string (exam-ready rapid revision bullets, formulas, and memory cues)"',
          '}',
          'Include 4-6 definitions and 5-8 keyPoints. Output JSON only.',
        ].join('\n'),
      },
      {
        role: 'user',
        content: `Topic/Title: ${params.title}\n\nStudy Material:\n${boundedInput}`,
      },
    ],
  });

  const raw = completion.choices?.[0]?.message?.content || '';
  const parsed = extractJsonObject<{
    shortNotes?: string;
    definitions?: DefinitionItem[];
    keyPoints?: string[];
    summary?: string;
    revisionNotes?: string;
  }>(raw);

  return {
    shortNotes: parsed.shortNotes || 'No short notes generated.',
    definitions: Array.isArray(parsed.definitions) ? parsed.definitions.slice(0, 10) : [],
    keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints.slice(0, 12) : [],
    summary: parsed.summary || '',
    revisionNotes: parsed.revisionNotes || '',
  };
}

/**
 * 7. AI Quiz Generator via Sarvam-105B
 */
export async function generateQuizQuestions(params: {
  sourceText: string;
  topic: string;
  language: string;
  numQuestions: number;
  difficulty: 'easy' | 'medium' | 'hard';
}): Promise<QuizQuestion[]> {
  const client = getSarvamClient();
  const langLabel = LANGUAGE_LABELS[params.language] || 'English (India)';
  const count = Math.min(10, Math.max(3, params.numQuestions || 5));
  const boundedInput = params.sourceText.slice(0, 12000);

  const completion = await client.chat.completions({
    model: 'sarvam-105b',
    temperature: 0.35,
    max_tokens: 3200,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: [
          'You are a university exam question designer.',
          `Create ${count} ${params.difficulty}-difficulty multiple-choice questions in ${langLabel} based on the provided notes.`,
          'Return strictly valid JSON matching this schema:',
          '{',
          '  "questions": [',
          '    {',
          '      "question": "string",',
          '      "options": ["option A", "option B", "option C", "option D"],',
          '      "correctIndex": 0,',
          '      "explanation": "string explaining why the correct option is right and common misconceptions"',
          '    }',
          '  ]',
          '}',
          'Every question MUST have exactly 4 options and correctIndex between 0 and 3. Output JSON only.',
        ].join('\n'),
      },
      {
        role: 'user',
        content: `Topic: ${params.topic}\n\nReference Study Material:\n${boundedInput}`,
      },
    ],
  });

  const raw = completion.choices?.[0]?.message?.content || '';
  const parsed = extractJsonObject<{ questions?: QuizQuestion[] }>(raw);
  const questions = (parsed.questions || [])
    .filter(
      (q) =>
        typeof q.question === 'string' &&
        Array.isArray(q.options) &&
        q.options.length === 4 &&
        typeof q.correctIndex === 'number' &&
        q.correctIndex >= 0 &&
        q.correctIndex <= 3,
    )
    .slice(0, count);

  if (questions.length === 0) {
    throw new Error('Could not generate valid quiz questions from the provided text.');
  }
  return questions;
}
