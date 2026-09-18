import React, { useState } from 'react';
import { Download, Smartphone, CheckCircle } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import PWAInstallModal from './PWAInstallModal';

interface PWAInstallButtonProps {
  variant?: 'header' | 'sidebar' | 'banner';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ 
  variant = 'header', 
  className = '' 
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [modalOpen, setModalOpen] = useState(false);

  const handleClick = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (!outcome) {
        setModalOpen(true);
      }
    } else {
      setModalOpen(true);
    }
  };

  if (variant === 'header') {
    return (
      <>
        <button
          onClick={handleClick}
          title="Download & Install App (Android / Google Play / iOS / Desktop)"
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition shadow-xs border cursor-pointer ${
            isInstalled
              ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
              : 'bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white border-sky-400/30'
          } ${className}`}
        >
          {isInstalled ? (
            <>
              <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />
              <span className="hidden sm:inline">PWA Installed</span>
            </>
          ) : (
            <>
              <Download className="h-3.5 w-3.5 animate-pulse text-white" />
              <span className="font-semibold">Install App</span>
            </>
          )}
        </button>

        <PWAInstallModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
      </>
    );
  }

  if (variant === 'sidebar') {
    return (
      <>
        <button
          onClick={handleClick}
          className={`w-full flex items-center justify-between p-2.5 rounded-xl text-xs font-semibold transition border cursor-pointer ${
            isInstalled
              ? 'bg-slate-800/60 hover:bg-slate-800 text-slate-300 border-slate-700'
              : 'bg-sky-950/40 hover:bg-sky-900/50 text-sky-200 border-sky-800/60'
          } ${className}`}
        >
          <div className="flex items-center gap-2.5">
            <div className={`p-1.5 rounded-lg ${isInstalled ? 'bg-emerald-500/20 text-emerald-400' : 'bg-sky-500/20 text-sky-400'}`}>
              {isInstalled ? <CheckCircle className="h-4 w-4" /> : <Smartphone className="h-4 w-4" />}
            </div>
            <div className="text-left">
              <div className="font-bold text-[12px]">{isInstalled ? 'App Installed' : 'Get Mobile & Desktop App'}</div>
              <div className="text-[10px] text-slate-400">Play Store & PWA Download</div>
            </div>
          </div>
          <Download className="h-3.5 w-3.5 text-slate-400" />
        </button>

        <PWAInstallModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
      </>
    );
  }

  // Variant: Banner
  return (
    <>
      <div className={`p-3 bg-gradient-to-r from-sky-900/90 to-indigo-950/90 border border-sky-700/50 rounded-xl text-white flex items-center justify-between gap-3 shadow-md ${className}`}>
        <div className="flex items-center gap-3">
          <div className="p-2 bg-sky-500/20 rounded-lg border border-sky-400/30">
            <Smartphone className="h-5 w-5 text-sky-300" />
          </div>
          <div>
            <div className="font-bold text-xs">Download Purveyols App</div>
            <div className="text-[11px] text-sky-200/80">Install on your Android device, iPhone, or Desktop PC</div>
          </div>
        </div>
        <button
          onClick={handleClick}
          className="px-3.5 py-1.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs rounded-lg transition shadow-xs cursor-pointer"
        >
          Install
        </button>
      </div>

      <PWAInstallModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  );
};
