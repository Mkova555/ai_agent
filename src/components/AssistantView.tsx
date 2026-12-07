import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GoogleGenAI, Type, type Part } from '@google/genai';
import {
  Check,
  FileText,
  Film,
  ImagePlus,
  KeyRound,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AssistantMode,
  ChatMediaItem,
  ChatMessage,
  DailyTask,
  ExtractedInsight,
  KnowledgeNote,
  ModelSpeed,
  UserInterest,
  UserProfile,
} from '../types/assistant';
import { buildAssistantSystemPrompt } from '../utils/assistantContext';
import { resolveAssetUrl } from '../utils/assetUrl';
import { buildMediaFromReply, formatFileSize } from '../utils/sidurisParser';
import { SidurisMessageBody } from './SidurisMessageBody';

interface AssistantViewProps {
  profile: UserProfile;
  interests: UserInterest[];
  tasks: DailyTask[];
  notes: KnowledgeNote[];
  conversationId: string;
  messages: ChatMessage[];
  pendingDraft: {
    prompt: string;
    mode?: AssistantMode;
    contextLabel?: string;
    autoSend?: boolean;
  } | null;
  onClearPendingDraft: () => void;
  onAppendMessage: (
    msg: Omit<ChatMessage, 'id' | 'ownerId' | 'createdAtMs'>
  ) => Promise<unknown>;
  onClearConversation: () => Promise<void>;
  onAddInterest: (item: Omit<UserInterest, 'id' | 'ownerId'>) => Promise<unknown>;
  onAddTask: (task: Omit<DailyTask, 'id' | 'ownerId'>) => Promise<unknown>;
  onSelectMedia: (item: ChatMediaItem) => void;
}

const API_KEY_STORAGE = 'siduris_gemini_api_key';

const SPEED_OPTIONS: Array<{ id: ModelSpeed; label: string }> = [
  { id: 'fast', label: 'Brzo' },
  { id: 'balanced', label: 'Točno' },
  { id: 'deep', label: 'Duboko' },
];

interface AttachedFile {
  id: string;
  kind: 'image' | 'pdf' | 'video_file';
  name: string;
  mimeType: string;
  sizeBytes: number;
  base64Data: string;
  dataUrl: string;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Neuspješno čitanje datoteke.'));
    reader.readAsDataURL(file);
  });
}

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function formatGeminiClientError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  if (
    raw.includes('API_KEY_INVALID') ||
    raw.includes('API key not valid') ||
    raw.includes('PERMISSION_DENIED') ||
    raw.includes('401') ||
    raw.includes('403')
  ) {
    return 'Neispravan Gemini API ključ. Klikni na "API ključ" iznad i provjeri jesi li ispravno zalijepila ključ iz Google AI Studija.';
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return 'Dosegnuto je ograničenje besplatnih upita (quota). Pričekaj minutu pa pokušaj ponovno.';
  }
  if (raw.includes('503') || raw.toLowerCase().includes('high demand')) {
    return 'AI model je trenutno preopterećen. Pokušaj ponovno za nekoliko sekundi.';
  }
  return raw || 'Trenutno nije moguće dohvatiti odgovor modela.';
}

export const AssistantView: React.FC<AssistantViewProps> = ({
  profile,
  interests,
  tasks,
  notes,
  conversationId,
  messages,
  pendingDraft,
  onClearPendingDraft,
  onAppendMessage,
  onClearConversation,
  onAddInterest,
  onAddTask,
  onSelectMedia,
}) => {
  const [apiKey, setApiKey] = useState<string>(() => {
    try {
      return localStorage.getItem(API_KEY_STORAGE) || '';
    } catch {
      return '';
    }
  });
  const [apiKeyDraft, setApiKeyDraft] = useState(apiKey);
  const [showKeySetup, setShowKeySetup] = useState<boolean>(() => !apiKey.trim());
  const [keySavedBadge, setKeySavedBadge] = useState(false);

  const [speed, setSpeed] = useState<ModelSpeed>('balanced');
  const [input, setInput] = useState('');
  const [attachedFiles, setAttachedFiles] = useState<AttachedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeContextLabel, setActiveContextLabel] = useState<string | undefined>(
    undefined
  );
  const [extracted, setExtracted] = useState<ExtractedInsight | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, streamingText, conversationId]);

  const handleSaveApiKey = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = apiKeyDraft.trim();
    setApiKey(cleaned);
    try {
      if (cleaned) {
        localStorage.setItem(API_KEY_STORAGE, cleaned);
      } else {
        localStorage.removeItem(API_KEY_STORAGE);
      }
    } catch {
      // ignore storage errors
    }
    if (cleaned) {
      setErrorMsg(null);
      setKeySavedBadge(true);
      setTimeout(() => {
        setKeySavedBadge(false);
        setShowKeySetup(false);
      }, 900);
    }
  };

  const processSelectedFiles = async (
    fileList: FileList | null,
    forcedKind?: 'image' | 'pdf' | 'video_file'
  ) => {
    if (!fileList || fileList.length === 0) return;

    const accepted: AttachedFile[] = [];
    for (const file of Array.from(fileList).slice(0, 4)) {
      const mime = file.type || '';
      let kind: AttachedFile['kind'] | null = null;
      if (mime.startsWith('image/') && (!forcedKind || forcedKind === 'image')) {
        kind = 'image';
      } else if (
        (mime === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) &&
        (!forcedKind || forcedKind === 'pdf')
      ) {
        kind = 'pdf';
      } else if (
        mime.startsWith('video/') &&
        (!forcedKind || forcedKind === 'video_file')
      ) {
        kind = 'video_file';
      }

      if (!kind) {
        setErrorMsg(
          'Podržane datoteke su slike (PNG/JPG/WebP), PDF dokumenti i video zapisi (MP4/WebM/MOV).'
        );
        continue;
      }

      const maxBytes = kind === 'image' ? 6 * 1024 * 1024 : 18 * 1024 * 1024;
      if (file.size > maxBytes) {
        setErrorMsg(
          `Datoteka "${file.name}" je prevelika (maksimalno ${
            kind === 'image' ? '6 MB' : '18 MB'
          }).`
        );
        continue;
      }

      try {
        const dataUrl = await readFileAsDataUrl(file);
        const commaIdx = dataUrl.indexOf(',');
        const base64Data = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';
        accepted.push({
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind,
          name: file.name,
          mimeType:
            mime ||
            (kind === 'pdf'
              ? 'application/pdf'
              : kind === 'video_file'
                ? 'video/mp4'
                : 'image/png'),
          sizeBytes: file.size,
          base64Data,
          dataUrl,
        });
      } catch {
        setErrorMsg(`Nije moguće učitati datoteku "${file.name}".`);
      }
    }

    if (accepted.length > 0) {
      setErrorMsg(null);
      setAttachedFiles((prev) => [...prev, ...accepted].slice(0, 4));
    }
  };
  const sendMessage = useCallback(
    async (overrideText?: string, overrideContextLabel?: string) => {
      const rawText = (overrideText ?? input).trim();
      const filesSnapshot = attachedFiles;
      if ((!rawText && filesSnapshot.length === 0) || isSending) return;

      const trimmedKey = apiKey.trim();
      if (!trimmedKey) {
        setShowKeySetup(true);
        setErrorMsg(
          'Unesi svoj besplatni Gemini API ključ (iz Google AI Studija) u okvir iznad kako bi Siduris mogao odgovarati.'
        );
        return;
      }

      const text =
        rawText ||
        'Analiziraj priloženu datoteku (sliku, PDF ili video) i pripremi jasno rješenje s potrebnim proračunima i uputama.';

      setErrorMsg(null);
      setExtracted(null);
      if (!overrideText) setInput('');
      setAttachedFiles([]);
      setIsSending(true);
      setStreamingText('');

      const historySnapshot = messages.slice(-16).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const now = Date.now();
      const userMedia: ChatMediaItem[] = filesSnapshot.map((att, idx) => ({
        id: `${att.kind}-${now}-${idx}`,
        type: att.kind,
        title: att.name,
        imageDataUrl: att.kind === 'image' ? att.dataUrl : undefined,
        fileDataUrl: att.kind !== 'image' ? att.dataUrl : undefined,
        mimeType: att.mimeType,
        sizeBytes: att.sizeBytes,
        createdAtMs: now,
        conversationId,
      }));

      await onAppendMessage({
        conversationId,
        role: 'user',
        mode: 'unified',
        content: text,
        media: userMedia,
        modelUsed: 'user',
      });

      const systemInstruction = buildAssistantSystemPrompt({
        profile,
        interests,
        tasks,
        notes,
        mode: 'unified',
        activeToolContext: overrideContextLabel ?? activeContextLabel,
      });

      const userParts: Part[] = [];
      for (const att of filesSnapshot) {
        userParts.push({
          inlineData: {
            mimeType: att.mimeType,
            data: att.base64Data,
          },
        });
      }
      userParts.push({ text });

      const contents = [
        ...historySnapshot.map((item) => ({
          role: item.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: String(item.content || '') }],
        })),
        {
          role: 'user',
          parts: userParts,
        },
      ];

      const candidateModels =
        speed === 'fast'
          ? [
              { model: 'gemini-2.5-flash-lite', useSearch: false },
              { model: 'gemini-2.5-flash', useSearch: false },
            ]
          : speed === 'deep'
            ? [
                { model: 'gemini-2.5-pro', useSearch: true },
                { model: 'gemini-2.5-flash', useSearch: true },
                { model: 'gemini-2.5-flash', useSearch: false },
              ]
            : [
                { model: 'gemini-2.5-flash', useSearch: true },
                { model: 'gemini-2.5-flash', useSearch: false },
              ];

      try {
        const ai = new GoogleGenAI({ apiKey: trimmedKey });
        const groundingMap = new Map<string, { url: string; title: string }>();
        let fullReply = '';
        let usedModel = candidateModels[0].model;
        let lastError: unknown = null;

        for (const attempt of candidateModels) {
          let emittedAnyText = false;
          try {
            const stream = await ai.models.generateContentStream({
              model: attempt.model,
              contents,
              config: {
                systemInstruction,
                ...(attempt.useSearch ? { tools: [{ googleSearch: {} }] } : {}),
              },
            });

            usedModel = attempt.model;
            for await (const chunk of stream) {
              const chunkText = chunk.text ?? '';
              if (chunkText) {
                emittedAnyText = true;
                fullReply += chunkText;
                setStreamingText(fullReply);
              }

              const chunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
              if (Array.isArray(chunks)) {
                for (const gChunk of chunks) {
                  const uri = gChunk?.web?.uri;
                  if (
                    typeof uri === 'string' &&
                    isSafeHttpUrl(uri) &&
                    !groundingMap.has(uri)
                  ) {
                    const title =
                      typeof gChunk?.web?.title === 'string' && gChunk.web.title.trim()
                        ? gChunk.web.title.trim()
                        : new URL(uri).hostname.replace(/^www\./, '');
                    groundingMap.set(uri, { url: uri, title });
                  }
                }
              }
            }

            if (fullReply.trim()) {
              break;
            }
          } catch (err) {
            lastError = err;
            if (emittedAnyText) {
              throw err;
            }
            const msg = err instanceof Error ? err.message : String(err ?? '');
            if (
              msg.includes('API_KEY_INVALID') ||
              msg.includes('API key not valid') ||
              msg.includes('PERMISSION_DENIED')
            ) {
              throw err;
            }
          }
        }

        if (!fullReply.trim()) {
          throw lastError ?? new Error('Model nije vratio tekstualni odgovor.');
        }

        const groundedLinks = Array.from(groundingMap.values()).slice(0, 8);
        const replyMedia = buildMediaFromReply(
          fullReply.trim(),
          groundedLinks,
          conversationId
        );

        await onAppendMessage({
          conversationId,
          role: 'assistant',
          mode: 'unified',
          content: fullReply.trim(),
          media: replyMedia,
          modelUsed: usedModel,
        });

        setActiveContextLabel(undefined);
      } catch (err) {
        setErrorMsg(formatGeminiClientError(err));
      } finally {
        setStreamingText('');
        setIsSending(false);
      }
    },
    [
      activeContextLabel,
      apiKey,
      attachedFiles,
      conversationId,
      input,
      interests,
      isSending,
      messages,
      notes,
      onAppendMessage,
      profile,
      speed,
      tasks,
    ]
  );

  useEffect(() => {
    if (!pendingDraft) return;
    if (pendingDraft.autoSend) {
      const promptToSend = pendingDraft.prompt;
      const ctxLabel = pendingDraft.contextLabel;
      onClearPendingDraft();
      void sendMessage(promptToSend, ctxLabel);
      return;
    }
    setInput(pendingDraft.prompt);
    if (pendingDraft.contextLabel) {
      setActiveContextLabel(pendingDraft.contextLabel);
    }
    onClearPendingDraft();
  }, [pendingDraft, onClearPendingDraft, sendMessage]);
  const handleExtractInsights = async (textToAnalyze: string) => {
    if (!textToAnalyze.trim() || isExtracting) return;
    const trimmedKey = apiKey.trim();
    if (!trimmedKey) {
      setShowKeySetup(true);
      setErrorMsg(
        'Za automatsko izdvajanje zadataka i interesa najprije unesi svoj Gemini API ključ iznad.'
      );
      return;
    }

    setIsExtracting(true);
    setErrorMsg(null);
    try {
      const ai = new GoogleGenAI({ apiKey: trimmedKey });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Analiziraj sljedeći tekst korisnika i izdvoji konkretne dugoročne interese, opremu ili preferencije (za profil) te konkretne zadatke ako postoje. Vrati samo ono što je eksplicitno spomenuto, na hrvatskom jeziku.\n\nTekst:\n${textToAnalyze}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              interests: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    category: {
                      type: Type.STRING,
                      enum: [
                        'electronics',
                        'electrical',
                        'physics',
                        'cs',
                        'music',
                        'workflow',
                        'gear',
                      ],
                    },
                    detail: { type: Type.STRING },
                    weight: {
                      type: Type.STRING,
                      enum: ['primary', 'secondary'],
                    },
                  },
                  required: ['name', 'category', 'detail', 'weight'],
                },
              },
              tasks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    category: {
                      type: Type.STRING,
                      enum: [
                        'electronics',
                        'electrical',
                        'physics',
                        'cs',
                        'music',
                        'personal',
                        'parts',
                      ],
                    },
                    priority: {
                      type: Type.STRING,
                      enum: ['high', 'medium', 'low'],
                    },
                    dueLabel: { type: Type.STRING },
                  },
                  required: ['title', 'category', 'priority', 'dueLabel'],
                },
              },
            },
            required: ['interests', 'tasks'],
          },
        },
      });

      const parsed = JSON.parse(
        (response.text ?? '{"interests":[],"tasks":[]}').trim()
      ) as ExtractedInsight;
      setExtracted(parsed);
    } catch (err) {
      setErrorMsg(formatGeminiClientError(err));
    } finally {
      setIsExtracting(false);
    }
  };

  const openTasksCount = tasks.filter((t) => !t.completed).length;

  return (
    <div className="flex flex-col h-full min-h-0 max-w-4xl mx-auto w-full">
      {/* API Key Setup Banner */}
      {showKeySetup && (
        <div className="mx-4 sm:mx-6 mt-3 rounded-xl border border-blue-200 dark:border-blue-500/40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-3.5 shadow-md space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
              <KeyRound className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>Gemini API ključ (sprema se samo na tvoj uređaj)</span>
            </div>
            {apiKey && (
              <button
                type="button"
                onClick={() => setShowKeySetup(false)}
                className="p-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
            Zalijepi svoj besplatni ključ s{' '}
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 dark:text-blue-400 underline font-medium"
            >
              aistudio.google.com/apikey
            </a>{' '}
            kako bi Siduris mogao odgovarati izravno na mobitelu bez poslužitelja.
          </p>
          <form onSubmit={handleSaveApiKey} className="flex gap-2">
            <input
              type="password"
              value={apiKeyDraft}
              onChange={(e) => setApiKeyDraft(e.target.value)}
              placeholder="AIzaSy..."
              className="flex-1 min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
            />
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
            >
              {keySavedBadge ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Spremljeno</span>
                </>
              ) : (
                <span>Spremi ključ</span>
              )}
            </button>
          </form>
        </div>
      )}
      {/* Scrollable Thread Canvas */}
      <div
        data-testid="chat-thread"
        className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 space-y-6"
      >
        {messages.length === 0 && !streamingText ? (
          <div className="max-w-2xl mx-auto my-8 sm:my-14 rounded-2xl bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-white dark:border-blue-500/35 p-5 sm:p-7 shadow-md space-y-3.5">
            <div className="flex items-center gap-3.5">
              <img
                src={resolveAssetUrl('/src/assets/images/screaming_speaker_logo_1796593224667.jpg')}
                alt="Siduris zvučnik"
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-full object-cover ring-2 ring-blue-600 dark:ring-blue-400 shadow-sm shrink-0"
              />
              <h2 className="text-2xl sm:text-3xl font-bold font-display tracking-tight text-slate-950 dark:text-white">
                Bok {profile.displayName}, ja sam Siduris.
              </h2>
            </div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
              Tvoj osobni asistent sa svim znanjem na jednom mjestu ({openTasksCount} aktivnih zadataka, {interests.length} interesa) — od svakodnevne organizacije do elektronike, elektrotehnike, fizike, računarstva i glazbe. Priloži sliku, PDF ili video, ili koristi brze upite i kalkulator iznad.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div className="flex items-center gap-2 text-xs text-slate-900 dark:text-white mb-1.5 px-2.5 py-0.5 rounded-md bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border border-white/80 dark:border-blue-500/25">
                  <span className="font-semibold">
                    {msg.role === 'user' ? profile.displayName : 'Siduris'}
                  </span>
                </div>
                <div
                  className={`rounded-2xl ${
                    msg.role === 'user'
                      ? 'max-w-[90%] sm:max-w-[80%] px-4 py-3 bg-blue-600/90 backdrop-blur-sm text-white shadow-md'
                      : 'w-full sm:max-w-[92%] px-5 py-4 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md text-slate-950 dark:text-white border border-white dark:border-blue-500/35 shadow-md'
                  }`}
                >
                  <SidurisMessageBody
                    content={msg.content}
                    media={msg.media}
                    isUser={msg.role === 'user'}
                    onSelectMedia={onSelectMedia}
                  />
                </div>
                {msg.role === 'user' && (
                  <button
                    type="button"
                    onClick={() => void handleExtractInsights(msg.content)}
                    disabled={isExtracting}
                    className="mt-1.5 px-2 py-0.5 rounded bg-white/80 dark:bg-slate-900/80 text-xs font-medium text-slate-900 hover:text-blue-600 dark:text-slate-100 dark:hover:text-blue-400 flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" />
                    Spremi interese ili zadatke iz poruke
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {streamingText && (
          <div className="flex flex-col items-start">
            <div className="text-xs font-semibold text-slate-900 dark:text-white mb-1.5 px-2.5 py-0.5 rounded-md bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border border-white/80 dark:border-blue-500/25">
              Siduris · piše rješenje...
            </div>
            <div className="w-full sm:max-w-[92%] rounded-2xl px-5 py-4 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md text-slate-950 dark:text-white border border-white dark:border-blue-500/35 shadow-md">
              <SidurisMessageBody
                content={streamingText}
                isUser={false}
                isStreaming={true}
                onSelectMedia={onSelectMedia}
              />
            </div>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="p-3.5 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-800 dark:text-rose-200"
          >
            {errorMsg}
          </div>
        )}

        {extracted && (
          <div className="p-4 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-blue-900 dark:text-blue-200">
                Pronađeni interesi i zadaci za tvoj profil
              </span>
              <button
                type="button"
                onClick={() => setExtracted(null)}
                className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              >
                Zatvori
              </button>
            </div>
            {extracted.interests.length === 0 && extracted.tasks.length === 0 && (
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Nisu pronađeni novi konkretni interesi ili zadaci u toj poruci.
              </p>
            )}
            <div className="space-y-2">
              {extracted.interests.map((item, idx) => (
                <div
                  key={`${item.name}-${idx}`}
                  className="flex items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {item.name}
                    </span>{' '}
                    <span className="text-slate-500">· {item.detail}</span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await onAddInterest(item);
                      setSavedToast(`Spremljen interes: ${item.name}`);
                      setTimeout(() => setSavedToast(null), 3000);
                    }}
                    className="px-2.5 py-1 bg-blue-600 text-white rounded-md hover:bg-blue-700 whitespace-nowrap shrink-0"
                  >
                    Spremi interes
                  </button>
                </div>
              ))}
              {extracted.tasks.map((task, idx) => (
                <div
                  key={`${task.title}-${idx}`}
                  className="flex items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {task.title}
                    </span>{' '}
                    <span className="text-slate-500">
                      · {task.dueLabel || 'Bez roka'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await onAddTask({
                        ...task,
                        completed: false,
                        notes: '',
                      });
                      setSavedToast(`Dodan zadatak: ${task.title}`);
                      setTimeout(() => setSavedToast(null), 3000);
                    }}
                    className="px-2.5 py-1 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-md whitespace-nowrap shrink-0"
                  >
                    Dodaj zadatak
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {savedToast && (
          <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
            {savedToast}
          </div>
        )}

        <div ref={threadEndRef} />
       {/* Taller Bottom Composer with Image + PDF + Video Upload */}
      <div className="px-4 sm:px-6 pb-4 pt-2 shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage();
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            void processSelectedFiles(e.dataTransfer.files);
          }}
          className={`rounded-2xl border bg-white/80 dark:bg-slate-900/80 backdrop-blur-md p-3.5 shadow-md space-y-3 transition-colors ${
            isDragging
              ? 'border-blue-500 ring-2 ring-blue-500/35'
              : 'border-white dark:border-blue-500/35'
          }`}
        >
          {activeContextLabel && (
            <div className="flex items-center justify-between text-xs text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 px-3 py-1.5 rounded-lg">
              <span className="truncate">Kontekst alata: {activeContextLabel}</span>
              <button
                type="button"
                onClick={() => setActiveContextLabel(undefined)}
                className="ml-2 text-xs underline shrink-0"
              >
                Ukloni
              </button>
            </div>
          )}

          {attachedFiles.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {attachedFiles.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 max-w-[240px]"
                >
                  {att.kind === 'image' ? (
                    <img
                      src={att.dataUrl}
                      alt={att.name}
                      className="w-8 h-8 rounded object-cover shrink-0"
                    />
                  ) : att.kind === 'pdf' ? (
                    <FileText className="w-5 h-5 text-blue-600 shrink-0" />
                  ) : (
                    <Film className="w-5 h-5 text-blue-600 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs text-slate-900 dark:text-white truncate">
                      {att.name}
                    </div>
                    <div className="text-[10px] text-slate-600 dark:text-slate-400 font-mono">
                      {formatFileSize(att.sizeBytes)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setAttachedFiles((prev) => prev.filter((x) => x.id !== att.id))
                    }
                    aria-label={`Ukloni ${att.name}`}
                    className="p-0.5 text-slate-500 hover:text-rose-600 shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <label htmlFor="chat-input" className="sr-only">
            Poruka za Siduris
          </label>
          <textarea
            id="chat-input"
            rows={4}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void sendMessage();
              }
            }}
            placeholder="Pitaj Siduris bilo što — zadatke, elektroničke sheme, proračune, fiziku, kod ili glazbu... Možeš priložiti sliku, PDF ili video."
            className="w-full min-h-[116px] sm:min-h-[132px] resize-y bg-transparent px-1.5 py-1 text-sm font-medium text-slate-950 dark:text-white placeholder:text-slate-600 dark:placeholder:text-slate-300 focus:outline-none leading-relaxed"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-700/70">
            <div className="flex flex-wrap items-center gap-1">
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  void processSelectedFiles(e.target.files, 'image');
                  e.target.value = '';
                }}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                className="px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-white hover:bg-blue-50 dark:hover:bg-slate-800 rounded-lg flex items-center gap-1.5 transition-colors"
                title="Priloži sliku sklopa ili sheme"
              >
                <ImagePlus className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Slika</span>
              </button>

              <input
                ref={pdfInputRef}
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => {
                  void processSelectedFiles(e.target.files, 'pdf');
                  e.target.value = '';
                }}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => pdfInputRef.current?.click()}
                className="px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-white hover:bg-blue-50 dark:hover:bg-slate-800 rounded-lg flex items-center gap-1.5 transition-colors"
                title="Priloži PDF dokument ili datasheet"
              >
                <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>PDF</span>
              </button>

              <input
                ref={videoInputRef}
                type="file"
                accept="video/*"
                onChange={(e) => {
                  void processSelectedFiles(e.target.files, 'video_file');
                  e.target.value = '';
                }}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => videoInputRef.current?.click()}
                className="px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-white hover:bg-blue-50 dark:hover:bg-slate-800 rounded-lg flex items-center gap-1.5 transition-colors"
                title="Priloži video zapis sklopa ili instrumenta"
              >
                <Film className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Video</span>
              </button>

              <button
                type="button"
                onClick={() => setShowKeySetup((prev) => !prev)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1 transition-colors ${
                  apiKey
                    ? 'text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-slate-800'
                    : 'text-amber-700 dark:text-amber-400 bg-amber-50/80 dark:bg-amber-950/40'
                }`}
                title="Postavi ili promijeni Gemini API ključ"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>API ključ</span>
              </button>

              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => void onClearConversation()}
                  aria-label="Očisti trenutni razgovor"
                  className="px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-rose-600 dark:text-slate-200 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg flex items-center gap-1 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Očisti</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="speed-select" className="sr-only">
                Način odgovora
              </label>
              <select
                id="speed-select"
                value={speed}
                onChange={(e) => setSpeed(e.target.value as ModelSpeed)}
                className="text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-300 dark:border-blue-500/40 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white"
              >
                {SPEED_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                disabled={isSending || (!input.trim() && attachedFiles.length === 0)}
                aria-label="Pošalji poruku"
                className="px-4 py-1.5 bg-blue-600 text-white text-xs sm:text-sm font-semibold rounded-lg hover:bg-blue-500 disabled:opacity-70 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSending ? 'Pišem...' : 'Pošalji'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
     </div>
