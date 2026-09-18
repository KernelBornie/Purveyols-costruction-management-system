import React, { useState } from 'react';
import { 
  Download, 
  Smartphone, 
  Laptop, 
  Apple, 
  Play, 
  CheckCircle2, 
  ExternalLink, 
  X, 
  ShieldCheck, 
  Share, 
  PlusSquare, 
  Package,
  Layers,
  Sparkles
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function PWAInstallModal({ isOpen, onClose }: PWAInstallModalProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [activePlatform, setActivePlatform] = useState<'android' | 'ios' | 'desktop' | 'playstore'>('android');
  const [installing, setInstalling] = useState(false);
  const [installSuccess, setInstallSuccess] = useState(false);

  if (!isOpen) return null;

  const handleInstallClick = async () => {
    setInstalling(true);
    try {
      const success = await install();
      if (success) {
        setInstallSuccess(true);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setInstalling(false);
    }
  };

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const pwaBuilderUrl = `https://www.pwabuilder.com?url=${encodeURIComponent(currentOrigin)}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden my-8">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-sky-600 via-sky-700 to-indigo-800 p-6 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 text-white/80 hover:text-white p-1 rounded-full hover:bg-white/10 transition cursor-pointer"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/10 backdrop-blur-md rounded-xl border border-white/20">
              <Download className="h-6 w-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold tracking-tight">Download PURVEYOLS CMS</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-400/20 text-emerald-300 border border-emerald-400/30">
                  PWA Ready
                </span>
              </div>
              <p className="text-xs text-sky-100/90 mt-0.5">
                Install as a native application across Android, iOS, Windows, Mac & Google Play
              </p>
            </div>
          </div>
        </div>

        {/* Quick Install Action Bar */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img 
              src="/icons/icon-192x192.png" 
              alt="Purveyols Icon" 
              className="w-12 h-12 rounded-xl shadow-xs border border-slate-200 dark:border-slate-700 object-cover"
              onError={(e: any) => { e.target.src = '/app-icon.jpeg'; }}
            />
            <div>
              <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100">Purveyols Construction CMS</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">Version 2.4.0 • Standalone Offline Capable</p>
            </div>
          </div>

          {isInstalled || installSuccess ? (
            <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 rounded-xl text-xs font-bold border border-emerald-200 dark:border-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              <span>Installed on this Device</span>
            </div>
          ) : isInstallable ? (
            <button
              onClick={handleInstallClick}
              disabled={installing}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-sky-600 hover:bg-sky-500 active:bg-sky-700 text-white text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer"
            >
              <Download className="h-4 w-4" />
              {installing ? 'Installing...' : '1-Click Direct Install'}
            </button>
          ) : (
            <div className="text-xs font-semibold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/50 px-3 py-1.5 rounded-lg border border-sky-200 dark:border-sky-800">
              Universal Browser Install Ready
            </div>
          )}
        </div>

        {/* Platform Selection Tabs */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 px-5 pt-3 gap-2 overflow-x-auto bg-white dark:bg-slate-900">
          <button
            onClick={() => setActivePlatform('android')}
            className={`pb-3 px-3 text-xs font-bold flex items-center gap-1.5 border-b-2 transition whitespace-nowrap cursor-pointer ${
              activePlatform === 'android'
                ? 'border-sky-500 text-sky-600 dark:text-sky-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            Android (Browser)
          </button>
          <button
            onClick={() => setActivePlatform('playstore')}
            className={`pb-3 px-3 text-xs font-bold flex items-center gap-1.5 border-b-2 transition whitespace-nowrap cursor-pointer ${
              activePlatform === 'playstore'
                ? 'border-sky-500 text-sky-600 dark:text-sky-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Play className="h-3.5 w-3.5 text-emerald-500" />
            Google Play Store (TWA)
          </button>
          <button
            onClick={() => setActivePlatform('ios')}
            className={`pb-3 px-3 text-xs font-bold flex items-center gap-1.5 border-b-2 transition whitespace-nowrap cursor-pointer ${
              activePlatform === 'ios'
                ? 'border-sky-500 text-sky-600 dark:text-sky-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Apple className="h-3.5 w-3.5" />
            iPhone / iPad (iOS)
          </button>
          <button
            onClick={() => setActivePlatform('desktop')}
            className={`pb-3 px-3 text-xs font-bold flex items-center gap-1.5 border-b-2 transition whitespace-nowrap cursor-pointer ${
              activePlatform === 'desktop'
                ? 'border-sky-500 text-sky-600 dark:text-sky-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Laptop className="h-3.5 w-3.5" />
            Windows / Mac Desktop
          </button>
        </div>

        {/* Tab Contents */}
        <div className="p-6 space-y-4">
          {activePlatform === 'android' && (
            <div className="space-y-4 text-xs">
              <div className="p-4 bg-sky-50 dark:bg-sky-950/40 rounded-xl border border-sky-100 dark:border-sky-900 text-slate-700 dark:text-slate-300">
                <h5 className="font-bold text-sky-900 dark:text-sky-200 mb-1 flex items-center gap-1.5">
                  <Smartphone className="h-4 w-4 text-sky-600" />
                  Direct Android Install (Chrome, Edge, Samsung Internet)
                </h5>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  No app store account required. Running directly on your device saves home screen icon, runs full-screen, and enables offline field site usage.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                  <div className="h-5 w-5 rounded-full bg-sky-600 text-white flex items-center justify-center font-bold text-[10px] shrink-0">1</div>
                  <p className="text-slate-700 dark:text-slate-300">Tap the <strong>three vertical dots</strong> menu (⋮) in the top-right corner of Google Chrome or Samsung Internet.</p>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                  <div className="h-5 w-5 rounded-full bg-sky-600 text-white flex items-center justify-center font-bold text-[10px] shrink-0">2</div>
                  <p className="text-slate-700 dark:text-slate-300">Select <strong>"Install app"</strong> or <strong>"Add to Home screen"</strong>.</p>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                  <div className="h-5 w-5 rounded-full bg-sky-600 text-white flex items-center justify-center font-bold text-[10px] shrink-0">3</div>
                  <p className="text-slate-700 dark:text-slate-300">Confirm by clicking <strong>Install</strong>. Purveyols will appear in your Android App Drawer alongside all your native apps.</p>
                </div>
              </div>
            </div>
          )}

          {activePlatform === 'playstore' && (
            <div className="space-y-4 text-xs">
              <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800 text-slate-700 dark:text-slate-300">
                <div className="flex items-center justify-between mb-1">
                  <h5 className="font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                    <Play className="h-4 w-4 text-emerald-600" />
                    Trusted Web Activity (TWA) & Google Play Store Packaging
                  </h5>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200">
                    Package: com.purveyols.cms
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Your PWA manifest, service worker, icons, and Digital Asset Links are configured. You can package this app into an Android App Bundle (<code>.aab</code>) using Microsoft PWABuilder or Google Bubblewrap.
                </p>
              </div>

              {/* Ready Status checklist */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <div>
                    <p className="font-bold text-[11px] text-slate-800 dark:text-slate-200">W3C Web Manifest</p>
                    <p className="text-[10px] text-slate-500">192px, 512px, Maskable, Standalone</p>
                  </div>
                </div>
                <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <div>
                    <p className="font-bold text-[11px] text-slate-800 dark:text-slate-200">Service Worker & Caching</p>
                    <p className="text-[10px] text-slate-500">Offline resilient & Network-first</p>
                  </div>
                </div>
                <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <div>
                    <p className="font-bold text-[11px] text-slate-800 dark:text-slate-200">Digital Asset Links</p>
                    <p className="text-[10px] text-slate-500">/.well-known/assetlinks.json hosted</p>
                  </div>
                </div>
                <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <div>
                    <p className="font-bold text-[11px] text-slate-800 dark:text-slate-200">HTTPS Transport</p>
                    <p className="text-[10px] text-slate-500">TLS secure connection</p>
                  </div>
                </div>
              </div>

              {/* Action Buttons for Play Store Packaging */}
              <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                <a
                  href={pwaBuilderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-sm text-xs transition"
                >
                  <Package className="h-4 w-4" />
                  Generate .AAB on PWABuilder.com
                  <ExternalLink className="h-3 w-3 ml-0.5" />
                </a>
                <a
                  href="/manifest.json"
                  target="_blank"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold rounded-xl text-xs transition"
                >
                  <Layers className="h-3.5 w-3.5" />
                  View manifest.json
                </a>
                <a
                  href="/.well-known/assetlinks.json"
                  target="_blank"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold rounded-xl text-xs transition"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  View assetlinks.json
                </a>
              </div>
            </div>
          )}

          {activePlatform === 'ios' && (
            <div className="space-y-4 text-xs">
              <div className="p-4 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800 text-slate-700 dark:text-slate-300">
                <h5 className="font-bold text-amber-900 dark:text-amber-200 mb-1 flex items-center gap-1.5">
                  <Apple className="h-4 w-4 text-slate-900 dark:text-white" />
                  Installing on iPhone or iPad (Safari)
                </h5>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Apple requires installing PWAs through the Safari browser. Once installed, it launches like a native iOS app without the Safari URL navigation bar.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                  <div className="h-5 w-5 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center font-bold text-[10px] shrink-0">1</div>
                  <p className="text-slate-700 dark:text-slate-300 flex items-center gap-1.5 flex-wrap">
                    Open this URL in <strong>Safari</strong> and tap the <strong className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700"><Share className="h-3 w-3" /> Share</strong> button in the bottom toolbar.
                  </p>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                  <div className="h-5 w-5 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center font-bold text-[10px] shrink-0">2</div>
                  <p className="text-slate-700 dark:text-slate-300 flex items-center gap-1.5 flex-wrap">
                    Scroll down the share sheet and tap <strong className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700"><PlusSquare className="h-3 w-3" /> Add to Home Screen</strong>.
                  </p>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                  <div className="h-5 w-5 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center font-bold text-[10px] shrink-0">3</div>
                  <p className="text-slate-700 dark:text-slate-300">Tap <strong>Add</strong> in the upper right. Purveyols will be pinned to your iOS Home Screen with the high-resolution app icon.</p>
                </div>
              </div>
            </div>
          )}

          {activePlatform === 'desktop' && (
            <div className="space-y-4 text-xs">
              <div className="p-4 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl border border-indigo-200 dark:border-indigo-800 text-slate-700 dark:text-slate-300">
                <h5 className="font-bold text-indigo-900 dark:text-indigo-200 mb-1 flex items-center gap-1.5">
                  <Laptop className="h-4 w-4 text-indigo-600" />
                  Desktop App (Windows, macOS, Linux, ChromeOS)
                </h5>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Install Purveyols as an independent desktop window with taskbar pinning, desktop shortcuts, and dedicated system window controls.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                  <div className="h-5 w-5 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-[10px] shrink-0">1</div>
                  <p className="text-slate-700 dark:text-slate-300">
                    On Chrome or Edge, look for the <strong>Install icon <Download className="inline h-3 w-3 text-sky-600" /></strong> on the right side of the URL address bar.
                  </p>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                  <div className="h-5 w-5 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-[10px] shrink-0">2</div>
                  <p className="text-slate-700 dark:text-slate-300">
                    Click <strong>"Install Purveyols Construction CMS"</strong>.
                  </p>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                  <div className="h-5 w-5 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-[10px] shrink-0">3</div>
                  <p className="text-slate-700 dark:text-slate-300">
                    The app will launch in its own native desktop frame and pin to your Start Menu, Dock, or Taskbar.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            <span>Encrypted local caching • Offline ready</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-lg transition cursor-pointer"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
}
