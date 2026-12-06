import type {
  CalcBlockSpec,
  ChatMediaItem,
  SchematicSpec,
} from '../types/assistant';

const VALID_SCHEMATIC_KINDS = new Set<SchematicSpec['kind']>([
  'rc',
  'rlc',
  'timer555',
  'opamp',
  'divider',
  'crossover',
  'ac_power',
  'thermal',
  'em_wave',
  'adc_dac',
  'pwm_timer',
]);

export function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function extractYouTubeVideoId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    let candidate: string | null = null;

    if (host === 'youtu.be') {
      candidate = parsed.pathname.split('/').filter(Boolean)[0] ?? null;
    } else if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      if (parsed.pathname === '/watch') {
        candidate = parsed.searchParams.get('v');
      } else if (
        parsed.pathname.startsWith('/shorts/') ||
        parsed.pathname.startsWith('/embed/') ||
        parsed.pathname.startsWith('/live/')
      ) {
        candidate = parsed.pathname.split('/').filter(Boolean)[1] ?? null;
      }
    }

    if (candidate && /^[A-Za-z0-9_-]{11}$/.test(candidate)) {
      return candidate;
    }
    return null;
  } catch {
    return null;
  }
}

export function getDomainLabel(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return 'link';
  }
}

export interface ExtractedWebResource {
  url: string;
  title: string;
  type: 'video' | 'link';
  videoId?: string;
  domain: string;
}

export function extractLinksFromText(text: string): ExtractedWebResource[] {
  const found = new Map<string, ExtractedWebResource>();

  const register = (rawUrl: string, titleHint?: string) => {
    const cleaned = rawUrl.replace(/[.,);:\]}>]+$/, '').trim();
    if (!isSafeHttpUrl(cleaned)) return;
    if (found.has(cleaned)) return;

    const videoId = extractYouTubeVideoId(cleaned);
    const domain = getDomainLabel(cleaned);
    const cleanTitle = (titleHint || '').trim();

    found.set(cleaned, {
      url: cleaned,
      title:
        cleanTitle && cleanTitle !== cleaned
          ? cleanTitle
          : videoId
            ? `Video na ${domain}`
            : domain,
      type: videoId ? 'video' : 'link',
      videoId: videoId ?? undefined,
      domain,
    });
  };

  const mdLinkRe = /\[([^\]\n]{1,140})\]\((https?:\/\/[^\s)]+)\)/g;
  for (const match of text.matchAll(mdLinkRe)) {
    register(match[2], match[1]);
  }

  const bareUrlRe = /https?:\/\/[^\s<>()"'\]]+/g;
  for (const match of text.matchAll(bareUrlRe)) {
    register(match[0]);
  }

  return Array.from(found.values());
}

function toFinitePositive(val: unknown): number | undefined {
  if (typeof val !== 'number' || !Number.isFinite(val) || val <= 0) return undefined;
  return val;
}

function toFiniteNumber(val: unknown): number | undefined {
  if (typeof val !== 'number' || !Number.isFinite(val)) return undefined;
  return val;
}

export function sanitizeSchematicSpec(raw: unknown): SchematicSpec | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (
    typeof obj.kind !== 'string' ||
    !VALID_SCHEMATIC_KINDS.has(obj.kind as SchematicSpec['kind'])
  ) {
    return null;
  }

  const spec: SchematicSpec = {
    kind: obj.kind as SchematicSpec['kind'],
  };

  if (typeof obj.title === 'string' && obj.title.trim()) {
    spec.title = obj.title.trim().slice(0, 100);
  }
  if (obj.type === 'lowpass' || obj.type === 'highpass') {
    spec.type = obj.type;
  }
  if (obj.topology === 'inverting' || obj.topology === 'noninverting') {
    spec.topology = obj.topology;
  }
  if (obj.order === 1 || obj.order === 2) {
    spec.order = obj.order;
  }
  if (obj.phases === 1 || obj.phases === 3) {
    spec.phases = obj.phases;
  }

  spec.resistanceOhms = toFinitePositive(obj.resistanceOhms);
  spec.capacitanceNf = toFinitePositive(obj.capacitanceNf);
  spec.inductanceMh = toFinitePositive(obj.inductanceMh);
  spec.r1Ohms = toFinitePositive(obj.r1Ohms);
  spec.r2Ohms = toFinitePositive(obj.r2Ohms);
  spec.capacitanceUf = toFinitePositive(obj.capacitanceUf);
  spec.rInOhms = toFinitePositive(obj.rInOhms);
  spec.rFeedbackOhms = toFiniteNumber(obj.rFeedbackOhms);
  spec.vInVolts = toFiniteNumber(obj.vInVolts);
  spec.vSupplyVolts = toFinitePositive(obj.vSupplyVolts);
  spec.loadOhms = toFinitePositive(obj.loadOhms);
  spec.impedanceOhms = toFinitePositive(obj.impedanceOhms);
  spec.crossoverHz = toFinitePositive(obj.crossoverHz);
  spec.voltageRms = toFinitePositive(obj.voltageRms);
  spec.currentRms = toFinitePositive(obj.currentRms);
  spec.powerFactor = toFinitePositive(obj.powerFactor);
  spec.cableLengthM = toFinitePositive(obj.cableLengthM);
  spec.cableAreaMm2 = toFinitePositive(obj.cableAreaMm2);
  spec.powerWatts = toFinitePositive(obj.powerWatts);
  spec.ambientTempC = toFiniteNumber(obj.ambientTempC);
  spec.maxJunctionTempC = toFiniteNumber(obj.maxJunctionTempC);
  spec.rJcCPerW = toFinitePositive(obj.rJcCPerW);
  spec.rCsCPerW = toFinitePositive(obj.rCsCPerW);
  spec.frequencyMhz = toFinitePositive(obj.frequencyMhz);
  spec.permittivityEr = toFinitePositive(obj.permittivityEr);
  spec.bits = toFinitePositive(obj.bits);
  spec.vRefVolts = toFinitePositive(obj.vRefVolts);
  spec.sampleRateHz = toFinitePositive(obj.sampleRateHz);
  spec.channels = toFinitePositive(obj.channels);
  spec.clockMhz = toFinitePositive(obj.clockMhz);
  spec.prescaler = toFinitePositive(obj.prescaler);
  spec.arrTop = toFinitePositive(obj.arrTop);

  return spec;
}

export function sanitizeCalcSpec(raw: unknown): CalcBlockSpec | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const result = typeof obj.result === 'string' ? obj.result.trim() : '';
  const title = typeof obj.title === 'string' ? obj.title.trim() : '';
  if (!result && !title) return null;

  const steps = Array.isArray(obj.steps)
    ? obj.steps
        .filter((s): s is string => typeof s === 'string' && Boolean(s.trim()))
        .map((s) => s.trim().slice(0, 260))
        .slice(0, 10)
    : undefined;

  return {
    title: (title || 'Izračun').slice(0, 120),
    formula:
      typeof obj.formula === 'string' && obj.formula.trim()
        ? obj.formula.trim().slice(0, 220)
        : undefined,
    steps,
    result: (result || title).slice(0, 240),
    recommendation:
      typeof obj.recommendation === 'string' && obj.recommendation.trim()
        ? obj.recommendation.trim().slice(0, 260)
        : undefined,
  };
}

export type ParsedMessageSegment =
  | { kind: 'markdown'; text: string }
  | { kind: 'schematic'; spec: SchematicSpec }
  | { kind: 'calc'; calc: CalcBlockSpec };

export interface ParsedSidurisMessage {
  segments: ParsedMessageSegment[];
  schematics: SchematicSpec[];
  calcs: CalcBlockSpec[];
  links: ExtractedWebResource[];
}

export function parseSidurisMessage(content: string): ParsedSidurisMessage {
  const segments: ParsedMessageSegment[] = [];
  const schematics: SchematicSpec[] = [];
  const calcs: CalcBlockSpec[] = [];
  const blockRe = /```(siduris-schematic|siduris-calc)\s*\n([\s\S]*?)```/g;

  let lastIdx = 0;
  for (const match of content.matchAll(blockRe)) {
    const start = match.index ?? 0;
    const before = content.slice(lastIdx, start).trim();
    if (before) {
      segments.push({ kind: 'markdown', text: before });
    }

    const blockType = match[1];
    const body = match[2].trim();

    if (blockType === 'siduris-schematic') {
      let parsedSpec: SchematicSpec | null = null;
      try {
        parsedSpec = sanitizeSchematicSpec(JSON.parse(body));
      } catch {
        parsedSpec = null;
      }
      if (parsedSpec) {
        schematics.push(parsedSpec);
        segments.push({ kind: 'schematic', spec: parsedSpec });
      } else {
        segments.push({ kind: 'markdown', text: match[0] });
      }
    } else if (blockType === 'siduris-calc') {
      let parsedCalc: CalcBlockSpec | null = null;
      try {
        parsedCalc = sanitizeCalcSpec(JSON.parse(body));
      } catch {
        parsedCalc = null;
      }
      if (parsedCalc) {
        calcs.push(parsedCalc);
        segments.push({ kind: 'calc', calc: parsedCalc });
      } else {
        segments.push({ kind: 'markdown', text: match[0] });
      }
    }

    lastIdx = start + match[0].length;
  }

  const tail = content.slice(lastIdx).trim();
  if (tail) {
    segments.push({ kind: 'markdown', text: tail });
  }

  const links = extractLinksFromText(content);
  return { segments, schematics, calcs, links };
}

export function schematicDefaultTitle(spec: SchematicSpec): string {
  if (spec.title) return spec.title;
  switch (spec.kind) {
    case 'rc':
      return spec.type === 'highpass' ? 'RC Visokopropusni filtar' : 'RC Niskopropusni filtar';
    case 'rlc':
      return 'RLC Rezonantni krug';
    case 'timer555':
      return 'NE555 Astabilni oscilator';
    case 'opamp':
      return spec.topology === 'inverting'
        ? 'Invertirajuće Op-Amp pojačalo'
        : 'Neinvertirajuće Op-Amp pojačalo';
    case 'divider':
      return 'Naponsko djelilo';
    case 'crossover':
      return 'Pasivna audio skretnica';
    case 'ac_power':
      return 'AC snaga i presjek vodiča';
    case 'thermal':
      return 'Termalni proračun hladnjaka';
    case 'em_wave':
      return 'EM valna duljina i skin-efekt';
    case 'adc_dac':
      return 'ADC/DAC kvantizacija i Nyquist';
    case 'pwm_timer':
      return 'MCU PWM Timer proračun';
  }
}

export function buildMediaFromReply(
  replyText: string,
  groundedLinks: Array<{ url: string; title?: string }>,
  conversationId: string,
  nowMs = Date.now()
): ChatMediaItem[] {
  const parsed = parseSidurisMessage(replyText);
  const items: ChatMediaItem[] = [];
  const seenUrls = new Set<string>();

  parsed.schematics.forEach((spec, idx) => {
    items.push({
      id: `sch-${nowMs}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'schematic',
      title: schematicDefaultTitle(spec),
      schematic: spec,
      createdAtMs: nowMs,
      conversationId,
    });
  });

  const addWebResource = (
    url: string,
    titleHint: string | undefined,
    idx: number
  ) => {
    const cleaned = url.replace(/[.,);:\]}>]+$/, '').trim();
    if (!isSafeHttpUrl(cleaned) || seenUrls.has(cleaned)) return;
    seenUrls.add(cleaned);
    const videoId = extractYouTubeVideoId(cleaned);
    const domain = getDomainLabel(cleaned);
    items.push({
      id: `res-${nowMs}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      type: videoId ? 'video' : 'link',
      title:
        titleHint && titleHint.trim() && titleHint.trim() !== cleaned
          ? titleHint.trim().slice(0, 120)
          : videoId
            ? `Video · ${domain}`
            : domain,
      url: cleaned,
      videoId: videoId ?? undefined,
      domain,
      createdAtMs: nowMs,
      conversationId,
    });
  };

  groundedLinks.forEach((lnk, idx) => addWebResource(lnk.url, lnk.title, idx));
  parsed.links.forEach((lnk, idx) =>
    addWebResource(lnk.url, lnk.title, groundedLinks.length + idx)
  );

  return items;
}

export function makeConversationTitle(prompt: string): string {
  const cleaned = prompt.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'Novi razgovor';
  return cleaned.length > 46 ? `${cleaned.slice(0, 45).trimEnd()}…` : cleaned;
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
