import { useEffect, useState } from 'react';
import { Smartphone, Share, PlusSquare, Download, X } from 'lucide-react';

let cachedDeferredPrompt = null;

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    cachedDeferredPrompt = e;
    window.dispatchEvent(new Event('fa-ffa-install-ready'));
  });
}

function isStandaloneMode() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    window.navigator?.standalone === true
  );
}

function isIosDevice() {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export default function InstallAppButton({ variant = 'header', className = '' }) {
  const [installed, setInstalled] = useState(isStandaloneMode);
  const [deferredPrompt, setDeferredPrompt] = useState(cachedDeferredPrompt);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    const onReady = () => setDeferredPrompt(cachedDeferredPrompt);
    const onInstalled = () => {
      cachedDeferredPrompt = null;
      setDeferredPrompt(null);
      setInstalled(true);
      setShowGuide(false);
    };
    window.addEventListener('fa-ffa-install-ready', onReady);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('fa-ffa-install-ready', onReady);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (installed) return null;

  const handleClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        cachedDeferredPrompt = null;
        setDeferredPrompt(null);
        setInstalled(true);
      }
      return;
    }
    setShowGuide(true);
  };

  const ios = isIosDevice();

  const btnClass =
    variant === 'sidebar'
      ? `w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-ffa-gold text-slate-950 hover:brightness-105 transition-all cursor-pointer ${className}`
      : `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-ffa-blue dark:text-ffa-gold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer ${className}`;

  return (
    <>
      <button type="button" onClick={handleClick} className={btnClass}>
        {deferredPrompt ? (
          <Download className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>{deferredPrompt ? 'Install FA FFA App' : 'Get Phone App'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="max-w-md w-full bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-ffa-blue text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-5 h-5 text-ffa-gold" />
                <div>
                  <h3 className="font-bold text-base leading-tight">Add FA FFA to Your Phone</h3>
                  <p className="text-[11px] text-blue-100">
                    Launches full-screen like an app · Takes 10 seconds
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm">
              <div
                className={`p-3.5 rounded-xl border space-y-2 ${
                  ios
                    ? 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800'
                    : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800'
                }`}
              >
                <p className="font-bold text-xs uppercase tracking-wider text-ffa-blue dark:text-ffa-gold">
                  iPhone &amp; iPad (Safari)
                </p>
                <ol className="text-xs space-y-1.5 text-slate-700 dark:text-slate-300 list-decimal pl-4">
                  <li>
                    Open <strong>fa-ffa.web.app</strong> in <strong>Safari</strong>.
                  </li>
                  <li className="flex items-center gap-1 flex-wrap">
                    Tap the <strong>Share</strong> button{' '}
                    <Share className="w-3.5 h-3.5 inline text-ffa-blue dark:text-ffa-gold" /> at the
                    bottom of the screen.
                  </li>
                  <li className="flex items-center gap-1 flex-wrap">
                    Scroll down and tap <strong>Add to Home Screen</strong>{' '}
                    <PlusSquare className="w-3.5 h-3.5 inline text-ffa-blue dark:text-ffa-gold" />{' '}
                    → <strong>Add</strong>.
                  </li>
                </ol>
              </div>

              <div
                className={`p-3.5 rounded-xl border space-y-2 ${
                  !ios
                    ? 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800'
                    : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800'
                }`}
              >
                <p className="font-bold text-xs uppercase tracking-wider text-ffa-blue dark:text-ffa-gold">
                  Android (Chrome)
                </p>
                <ol className="text-xs space-y-1.5 text-slate-700 dark:text-slate-300 list-decimal pl-4">
                  <li>
                    Open <strong>fa-ffa.web.app</strong> in <strong>Chrome</strong>.
                  </li>
                  <li>
                    Tap the <strong>⋮</strong> menu in the top-right corner.
                  </li>
                  <li>
                    Tap <strong>Install app</strong> (or <strong>Add to Home screen</strong>) →{' '}
                    <strong>Install</strong>.
                  </li>
                </ol>
              </div>

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full py-2 rounded-lg bg-ffa-blue text-white text-xs font-semibold hover:brightness-110 cursor-pointer"
              >
                Got it!
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
