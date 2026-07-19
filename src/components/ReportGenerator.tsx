// src/components/ReportGenerator.tsx
import React, { useState, useEffect } from 'react';
import { 
  Printer, 
  FileText, 
  Check, 
  Layers, 
  Activity, 
  CheckSquare, 
  DollarSign, 
  User, 
  Clock, 
  Settings, 
  AlertCircle, 
  Calendar, 
  Info, 
  ShieldCheck, 
  TrendingUp, 
  FileSpreadsheet, 
  Users, 
  MapPin, 
  ChevronRight, 
  RefreshCw 
} from 'lucide-react';
import { SystemState, User as UserType, Project, Payment } from '../types';
import PrintHeader from './PrintHeader';
import PrintFooter from './PrintFooter';

interface ReportGeneratorProps {
  state: SystemState;
  currentUser: UserType;
  onRefreshState: () => void;
}

export default function ReportGenerator({ state, currentUser, onRefreshState }: ReportGeneratorProps) {
  // Report Options state
  const [reportType, setReportType] = useState<'project_summary' | 'payment_voucher'>('project_summary');
  const [selectedId, setSelectedId] = useState<string>('');
  
  // Customization & formatting triggers
  const [includeHeader, setIncludeHeader] = useState(true);
  const [includeFooter, setIncludeFooter] = useState(true);
  const [includeAuditTrail, setIncludeAuditTrail] = useState(true);
  const [includeSignatures, setIncludeSignatures] = useState(true);
  const [highContrastMode, setHighContrastMode] = useState(true);
  const [includeTasks, setIncludeTasks] = useState(true);
  const [includeDocuments, setIncludeDocuments] = useState(true);
  const [customTitle, setCustomTitle] = useState('');
  const [customNotes, setCustomNotes] = useState('');
  const [taxRate, setTaxRate] = useState<'0' | '5' | '10' | '15'>('5'); // Withholding tax rate options for Payment Voucher

  // Load preselected report parameters from localStorage if any
  useEffect(() => {
    const preType = localStorage.getItem('purveyols_preselected_report_type');
    const preId = localStorage.getItem('purveyols_preselected_report_id');
    
    if (preType === 'project_summary' || preType === 'payment_voucher') {
      setReportType(preType);
      if (preId) {
        setSelectedId(preId);
      }
      localStorage.removeItem('purveyols_preselected_report_type');
      localStorage.removeItem('purveyols_preselected_report_id');
    }
  }, []);

  // Update default selected ID based on report type if empty
  useEffect(() => {
    if (reportType === 'project_summary') {
      const projects = state.projects || [];
      if (projects.length > 0 && (!selectedId || !projects.some(p => p.id === selectedId))) {
        setSelectedId(projects[0].id);
      }
    } else {
      const payments = state.payments || [];
      if (payments.length > 0 && (!selectedId || !payments.some(p => p.id === selectedId))) {
        setSelectedId(payments[0].id);
      }
    }
  }, [reportType, state.projects, state.payments, selectedId]);

  // Number to English words helper for Zambian Kwacha (ZMW) currency
  const numberToWords = (num: number): string => {
    if (num === 0) return 'Zero Zambian Kwacha';
    
    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    const scales = ['', 'Thousand', 'Million', 'Billion'];

    const convertChunk = (n: number): string => {
      let chunkStr = '';
      if (n >= 100) {
        chunkStr += ones[Math.floor(n / 100)] + ' Hundred ';
        n %= 100;
      }
      if (n >= 20) {
        chunkStr += tens[Math.floor(n / 10)] + ' ';
        n %= 10;
      }
      if (n > 0) {
        chunkStr += ones[n] + ' ';
      }
      return chunkStr.trim();
    };

    const parts = num.toFixed(2).split('.');
    const integerPart = parseInt(parts[0], 10);
    const fractionalPart = parseInt(parts[1], 10);

    let words = '';
    let temp = integerPart;
    let scaleIdx = 0;

    if (integerPart === 0) {
      words = 'Zero';
    } else {
      while (temp > 0) {
        const chunk = temp % 1000;
        if (chunk > 0) {
          const chunkWord = convertChunk(chunk);
          words = chunkWord + ' ' + scales[scaleIdx] + ' ' + words;
        }
        temp = Math.floor(temp / 1000);
        scaleIdx++;
      }
    }

    words = words.trim() + ' Zambian Kwacha';

    if (fractionalPart > 0) {
      words += ' and ' + convertChunk(fractionalPart) + ' Ngwee';
    } else {
      words += ' Only';
    }

    return words.replace(/\s+/g, ' ').trim();
  };

  // Get active selected object
  const activeProject: Project | undefined = reportType === 'project_summary' 
    ? (state.projects || []).find(p => p.id === selectedId) 
    : undefined;

  const activePayment: Payment | undefined = reportType === 'payment_voucher' 
    ? (state.payments || []).find(p => p.id === selectedId) 
    : undefined;

  // Calculate project financial elements
  const getProjectFinances = (project: Project) => {
    // Find all payments tied to this project
    const relatedPayments = (state.payments || []).filter(p => 
      p.status === 'paid' && 
      (p.title.toLowerCase().includes(project.title.toLowerCase()) || 
       p.title.toLowerCase().includes(project.id.toLowerCase()) ||
       p.referenceId === project.id)
    );
    const paidSum = relatedPayments.reduce((sum, p) => sum + p.amount, 0);
    const balance = Math.max(0, project.contractValue - paidSum);
    const progress = project.tasks && project.tasks.length > 0 
      ? Math.round((project.tasks.filter(t => t.status === 'completed').length / project.tasks.length) * 100) 
      : 0;
    
    return {
      paidSum,
      balance,
      physicalProgress: progress,
      paymentsCount: relatedPayments.length
    };
  };

  const handleTriggerPrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 font-sans">
      
      {/* ----------------- TOP UTILITY CONTROL BAR (NO-PRINT) ----------------- */}
      <div className="bg-white rounded-3xl border border-slate-150 p-6 shadow-sm space-y-6 no-print">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-50 border border-red-200 text-red-600 rounded-full text-xs font-semibold">
              <Printer className="h-3 w-3" />
              Hard-Copy Document Station
            </div>
            <h3 className="text-xl font-bold text-slate-800 mt-1">Print Report Generator</h3>
            <p className="text-xs text-slate-400">Generate high-contrast, perfectly partitioned, print-optimized document files.</p>
          </div>
          <button
            onClick={handleTriggerPrint}
            className="bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 px-6 rounded-xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-red-600/10 self-start md:self-center"
          >
            <Printer className="h-4.5 w-4.5" />
            Print Report Now
          </button>
        </div>

        {/* Configurations Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Column 1: Document Selector */}
          <div className="lg:col-span-5 space-y-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Report Template Type</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => { setReportType('project_summary'); setSelectedId(''); }}
                  className={`py-2 px-3 rounded-xl text-xs font-bold transition-all border flex items-center justify-center gap-1.5 cursor-pointer ${
                    reportType === 'project_summary' 
                      ? 'bg-slate-900 border-slate-950 text-white shadow-xs' 
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" />
                  Project Summary
                </button>
                <button
                  onClick={() => { setReportType('payment_voucher'); setSelectedId(''); }}
                  className={`py-2 px-3 rounded-xl text-xs font-bold transition-all border flex items-center justify-center gap-1.5 cursor-pointer ${
                    reportType === 'payment_voucher' 
                      ? 'bg-slate-900 border-slate-950 text-white shadow-xs' 
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <DollarSign className="h-3.5 w-3.5" />
                  Payment Voucher
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Select {reportType === 'project_summary' ? 'Active Project' : 'Payment Transaction'}
              </label>
              {reportType === 'project_summary' ? (
                <select
                  value={selectedId}
                  onChange={(e) => setSelectedId(e.target.value)}
                  className="w-full text-xs border border-slate-200 bg-slate-50 text-slate-800 py-2.5 px-3 rounded-xl focus:ring-1 focus:ring-red-500 outline-none font-medium"
                >
                  {(state.projects || []).map(p => (
                    <option key={p.id} value={p.id}>{p.id} - {p.title}</option>
                  ))}
                  {(state.projects || []).length === 0 && (
                    <option value="">-- No projects found --</option>
                  )}
                </select>
              ) : (
                <select
                  value={selectedId}
                  onChange={(e) => setSelectedId(e.target.value)}
                  className="w-full text-xs border border-slate-200 bg-slate-50 text-slate-800 py-2.5 px-3 rounded-xl focus:ring-1 focus:ring-red-500 outline-none font-medium"
                >
                  {(state.payments || []).map(p => (
                    <option key={p.id} value={p.id}>[{p.id}] {p.title} (ZMW {p.amount.toLocaleString()})</option>
                  ))}
                  {(state.payments || []).length === 0 && (
                    <option value="">-- No payment transactions found --</option>
                  )}
                </select>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Custom Document Header Title</label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Leave blank for standard template title..."
                className="w-full text-xs border border-slate-200 bg-slate-50 text-slate-800 py-2 px-3 rounded-xl focus:ring-1 focus:ring-red-500 outline-none"
              />
            </div>
          </div>

          {/* Column 2: Content Toggles */}
          <div className="lg:col-span-4 space-y-3 border-l border-slate-100 lg:pl-6">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Document Calibration Controls</label>
            
            <div className="space-y-2">
              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={includeHeader} 
                  onChange={(e) => setIncludeHeader(e.target.checked)} 
                  className="h-4 w-4 rounded text-red-600 border-slate-300 focus:ring-red-500"
                />
                <span className="font-medium">Include Letterhead Branding</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={includeFooter} 
                  onChange={(e) => setIncludeFooter(e.target.checked)} 
                  className="h-4 w-4 rounded text-red-600 border-slate-300 focus:ring-red-500"
                />
                <span className="font-medium">Include Pagination & Signatures Footer</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={includeAuditTrail} 
                  onChange={(e) => setIncludeAuditTrail(e.target.checked)} 
                  className="h-4 w-4 rounded text-red-600 border-slate-300 focus:ring-red-500"
                />
                <span className="font-medium">Include Security Audit Trail Log</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={includeSignatures} 
                  onChange={(e) => setIncludeSignatures(e.target.checked)} 
                  className="h-4 w-4 rounded text-red-600 border-slate-300 focus:ring-red-500"
                />
                <span className="font-medium">Include Dual-Authorization Sign-Off Box</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={highContrastMode} 
                  onChange={(e) => setHighContrastMode(e.target.checked)} 
                  className="h-4 w-4 rounded text-red-600 border-slate-300 focus:ring-red-500"
                />
                <span className="font-bold text-slate-950">High-Contrast Grid borders (Laser Ready)</span>
              </label>
            </div>
          </div>

          {/* Column 3: Contextual Options & Notes */}
          <div className="lg:col-span-3 space-y-3 border-l border-slate-100 lg:pl-6">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Contextual Details</label>
            
            {reportType === 'project_summary' ? (
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={includeTasks} 
                    onChange={(e) => setIncludeTasks(e.target.checked)} 
                    className="h-4 w-4 rounded text-red-600 border-slate-300 focus:ring-red-500"
                  />
                  <span className="font-medium">Include Task List Matrix</span>
                </label>

                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={includeDocuments} 
                    onChange={(e) => setIncludeDocuments(e.target.checked)} 
                    className="h-4 w-4 rounded text-red-600 border-slate-300 focus:ring-red-500"
                  />
                  <span className="font-medium">Include Document Registers</span>
                </label>
              </div>
            ) : (
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-slate-400 block">Withholding Tax (WHT) Deductions</span>
                <div className="grid grid-cols-4 gap-1">
                  {['0', '5', '10', '15'].map(val => (
                    <button
                      key={val}
                      onClick={() => setTaxRate(val as any)}
                      className={`py-1 text-[10px] font-bold rounded-lg border transition-all cursor-pointer ${
                        taxRate === val 
                          ? 'bg-red-50 border-red-500 text-red-700' 
                          : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                      }`}
                    >
                      {val}%
                    </button>
                  ))}
                </div>
                <p className="text-[9px] text-slate-400 leading-normal">Zambian Revenue Authority (ZRA) compliance deduction rate for subcontractors & suppliers.</p>
              </div>
            )}

            <div className="space-y-1 mt-2">
              <label className="text-[10px] font-bold text-slate-500 uppercase">Hand-written Notes/Directives</label>
              <textarea
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                placeholder="Type additional notes to include at document bottom..."
                className="w-full text-xs border border-slate-200 bg-slate-50 text-slate-800 py-1.5 px-2.5 rounded-xl focus:ring-1 focus:ring-red-500 outline-none h-16 resize-none"
              />
            </div>
          </div>

        </div>

        {/* Live Preview Tip */}
        <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 flex items-center gap-2.5 text-xs text-slate-600">
          <Info className="h-4.5 w-4.5 text-sky-500 shrink-0" />
          <p className="leading-relaxed">
            <strong>Print Tip:</strong> The sheet below displays a live, real-time representation of the final hard copy. Click <strong>"Print Report Now"</strong> to trigger the system print window. Chrome's printing dialog allows saving directly as a clean PDF file as well.
          </p>
        </div>
      </div>

      {/* ----------------- PAPER OUTPUT CONTAINER (A4 PROPORTIONS) ----------------- */}
      <div className="bg-slate-200 p-4 md:p-8 rounded-[32px] border border-slate-300 flex justify-center overflow-x-auto no-print">
        
        {/* Printable Paper A4 Frame */}
        <div 
          className={`bg-white text-black shadow-2xl p-12 w-[210mm] min-h-[297mm] relative font-sans border border-slate-400 select-text shrink-0 print-workspace`}
          style={{ width: '210mm' }}
        >
          {/* Header (Branding) */}
          {includeHeader ? (
            <div className="border-b-2 border-red-600 pb-5 mb-6 flex justify-between items-start">
              <div className="flex items-center space-x-4">
                <img 
                  src="/logo-branding.jpg" 
                  alt="PURVEYOLS Logo" 
                  className="h-16 w-16 rounded-lg object-contain border border-red-200 p-1 bg-white"
                  referrerPolicy="no-referrer"
                  onError={(e: any) => {
                    e.target.style.display = 'none';
                  }}
                />
                <div>
                  <h1 className="text-xl font-extrabold tracking-wider uppercase text-red-600 leading-none">
                    PURVEYOLS
                  </h1>
                  <p className="text-[10px] font-bold tracking-widest uppercase text-red-600 mt-1">
                    Building and Civil Contractors
                  </p>
                </div>
              </div>
              <div className="text-right text-[10px] text-red-600 space-y-0.5 max-w-sm">
                <p className="font-bold">Plot No. 8, Buchi Road - Northmead</p>
                <p>P.O. Box NH 87 Lusaka, Zambia</p>
                <p><strong>Tel:</strong> +260 211 235354 | <strong>Mobile:</strong> +260 977 393879</p>
                <p><strong>Email:</strong> purveyols@gmail.com</p>
              </div>
            </div>
          ) : (
            <div className="h-6"></div>
          )}

          {/* REPORT BODY */}
          {reportType === 'project_summary' ? (
            /* PROJECT SUMMARY SHEET */
            activeProject ? (
              <div className="space-y-6 text-xs text-slate-800">
                
                {/* Title */}
                <div className="text-center space-y-1">
                  <h2 className="text-lg font-extrabold text-slate-900 border-b border-slate-300 pb-2 uppercase tracking-wide">
                    {customTitle || 'PROJECT STATUS SUMMARY REPORT'}
                  </h2>
                  <div className="flex justify-between items-center text-[10px] text-slate-500 pt-1">
                    <span><strong>Report ID:</strong> PRJ-REP-{activeProject.id}</span>
                    <span><strong>Date Generated:</strong> {new Date().toLocaleDateString('en-GB')}</span>
                  </div>
                </div>

                {/* Core Particulars */}
                <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 border-b border-slate-200 pb-1">
                    I. Project Particulars & Scope
                  </h3>
                  <div className="grid grid-cols-2 gap-y-2 gap-x-4">
                    <div>
                      <span className="text-slate-400 block text-[9px] uppercase font-bold">PROJECT NAME</span>
                      <span className="font-bold text-slate-900 text-sm">{activeProject.title}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[9px] uppercase font-bold">CLIENT / EMPLOYER</span>
                      <span className="font-bold text-slate-900">{activeProject.client}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[9px] uppercase font-bold">PROJECT CATEGORY</span>
                      <span className="font-semibold text-slate-850">{activeProject.category}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[9px] uppercase font-bold">CURRENT EXECUTION STATUS</span>
                      <span className="inline-block py-0.5 px-2 bg-slate-900 text-white rounded font-mono text-[9px] font-bold uppercase">
                        {activeProject.status}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[9px] uppercase font-bold">COMMENCEMENT DATE</span>
                      <span className="font-medium text-slate-800">{activeProject.startDate}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[9px] uppercase font-bold">TARGET COMPLETION DATE</span>
                      <span className="font-medium text-slate-800">{activeProject.endDate}</span>
                    </div>
                  </div>
                </div>

                {/* Performance Summary Indicators */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="border border-slate-300 p-3 text-center bg-white rounded-xl">
                    <span className="text-slate-500 block text-[9px] uppercase font-bold">Total Contract Value</span>
                    <span className="text-base font-extrabold text-slate-900">ZMW {activeProject.contractValue?.toLocaleString('.2f')}</span>
                  </div>
                  <div className="border border-slate-300 p-3 text-center bg-white rounded-xl">
                    <span className="text-slate-500 block text-[9px] uppercase font-bold">Certified Capital Released</span>
                    <span className="text-base font-extrabold text-slate-900">ZMW {getProjectFinances(activeProject).paidSum?.toLocaleString('.2f')}</span>
                  </div>
                  <div className="border border-slate-300 p-3 text-center bg-white rounded-xl">
                    <span className="text-slate-500 block text-[9px] uppercase font-bold">Physical Completion Rate</span>
                    <span className="text-base font-extrabold text-emerald-600 font-mono">
                      {getProjectFinances(activeProject).physicalProgress}%
                    </span>
                  </div>
                </div>

                {/* Task Matrix */}
                {includeTasks && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-1">
                      II. Task Execution Matrix & Milestones
                    </h3>
                    <table className={`w-full text-left border-collapse text-[10px] ${highContrastMode ? 'border-2 border-slate-950' : 'border border-slate-200'}`}>
                      <thead>
                        <tr className="bg-slate-100 border-b border-slate-300">
                          <th className="p-2 border-r border-slate-200 font-bold">Task Identifier / Agenda</th>
                          <th className="p-2 border-r border-slate-200 font-bold">Priority</th>
                          <th className="p-2 border-r border-slate-200 font-bold">Due Date</th>
                          <th className="p-2 font-bold text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(activeProject.tasks || []).map((t, index) => (
                          <tr key={t.id} className={`border-b border-slate-200 ${index % 2 === 0 ? 'bg-slate-50/50' : ''}`}>
                            <td className="p-2 border-r border-slate-200">
                              <p className="font-bold text-slate-900">{t.title}</p>
                              <p className="text-[8px] text-slate-400">{t.description}</p>
                            </td>
                            <td className="p-2 border-r border-slate-200 uppercase font-bold font-mono text-[9px]">
                              {t.priority}
                            </td>
                            <td className="p-2 border-r border-slate-200 text-slate-600 font-medium">
                              {t.dueDate || 'N/A'}
                            </td>
                            <td className="p-2 text-right font-bold uppercase font-mono text-[9px]">
                              <span className={t.status === 'completed' ? 'text-emerald-600' : t.status === 'in_progress' ? 'text-amber-600' : 'text-slate-500'}>
                                {t.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                        {(activeProject.tasks || []).length === 0 && (
                          <tr>
                            <td colSpan={4} className="p-4 text-center text-slate-400 italic">
                              No tasks or schedule items have been cataloged for this project scope.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Documents & Blueprint Registries */}
                {includeDocuments && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-1">
                      III. Verified Document & Schematic Register
                    </h3>
                    <table className={`w-full text-left border-collapse text-[10px] ${highContrastMode ? 'border-2 border-slate-950' : 'border border-slate-200'}`}>
                      <thead>
                        <tr className="bg-slate-100 border-b border-slate-300">
                          <th className="p-2 border-r border-slate-200 font-bold">Document Name</th>
                          <th className="p-2 border-r border-slate-200 font-bold">Uploaded By</th>
                          <th className="p-2 font-bold text-right">Upload Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(activeProject.documents || []).map((doc, index) => (
                          <tr key={doc.id} className={`border-b border-slate-200 ${index % 2 === 0 ? 'bg-slate-50/50' : ''}`}>
                            <td className="p-2 border-r border-slate-200 font-bold text-slate-800">
                              {doc.name}
                            </td>
                            <td className="p-2 border-r border-slate-200 text-slate-600">
                              {doc.auditTrail?.[0]?.userName || 'Staff Account'}
                            </td>
                            <td className="p-2 text-right text-slate-500">
                              {doc.uploadDate || 'N/A'}
                            </td>
                          </tr>
                        ))}
                        {(activeProject.documents || []).length === 0 && (
                          <tr>
                            <td colSpan={3} className="p-4 text-center text-slate-400 italic">
                              No blueprints, contracts, or site files uploaded in database.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Security Audit Trail Log */}
                {includeAuditTrail && (
                  <div className="space-y-2 page-break-before-auto">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-1">
                      IV. Security & Compliance Log (Verifiable)
                    </h3>
                    <table className={`w-full text-left border-collapse text-[9px] ${highContrastMode ? 'border-2 border-slate-950' : 'border border-slate-200'}`}>
                      <thead>
                        <tr className="bg-slate-100 border-b border-slate-300">
                          <th className="p-2 border-r border-slate-200 font-bold w-[130px]">Timestamp</th>
                          <th className="p-2 border-r border-slate-200 font-bold w-[90px]">Authorized User</th>
                          <th className="p-2 font-bold">Event Action / Audit Notes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(activeProject.auditTrail || []).slice(0, 10).map((log, index) => (
                          <tr key={log.id} className={`border-b border-slate-200 ${index % 2 === 0 ? 'bg-slate-50/50' : ''}`}>
                            <td className="p-2 border-r border-slate-200 font-mono text-slate-500">{log.timestamp}</td>
                            <td className="p-2 border-r border-slate-200 font-bold text-slate-800">{log.userName}</td>
                            <td className="p-2 text-slate-700 leading-normal">{log.details}</td>
                          </tr>
                        ))}
                        {(activeProject.auditTrail || []).length === 0 && (
                          <tr>
                            <td colSpan={3} className="p-4 text-center text-slate-400 italic">
                              No auditable events logged for this project context.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Notes Block */}
                {customNotes && (
                  <div className="bg-amber-50/20 border border-amber-300 p-4 rounded-xl space-y-1">
                    <span className="text-[9px] font-bold text-amber-700 uppercase tracking-wider">Executive Directives & General Notes:</span>
                    <p className="text-xs text-slate-800 leading-relaxed italic">{customNotes}</p>
                  </div>
                )}

                {/* Dual Authorization Sign-off Section */}
                {includeSignatures && (
                  <div className="pt-8 border-t border-slate-300 mt-12 grid grid-cols-2 gap-12 page-break-inside-avoid">
                    <div className="space-y-12">
                      <div className="border-b border-slate-950 pb-1 text-center font-bold text-slate-900">
                        {activeProject.assignedUsers?.[0]?.name || currentUser.name}
                      </div>
                      <div className="text-center text-[10px] text-slate-500 space-y-0.5">
                        <p className="font-bold text-slate-700">PROJECT ENGINEER / MANAGER</p>
                        <p>Purveyols Site Operations Dept</p>
                        <p>Date: _____/_____/2026</p>
                      </div>
                    </div>
                    <div className="space-y-12">
                      <div className="border-b border-slate-950 pb-1 text-center font-bold text-slate-900">
                        {currentUser.role === 'director' ? currentUser.name : '___________________________'}
                      </div>
                      <div className="text-center text-[10px] text-slate-500 space-y-0.5">
                        <p className="font-bold text-slate-700">TECHNICAL DIRECTOR</p>
                        <p>Purveyols Executive Board</p>
                        <p>Date: _____/_____/2026</p>
                      </div>
                    </div>
                  </div>
                )}

              </div>
            ) : (
              <div className="text-center py-24 space-y-3">
                <AlertCircle className="h-10 w-10 text-slate-300 mx-auto" />
                <p className="text-slate-500 font-bold">No Active Project Selected</p>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">Please add a project in the Projects Tab or select a valid ID above to configure.</p>
              </div>
            )
          ) : (
            /* PAYMENT VOUCHER SHEET */
            activePayment ? (
              <div className="space-y-6 text-xs text-slate-800">
                
                {/* Title */}
                <div className="text-center space-y-1.5 border-b-2 border-slate-950 pb-4">
                  <h2 className="text-xl font-black text-slate-900 uppercase tracking-wider">
                    {customTitle || 'PAYMENT DISBURSEMENT VOUCHER'}
                  </h2>
                  <p className="text-[10px] text-slate-500 font-mono tracking-wide uppercase">
                    OFFICIAL ACCOUNTING INSTRUMENT - PURVEYOLS CONTRACTS
                  </p>
                </div>

                {/* Meta details header Grid */}
                <div className="grid grid-cols-2 gap-4">
                  <table className="w-full text-left border-collapse text-[10px] border border-slate-300">
                    <tbody>
                      <tr className="border-b border-slate-300">
                        <td className="p-2 bg-slate-50 font-bold text-slate-500 uppercase tracking-wider w-[120px]">Voucher Number</td>
                        <td className="p-2 font-mono font-bold text-slate-900">PV-{activePayment.id}</td>
                      </tr>
                      <tr className="border-b border-slate-300">
                        <td className="p-2 bg-slate-50 font-bold text-slate-500 uppercase tracking-wider">System ID</td>
                        <td className="p-2 font-mono text-slate-800">{activePayment.id}</td>
                      </tr>
                      <tr>
                        <td className="p-2 bg-slate-50 font-bold text-slate-500 uppercase tracking-wider">Date Created</td>
                        <td className="p-2 text-slate-800">{activePayment.dateCreated}</td>
                      </tr>
                    </tbody>
                  </table>

                  <table className="w-full text-left border-collapse text-[10px] border border-slate-300">
                    <tbody>
                      <tr className="border-b border-slate-300">
                        <td className="p-2 bg-slate-50 font-bold text-slate-500 uppercase tracking-wider w-[120px]">Funding Code</td>
                        <td className="p-2 font-mono text-slate-800">{activePayment.referenceId || 'N/A'}</td>
                      </tr>
                      <tr className="border-b border-slate-300">
                        <td className="p-2 bg-slate-50 font-bold text-slate-500 uppercase tracking-wider">Disbursement Date</td>
                        <td className="p-2 font-bold text-emerald-600">{activePayment.datePaid || 'PENDING DISBURSEMENT'}</td>
                      </tr>
                      <tr>
                        <td className="p-2 bg-slate-50 font-bold text-slate-500 uppercase tracking-wider">Voucher Status</td>
                        <td className="p-2 font-black uppercase text-red-600 tracking-wider font-mono text-[9px]">
                          {activePayment.status}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Payee Particulars */}
                <div className="bg-slate-50 border border-slate-300 p-4 rounded-xl">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 border-b border-slate-200 pb-1">
                    I. Payee Profile & Bank Information
                  </h3>
                  <div className="grid grid-cols-2 gap-y-2 gap-x-4">
                    <div>
                      <span className="text-slate-400 block text-[9px] uppercase font-bold">PAYEE NAME (M/S)</span>
                      <span className="font-extrabold text-slate-900 text-sm">{activePayment.payeeName}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[9px] uppercase font-bold">PAYMENT CLASS / TYPE</span>
                      <span className="font-bold text-slate-800">{activePayment.moduleType}</span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-slate-400 block text-[9px] uppercase font-bold">ACCOUNT NUMBER / TRANSACTION IDENTIFIER</span>
                      <span className="font-mono text-slate-900 font-semibold">{activePayment.payeeAccount}</span>
                    </div>
                  </div>
                </div>

                {/* Financial Statement & Tax Calculation */}
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-1">
                    II. Financial Disbursement Ledger
                  </h3>
                  
                  {/* Calculation Breakdown */}
                  {(() => {
                    const gross = activePayment.amount;
                    const taxPct = parseFloat(taxRate) / 100;
                    const whtAmount = gross * taxPct;
                    const net = gross - whtAmount;

                    return (
                      <div className="space-y-4">
                        <table className={`w-full text-left border-collapse text-[10px] ${highContrastMode ? 'border-2 border-slate-950' : 'border border-slate-200'}`}>
                          <thead>
                            <tr className="bg-slate-100 border-b border-slate-300 font-bold text-slate-900">
                              <th className="p-2 border-r border-slate-200">Description of Expense / Invoice Purpose</th>
                              <th className="p-2 border-r border-slate-200 text-right">Gross (ZMW)</th>
                              <th className="p-2 border-r border-slate-200 text-right">WHT ({taxRate}%)</th>
                              <th className="p-2 text-right">Net Disbursement (ZMW)</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr>
                              <td className="p-3 border-r border-slate-200">
                                <p className="font-bold text-slate-900">{activePayment.title}</p>
                                <p className="text-[9px] text-slate-500 mt-1">Direct funding clearance approved by executive board.</p>
                              </td>
                              <td className="p-3 border-r border-slate-200 text-right font-semibold font-mono text-slate-800">
                                {gross.toLocaleString('.2f')}
                              </td>
                              <td className="p-3 border-r border-slate-200 text-right font-semibold font-mono text-rose-600">
                                - {whtAmount.toLocaleString('.2f')}
                              </td>
                              <td className="p-3 text-right font-black font-mono text-slate-950 text-xs">
                                {net.toLocaleString('.2f')}
                              </td>
                            </tr>
                          </tbody>
                        </table>

                        {/* Amount in Words */}
                        <div className="border border-slate-300 p-3 bg-slate-50 rounded-lg text-[10px] space-y-1">
                          <span className="text-slate-500 font-bold block uppercase tracking-wider text-[8px]">Amount in Words:</span>
                          <span className="font-extrabold text-slate-900 leading-relaxed block uppercase font-serif">
                            {numberToWords(net)}
                          </span>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Audit Authorization Trail */}
                {includeAuditTrail && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-1">
                      III. Digital Clearance & Security Signatures
                    </h3>
                    <table className={`w-full text-left border-collapse text-[9px] ${highContrastMode ? 'border-2 border-slate-950' : 'border border-slate-200'}`}>
                      <thead>
                        <tr className="bg-slate-100 border-b border-slate-300">
                          <th className="p-2 border-r border-slate-200 font-bold w-[130px]">Timestamp</th>
                          <th className="p-2 border-r border-slate-200 font-bold w-[90px]">Authorized User</th>
                          <th className="p-2 font-bold">Action Details</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(activePayment.auditTrail || []).map((log, index) => (
                          <tr key={log.id} className={`border-b border-slate-200 ${index % 2 === 0 ? 'bg-slate-50/50' : ''}`}>
                            <td className="p-2 border-r border-slate-200 font-mono text-slate-500">{log.timestamp}</td>
                            <td className="p-2 border-r border-slate-200 font-bold text-slate-800">{log.userName}</td>
                            <td className="p-2 text-slate-700 leading-normal">{log.details}</td>
                          </tr>
                        ))}
                        {(activePayment.auditTrail || []).length === 0 && (
                          <tr>
                            <td colSpan={3} className="p-4 text-center text-slate-400 italic">
                              No digital clearances are currently recorded in the audit block.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Custom Notes */}
                {customNotes && (
                  <div className="bg-amber-50/20 border border-amber-300 p-4 rounded-xl space-y-1">
                    <span className="text-[9px] font-bold text-amber-700 uppercase tracking-wider">Accountant/Director Directives:</span>
                    <p className="text-xs text-slate-800 leading-relaxed italic">{customNotes}</p>
                  </div>
                )}

                {/* Signature Block */}
                {includeSignatures && (
                  <div className="pt-8 border-t border-slate-300 mt-12 grid grid-cols-2 gap-12 page-break-inside-avoid">
                    <div className="space-y-12">
                      <div className="border-b border-slate-950 pb-1 text-center font-bold text-slate-900">
                        {currentUser.name}
                      </div>
                      <div className="text-center text-[10px] text-slate-500 space-y-0.5">
                        <p className="font-bold text-slate-700">PREPARED BY (ACCOUNTANT)</p>
                        <p>Finance & Accounts Division</p>
                        <p>Date: _____/_____/2026</p>
                      </div>
                    </div>
                    <div className="space-y-12">
                      <div className="border-b border-slate-950 pb-1 text-center font-bold text-slate-900">
                        ___________________________
                      </div>
                      <div className="text-center text-[10px] text-slate-500 space-y-0.5">
                        <p className="font-bold text-slate-700">APPROVED BY (DIRECTOR)</p>
                        <p>Executive Clearance Office</p>
                        <p>Date: _____/_____/2026</p>
                      </div>
                    </div>

                    <div className="space-y-12 col-span-2 pt-6">
                      <div className="border-b border-slate-950 pb-1 text-center font-bold text-slate-900">
                        ___________________________
                      </div>
                      <div className="text-center text-[10px] text-slate-500 space-y-0.5">
                        <p className="font-bold text-slate-700">PAYEE ACKNOWLEDGEMENT & RECEIPT SIGN-OFF</p>
                        <p>I hereby certify that I have received the net sum specified in this Payment Voucher.</p>
                        <p>Sign Name: ___________________________ | Date Received: _____/_____/2026</p>
                      </div>
                    </div>
                  </div>
                )}

              </div>
            ) : (
              <div className="text-center py-24 space-y-3">
                <AlertCircle className="h-10 w-10 text-slate-300 mx-auto" />
                <p className="text-slate-500 font-bold">No Payment Transaction Selected</p>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">Please select a valid transaction ID above to configure the voucher layout.</p>
              </div>
            )
          )}

          {/* Footer Branding */}
          {includeFooter ? (
            <div className="border-t border-slate-200 mt-12 pt-3 flex justify-between items-center text-[8px] text-slate-400 uppercase tracking-wider font-mono absolute bottom-8 left-12 right-12">
              <span>Purveyols Building and Civil Contractors</span>
              <span>CONFIDENTIAL - FOR INTERNAL COMPLIANCE AUDIT ONLY</span>
            </div>
          ) : null}

        </div>
      </div>

      {/* ----------------- HIDDEN PRINT-ONLY BODY COPY ----------------- */}
      <div className="hidden print:block font-sans print:p-0 bg-white text-black min-h-screen">
        
        {/* Printable Header */}
        {includeHeader && (
          <div className="border-b-2 border-red-600 pb-5 mb-6 flex justify-between items-start">
            <div className="flex items-center space-x-4">
              <img 
                src="/logo-branding.jpg" 
                alt="PURVEYOLS Logo" 
                className="h-16 w-16 rounded-lg object-contain border border-red-200 p-1 bg-white"
                referrerPolicy="no-referrer"
              />
              <div>
                <h1 className="text-xl font-extrabold tracking-wider uppercase text-red-600 leading-none">
                  PURVEYOLS
                </h1>
                <p className="text-[10px] font-bold tracking-widest uppercase text-red-600 mt-1">
                  Building and Civil Contractors
                </p>
              </div>
            </div>
            <div className="text-right text-[10px] text-red-600 space-y-0.5 max-w-sm">
              <p className="font-bold">Plot No. 8, Buchi Road - Northmead</p>
              <p>P.O. Box NH 87 Lusaka, Zambia</p>
              <p><strong>Tel:</strong> +260 211 235354 | <strong>Mobile:</strong> +260 977 393879</p>
              <p><strong>Email:</strong> purveyols@gmail.com</p>
            </div>
          </div>
        )}

        {/* PRINTABLE CONTENT BODY */}
        {reportType === 'project_summary' ? (
          activeProject && (
            <div className="space-y-6 text-xs text-slate-800">
              <div className="text-center space-y-1">
                <h2 className="text-lg font-extrabold text-slate-900 border-b border-slate-300 pb-2 uppercase tracking-wide">
                  {customTitle || 'PROJECT STATUS SUMMARY REPORT'}
                </h2>
                <div className="flex justify-between items-center text-[10px] text-slate-500 pt-1">
                  <span><strong>Report ID:</strong> PRJ-REP-{activeProject.id}</span>
                  <span><strong>Date Generated:</strong> {new Date().toLocaleDateString('en-GB')}</span>
                </div>
              </div>

              {/* Core Particulars */}
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 border-b border-slate-200 pb-1">
                  I. Project Particulars & Scope
                </h3>
                <div className="grid grid-cols-2 gap-y-2 gap-x-4">
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase font-bold">PROJECT NAME</span>
                    <span className="font-bold text-slate-900 text-sm">{activeProject.title}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase font-bold">CLIENT / EMPLOYER</span>
                    <span className="font-bold text-slate-900">{activeProject.client}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase font-bold">PROJECT CATEGORY</span>
                    <span className="font-semibold text-slate-850">{activeProject.category}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase font-bold">CURRENT EXECUTION STATUS</span>
                    <span className="inline-block py-0.5 px-2 bg-slate-900 text-white rounded font-mono text-[9px] font-bold uppercase">
                      {activeProject.status}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase font-bold">COMMENCEMENT DATE</span>
                    <span className="font-medium text-slate-800">{activeProject.startDate}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase font-bold">TARGET COMPLETION DATE</span>
                    <span className="font-medium text-slate-800">{activeProject.endDate}</span>
                  </div>
                </div>
              </div>

              {/* Performance Summary Indicators */}
              <div className="grid grid-cols-3 gap-4">
                <div className="border border-slate-300 p-3 text-center bg-white rounded-xl">
                  <span className="text-slate-500 block text-[9px] uppercase font-bold">Total Contract Value</span>
                  <span className="text-base font-extrabold text-slate-900">ZMW {activeProject.contractValue?.toLocaleString('.2f')}</span>
                </div>
                <div className="border border-slate-300 p-3 text-center bg-white rounded-xl">
                  <span className="text-slate-500 block text-[9px] uppercase font-bold">Certified Capital Released</span>
                  <span className="text-base font-extrabold text-slate-900">ZMW {getProjectFinances(activeProject).paidSum?.toLocaleString('.2f')}</span>
                </div>
                <div className="border border-slate-300 p-3 text-center bg-white rounded-xl">
                  <span className="text-slate-500 block text-[9px] uppercase font-bold">Physical Completion Rate</span>
                  <span className="text-base font-extrabold text-emerald-600 font-mono">
                    {getProjectFinances(activeProject).physicalProgress}%
                  </span>
                </div>
              </div>

              {/* Task Matrix */}
              {includeTasks && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-1">
                    II. Task Execution Matrix & Milestones
                  </h3>
                  <table className={`w-full text-left border-collapse text-[10px] ${highContrastMode ? 'border-2 border-slate-950' : 'border border-slate-200'}`}>
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-300">
                        <th className="p-2 border-r border-slate-200 font-bold">Task Identifier / Agenda</th>
                        <th className="p-2 border-r border-slate-200 font-bold">Priority</th>
                        <th className="p-2 border-r border-slate-200 font-bold">Due Date</th>
                        <th className="p-2 font-bold text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(activeProject.tasks || []).map((t, index) => (
                        <tr key={t.id} className={`border-b border-slate-200 ${index % 2 === 0 ? 'bg-slate-50/50' : ''}`}>
                          <td className="p-2 border-r border-slate-200">
                            <p className="font-bold text-slate-900">{t.title}</p>
                            <p className="text-[8px] text-slate-400">{t.description}</p>
                          </td>
                          <td className="p-2 border-r border-slate-200 uppercase font-bold font-mono text-[9px]">
                            {t.priority}
                          </td>
                          <td className="p-2 border-r border-slate-200 text-slate-600 font-medium">
                            {t.dueDate || 'N/A'}
                          </td>
                          <td className="p-2 text-right font-bold uppercase font-mono text-[9px]">
                            <span>{t.status}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Documents & Blueprint Registries */}
              {includeDocuments && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-1">
                    III. Verified Document & Schematic Register
                  </h3>
                  <table className={`w-full text-left border-collapse text-[10px] ${highContrastMode ? 'border-2 border-slate-950' : 'border border-slate-200'}`}>
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-300">
                        <th className="p-2 border-r border-slate-200 font-bold">Document Name</th>
                        <th className="p-2 border-r border-slate-200 font-bold">Uploaded By</th>
                        <th className="p-2 font-bold text-right">Upload Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(activeProject.documents || []).map((doc, index) => (
                        <tr key={doc.id} className={`border-b border-slate-200 ${index % 2 === 0 ? 'bg-slate-50/50' : ''}`}>
                          <td className="p-2 border-r border-slate-200 font-bold text-slate-800">
                            {doc.name}
                          </td>
                          <td className="p-2 border-r border-slate-200 text-slate-600">
                            {doc.auditTrail?.[0]?.userName || 'Staff Account'}
                          </td>
                          <td className="p-2 text-right text-slate-500">
                            {doc.uploadDate || 'N/A'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Security Audit Trail Log */}
              {includeAuditTrail && (
                <div className="space-y-2 page-break-before-auto">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-1">
                    IV. Security & Compliance Log (Verifiable)
                  </h3>
                  <table className={`w-full text-left border-collapse text-[9px] ${highContrastMode ? 'border-2 border-slate-950' : 'border border-slate-200'}`}>
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-300">
                        <th className="p-2 border-r border-slate-200 font-bold w-[130px]">Timestamp</th>
                        <th className="p-2 border-r border-slate-200 font-bold w-[90px]">Authorized User</th>
                        <th className="p-2 font-bold">Event Action / Audit Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(activeProject.auditTrail || []).slice(0, 15).map((log, index) => (
                        <tr key={log.id} className={`border-b border-slate-200 ${index % 2 === 0 ? 'bg-slate-50/50' : ''}`}>
                          <td className="p-2 border-r border-slate-200 font-mono text-slate-500">{log.timestamp}</td>
                          <td className="p-2 border-r border-slate-200 font-bold text-slate-800">{log.userName}</td>
                          <td className="p-2 text-slate-700 leading-normal">{log.details}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Notes Block */}
              {customNotes && (
                <div className="border border-slate-300 p-4 rounded-xl space-y-1">
                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Executive Directives & General Notes:</span>
                  <p className="text-xs text-slate-800 leading-relaxed italic">{customNotes}</p>
                </div>
              )}

              {/* Dual Authorization Sign-off Section */}
              {includeSignatures && (
                <div className="pt-8 border-t border-slate-300 mt-12 grid grid-cols-2 gap-12 page-break-inside-avoid">
                  <div className="space-y-12">
                    <div className="border-b border-slate-950 pb-1 text-center font-bold text-slate-900">
                      {activeProject.assignedUsers?.[0]?.name || currentUser.name}
                    </div>
                    <div className="text-center text-[10px] text-slate-500 space-y-0.5">
                      <p className="font-bold text-slate-700">PROJECT ENGINEER / MANAGER</p>
                      <p>Purveyols Site Operations Dept</p>
                      <p>Date: _____/_____/2026</p>
                    </div>
                  </div>
                  <div className="space-y-12">
                    <div className="border-b border-slate-950 pb-1 text-center font-bold text-slate-900">
                      {currentUser.role === 'director' ? currentUser.name : '___________________________'}
                    </div>
                    <div className="text-center text-[10px] text-slate-500 space-y-0.5">
                      <p className="font-bold text-slate-700">TECHNICAL DIRECTOR</p>
                      <p>Purveyols Executive Board</p>
                      <p>Date: _____/_____/2026</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )
        ) : (
          activePayment && (
            <div className="space-y-6 text-xs text-slate-800">
              <div className="text-center space-y-1.5 border-b-2 border-slate-950 pb-4">
                <h2 className="text-xl font-black text-slate-900 uppercase tracking-wider">
                  {customTitle || 'PAYMENT DISBURSEMENT VOUCHER'}
                </h2>
                <p className="text-[10px] text-slate-500 font-mono tracking-wide uppercase">
                  OFFICIAL ACCOUNTING INSTRUMENT - PURVEYOLS CONTRACTS
                </p>
              </div>

              {/* Meta details header Grid */}
              <div className="grid grid-cols-2 gap-4">
                <table className="w-full text-left border-collapse text-[10px] border border-slate-300">
                  <tbody>
                    <tr className="border-b border-slate-300">
                      <td className="p-2 bg-slate-50 font-bold text-slate-500 uppercase tracking-wider w-[120px]">Voucher Number</td>
                      <td className="p-2 font-mono font-bold text-slate-900">PV-{activePayment.id}</td>
                    </tr>
                    <tr className="border-b border-slate-300">
                      <td className="p-2 bg-slate-50 font-bold text-slate-500 uppercase tracking-wider">System ID</td>
                      <td className="p-2 font-mono text-slate-800">{activePayment.id}</td>
                    </tr>
                    <tr>
                      <td className="p-2 bg-slate-50 font-bold text-slate-500 uppercase tracking-wider">Date Created</td>
                      <td className="p-2 text-slate-800">{activePayment.dateCreated}</td>
                    </tr>
                  </tbody>
                </table>

                <table className="w-full text-left border-collapse text-[10px] border border-slate-300">
                  <tbody>
                    <tr className="border-b border-slate-300">
                      <td className="p-2 bg-slate-50 font-bold text-slate-500 uppercase tracking-wider w-[120px]">Funding Code</td>
                      <td className="p-2 font-mono text-slate-800">{activePayment.referenceId || 'N/A'}</td>
                    </tr>
                    <tr className="border-b border-slate-300">
                      <td className="p-2 bg-slate-50 font-bold text-slate-500 uppercase tracking-wider">Disbursement Date</td>
                      <td className="p-2 font-bold text-emerald-600">{activePayment.datePaid || 'PENDING DISBURSEMENT'}</td>
                    </tr>
                    <tr>
                      <td className="p-2 bg-slate-50 font-bold text-slate-500 uppercase tracking-wider">Voucher Status</td>
                      <td className="p-2 font-black uppercase text-red-600 tracking-wider font-mono text-[9px]">
                        {activePayment.status}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Payee Particulars */}
              <div className="bg-slate-50 border border-slate-300 p-4 rounded-xl">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 border-b border-slate-200 pb-1">
                  I. Payee Profile & Bank Information
                </h3>
                <div className="grid grid-cols-2 gap-y-2 gap-x-4">
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase font-bold">PAYEE NAME (M/S)</span>
                    <span className="font-extrabold text-slate-900 text-sm">{activePayment.payeeName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase font-bold">PAYMENT CLASS / TYPE</span>
                    <span className="font-bold text-slate-800">{activePayment.moduleType}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-400 block text-[9px] uppercase font-bold">ACCOUNT NUMBER / TRANSACTION IDENTIFIER</span>
                    <span className="font-mono text-slate-900 font-semibold">{activePayment.payeeAccount}</span>
                  </div>
                </div>
              </div>

              {/* Financial Statement & Tax Calculation */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-1">
                  II. Financial Disbursement Ledger
                </h3>
                
                {(() => {
                  const gross = activePayment.amount;
                  const taxPct = parseFloat(taxRate) / 100;
                  const whtAmount = gross * taxPct;
                  const net = gross - whtAmount;

                  return (
                    <div className="space-y-4">
                      <table className={`w-full text-left border-collapse text-[10px] ${highContrastMode ? 'border-2 border-slate-950' : 'border border-slate-200'}`}>
                        <thead>
                          <tr className="bg-slate-100 border-b border-slate-300 font-bold text-slate-900">
                            <th className="p-2 border-r border-slate-200">Description of Expense / Invoice Purpose</th>
                            <th className="p-2 border-r border-slate-200 text-right">Gross (ZMW)</th>
                            <th className="p-2 border-r border-slate-200 text-right">WHT ({taxRate}%)</th>
                            <th className="p-2 text-right">Net Disbursement (ZMW)</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td className="p-3 border-r border-slate-200">
                              <p className="font-bold text-slate-900">{activePayment.title}</p>
                              <p className="text-[9px] text-slate-500 mt-1">Direct funding clearance approved by executive board.</p>
                            </td>
                            <td className="p-3 border-r border-slate-200 text-right font-semibold font-mono text-slate-800">
                              {gross.toLocaleString('.2f')}
                            </td>
                            <td className="p-3 border-r border-slate-200 text-right font-semibold font-mono text-rose-600">
                              - {whtAmount.toLocaleString('.2f')}
                            </td>
                            <td className="p-3 text-right font-black font-mono text-slate-950 text-xs">
                              {net.toLocaleString('.2f')}
                            </td>
                          </tr>
                        </tbody>
                      </table>

                      <div className="border border-slate-300 p-3 bg-slate-50 rounded-lg text-[10px] space-y-1">
                        <span className="text-slate-500 font-bold block uppercase tracking-wider text-[8px]">Amount in Words:</span>
                        <span className="font-extrabold text-slate-900 leading-relaxed block uppercase font-serif">
                          {numberToWords(net)}
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Audit Authorization Trail */}
              {includeAuditTrail && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-1">
                    III. Digital Clearance & Security Signatures
                  </h3>
                  <table className={`w-full text-left border-collapse text-[9px] ${highContrastMode ? 'border-2 border-slate-950' : 'border border-slate-200'}`}>
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-300">
                        <th className="p-2 border-r border-slate-200 font-bold w-[130px]">Timestamp</th>
                        <th className="p-2 border-r border-slate-200 font-bold w-[90px]">Authorized User</th>
                        <th className="p-2 font-bold">Action Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(activePayment.auditTrail || []).map((log, index) => (
                        <tr key={log.id} className={`border-b border-slate-200 ${index % 2 === 0 ? 'bg-slate-50/50' : ''}`}>
                          <td className="p-2 border-r border-slate-200 font-mono text-slate-500">{log.timestamp}</td>
                          <td className="p-2 border-r border-slate-200 font-bold text-slate-800">{log.userName}</td>
                          <td className="p-2 text-slate-700 leading-normal">{log.details}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Custom Notes */}
              {customNotes && (
                <div className="border border-slate-300 p-4 rounded-xl space-y-1">
                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Accountant/Director Directives:</span>
                  <p className="text-xs text-slate-800 leading-relaxed italic">{customNotes}</p>
                </div>
              )}

              {/* Signature Block */}
              {includeSignatures && (
                <div className="pt-8 border-t border-slate-300 mt-12 grid grid-cols-2 gap-12 page-break-inside-avoid">
                  <div className="space-y-12">
                    <div className="border-b border-slate-950 pb-1 text-center font-bold text-slate-900">
                      {currentUser.name}
                    </div>
                    <div className="text-center text-[10px] text-slate-500 space-y-0.5">
                      <p className="font-bold text-slate-700">PREPARED BY (ACCOUNTANT)</p>
                      <p>Finance & Accounts Division</p>
                      <p>Date: _____/_____/2026</p>
                    </div>
                  </div>
                  <div className="space-y-12">
                    <div className="border-b border-slate-950 pb-1 text-center font-bold text-slate-900">
                      ___________________________
                    </div>
                    <div className="text-center text-[10px] text-slate-500 space-y-0.5">
                      <p className="font-bold text-slate-700">APPROVED BY (DIRECTOR)</p>
                      <p>Executive Clearance Office</p>
                      <p>Date: _____/_____/2026</p>
                    </div>
                  </div>

                  <div className="space-y-12 col-span-2 pt-6">
                    <div className="border-b border-slate-950 pb-1 text-center font-bold text-slate-900">
                      ___________________________
                    </div>
                    <div className="text-center text-[10px] text-slate-500 space-y-0.5">
                      <p className="font-bold text-slate-700">PAYEE ACKNOWLEDGEMENT & RECEIPT SIGN-OFF</p>
                      <p>I hereby certify that I have received the net sum specified in this Payment Voucher.</p>
                      <p>Sign Name: ___________________________ | Date Received: _____/_____/2026</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )
        )}

        {/* Printable Footer */}
        {includeFooter && (
          <div className="border-t border-slate-200 mt-12 pt-3 flex justify-between items-center text-[8px] text-slate-400 uppercase tracking-wider font-mono">
            <span>Purveyols Building and Civil Contractors</span>
            <span>CONFIDENTIAL - FOR INTERNAL COMPLIANCE AUDIT ONLY</span>
          </div>
        )}
      </div>

    </div>
  );
}
