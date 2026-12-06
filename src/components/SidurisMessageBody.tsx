import React, { useRef, useState } from 'react';
import {
  Calculator,
  ExternalLink,
  FileDown,
  FileText,
  Film,
  Play,
} from 'lucide-react';
import type { CalcBlockSpec, ChatMediaItem } from '../types/assistant';
import { exportSolutionSheetAsPdf } from '../utils/pdfExport';
import {
  formatFileSize,
  isSafeHttpUrl,
  parseSidurisMessage,
} from '../utils/sidurisParser';
import { SchematicCard } from './SchematicCard';

interface SidurisMessageBodyProps {
  content: string;
  media?: ChatMediaItem[];
  isUser?: boolean;
  isStreaming?: boolean;
  solutionTitle?: string;
  onSelectMedia?: (item: ChatMediaItem) => void;
}

function cleanReadableMath(raw: string): string {
  const convertExpr = (expr: string) =>
    expr
      .replace(/\\text\{([^}]*)\}/g, '$1')
      .replace(/\\mathrm\{([^}]*)\}/g, '$1')
      .replace(/\\Omega/g, 'Ω')
      .replace(/\\omega/g, 'ω')
      .replace(/\\mu/g, 'µ')
      .replace(/\\pi/g, 'π')
      .replace(/\\theta/g, 'θ')
      .replace(/\\phi/g, 'φ')
      .replace(/\\lambda/g, 'λ')
      .replace(/\\Delta/g, 'Δ')
      .replace(/\\pm/g, '±')
      .replace(/\\cdot/g, '·')
      .replace(/\\times/g, '×')
      .replace(/\\approx/g, '≈')
      .replace(/\\le/g, '≤')
      .replace(/\\ge/g, '≥')
      .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '($1)/($2)')
      .replace(/\\sqrt\{([^}]*)\}/g, '√($1)')
      .replace(/[{}]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

  return raw
    .replace(/\$\$([^$]+)\$\$/g, (_, expr: string) => convertExpr(expr))
    .replace(/\$([^$\n]+)\$/g, (_, expr: string) => convertExpr(expr));
}

function renderInlineMarkdown(text: string, isUser: boolean): React.ReactNode[] {
  const normalized = cleanReadableMath(text);
  const tokens: React.ReactNode[] = [];
  const pattern =
    /(\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|`([^`\n]+)`|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*)/g;
  let lastIndex = 0;
  let keyCounter = 0;

  for (const match of normalized.matchAll(pattern)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      tokens.push(normalized.slice(lastIndex, start));
    }

    if (match[2] && match[3] && isSafeHttpUrl(match[3])) {
      tokens.push(
        <a
          key={`lnk-${keyCounter++}`}
          href={match[3]}
          target="_blank"
          rel="noopener noreferrer"
          className={
            isUser
              ? 'underline text-blue-100 hover:text-white'
              : 'underline text-blue-600 dark:text-blue-400 hover:text-blue-700'
          }
        >
          {match[2]}
        </a>
      );
    } else if (match[4]) {
      tokens.push(
        <code
          key={`code-${keyCounter++}`}
          className={
            isUser
              ? 'px-1 py-0.5 rounded bg-blue-700/70 font-mono text-[12px]'
              : 'px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 font-mono text-[12px] text-slate-900 dark:text-slate-100'
          }
        >
          {match[4]}
        </code>
      );
    } else if (match[5]) {
      tokens.push(
        <strong key={`b-${keyCounter++}`} className="font-semibold">
          {match[5]}
        </strong>
      );
    } else if (match[6]) {
      tokens.push(
        <em key={`i-${keyCounter++}`} className="italic">
          {match[6]}
        </em>
      );
    } else {
      tokens.push(match[0]);
    }

    lastIndex = start + match[0].length;
  }

  if (lastIndex < normalized.length) {
    tokens.push(normalized.slice(lastIndex));
  }
  return tokens;
}

function parseTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|') || !trimmed.includes('-')) return false;
  return /^\|?(\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?$/.test(trimmed);
}

const CalcPaperCard: React.FC<{ calc: CalcBlockSpec }> = ({ calc }) => (
  <div
    data-testid="calc-paper-card"
    className="rounded-xl border border-slate-200 dark:border-slate-700/80 border-l-4 border-l-blue-600 bg-slate-50/85 dark:bg-slate-950/75 p-4 space-y-2.5"
  >
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-blue-600 dark:text-blue-400 font-semibold">
        <Calculator className="w-3.5 h-3.5" />
        <span>Proračun</span>
      </div>
      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
        {calc.title}
      </div>
    </div>

    {calc.formula && (
      <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 px-3 py-2 font-mono text-xs text-slate-800 dark:text-slate-200">
        {cleanReadableMath(calc.formula)}
      </div>
    )}

    {calc.steps && calc.steps.length > 0 && (
      <ol className="space-y-1 text-xs text-slate-700 dark:text-slate-300 font-mono pl-4 list-decimal">
        {calc.steps.map((step, i) => (
          <li key={i} className="leading-relaxed">
            {cleanReadableMath(step)}
          </li>
        ))}
      </ol>
    )}

    <div className="flex flex-wrap items-baseline justify-between gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-800">
      <div className="text-sm font-semibold font-mono text-blue-700 dark:text-blue-300">
        Rezultat: {cleanReadableMath(calc.result)}
      </div>
      {calc.recommendation && (
        <div className="text-xs text-slate-600 dark:text-slate-400">
          {cleanReadableMath(calc.recommendation)}
        </div>
      )}
    </div>
  </div>
);

const MarkdownSection: React.FC<{ text: string; isUser: boolean }> = ({
  text,
  isUser,
}) => {
  const blocks: Array<{ type: 'text' | 'code'; content: string; lang?: string }> = [];
  const fenceRe = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let last = 0;

  for (const m of text.matchAll(fenceRe)) {
    const idx = m.index ?? 0;
    if (idx > last) {
      blocks.push({ type: 'text', content: text.slice(last, idx) });
    }
    blocks.push({ type: 'code', lang: m[1] || '', content: m[2] });
    last = idx + m[0].length;
  }
  if (last < text.length) {
    blocks.push({ type: 'text', content: text.slice(last) });
  }

  return (
    <div className="space-y-2.5">
      {blocks.map((blk, bIdx) => {
        if (blk.type === 'code') {
          return (
            <pre
              key={`pre-${bIdx}`}
              className="overflow-x-auto rounded-lg bg-slate-900 text-slate-100 p-3 text-xs font-mono leading-relaxed border border-slate-800"
            >
              <code>{blk.content.trim()}</code>
            </pre>
          );
        }

        const lines = blk.content.split('\n');
        const elements: React.ReactNode[] = [];
        let listBuffer: { ordered: boolean; items: string[] } | null = null;
        let i = 0;

        const flushList = (keySuffix: number) => {
          if (!listBuffer) return;
          const Tag = listBuffer.ordered ? 'ol' : 'ul';
          elements.push(
            <Tag
              key={`list-${bIdx}-${keySuffix}`}
              className={`${
                listBuffer.ordered ? 'list-decimal' : 'list-disc'
              } pl-5 space-y-1.5`}
            >
              {listBuffer.items.map((item, idx) => (
                <li key={idx} className="leading-relaxed">
                  {renderInlineMarkdown(item, isUser)}
                </li>
              ))}
            </Tag>
          );
          listBuffer = null;
        };

        while (i < lines.length) {
          const line = lines[i].trimEnd();
          const trimmed = line.trim();

          if (!trimmed) {
            flushList(i);
            i += 1;
            continue;
          }

          if (/^---+$/.test(trimmed)) {
            flushList(i);
            elements.push(
              <hr
                key={`hr-${bIdx}-${i}`}
                className="border-slate-200 dark:border-slate-800 my-1.5"
              />
            );
            i += 1;
            continue;
          }

          // Markdown table detection
          if (
            trimmed.includes('|') &&
            i + 1 < lines.length &&
            isTableSeparatorLine(lines[i + 1])
          ) {
            flushList(i);
            const headers = parseTableRow(trimmed);
            const rows: string[][] = [];
            i += 2;
            while (i < lines.length && lines[i].trim().includes('|')) {
              rows.push(parseTableRow(lines[i]));
              i += 1;
            }
            elements.push(
              <div
                key={`tbl-${bIdx}-${i}`}
                className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700"
              >
                <table className="w-full text-xs">
                  <thead className="bg-slate-100/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200">
                    <tr>
                      {headers.map((h, hIdx) => (
                        <th key={hIdx} className="px-3 py-2 text-left font-semibold">
                          {renderInlineMarkdown(h, isUser)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                    {rows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {headers.map((_, cIdx) => (
                          <td key={cIdx} className="px-3 py-1.5">
                            {renderInlineMarkdown(row[cIdx] || '', isUser)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
            continue;
          }

          const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
          if (headingMatch) {
            flushList(i);
            elements.push(
              <div
                key={`h-${bIdx}-${i}`}
                className={`font-semibold pt-1.5 ${
                  !isUser
                    ? 'text-sm sm:text-[15px] text-slate-950 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-1'
                    : 'text-sm sm:text-[15px]'
                }`}
              >
                {renderInlineMarkdown(headingMatch[2], isUser)}
              </div>
            );
            i += 1;
            continue;
          }

          const ulMatch = trimmed.match(/^[-*•]\s+(.+)$/);
          if (ulMatch) {
            if (!listBuffer || listBuffer.ordered) {
              flushList(i);
              listBuffer = { ordered: false, items: [] };
            }
            listBuffer.items.push(ulMatch[1]);
            i += 1;
            continue;
          }

          const olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
          if (olMatch) {
            if (!listBuffer || !listBuffer.ordered) {
              flushList(i);
              listBuffer = { ordered: true, items: [] };
            }
            listBuffer.items.push(olMatch[1]);
            i += 1;
            continue;
          }

          flushList(i);
          elements.push(
            <p key={`p-${bIdx}-${i}`} className="leading-relaxed">
              {renderInlineMarkdown(trimmed, isUser)}
            </p>
          );
          i += 1;
        }

        flushList(lines.length);
        return (
          <React.Fragment key={`blk-${bIdx}`}>{elements}</React.Fragment>
        );
      })}
    </div>
  );
};

export const SidurisMessageBody: React.FC<SidurisMessageBodyProps> = ({
  content,
  media = [],
  isUser = false,
  isStreaming = false,
  solutionTitle,
  onSelectMedia,
}) => {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);

  // While streaming, hide incomplete trailing ```siduris-calc or ```siduris-schematic JSON blocks
  let displayContent = content;
  let pendingBlockKind: 'calc' | 'schematic' | null = null;
  if (isStreaming) {
    const partialMatch = displayContent.match(
      /```(siduris-calc|siduris-schematic)[\s\S]*$/
    );
    if (partialMatch && !partialMatch[0].slice(3).includes('```')) {
      pendingBlockKind =
        partialMatch[1] === 'siduris-schematic' ? 'schematic' : 'calc';
      displayContent = displayContent.slice(0, partialMatch.index).trimEnd();
    }
  }

  const parsed = parseSidurisMessage(displayContent);
  const uploadedImages = media.filter((m) => m.type === 'image' && m.imageDataUrl);
  const uploadedPdfs = media.filter((m) => m.type === 'pdf');
  const uploadedVideos = media.filter((m) => m.type === 'video_file');
  const webAndVideo = media.filter(
    (m) => (m.type === 'video' || m.type === 'link') && m.url
  );

  const showSolutionExport =
    !isUser &&
    !isStreaming &&
    (content.length > 260 ||
      parsed.calcs.length > 0 ||
      parsed.schematics.length > 0);

  const handleExportSolutionPdf = async () => {
    if (exportingPdf) return;
    setExportingPdf(true);
    try {
      const headingMatch = content.match(/^#{1,3}\s+(.+)$/m);
      const title =
        solutionTitle ||
        parsed.schematics[0]?.title ||
        parsed.calcs[0]?.title ||
        headingMatch?.[1] ||
        'Siduris rješenje';
      await exportSolutionSheetAsPdf(title, content, sheetRef.current);
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div ref={sheetRef} className="space-y-3.5 text-sm leading-relaxed">
      {/* Uploaded Images */}
      {uploadedImages.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {uploadedImages.map((img) => (
            <button
              key={img.id}
              type="button"
              onClick={() => onSelectMedia?.(img)}
              className="overflow-hidden rounded-lg border border-white/25 dark:border-slate-700 hover:opacity-90 transition-opacity"
            >
              <img
                src={img.imageDataUrl}
                alt={img.title}
                className="h-28 w-auto max-w-[220px] object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {/* Uploaded PDFs & Local Videos */}
      {(uploadedPdfs.length > 0 || uploadedVideos.length > 0) && (
        <div className="flex flex-wrap gap-2">
          {uploadedPdfs.map((pdf) => (
            <button
              key={pdf.id}
              type="button"
              onClick={() => onSelectMedia?.(pdf)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs border transition-colors ${
                isUser
                  ? 'bg-blue-700/60 border-white/25 text-white hover:bg-blue-700'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-blue-500'
              }`}
            >
              <FileText className="w-4 h-4 shrink-0" />
              <div className="text-left min-w-0">
                <div className="font-medium truncate max-w-[180px]">{pdf.title}</div>
                <div className="text-[10px] opacity-80">
                  PDF {pdf.sizeBytes ? `· ${formatFileSize(pdf.sizeBytes)}` : ''}
                </div>
              </div>
            </button>
          ))}

          {uploadedVideos.map((vid) => (
            <button
              key={vid.id}
              type="button"
              onClick={() => onSelectMedia?.(vid)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs border transition-colors ${
                isUser
                  ? 'bg-blue-700/60 border-white/25 text-white hover:bg-blue-700'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-blue-500'
              }`}
            >
              <Film className="w-4 h-4 shrink-0" />
              <div className="text-left min-w-0">
                <div className="font-medium truncate max-w-[180px]">{vid.title}</div>
                <div className="text-[10px] opacity-80">
                  Video {vid.sizeBytes ? `· ${formatFileSize(vid.sizeBytes)}` : ''}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Structured Paper Segments: Text -> Calculation -> Schematic */}
      {parsed.segments.map((seg, idx) => {
        if (seg.kind === 'schematic') {
          return (
            <SchematicCard
              key={`sch-${idx}`}
              spec={seg.spec}
              compact={false}
              onExpand={
                onSelectMedia
                  ? () =>
                      onSelectMedia({
                        id: `inline-sch-${idx}`,
                        type: 'schematic',
                        title: seg.spec.title || 'Shema sklopa',
                        schematic: seg.spec,
                        createdAtMs: Date.now(),
                      })
                  : undefined
              }
            />
          );
        }
        if (seg.kind === 'calc') {
          return <CalcPaperCard key={`calc-${idx}`} calc={seg.calc} />;
        }
        return <MarkdownSection key={`md-${idx}`} text={seg.text} isUser={isUser} />;
      })}

      {pendingBlockKind && (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 px-4 py-3 text-xs text-slate-600 dark:text-slate-400 font-mono">
          {pendingBlockKind === 'schematic'
            ? 'Pripremam interaktivnu shemu i PDF nacrt...'
            : 'Pripremam karticu proračuna...'}
        </div>
      )}

      {/* Grounded Web Links & YouTube Video Cards */}
      {!isUser && webAndVideo.length > 0 && (
        <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-700/80 space-y-2">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Poveznice i video zapisi
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {webAndVideo.map((item) =>
              item.type === 'video' && item.videoId ? (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectMedia?.(item)}
                  className="flex items-center gap-2.5 p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950/60 hover:border-blue-500 text-left transition-colors"
                >
                  <div className="relative w-16 h-10 rounded overflow-hidden bg-slate-900 shrink-0">
                    <img
                      src={`https://i.ytimg.com/vi/${item.videoId}/mqdefault.jpg`}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                      <Play className="w-3.5 h-3.5 text-white fill-white" />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      Video · {item.domain}
                    </div>
                  </div>
                </button>
              ) : (
                <a
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950/60 hover:border-blue-500 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {item.domain}
                    </div>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </a>
              )
            )}
          </div>
        </div>
      )}

      {/* Whole Paper-Solution PDF Download */}
      {showSolutionExport && (
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
          <button
            type="button"
            disabled={exportingPdf}
            onClick={() => void handleExportSolutionPdf()}
            className="px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-lg flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>
              {exportingPdf ? 'Pripremam PDF...' : 'Preuzmi rješenje (PDF)'}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
