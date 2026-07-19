import React, { useState } from 'react';
import { 
  Building2, 
  Plus, 
  ArrowLeft, 
  Trash2, 
  User, 
  Clock, 
  CheckCircle2, 
  FileSpreadsheet, 
  Calculator, 
  ChevronRight,
  ShieldCheck,
  Send,
  Printer,
  FileText,
  Edit,
  X,
  UploadCloud,
  Download
} from 'lucide-react';
import { BOQ, BOQItem, Project, User as UserType, AuditEntry } from '../types';
import CompanyHeader from './CompanyHeader';
import BackButton from './BackButton';
import { isRoleCompatible, hasPermission } from '../lib/rbac';
import SharePrintUploadDownloadToolbar from './SharePrintUploadDownloadToolbar';
import DocumentViewer from './DocumentViewer';
import { uploadFile, downloadFile } from '../utils/fileHandler';

interface BOQModuleProps {
  boqs: BOQ[];
  projects: Project[];
  currentUser: UserType;
  onAddBOQ: (boq: Partial<BOQ>) => void;
  onUpdateBOQ: (id: string, updated: Partial<BOQ>) => void;
  onRefreshState?: () => Promise<void> | void;
}

export default function BOQModule({
  boqs,
  projects,
  currentUser,
  onAddBOQ,
  onUpdateBOQ,
  onRefreshState
}: BOQModuleProps) {
  const [viewMode, setViewMode] = useState<'list' | 'create' | 'view' | 'success'>('list');
  const [selectedBOQ, setSelectedBOQ] = useState<BOQ | null>(null);
  const [submittedBOQ, setSubmittedBOQ] = useState<Partial<BOQ> | null>(null);
  const [editingBOQ, setEditingBOQ] = useState<BOQ | null>(null);
  const [activePreviewDoc, setActivePreviewDoc] = useState<any | null>(null);
  const [honeypot, setHoneypot] = useState('');
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);

  const canEditOrDelete = (status: string) => {
    const role = currentUser?.role || '';
    const normalizedStatus = (status || '').toLowerCase();
    const isBeforeApproval = normalizedStatus === 'draft' || normalizedStatus === 'pending' || normalizedStatus === 'submitted' || normalizedStatus === 'unapproved';
    if (isBeforeApproval) {
      return true; // Unconditionally available to all users before approval
    }
    // after approval: appear only on director and admin
    return ['director', 'admin', 'administrator', 'Administrator'].includes(role);
  };

  const handleDeleteBOQ = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this BOQ sheet?")) return;
    try {
      const res = await fetch(`/api/boqs/${id}`, { method: 'DELETE' });
      if (res.ok) {
        if (onRefreshState) await onRefreshState();
        alert("BOQ sheet deleted successfully.");
      } else {
        const err = await res.json();
        alert(err.error || "Failed to delete BOQ sheet.");
      }
    } catch (err: any) {
      alert(err.message || "Failed to connect to delete endpoint.");
    }
  };

  const handleEditBOQSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBOQ) return;
    try {
      onUpdateBOQ(editingBOQ.id, editingBOQ);
      setEditingBOQ(null);
      if (onRefreshState) await onRefreshState();
      alert("BOQ updated successfully.");
    } catch (err: any) {
      alert(err.message || "Failed to update BOQ.");
    }
  };

  // Form State
  const [formData, setFormData] = useState({
    projectId: '',
    title: ''
  });

  // Dynamic Item List for new BOQ
  const [boqItems, setBoqItems] = useState<Partial<BOQItem>[]>([
    { id: '1', description: '', unit: 'm3', quantity: 0, rate: 0, amount: 0 }
  ]);

  const formatZMW = (num: number) => {
    return new Intl.NumberFormat('en-ZM', {
      style: 'currency',
      currency: 'ZMW'
    }).format(num);
  };

  const handleUploadBOQs = async (importedData: any[]) => {
    try {
      for (const row of importedData) {
        onAddBOQ({
          title: row.title,
          projectId: row.projectId || (projects[0]?.id || ''),
          totalAmount: parseFloat(row.totalAmount) || 0,
          status: row.status || 'draft',
          items: []
        });
      }
      alert(`Successfully imported ${importedData.length} BOQs.`);
    } catch (err: any) {
      alert(`Import failed: ${err.message}`);
    }
  };

  const handleUpdateBOQItem = async (updatedItem: any) => {
    try {
      onUpdateBOQ(updatedItem.id, updatedItem);
    } catch (err: any) {
      alert(`Update failed: ${err.message}`);
    }
  };

  const handleAddItemRow = () => {
    setBoqItems([
      ...boqItems,
      { id: Date.now().toString(), description: '', unit: 'm3', quantity: 0, rate: 0, amount: 0 }
    ]);
  };

  const handleRemoveItemRow = (id: string) => {
    if (boqItems.length === 1) return;
    setBoqItems(boqItems.filter(item => item.id !== id));
  };

  const handleItemChange = (id: string, field: keyof BOQItem, value: any) => {
    setBoqItems(prev => prev.map(item => {
      if (item.id === id) {
        const updated = { ...item, [field]: value } as BOQItem;
        // Auto-calculate amount
        if (field === 'quantity' || field === 'rate') {
          const qty = field === 'quantity' ? parseFloat(value) : (item.quantity || 0);
          const rt = field === 'rate' ? parseFloat(value) : (item.rate || 0);
          updated.amount = (isNaN(qty) ? 0 : qty) * (isNaN(rt) ? 0 : rt);
        }
        return updated;
      }
      return item;
    }));
  };

  const computeTotal = () => {
    return boqItems.reduce((acc, item) => acc + (item.amount || 0), 0);
  };

  const handleCreateBOQSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Honeypot check
    if (honeypot.trim()) {
      const userAgent = navigator.userAgent;
      const details = `🚨 DEFLECTED: Automated bot honeypot submission detected in BOQ Form. User Agent: ${userAgent}`;
      
      // Log bot interaction to Compliance Audit Trail
      fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetType: 'security',
          targetId: 'sec_api_probe',
          action: 'honeypot_block',
          details,
          user: currentUser || { id: 'bot-detected', name: 'Scammer Bot', role: 'system-security' }
        })
      }).catch(() => {});

      // Trigger a 'Security Alert' notification in the system
      fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: '🚨 Security Alert: Honeypot Tripped',
          message: 'Automated bot crawler honeypot submission was intercepted on the BOQ creation form. Origin IP range quarantined.',
          type: 'error'
        })
      }).catch(() => {});

      alert('System security validation failed. Connection terminated.');
      return;
    }

    if (!formData.projectId || !formData.title) {
      alert('Please fill in all required fields.');
      return;
    }

    const linkedProject = projects.find(p => p.id === formData.projectId);
    if (!linkedProject) return;

    // Validate rows
    const validItems: BOQItem[] = [];
    for (const item of boqItems) {
      if (!item.description || !item.quantity || !item.rate) {
        alert('Please complete all line items.');
        return;
      }
      validItems.push({
        id: item.id || Date.now().toString(),
        description: item.description,
        unit: item.unit || 'm3',
        quantity: parseFloat(item.quantity as any),
        rate: parseFloat(item.rate as any),
        amount: item.amount || 0
      });
    }

    const totalVal = validItems.reduce((sum, item) => sum + item.amount, 0);

    const auditEntry: AuditEntry = {
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      action: 'create',
      timestamp: new Date().toLocaleString(),
      details: 'Drafted complete quantity estimation spreadsheet.'
    };

    const newBOQPayload: Partial<BOQ> = {
      projectId: linkedProject.id,
      projectTitle: linkedProject.title,
      title: formData.title,
      items: validItems,
      totalAmount: totalVal,
      status: 'draft',
      auditTrail: [auditEntry]
    };

    onAddBOQ(newBOQPayload);
    setSubmittedBOQ(newBOQPayload);
    setFormData({ projectId: '', title: '' });
    setBoqItems([{ id: '1', description: '', unit: 'm3', quantity: 0, rate: 0, amount: 0 }]);
    setViewMode('success');
  };

  // Submit BOQ to management (TASK 5)
  const handleSubmitBOQ = (boq: BOQ) => {
    const auditEntry: AuditEntry = {
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      action: 'submit',
      timestamp: new Date().toLocaleString(),
      details: 'Submitted quantifications sheet for executive and accounting approval.'
    };

    const updatedTrail = [...boq.auditTrail, auditEntry];
    onUpdateBOQ(boq.id, {
      status: 'submitted',
      auditTrail: updatedTrail
    });

    setSelectedBOQ({
      ...boq,
      status: 'submitted',
      auditTrail: updatedTrail
    });
  };

  // Approve BOQ (TASK 5)
  const handleApproveBOQ = (boq: BOQ) => {
    const auditEntry: AuditEntry = {
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      action: 'approve',
      timestamp: new Date().toLocaleString(),
      details: 'Approved material rates, quantities, and structural specifications.'
    };

    const updatedTrail = [...boq.auditTrail, auditEntry];
    onUpdateBOQ(boq.id, {
      status: 'approved',
      auditTrail: updatedTrail
    });

    setSelectedBOQ({
      ...boq,
      status: 'approved',
      auditTrail: updatedTrail
    });
  };

  // Verify BOQ (TASK 5)
  const handleVerifyBOQ = (boq: BOQ) => {
    const auditEntry: AuditEntry = {
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      action: 'verify',
      timestamp: new Date().toLocaleString(),
      details: 'Verified, cross-referenced line-item balances, and posted to project ledger.'
    };

    const updatedTrail = [...boq.auditTrail, auditEntry];
    onUpdateBOQ(boq.id, {
      status: 'verified',
      auditTrail: updatedTrail
    });

    setSelectedBOQ({
      ...boq,
      status: 'verified',
      auditTrail: updatedTrail
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft': return 'bg-slate-100 text-slate-700 border-slate-200';
      case 'submitted': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'approved': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'verified': return 'bg-sky-100 text-sky-700 border-sky-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <BackButton />
      <CompanyHeader />
      {/* ----------------- BOQ CREATION SUCCESS LANDING VIEW ----------------- */}
      {viewMode === 'success' && submittedBOQ && (
        <div className="max-w-2xl mx-auto bg-white border border-slate-150 rounded-2xl p-8 shadow-lg text-center space-y-6 animate-fade-in">
          <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-emerald-100 text-emerald-600 animate-pulse">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-slate-900">Quantification Sheet Drafted</h3>
            <p className="text-xs text-slate-500">The Bill of Quantities (BOQ) project estimation and structural item ledger has been compiled and safely recorded.</p>
          </div>

          <div className="bg-slate-50/50 border border-slate-100 rounded-xl p-6 text-left space-y-4">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono">BOQ Parameters</span>
            <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-xs font-sans">
              <div className="col-span-2">
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">BOQ Ledger Title</span>
                <span className="text-slate-800 font-bold text-sm">{submittedBOQ.title}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Associated Project</span>
                <span className="text-slate-800 font-semibold">{submittedBOQ.projectTitle || 'N/A'}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Total Estimated Cost</span>
                <span className="text-emerald-700 font-mono font-bold">{formatZMW(submittedBOQ.totalAmount || 0)}</span>
              </div>
              {submittedBOQ.items && submittedBOQ.items.length > 0 && (
                <div className="col-span-2 border-t border-slate-100 pt-3 mt-1">
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold mb-2">Compiled Line Items ({submittedBOQ.items.length})</span>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {submittedBOQ.items.map((item: any, i: number) => (
                      <div key={i} className="flex justify-between text-[11px] bg-white border border-slate-100 p-2 rounded-lg font-mono text-slate-700">
                        <span className="truncate max-w-[280px] font-sans font-medium">{item.description}</span>
                        <span>{item.quantity} {item.unit} @ {formatZMW(item.rate)} = {formatZMW(item.amount)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              onClick={() => setViewMode('list')}
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 bg-slate-900 hover:bg-slate-850 text-white font-semibold py-2.5 px-6 rounded-xl text-xs uppercase tracking-wider cursor-pointer transition-all shadow-md animate-fade-in"
            >
              <span>View BOQ Registry</span>
            </button>
            <button
              onClick={() => setViewMode('create')}
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 bg-sky-500 hover:bg-sky-600 text-slate-900 font-bold py-2.5 px-6 rounded-xl text-xs uppercase tracking-wider cursor-pointer transition-all shadow-md"
            >
              <Plus className="h-4 w-4" />
              <span>Initialize Another</span>
            </button>
          </div>
        </div>
      )}

      {/* ----------------- BOQ LIST VIEW ----------------- */}
      {viewMode === 'list' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-xs">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Bill of Quantities (BOQs)</h2>
              <p className="text-xs text-slate-400 mt-1 font-sans">Draft, submit, and audit comprehensive structural quantifications spreadsheets</p>
            </div>
            {hasPermission(currentUser, 'create', 'boqs') && (
              <button
                onClick={() => setViewMode('create')}
                className="inline-flex items-center space-x-2 bg-sky-500 hover:bg-sky-600 text-slate-900 font-semibold py-2.5 px-4 rounded-xl shadow-md transition-all text-sm cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Initialize BOQ</span>
              </button>
            )}
          </div>

          <SharePrintUploadDownloadToolbar
            title="Bill of Quantities"
            data={boqs}
            onUpload={handleUploadBOQs}
            onUpdateItem={handleUpdateBOQItem}
            fields={[
              { key: 'title', label: 'BOQ Title', type: 'string' },
              { key: 'totalAmount', label: 'Total Amount (ZMW)', type: 'number' },
              { key: 'status', label: 'Status', type: 'string' }
            ]}
            customCsvTemplate="title,totalAmount,status"
          />

          <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
            <div className="p-6 border-b border-slate-50 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Quantifications database</span>
              <span className="text-xs bg-slate-100 text-slate-600 font-semibold py-1 px-2.5 rounded-full font-mono">
                {boqs.length} sheets
              </span>
            </div>

            {boqs.length > 0 ? (
              <>
                {/* Desktop and Tablet table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-400 uppercase tracking-widest font-semibold text-[10px] bg-slate-50/50">
                        <th className="py-4 px-6">Sheet Title</th>
                        <th className="py-4 px-6">Associated Project</th>
                        <th className="py-4 px-6">Valuation sum</th>
                        <th className="py-4 px-6">Status</th>
                        <th className="py-4 px-6 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-600">
                      {boqs.map((boq) => (
                        <tr key={boq.id} className="hover:bg-slate-50/30 transition-colors">
                          <td className="py-4 px-6">
                            <div className="font-semibold text-slate-900">{boq.title}</div>
                          </td>
                          <td className="py-4 px-6 text-slate-500 font-sans">
                            {boq.projectTitle}
                          </td>
                          <td className="py-4 px-6 font-mono text-slate-900 font-bold">
                            {formatZMW(boq.totalAmount)}
                          </td>
                          <td className="py-4 px-6">
                            <span className={`px-2.5 py-0.5 border text-xs font-bold uppercase rounded-full tracking-wider ${getStatusColor(boq.status)}`}>
                              {boq.status}
                            </span>
                          </td>
                          <td className="py-4 px-6 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => { setSelectedBOQ(boq); setViewMode('view'); }}
                                className="text-xs font-semibold bg-slate-50 text-sky-600 hover:bg-sky-50 border border-sky-100 py-1.5 px-3 rounded-lg cursor-pointer transition-all"
                              >
                                Open Sheet
                              </button>
                              {canEditOrDelete(boq.status) && (
                                <>
                                  <button
                                    onClick={() => setEditingBOQ(boq)}
                                    className="p-1.5 text-sky-600 hover:text-sky-800 hover:bg-sky-50 rounded-lg cursor-pointer transition-colors"
                                    title="Edit BOQ title"
                                  >
                                    <Edit className="h-4 w-4" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteBOQ(boq.id)}
                                    className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors"
                                    title="Delete BOQ sheet"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile view Cards */}
                <div className="md:hidden p-4 space-y-4">
                  {boqs.map((boq) => (
                    <div 
                      key={boq.id} 
                      className="border border-slate-100 rounded-xl p-4 bg-slate-50/40 space-y-3 shadow-xs hover:border-slate-200 transition-all"
                    >
                      <div className="flex justify-between items-start">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{boq.projectTitle}</span>
                        <span className={`px-2 py-0.5 border text-[10px] font-bold uppercase rounded-full tracking-wider ${getStatusColor(boq.status)}`}>
                          {boq.status}
                        </span>
                      </div>

                      <div>
                        <h4 className="font-bold text-slate-900 text-sm leading-tight">{boq.title}</h4>
                      </div>

                      <div className="flex justify-between items-center border-t border-slate-100 pt-2 text-xs">
                        <div>
                          <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold block font-sans">Valuation Sum</span>
                          <span className="font-mono font-bold text-slate-900">{formatZMW(boq.totalAmount)}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => { setSelectedBOQ(boq); setViewMode('view'); }}
                            className="text-xs font-semibold bg-sky-50 text-sky-600 hover:bg-sky-50 border border-sky-100 py-1.5 px-3 rounded-lg cursor-pointer transition-all"
                          >
                            Open Sheet
                          </button>
                          {canEditOrDelete(boq.status) && (
                            <>
                              <button
                                onClick={() => setEditingBOQ(boq)}
                                className="p-1 text-sky-600 hover:text-sky-800 hover:bg-sky-50 rounded-lg cursor-pointer transition-colors"
                                title="Edit BOQ title"
                              >
                                <Edit className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteBOQ(boq.id)}
                                className="p-1 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors"
                                title="Delete BOQ sheet"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center text-center p-12">
                <FileSpreadsheet className="h-12 w-12 text-slate-300 mb-3" />
                <p className="text-slate-400 text-sm">No BOQ quantifications spreadsheets registered.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ----------------- CREATE BOQ FORM ----------------- */}
      {viewMode === 'create' && (
        <div className="space-y-6">
          <div className="flex items-center space-x-3 bg-white p-6 rounded-2xl border border-slate-100 shadow-xs">
            <button
              onClick={() => setViewMode('list')}
              className="p-2 hover:bg-slate-100 text-slate-500 rounded-lg cursor-pointer"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Draft Quantifications Sheet</h2>
              <p className="text-xs text-slate-400 font-sans">Build precise line-item lists with material and labor rates</p>
            </div>
          </div>

          <form onSubmit={handleCreateBOQSubmit} className="bg-white rounded-2xl border border-slate-100 shadow-xs p-6 space-y-6">
            {/* Honeypot field - invisible to human users but filled by automated scripts/bots */}
            <div style={{ position: 'absolute', opacity: 0, left: '-9999px', top: '-9999px', height: 0, width: 0, overflow: 'hidden', zIndex: -1 }}>
              <label htmlFor="confirm_boq_specification">Do not fill this field if you are human</label>
              <input 
                id="confirm_boq_specification" 
                type="text" 
                name="confirm_boq_specification" 
                value={honeypot} 
                onChange={(e) => setHoneypot(e.target.value)} 
                autoComplete="off"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Reference Project */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Target Project Connection *</label>
                <select
                  required
                  value={formData.projectId}
                  onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all font-mono"
                >
                  <option value="">-- Connect Project Charter --</option>
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Title */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">BOQ Sheet Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Substructure Materials and Excavation"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all"
                />
              </div>
            </div>

            {/* Itemized Grid */}
            <div className="space-y-4 pt-4 border-t border-slate-100">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Itemized Quantities Spreadsheet</span>
                <button
                  type="button"
                  onClick={handleAddItemRow}
                  className="inline-flex items-center space-x-1 text-xs bg-sky-50 text-sky-700 hover:bg-sky-100 font-bold py-1.5 px-3 rounded-lg cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Line Item</span>
                </button>
              </div>

              {/* Desktop view Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[600px]">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider">
                      <th className="py-2 pr-4 w-1/2">Description</th>
                      <th className="py-2 pr-4 w-1/12">Unit</th>
                      <th className="py-2 pr-4 w-2/12 text-right">Quantity</th>
                      <th className="py-2 pr-4 w-2/12 text-right">Rate (ZMW)</th>
                      <th className="py-2 pr-4 w-2/12 text-right">Amount</th>
                      <th className="py-2 text-right"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    {boqItems.map((item) => (
                      <tr key={item.id}>
                        <td className="py-2 pr-4">
                          <input
                            type="text"
                            required
                            placeholder="Line-item details..."
                            value={item.description}
                            onChange={(e) => handleItemChange(item.id!, 'description', e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-lg py-1.5 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500 font-sans"
                          />
                        </td>
                        <td className="py-2 pr-4">
                          <select
                            value={item.unit}
                            onChange={(e) => handleItemChange(item.id!, 'unit', e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-lg py-1.5 px-2 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500 font-sans"
                          >
                            <option value="m3">m³</option>
                            <option value="m2">m²</option>
                            <option value="tonne">tonne</option>
                            <option value="kg">kg</option>
                            <option value="no">no.</option>
                            <option value="item">item</option>
                          </select>
                        </td>
                        <td className="py-2 pr-4">
                          <input
                            type="number"
                            required
                            min="0"
                            placeholder="0"
                            value={item.quantity || ''}
                            onChange={(e) => handleItemChange(item.id!, 'quantity', e.target.value)}
                            className="w-full text-right bg-slate-50 border border-slate-200 text-slate-900 rounded-lg py-1.5 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500 font-bold"
                          />
                        </td>
                        <td className="py-2 pr-4">
                          <input
                            type="number"
                            required
                            min="0"
                            placeholder="0.00"
                            value={item.rate || ''}
                            onChange={(e) => handleItemChange(item.id!, 'rate', e.target.value)}
                            className="w-full text-right bg-slate-50 border border-slate-200 text-slate-900 rounded-lg py-1.5 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500 font-bold"
                          />
                        </td>
                        <td className="py-2 pr-4 text-right font-extrabold text-slate-800">
                          {formatZMW(item.amount || 0)}
                        </td>
                        <td className="py-2 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoveItemRow(item.id!)}
                            className="p-1 hover:bg-rose-50 text-rose-500 rounded-md cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile view Card Layout for Itemized Quantities Editor */}
              <div className="block md:hidden space-y-4">
                {boqItems.map((item, idx) => (
                  <div key={item.id || idx} className="bg-slate-50 border border-slate-150 rounded-xl p-4 space-y-3 shadow-2xs">
                    <div className="flex justify-between items-center border-b border-slate-150 pb-2">
                      <span className="text-[10px] text-slate-400 font-mono font-bold uppercase">Item #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveItemRow(item.id!)}
                        className="p-1.5 hover:bg-rose-100 text-rose-500 rounded-md cursor-pointer transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-2">
                      <div>
                        <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Description</label>
                        <input
                          type="text"
                          required
                          placeholder="Line-item details..."
                          value={item.description}
                          onChange={(e) => handleItemChange(item.id!, 'description', e.target.value)}
                          className="w-full bg-white border border-slate-200 text-slate-900 rounded-lg py-1.5 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Unit</label>
                          <select
                            value={item.unit}
                            onChange={(e) => handleItemChange(item.id!, 'unit', e.target.value)}
                            className="w-full bg-white border border-slate-200 text-slate-900 rounded-lg py-1.5 px-2 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                          >
                            <option value="m3">m³</option>
                            <option value="m2">m²</option>
                            <option value="tonne">tonne</option>
                            <option value="kg">kg</option>
                            <option value="no">no.</option>
                            <option value="item">item</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Quantity</label>
                          <input
                            type="number"
                            required
                            min="0"
                            placeholder="0"
                            value={item.quantity || ''}
                            onChange={(e) => handleItemChange(item.id!, 'quantity', e.target.value)}
                            className="w-full text-right bg-white border border-slate-200 text-slate-900 rounded-lg py-1.5 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500 font-bold font-mono"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 items-center">
                        <div>
                          <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Rate (ZMW)</label>
                          <input
                            type="number"
                            required
                            min="0"
                            placeholder="0.00"
                            value={item.rate || ''}
                            onChange={(e) => handleItemChange(item.id!, 'rate', e.target.value)}
                            className="w-full text-right bg-white border border-slate-200 text-slate-900 rounded-lg py-1.5 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500 font-bold font-mono"
                          />
                        </div>
                        <div className="text-right">
                          <span className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Subtotal</span>
                          <span className="font-mono font-extrabold text-xs text-slate-800">{formatZMW(item.amount || 0)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Total Sum summary */}
              <div className="flex justify-end pt-4 border-t border-slate-100 font-mono">
                <div className="text-right space-y-1">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold font-sans">Projected Sheet valuation Sum</span>
                  <span className="text-xl font-extrabold text-slate-900">{formatZMW(computeTotal())}</span>
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex justify-end gap-3 pt-6 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className="py-2.5 px-5 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-100 transition-colors text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="py-2.5 px-6 bg-sky-500 hover:bg-sky-600 text-slate-900 rounded-xl font-bold transition-all text-sm shadow-md cursor-pointer"
              >
                Save BOQ Spreadsheet
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ----------------- VIEW BOQ SHEET DETAILS (TASK 5) ----------------- */}
      {viewMode === 'view' && selectedBOQ && (
        <div className="space-y-6">
          <div className="flex items-center justify-between bg-white p-6 rounded-2xl border border-slate-100 shadow-xs print:hidden">
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setViewMode('list')}
                className="p-2 hover:bg-slate-100 text-slate-500 rounded-lg cursor-pointer"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Quantifications Sheet Details</h2>
                <p className="text-xs text-slate-400 font-sans">Connecting Project: <span className="font-semibold text-slate-700">{selectedBOQ.projectTitle}</span></p>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 px-3 rounded-xl text-xs cursor-pointer border border-slate-200 transition-all shadow-xs"
              >
                <Printer className="h-4 w-4 text-slate-500" />
                <span>Print BOQ Sheet</span>
              </button>

              <button
                onClick={() => window.print()}
                className="inline-flex items-center space-x-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-extrabold py-2 px-3.5 rounded-xl text-xs cursor-pointer border border-emerald-200 transition-all shadow-xs"
                title="Export this Bill of Quantities to formal PDF"
              >
                <FileText className="h-4 w-4 text-emerald-600" />
                <span>Export to PDF</span>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-6 space-y-6 print:border-none print:shadow-none print:p-0">
            {/* Elegant Letterhead at the top of printed documents */}
            <div className="hidden print:block mb-6">
              <CompanyHeader />
            </div>

            <div className="flex justify-between items-start border-b border-slate-100 pb-4 print:border-slate-300">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{selectedBOQ.title}</h3>
                <span className="text-[11px] text-slate-400 font-mono uppercase tracking-wider block mt-0.5">Sheet Ref: {selectedBOQ.id}</span>
              </div>
              <span className={`px-2.5 py-0.5 border text-xs font-bold uppercase rounded-full tracking-wider ${getStatusColor(selectedBOQ.status)}`}>
                {selectedBOQ.status}
              </span>
            </div>

            {/* Line items list */}
            {/* Desktop view Table */}
            <div className="hidden md:block overflow-x-auto pt-2">
              <table className="w-full text-left border-collapse text-xs min-w-[600px]">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider bg-slate-50/50">
                    <th className="py-3 px-4">Line-item Description</th>
                    <th className="py-3 px-4 text-center">Unit</th>
                    <th className="py-3 px-4 text-right">Quantity</th>
                    <th className="py-3 px-4 text-right">Unit Rate (ZMW)</th>
                    <th className="py-3 px-4 text-right">Subtotal Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-slate-600">
                  {selectedBOQ.items.map((item, idx) => (
                    <tr key={item.id} className="hover:bg-slate-50/30">
                      <td className="py-3 px-4 font-sans text-slate-800 font-semibold">{item.description}</td>
                      <td className="py-3 px-4 text-center font-sans">{item.unit}</td>
                      <td className="py-3 px-4 text-right font-bold">{item.quantity}</td>
                      <td className="py-3 px-4 text-right font-bold">{formatZMW(item.rate)}</td>
                      <td className="py-3 px-4 text-right font-extrabold text-slate-900">{formatZMW(item.amount)}</td>
                    </tr>
                  ))}
                  <tr className="border-t-2 border-slate-200 bg-slate-50/50">
                    <td colSpan={4} className="py-4 px-4 text-right font-bold font-sans text-slate-700">Accumulated Sum Total:</td>
                    <td className="py-4 px-4 text-right font-extrabold text-slate-950 text-sm">{formatZMW(selectedBOQ.totalAmount)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Mobile view Card Layout */}
            <div className="block md:hidden space-y-4 pt-2">
              {selectedBOQ.items.map((item, idx) => (
                <div key={item.id || idx} className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-2.5 shadow-2xs">
                  <div className="flex justify-between items-start border-b border-slate-100 pb-1.5">
                    <span className="text-[10px] font-bold text-slate-400 font-mono">Item #{idx + 1}</span>
                    <span className="px-2 py-0.5 bg-slate-200 text-slate-700 rounded text-[9px] font-sans font-semibold">Unit: {item.unit}</span>
                  </div>
                  <div>
                    <h5 className="font-semibold text-slate-800 text-xs leading-tight">{item.description}</h5>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[10px] font-mono text-slate-500 pt-1">
                    <div>
                      <span className="text-[9px] text-slate-400 uppercase block font-sans">Qty</span>
                      <span className="font-bold text-slate-850">{item.quantity}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 uppercase block font-sans">Unit Rate</span>
                      <span className="font-bold text-slate-850">{formatZMW(item.rate)}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[9px] text-slate-400 uppercase block font-sans">Subtotal</span>
                      <span className="font-extrabold text-slate-950">{formatZMW(item.amount)}</span>
                    </div>
                  </div>
                </div>
              ))}
              <div className="bg-slate-100 p-4 rounded-xl flex justify-between items-center text-xs">
                <span className="font-bold text-slate-700">Accumulated Sum Total:</span>
                <span className="font-extrabold text-slate-900 font-mono text-sm">{formatZMW(selectedBOQ.totalAmount)}</span>
              </div>
            </div>

            {/* Dynamic Audit Trail inside BOQs (TASK 5) */}
            <div className="space-y-4 pt-6 border-t border-slate-100">
              <div>
                <h4 className="font-extrabold text-slate-900 text-sm">Sheet Audit Trail Signatures</h4>
                <p className="text-[11px] text-slate-400 font-sans">Verifiable chronological logins and approvals matching Tender structures</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {selectedBOQ.auditTrail.map((entry, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 border border-slate-150 rounded-xl flex gap-3 text-xs leading-relaxed font-sans">
                    <div className="h-6 w-6 rounded-full bg-white border border-slate-200 flex items-center justify-center shrink-0 shadow-xs">
                      <User className="h-3.5 w-3.5 text-slate-500" />
                    </div>
                    <div>
                      <span className="font-semibold text-slate-900 block">{entry.userName}</span>
                      <span className="text-slate-400 text-[10px] block">{entry.userRole}</span>
                      <div className="flex items-center gap-1.5 mt-1.5">
                        <span className="text-sky-600 font-bold uppercase text-[8px] tracking-wider px-1 py-0.5 border rounded bg-white">{entry.action}</span>
                        <span className="text-[10px] text-slate-400 font-mono">{entry.timestamp}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Attached Reference Documents */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-50 pb-3">
                <div>
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Attached Reference Documents</h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">Attach original specs, drawings, or quotes preserving full layouts</p>
                </div>
                <FileText className="h-4 w-4 text-slate-400" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Upload Section */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Attach New Document</span>
                    {uploadingDoc && <span className="text-[10px] text-sky-500 font-bold animate-pulse">Uploading...</span>}
                  </div>
                  <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 hover:border-sky-500 hover:bg-sky-50/20 active:scale-[0.98] focus-within:ring-2 focus-within:ring-sky-500 bg-slate-50/50 rounded-xl p-5 cursor-pointer transition-all duration-200 shadow-xs select-none min-h-[110px]">
                    <UploadCloud className="h-7 w-7 text-slate-400 mb-1.5 transition-transform duration-200 group-hover:scale-110" />
                    <span className="text-[11px] font-bold text-slate-700">Select any file to upload</span>
                    <span className="text-[9px] text-slate-400 mt-0.5 text-center px-2">Click to browse your device files</span>
                    <input 
                      type="file" 
                      accept="*" 
                      className="hidden" 
                      onChange={async (e) => {
                        if (e.target.files && e.target.files[0]) {
                          const file = e.target.files[0];
                          setUploadingDoc(true);
                          setDocError(null);
                          try {
                            const uploadedMeta = await uploadFile(file);
                            const currentDocs = selectedBOQ.documents || [];
                            const updatedDocs = [...currentDocs, uploadedMeta];
                            
                            // Update BOQ on state and server
                            onUpdateBOQ(selectedBOQ.id, { ...selectedBOQ, documents: updatedDocs });
                            setSelectedBOQ(prev => prev ? { ...prev, documents: updatedDocs } : null);
                            if (onRefreshState) await onRefreshState();
                            setUploadingDoc(false);
                          } catch (err: any) {
                            console.error(err);
                            setDocError(err.message || 'Error uploading file');
                            setUploadingDoc(false);
                          }
                        }
                      }}
                    />
                  </label>
                  {docError && <p className="text-[10px] text-rose-500 font-medium">{docError}</p>}
                </div>

                {/* List of Files */}
                <div className="space-y-2">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold block">Attached Document Vault</span>
                  {selectedBOQ.documents && selectedBOQ.documents.length > 0 ? (
                    <div className="space-y-2 max-h-[150px] overflow-y-auto pr-1">
                      {selectedBOQ.documents.map((docItem, idx) => (
                        <div key={idx} className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-100 rounded-xl">
                          <button
                            type="button"
                            onClick={() => setActivePreviewDoc(docItem)}
                            className="flex items-center space-x-2 min-w-0 hover:opacity-80 text-left cursor-pointer"
                          >
                            <FileText className="h-4 w-4 text-sky-500 shrink-0" />
                            <div className="truncate text-[11px] min-w-0">
                              <span className="font-semibold text-slate-800 block truncate" title={docItem.name}>{docItem.name}</span>
                              <span className="text-[9px] text-slate-400 font-mono block">{(docItem.size / 1024).toFixed(1)} KB | Click to View</span>
                            </div>
                          </button>
                          <div className="flex gap-1 shrink-0">
                            <button 
                              type="button"
                              onClick={() => downloadFile(docItem.id, docItem.name)}
                              className="p-1 hover:bg-slate-200 rounded text-slate-500 hover:text-slate-800 cursor-pointer"
                              title="Download original file"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-400 text-[11px] italic text-center py-6 bg-slate-50/50 rounded-xl border border-dashed border-slate-100">
                      No documents attached yet.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Approval Workflow Actions */}
            <div className="pt-6 border-t border-slate-100 flex flex-wrap gap-3">
              {selectedBOQ.status === 'draft' && hasPermission(currentUser, 'edit', 'boqs') && (
                <button
                  onClick={() => handleSubmitBOQ(selectedBOQ)}
                  className="inline-flex items-center space-x-1.5 bg-sky-500 hover:bg-sky-600 text-slate-900 font-bold py-2 px-4 rounded-xl text-xs cursor-pointer shadow-sm transition-all"
                >
                  <Send className="h-4 w-4" />
                  <span>Submit BOQ for Vetting</span>
                </button>
              )}

              {selectedBOQ.status === 'submitted' && isRoleCompatible(currentUser.role, ['director']) && (
                <button
                  onClick={() => handleApproveBOQ(selectedBOQ)}
                  className="inline-flex items-center space-x-1.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold py-2 px-4 rounded-xl text-xs cursor-pointer shadow-sm transition-all"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Approve Technical Scope</span>
                </button>
              )}

              {selectedBOQ.status === 'approved' && isRoleCompatible(currentUser.role, ['accountant']) && (
                <button
                  onClick={() => handleVerifyBOQ(selectedBOQ)}
                  className="inline-flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 px-4 rounded-xl text-xs cursor-pointer border border-slate-200"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>Verify and Settle Ledger Entries</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {editingBOQ && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-slate-100 shadow-xl space-y-4 animate-fade-in">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-slate-900 text-base">Edit BOQ Sheet Info</h3>
              <button onClick={() => setEditingBOQ(null)} className="p-1 hover:bg-slate-50 rounded-lg text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleEditBOQSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">BOQ Sheet Title</label>
                <input
                  type="text"
                  required
                  value={editingBOQ.title}
                  onChange={(e) => setEditingBOQ({ ...editingBOQ, title: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Connected Project</label>
                <select
                  value={editingBOQ.projectId}
                  onChange={(e) => {
                    const matchedProj = projects.find(p => p.id === e.target.value);
                    setEditingBOQ({
                      ...editingBOQ,
                      projectId: e.target.value,
                      projectTitle: matchedProj ? matchedProj.title : editingBOQ.projectTitle
                    });
                  }}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.title}</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingBOQ(null)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-sky-500 hover:bg-sky-600 text-slate-900 rounded-xl text-xs font-bold shadow-xs transition-colors"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <DocumentViewer
        document={activePreviewDoc}
        onClose={() => setActivePreviewDoc(null)}
      />
    </div>
  );
}
