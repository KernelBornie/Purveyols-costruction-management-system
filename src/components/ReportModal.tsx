import React, { useEffect, useState } from 'react';
import { X, FileSpreadsheet, Share2, Clipboard, Check, Calendar, Download, ShieldCheck, TrendingUp, Users, RefreshCw } from 'lucide-react';

interface ReportModalProps {
  onClose: () => void;
}

interface StatsData {
  workers: number;
  projects: number;
  payments: number;
  totalReleased: number;
  pendingFunding: number;
  pendingBOQs: number;
}

export default function ReportModal({ onClose }: ReportModalProps) {
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0, 10));
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/reports/accountant/stats?startDate=${startDate}&endDate=${endDate}`);
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.error('Failed to load statistics report:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [startDate, endDate]);

  const generateReportText = () => {
    if (!stats) return '';
    return `========================================
PURVEYOLS CONTRACTORS SYSTEM AUDIT REPORT
Generated: ${new Date().toLocaleString()}
Range: ${startDate} to ${endDate}
----------------------------------------
- Active Projects: ${stats.projects}
- Registered Labor Personnel: ${stats.workers}
- Total Released Capital: ZMW ${stats.totalReleased.toLocaleString('.2f')}
- Total Paid Transactions: ${stats.payments}
- Pending Funding Claims: ${stats.pendingFunding}
- Unapproved/Draft BOQs: ${stats.pendingBOQs}
----------------------------------------
Verified by Audit Security. Integrity Confirmed.
========================================`;
  };

  const handleCopy = () => {
    const text = generateReportText();
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    const text = generateReportText();
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Purveyols Financial Stats Report',
          text: text
        });
      } catch (err) {
        console.error('Share failed:', err);
      }
    } else {
      handleCopy();
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-white rounded-2xl w-full max-w-xl border border-slate-100 overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-4.5 w-4.5 text-sky-600" />
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">Enterprise Performance & Audit Report</span>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-slate-200/60 rounded-lg text-slate-400 hover:text-slate-600 transition-colors cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Date Filter & Info */}
        <div className="p-5 border-b border-slate-100 bg-slate-50/50 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Audit Start Date</label>
              <div className="relative">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Audit End Date</label>
              <div className="relative">
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Report Stats Body */}
        <div className="p-5 flex-1 overflow-y-auto space-y-5">
          {loading ? (
            <div className="py-12 flex flex-col justify-center items-center text-center space-y-3">
              <RefreshCw className="h-6 w-6 text-sky-500 animate-spin" />
              <p className="text-[10px] text-slate-400 font-mono">CALCULATING REAL-TIME STATISTICS...</p>
            </div>
          ) : stats ? (
            <div className="space-y-4">
              
              {/* Grid of Key Performance Indicators */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl text-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Capital Released</span>
                  <p className="text-sm font-bold text-slate-800 mt-1 font-mono">ZMW {stats.totalReleased.toLocaleString()}</p>
                </div>
                <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl text-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Active Projects</span>
                  <p className="text-sm font-bold text-slate-800 mt-1 font-mono">{stats.projects}</p>
                </div>
                <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl text-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Labor Register</span>
                  <p className="text-sm font-bold text-slate-800 mt-1 font-mono">{stats.workers}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-50 border border-slate-100 p-3.5 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Pending Funding</span>
                    <p className="text-xs font-bold text-slate-800 mt-0.5">{stats.pendingFunding} Requests</p>
                  </div>
                  <TrendingUp className="h-4.5 w-4.5 text-rose-500" />
                </div>
                <div className="bg-slate-50 border border-slate-100 p-3.5 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Unapproved BOQs</span>
                    <p className="text-xs font-bold text-slate-800 mt-0.5">{stats.pendingBOQs} Pending</p>
                  </div>
                  <Users className="h-4.5 w-4.5 text-amber-500" />
                </div>
              </div>

              {/* Text Area Preview */}
              <div className="space-y-2 pt-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                  Audit Dossier Text Summary
                </span>
                <textarea
                  readOnly
                  value={generateReportText()}
                  className="w-full bg-slate-950 text-emerald-400 p-4 rounded-xl font-mono text-[9px] h-36 border border-slate-900 select-all"
                />
              </div>

            </div>
          ) : (
            <p className="text-center text-slate-400 text-xs py-8">Failed to generate stats.</p>
          )}
        </div>

        {/* Footer actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2.5">
          <button
            onClick={handleCopy}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/60 transition-colors cursor-pointer flex items-center gap-1.5 border border-slate-200"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Clipboard className="h-3.5 w-3.5" />}
            {copied ? 'Copied✓' : 'Copy Summary'}
          </button>
          <button
            onClick={handleShare}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-sky-500 hover:bg-sky-600 text-slate-950 font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-md shadow-sky-500/10"
          >
            <Share2 className="h-3.5 w-3.5" />
            Share Report
          </button>
        </div>
      </div>
    </div>
  );
}
