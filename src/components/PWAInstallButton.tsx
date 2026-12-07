import React, { useState } from 'react';
import { Check, Copy, Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'footer' | 'banner';
  onDismissBanner?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'footer',
  onDismissBanner,
}) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, isInIframe, install } =
    usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleActionClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        return;
      }
      return;
    }
    setShowGuideModal(true);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const modalContent = showGuideModal && (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-md bg-[#111B27] border border-slate-700 rounded-xl p-5 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="Icona Goal Line"
              className="w-11 h-11 rounded-xl border border-slate-700 shrink-0"
            />
            <div>
              <h2
                id="pwa-install-title"
                className="font-display text-2xl font-bold text-white leading-tight"
              >
                Installa Goal Line
              </h2>
              <p className="text-xs text-slate-400">
                App da installare su iPhone, iPad e Android
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowGuideModal(false)}
            aria-label="Chiudi finestra installazione"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isInIframe && (
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200 leading-relaxed">
            Stai visualizzando l’anteprima incorporata. Per installare l’app sulla schermata Home, apri l’indirizzo direttamente in <strong>Safari</strong> (iOS) o <strong>Chrome</strong> (Android).
          </div>
        )}

        <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
          <div
            className={`rounded-lg border p-3.5 ${
              isIOS
                ? 'border-sky-400/60 bg-sky-500/10'
                : 'border-slate-800 bg-[#0D1520]'
            }`}
          >
            <div className="font-semibold text-white mb-1.5 flex items-center gap-1.5">
              <Share className="w-3.5 h-3.5 text-sky-400" />
              iOS (iPhone e iPad con Safari)
            </div>
            <ol className="list-decimal list-inside space-y-1 text-slate-300">
              <li>
                Tocca <strong>Condividi</strong> nella barra di Safari.
              </li>
              <li>
                Scorri e seleziona <strong>Aggiungi alla schermata Home</strong>.
              </li>
              <li>
                Conferma toccando <strong>Aggiungi</strong> in alto a destra.
              </li>
            </ol>
          </div>

          <div
            className={`rounded-lg border p-3.5 ${
              isAndroid
                ? 'border-amber-400/60 bg-amber-500/10'
                : 'border-slate-800 bg-[#0D1520]'
            }`}
          >
            <div className="font-semibold text-white mb-1.5 flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-amber-400" />
              Android (Google Chrome)
            </div>
            <ol className="list-decimal list-inside space-y-1 text-slate-300">
              <li>
                Tocca il menu <strong>⋮</strong> in alto a destra in Chrome.
              </li>
              <li>
                Seleziona <strong>Installa app</strong> oppure{' '}
                <strong>Aggiungi a schermata Home</strong>.
              </li>
              <li>
                Conferma <strong>Installa</strong> per avviarla a schermo intero.
              </li>
            </ol>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={handleCopyUrl}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-[#0D1520] hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
          >
            {copiedUrl ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                Link copiato
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copia link app
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowGuideModal(false)}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-semibold text-slate-950 transition-colors cursor-pointer"
          >
            Ho capito
          </button>
        </div>
      </div>
    </div>
  );

  if (variant === 'banner') {
    if (!isInstallable && !isIOS && !isAndroid) {
      return null;
    }

    return (
      <>
        <div className="bg-[#111B27] border border-sky-500/35 rounded-xl px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="Goal Line"
              className="w-8 h-8 rounded-lg border border-slate-700 shrink-0"
            />
            <div className="text-xs min-w-0">
              <div className="font-semibold text-white truncate">
                Installa Goal Line sul tuo dispositivo
              </div>
              <div className="text-slate-400 truncate">
                {isInstallable
                  ? 'Accesso rapido da schermata Home e supporto offline'
                  : isIOS
                    ? 'Aggiungi alla schermata Home da Safari su iPhone o iPad'
                    : 'Installabile su Android con avvio a schermo intero'}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleActionClick}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Installa
            </button>
            {onDismissBanner && (
              <button
                type="button"
                onClick={onDismissBanner}
                aria-label="Nascondi avviso installazione"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
        {modalContent}
      </>
    );
  }

  if (variant === 'header') {
    return (
      <>
        <button
          type="button"
          onClick={handleActionClick}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sky-500/50 bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 font-semibold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Installa
        </button>
        {modalContent}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleActionClick}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-[#111B27] hover:bg-slate-800 text-slate-200 font-medium text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5 text-amber-400" />
        Installa App (iOS / Android)
      </button>
      {modalContent}
    </>
  );
};
