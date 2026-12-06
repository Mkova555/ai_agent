import React from 'react';
import { ExternalLink, FileDown, FileText, X } from 'lucide-react';
import type { ChatMediaItem } from '../types/assistant';
import { formatFileSize } from '../utils/sidurisParser';
import { SchematicCard } from './SchematicCard';

interface MediaModalProps {
  item: ChatMediaItem | null;
  onClose: () => void;
}

export const MediaModal: React.FC<MediaModalProps> = ({ item, onClose }) => {
  if (!item) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65"
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="min-w-0">
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
              {item.type === 'schematic'
                ? 'Shema i proračun'
                : item.type === 'video'
                  ? 'Kratki video / YouTube'
                  : item.type === 'video_file'
                    ? 'Priloženi video'
                    : item.type === 'pdf'
                      ? 'PDF dokument'
                      : item.type === 'image'
                        ? 'Slika'
                        : 'Poveznica'}
            </div>
            <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
              {item.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zatvori prikaz"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {item.type === 'schematic' && item.schematic && (
            <SchematicCard spec={item.schematic} compact={false} />
          )}

          {item.type === 'image' && item.imageDataUrl && (
            <img
              src={item.imageDataUrl}
              alt={item.title}
              referrerPolicy="no-referrer"
              className="w-full max-h-[65vh] object-contain rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950/5"
            />
          )}

          {item.type === 'pdf' && (
            <div className="space-y-3">
              {item.fileDataUrl ? (
                <>
                  <iframe
                    title={item.title}
                    src={item.fileDataUrl}
                    className="w-full h-[60vh] rounded-xl border border-slate-200 dark:border-slate-800"
                  />
                  <div className="flex justify-end">
                    <a
                      href={item.fileDataUrl}
                      download={item.title}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      Preuzmi PDF
                    </a>
                  </div>
                </>
              ) : (
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                  <FileText className="w-5 h-5 text-blue-600 shrink-0" />
                  <span>
                    {item.title} {item.sizeBytes ? `(${formatFileSize(item.sizeBytes)})` : ''}
                  </span>
                </div>
              )}
            </div>
          )}

          {item.type === 'video_file' && (
            <div className="space-y-3">
              {item.fileDataUrl ? (
                <video
                  src={item.fileDataUrl}
                  controls
                  className="w-full max-h-[65vh] rounded-xl border border-slate-200 dark:border-slate-800 bg-black"
                />
              ) : (
                <p className="text-xs text-slate-500">
                  Video zapis ({item.title}) bio je priložen u ovoj sesiji.
                </p>
              )}
            </div>
          )}

          {item.type === 'video' && item.videoId && (
            <div className="space-y-3">
              <div className="aspect-video w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-black">
                <iframe
                  title={item.title}
                  src={`https://www.youtube-nocookie.com/embed/${item.videoId}?rel=0`}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
              {item.url && (
                <div className="flex justify-end">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Otvori na YouTubeu <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>
          )}

          {item.type === 'link' && item.url && (
            <div className="space-y-3">
              <p className="text-xs font-mono text-slate-500 break-all">{item.url}</p>
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700"
              >
                Otvori poveznicu <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
