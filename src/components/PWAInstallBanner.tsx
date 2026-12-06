import React, { useState } from 'react';
import { Download, MoreVertical, Share, Smartphone, X } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { resolveAssetUrl } from '../utils/assetUrl';

const DISMISS_SESSION_KEY = 'siduris_pwa_banner_dismissed';

interface GuideModalProps {
  open: boolean;
  isIOS: boolean;
  onClose: () => void;
}

const InstallGuideModal: React.FC<GuideModalProps> = ({ open, isIOS, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Upute za instalaciju Siduris aplikacije"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-blue-500/40 bg-white dark:bg-slate-900 p-5 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={resolveAssetUrl('pwa-192x192.png')}
              alt="Siduris ikona"
              className="w-11 h-11 rounded-xl object-cover ring-2 ring-blue-600 shrink-0"
            />
            <div>
              <h3 className="text-base font-bold font-display text-slate-950 dark:text-white">
                Instaliraj Siduris na mobitel
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Radi kao samostalna aplikacija na početnom zaslonu.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zatvori upute za instalaciju"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isIOS ? (
          <ol className="space-y-2.5 text-xs text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-950/70 rounded-xl p-3.5 border border-slate-200 dark:border-slate-800">
            <li className="flex items-start gap-2">
              <span className="font-bold text-blue-600 dark:text-blue-400">1.</span>
              <span>
                Otvori stranicu u <strong>Safariju</strong> i dodirni gumb{' '}
                <strong className="inline-flex items-center gap-1">
                  <Share className="w-3.5 h-3.5 text-blue-600" /> Dijeli (Share)
                </strong>
                .
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-bold text-blue-600 dark:text-blue-400">2.</span>
              <span>
                Pomakni prema dolje i odaberi <strong>Dodaj na početni zaslon</strong>{' '}
                (Add to Home Screen).
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-bold text-blue-600 dark:text-blue-400">3.</span>
              <span>
                Dodirni <strong>Dodaj</strong> gore desno i Siduris će se pojaviti kao ikona na mobitelu.
              </span>
            </li>
          </ol>
        ) : (
          <ol className="space-y-2.5 text-xs text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-950/70 rounded-xl p-3.5 border border-slate-200 dark:border-slate-800">
            <li className="flex items-start gap-2">
              <span className="font-bold text-blue-600 dark:text-blue-400">1.</span>
              <span>
                Ako si otvorio link iz poruke (WhatsApp / Messenger), prvo u gornjem izborniku odaberi{' '}
                <strong>Otvori u pregledniku (Chrome)</strong>.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-bold text-blue-600 dark:text-blue-400">2.</span>
              <span>
                U Chromeu dodirni izbornik{' '}
                <strong className="inline-flex items-center gap-0.5">
                  <MoreVertical className="w-3.5 h-3.5 text-blue-600" /> (tri točkice)
                </strong>{' '}
                gore desno.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-bold text-blue-600 dark:text-blue-400">3.</span>
              <span>
                Odaberi <strong>Instaliraj aplikaciju</strong> ili{' '}
                <strong>Dodaj na početni zaslon</strong>.
              </span>
            </li>
          </ol>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-500 transition-colors"
        >
          Razumijem
        </button>
      </div>
    </div>
  );
};

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) return;
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        aria-label="Instaliraj Siduris aplikaciju"
        className="px-2.5 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-500 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm transition-colors"
      >
        <Download className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Instaliraj</span>
      </button>

      <InstallGuideModal
        open={showGuide}
        isIOS={isIOS}
        onClose={() => setShowGuide(false)}
      />
    </>
  );
};

export const PWAInstallBanner: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled || dismissed) {
    return (
      <InstallGuideModal
        open={showGuide}
        isIOS={isIOS}
        onClose={() => setShowGuide(false)}
      />
    );
  }

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_SESSION_KEY, '1');
    } catch {
      // ignore
    }
  };

  const handleInstallNow = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <div
        role="region"
        aria-label="Instalacija Siduris aplikacije"
        data-testid="pwa-install-banner"
        className="mx-3 sm:mx-6 mt-2.5 rounded-xl border border-blue-500/45 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-3.5 py-2.5 shadow-md flex flex-wrap items-center justify-between gap-2.5"
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <img
            src={resolveAssetUrl('pwa-192x192.png')}
            alt="Siduris"
            className="w-9 h-9 rounded-lg object-cover ring-2 ring-blue-600 shrink-0"
          />
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-bold text-slate-950 dark:text-white flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>Instaliraj Siduris na mobitel</span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
              {isInstallable
                ? 'Brza instalacija jednim dodirom.'
                : 'Dodaj na početni zaslon kao aplikaciju.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 ml-auto">
          <button
            type="button"
            onClick={() => void handleInstallNow()}
            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Instaliraj sada</span>
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Sakrij ponudu instalacije"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <InstallGuideModal
        open={showGuide}
        isIOS={isIOS}
        onClose={() => setShowGuide(false)}
      />
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white shadow-lg"
    >
      <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
      <span>Offline način — lokalni podaci i alati su aktivni.</span>
    </div>
  );
};
