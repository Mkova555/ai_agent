import 'dotenv/config';
import express from 'express';
import path from 'path';
import { GoogleGenAI, ThinkingLevel, Type, type Part } from '@google/genai';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY nije konfiguriran na poslužitelju.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface IncomingHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

interface IncomingAttachment {
  mimeType: string;
  data: string;
  name?: string;
}

function isSupportedAttachmentMime(mime: string): boolean {
  return (
    mime.startsWith('image/') ||
    mime === 'application/pdf' ||
    mime.startsWith('video/')
  );
}

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isTransientCapacityError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('503') ||
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('overloaded') ||
    lower.includes('429') ||
    lower.includes('resource_exhausted')
  );
}

function formatFriendlyGeminiError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  if (
    raw.includes('API_KEY_INVALID') ||
    raw.includes('PERMISSION_DENIED') ||
    raw.includes('GEMINI_API_KEY')
  ) {
    return 'Provjeri GEMINI_API_KEY u postavkama tajni (Settings > Secrets).';
  }
  if (
    raw.includes('503') ||
    raw.includes('UNAVAILABLE') ||
    raw.toLowerCase().includes('high demand')
  ) {
    return 'Model je trenutno pod velikim opterećenjem. Pokušaj ponovno za nekoliko sekundi.';
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return 'Dosegnuto je ograničenje upita (quota). Pokušaj ponovno za trenutak.';
  }
  return 'Trenutno nije moguće dohvatiti odgovor modela. Pokušaj ponovno za trenutak.';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '28mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hasKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/chat', async (req, res) => {
    const body = req.body as {
      message?: string;
      history?: IncomingHistoryItem[];
      systemInstruction?: string;
      speed?: 'fast' | 'balanced' | 'deep';
      imageData?: IncomingAttachment;
      attachments?: IncomingAttachment[];
    };

    const userMessage = typeof body.message === 'string' ? body.message.trim() : '';
    const incomingAttachments: IncomingAttachment[] = [];
    if (Array.isArray(body.attachments)) {
      for (const att of body.attachments.slice(0, 4)) {
        if (
          att &&
          typeof att.mimeType === 'string' &&
          isSupportedAttachmentMime(att.mimeType) &&
          typeof att.data === 'string' &&
          att.data.length > 0
        ) {
          incomingAttachments.push(att);
        }
      }
    } else if (
      body.imageData &&
      typeof body.imageData.mimeType === 'string' &&
      isSupportedAttachmentMime(body.imageData.mimeType) &&
      typeof body.imageData.data === 'string' &&
      body.imageData.data.length > 0
    ) {
      incomingAttachments.push(body.imageData);
    }

    if (!userMessage && incomingAttachments.length === 0) {
      res.status(400).json({ error: 'Poruka ili prilog ne smiju biti prazni.' });
      return;
    }

    const speed = body.speed ?? 'balanced';
    const primaryModel =
      speed === 'fast' ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen';

    const primaryThinking =
      speed === 'deep'
        ? ThinkingLevel.XHIGH
        : speed === 'balanced'
          ? ThinkingLevel.HIGH
          : ThinkingLevel.MINIMAL;

    const historyItems = Array.isArray(body.history) ? body.history.slice(-18) : [];
    const userParts: Part[] = [];
    for (const att of incomingAttachments) {
      userParts.push({
        inlineData: {
          mimeType: att.mimeType,
          data: att.data,
        },
      });
    }
    userParts.push({
      text: userMessage || 'Analiziraj priloženu datoteku (sliku, PDF ili video) i objasni ključne detalje.',
    });

    const contents = [
      ...historyItems.map((item) => ({
        role: item.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(item.content || '') }],
      })),
      {
        role: 'user',
        parts: userParts,
      },
    ];

    const systemInstruction =
      typeof body.systemInstruction === 'string' && body.systemInstruction.trim()
        ? body.systemInstruction
        : 'Ti si Siduris — pametan, pouzdan i izravan osobni asistent i prijatelj za svakodnevne zadatke, elektroniku, elektrotehniku, fiziku, računarstvo i povijest glazbe.';

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const attempts: Array<{
      model: string;
      thinkingLevel: ThinkingLevel;
      useSearch: boolean;
    }> = [
      { model: primaryModel, thinkingLevel: primaryThinking, useSearch: true },
      { model: primaryModel, thinkingLevel: primaryThinking, useSearch: false },
    ];

    if (primaryModel !== 'gemini-3.1-flash-lite') {
      attempts.push(
        {
          model: 'gemini-3.1-flash-lite',
          thinkingLevel: ThinkingLevel.MINIMAL,
          useSearch: true,
        },
        {
          model: 'gemini-3.1-flash-lite',
          thinkingLevel: ThinkingLevel.MINIMAL,
          useSearch: false,
        }
      );
    }

    try {
      const ai = getAiClient();
      const groundingMap = new Map<string, { url: string; title: string }>();
      let completed = false;
      let lastError: unknown = null;

      for (const attempt of attempts) {
        let emittedAnyText = false;
        try {
          const stream = await ai.models.generateContentStream({
            model: attempt.model,
            contents,
            config: {
              systemInstruction,
              thinkingConfig: { thinkingLevel: attempt.thinkingLevel },
              ...(attempt.useSearch ? { tools: [{ googleSearch: {} }] } : {}),
            },
          });

          let sentMeta = false;
          for await (const chunk of stream) {
            if (!sentMeta) {
              res.write(`data: ${JSON.stringify({ type: 'meta', model: attempt.model })}\n\n`);
              sentMeta = true;
            }
            const text = chunk.text ?? '';
            if (text) {
              emittedAnyText = true;
              res.write(`data: ${JSON.stringify({ type: 'chunk', text })}\n\n`);
            }

            const chunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
            if (Array.isArray(chunks)) {
              for (const gChunk of chunks) {
                const uri = gChunk?.web?.uri;
                if (typeof uri === 'string' && isSafeHttpUrl(uri) && !groundingMap.has(uri)) {
                  const title =
                    typeof gChunk?.web?.title === 'string' && gChunk.web.title.trim()
                      ? gChunk.web.title.trim()
                      : new URL(uri).hostname.replace(/^www\./, '');
                  groundingMap.set(uri, { url: uri, title });
                }
              }
            }
          }

          if (groundingMap.size > 0) {
            res.write(
              `data: ${JSON.stringify({
                type: 'grounding',
                links: Array.from(groundingMap.values()).slice(0, 8),
              })}\n\n`
            );
          }

          res.write(`data: ${JSON.stringify({ type: 'done', model: attempt.model })}\n\n`);
          res.end();
          completed = true;
          break;
        } catch (err) {
          lastError = err;
          if (emittedAnyText) {
            // Stream already started outputting text; cannot silently restart
            throw err;
          }
          const msg = err instanceof Error ? err.message : String(err ?? '');
          // If it's an auth/key error, don't retry pointless fallbacks
          if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
            throw err;
          }
          // Otherwise continue to next fallback (no-search or flash-lite)
          if (!attempt.useSearch && !isTransientCapacityError(msg)) {
            continue;
          }
        }
      }

      if (!completed) {
        throw lastError ?? new Error('Nije dobiven odgovor od modela.');
      }
    } catch (error: unknown) {
      res.write(
        `data: ${JSON.stringify({
          type: 'error',
          error: formatFriendlyGeminiError(error),
        })}\n\n`
      );
      res.end();
    }
  });

  app.post('/api/extract-preferences', async (req, res) => {
    const body = req.body as { text?: string };
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (!text) {
      res.status(400).json({ error: 'Tekst za analizu je prazan.' });
      return;
    }

    try {
      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: `Analiziraj sljedeći tekst korisnika i izdvoji konkretne dugoročne interese, opremu ili preferencije (za profil) te konkretne zadatke ako postoje. Vrati samo ono što je eksplicitno spomenuto, na hrvatskom jeziku.\n\nTekst:\n${text}`,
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

      const parsed = JSON.parse((response.text ?? '{"interests":[],"tasks":[]}').trim());
      res.json(parsed);
    } catch (error: unknown) {
      res.status(500).json({ error: formatFriendlyGeminiError(error) });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Siduris server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
