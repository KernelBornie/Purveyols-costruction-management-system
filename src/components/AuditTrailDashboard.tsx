import React, { useState, useMemo } from 'react';
import { 
  ShieldCheck, 
  Search, 
  Clock, 
  User, 
  Building2, 
  FileText, 
  Briefcase, 
  Eye, 
  Download, 
  CheckCircle, 
  Edit3, 
  PlusCircle, 
  Printer, 
  Filter, 
  FileCheck,
  AlertCircle,
  FileCode,
  Calendar,
  Layers,
  ArrowRight,
  Truck
} from 'lucide-react';
import { SystemState, AuditEntry, UploadedFile, UserRole } from '../types';
import api from '../api/axios';
import ActivityHeatmap from './ActivityHeatmap';

interface AuditTrailDashboardProps {
  state: SystemState;
  currentUser: any;
}

export default function AuditTrailDashboard({ state, currentUser }: AuditTrailDashboardProps) {
  const [activeSubTab, setActiveSubTab] = useState<'explorer' | 'global'>('explorer');
  const [selectedCategory, setSelectedCategory] = useState<'boq' | 'tender' | 'project' | 'document' | 'security' | 'delivery'>('boq');
  const [selectedItemId, setSelectedItemId] = useState<string>('');
  const [actionFilter, setActionFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [simulationAlert, setSimulationAlert] = useState<string | null>(null);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);

  const handleSimulateAttack = async (attackType: string) => {
    if (isSimulating) return;
    setIsSimulating(true);
    setSimulationAlert(null);
    try {
      const response = await api.post('/api/audit/simulate-attack', {
        attackType,
        user: currentUser
      });
      if (response.data.success) {
        setSimulationAlert(response.data.entry.details);
        // Auto select security category & the correct item
        setSelectedCategory('security');
        setSelectedItemId(response.data.entry.targetId);
        setActiveSubTab('explorer');
        
        // Hide banner after 8 seconds
        setTimeout(() => {
          setSimulationAlert(null);
        }, 8000);
      }
    } catch (err) {
      console.error('Failed to simulate threat attack', err);
    } finally {
      setIsSimulating(false);
    }
  };

  // Gather all uploaded files attached across boqs, tenders, projects, and delivery notes
  const allUploadedFiles = useMemo(() => {
    const files: { file: UploadedFile; parentType: string; parentName: string; parentId: string }[] = [];
    
    // Tenders
    if (state.tenders) {
      state.tenders.forEach(t => {
        if (t.documents) {
          t.documents.forEach(d => {
            files.push({ file: d, parentType: 'Tender', parentName: t.title, parentId: t.id });
          });
        }
      });
    }

    // Projects
    if (state.projects) {
      state.projects.forEach(p => {
        if (p.documents) {
          p.documents.forEach(d => {
            files.push({ file: d, parentType: 'Project', parentName: p.name, parentId: p.id });
          });
        }
      });
    }

    // BOQs
    if (state.boqs) {
      state.boqs.forEach(b => {
        if (b.documents) {
          b.documents.forEach(d => {
            files.push({ file: d, parentType: 'BOQ', parentName: b.title || 'Untitled BOQ', parentId: b.id });
          });
        }
      });
    }

    // Delivery Notes
    if (state.deliveryNotes) {
      state.deliveryNotes.forEach(dn => {
        if (dn.documents) {
          dn.documents.forEach(d => {
            files.push({ file: d, parentType: 'Delivery Note', parentName: `DN: ${dn.number}`, parentId: dn.id });
          });
        }
      });
    }

    return files;
  }, [state.tenders, state.projects, state.boqs, state.deliveryNotes]);

  // Selectable items list based on active category
  const categoryItems = useMemo(() => {
    switch (selectedCategory) {
      case 'boq':
        return (state.boqs || []).map(b => ({ id: b.id, name: b.title || `BOQ Ref: ${b.id.substring(0, 8)}`, detail: `Total: ZMW ${b.totalAmount.toLocaleString()}` }));
      case 'tender':
        return (state.tenders || []).map(t => ({ id: t.id, name: t.title, detail: `Ref: ${t.referenceNumber}` }));
      case 'project':
        return (state.projects || []).map(p => ({ id: p.id, name: p.name, detail: `Client: ${p.client}` }));
      case 'document':
        return allUploadedFiles.map(f => ({ id: f.file.id, name: f.file.name, detail: `${f.parentType}: ${f.parentName}` }));
      case 'delivery':
        return (state.deliveryNotes || []).map(dn => ({ id: dn.id, name: `DN: ${dn.number}`, detail: `${dn.customerName} - ${dn.status.toUpperCase()}` }));
      case 'security':
        return [
          { id: 'sec_brute_force', name: 'Brute Force Sentinel', detail: 'Admin Credentials Shield' },
          { id: 'sec_money_spoof', name: 'Mobile Money Spoof Deflector', detail: 'Payment Gateway Verification' },
          { id: 'sec_bid_rigging', name: 'Bidding Integrity Check', detail: 'Collocation and SHA-256 Analysis' },
          { id: 'sec_malware', name: 'Quarantine Sandbox', detail: 'PDF Malicious Code Filter' },
          { id: 'sec_api_probe', name: 'Zero-Trust REST Monitor', detail: 'API Scrapers Watchdog' }
        ];
      default:
        return [];
    }
  }, [selectedCategory, state.boqs, state.tenders, state.projects, state.deliveryNotes, allUploadedFiles]);

  // Handle selected item changing or category changing
  const handleCategoryChange = (cat: 'boq' | 'tender' | 'project' | 'document' | 'security' | 'delivery') => {
    setSelectedCategory(cat);
    setSelectedItemId('');
  };

  // Find the selected item's audit trail
  const selectedItemAuditTrail = useMemo((): AuditEntry[] => {
    if (!selectedItemId) return [];

    switch (selectedCategory) {
      case 'boq': {
        const item = (state.boqs || []).find(b => b.id === selectedItemId);
        return item?.auditTrail || [];
      }
      case 'tender': {
        const item = (state.tenders || []).find(t => t.id === selectedItemId);
        return item?.auditTrail || [];
      }
      case 'project': {
        const item = (state.projects || []).find(p => p.id === selectedItemId);
        return item?.auditTrail || [];
      }
      case 'document': {
        const item = allUploadedFiles.find(f => f.file.id === selectedItemId);
        return item?.file.auditTrail || [];
      }
      case 'delivery': {
        const item = (state.deliveryNotes || []).find(dn => dn.id === selectedItemId);
        return item?.auditTrail || [];
      }
      case 'security': {
        return (state.globalAuditLog || []).filter(g => g.targetType === 'security' && g.targetId === selectedItemId);
      }
      default:
        return [];
    }
  }, [selectedCategory, selectedItemId, state.boqs, state.tenders, state.projects, state.deliveryNotes, allUploadedFiles, state.globalAuditLog]);

  // Get selected item's general metadata
  const selectedItemMetadata = useMemo(() => {
    if (!selectedItemId) return null;
    switch (selectedCategory) {
      case 'boq':
        return (state.boqs || []).find(b => b.id === selectedItemId);
      case 'tender':
        return (state.tenders || []).find(t => t.id === selectedItemId);
      case 'project':
        return (state.projects || []).find(p => p.id === selectedItemId);
      case 'document':
        return allUploadedFiles.find(f => f.file.id === selectedItemId);
      case 'delivery':
        return (state.deliveryNotes || []).find(dn => dn.id === selectedItemId);
      case 'security': {
        const secItems = [
          { id: 'sec_brute_force', name: 'Brute Force Sentinel', detail: 'Defending admin credentials', description: 'Real-time monitoring of authentication attempts to shield administrator profiles.' },
          { id: 'sec_money_spoof', name: 'Mobile Money Spoof Deflector', detail: 'Monitoring payment gateway', description: 'Signature and verification handshake shield for Airtel Mobile Money webhooks.' },
          { id: 'sec_bid_rigging', name: 'Bidding Integrity Check', detail: 'Analyzing bidding fingerprints', description: 'SHA-256 fingerprint matching to block collusive subcontractor bidding rings.' },
          { id: 'sec_malware', name: 'Quarantine Sandbox', detail: 'Filtering malicious uploads', description: 'Sandboxed file inspect engine flagging non-PDF delivery notes and invoice malware.' },
          { id: 'sec_api_probe', name: 'Zero-Trust REST Monitor', detail: 'Thwarting server endpoint scanners', description: 'Request signature watchdog blocking web scraping bot scans.' }
        ];
        return secItems.find(item => item.id === selectedItemId) || null;
      }
      default:
        return null;
    }
  }, [selectedCategory, selectedItemId, state.boqs, state.tenders, state.projects, state.deliveryNotes, allUploadedFiles]);

  // Filter audit entries of chosen item
  const filteredItemAuditTrail = useMemo(() => {
    let list = [...selectedItemAuditTrail];
    
    // Sort descending by timestamp or list order
    list.reverse();

    if (actionFilter !== 'all') {
      list = list.filter(e => {
        const actionLower = e.action.toLowerCase();
        if (actionFilter === 'create') return actionLower.includes('create') || actionLower.includes('upload');
        if (actionFilter === 'edit') return actionLower.includes('edit') || actionLower.includes('update') || actionLower.includes('modify');
        if (actionFilter === 'approve') return actionLower.includes('approve') || actionLower.includes('verify') || actionLower.includes('submit');
        if (actionFilter === 'pay') return actionLower.includes('pay') || actionLower.includes('disburse') || actionLower.includes('payout');
        if (actionFilter === 'view') return actionLower.includes('view') || actionLower.includes('download') || actionLower.includes('preview');
        return true;
      });
    }

    if (roleFilter !== 'all') {
      list = list.filter(e => {
        const roleLower = (e.userRole || '').toLowerCase();
        if (roleFilter === 'admin') {
          return ['admin', 'administrator', 'director'].includes(roleLower);
        }
        if (roleFilter === 'accountant') {
          return roleLower === 'accountant';
        }
        if (roleFilter === 'engineer') {
          return ['engineer', 'site engineer'].includes(roleLower);
        }
        if (roleFilter === 'surveyor') {
          return roleLower === 'surveyor';
        }
        if (roleFilter === 'other') {
          return !['admin', 'administrator', 'director', 'accountant', 'engineer', 'site engineer', 'surveyor'].includes(roleLower);
        }
        return true;
      });
    }

    if (startDate) {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      list = list.filter(e => {
        const eDate = new Date(e.timestamp);
        return !isNaN(eDate.getTime()) && eDate >= start;
      });
    }

    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      list = list.filter(e => {
        const eDate = new Date(e.timestamp);
        return !isNaN(eDate.getTime()) && eDate <= end;
      });
    }

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      list = list.filter(e => 
        e.userName.toLowerCase().includes(term) ||
        (e.details || '').toLowerCase().includes(term) ||
        e.action.toLowerCase().includes(term)
      );
    }

    return list;
  }, [selectedItemAuditTrail, actionFilter, roleFilter, startDate, endDate, searchTerm]);

  // Global compliance logs
  const filteredGlobalAuditLog = useMemo(() => {
    let list = state.globalAuditLog || [];
    
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      list = list.filter(e => 
        e.userName.toLowerCase().includes(term) ||
        (e.details || '').toLowerCase().includes(term) ||
        e.action.toLowerCase().includes(term) ||
        e.targetType.toLowerCase().includes(term)
      );
    }

    if (actionFilter !== 'all') {
      list = list.filter(e => {
        const actionLower = e.action.toLowerCase();
        if (actionFilter === 'create') return actionLower.includes('create') || actionLower.includes('upload');
        if (actionFilter === 'edit') return actionLower.includes('edit') || actionLower.includes('update') || actionLower.includes('modify');
        if (actionFilter === 'approve') return actionLower.includes('approve') || actionLower.includes('verify') || actionLower.includes('submit');
        if (actionFilter === 'pay') return actionLower.includes('pay') || actionLower.includes('disburse') || actionLower.includes('payout');
        if (actionFilter === 'view') return actionLower.includes('view') || actionLower.includes('download') || actionLower.includes('preview');
        return true;
      });
    }

    if (roleFilter !== 'all') {
      list = list.filter(e => {
        const roleLower = (e.userRole || '').toLowerCase();
        if (roleFilter === 'admin') {
          return ['admin', 'administrator', 'director'].includes(roleLower);
        }
        if (roleFilter === 'accountant') {
          return roleLower === 'accountant';
        }
        if (roleFilter === 'engineer') {
          return ['engineer', 'site engineer'].includes(roleLower);
        }
        if (roleFilter === 'surveyor') {
          return roleLower === 'surveyor';
        }
        if (roleFilter === 'other') {
          return !['admin', 'administrator', 'director', 'accountant', 'engineer', 'site engineer', 'surveyor'].includes(roleLower);
        }
        return true;
      });
    }

    if (startDate) {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      list = list.filter(e => {
        const eDate = new Date(e.timestamp);
        return !isNaN(eDate.getTime()) && eDate >= start;
      });
    }

    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      list = list.filter(e => {
        const eDate = new Date(e.timestamp);
        return !isNaN(eDate.getTime()) && eDate <= end;
      });
    }

    return list;
  }, [state.globalAuditLog, searchTerm, actionFilter, roleFilter, startDate, endDate]);

  // Simple stats calculation
  const stats = useMemo(() => {
    let totalEntries = 0;
    let boqEdits = 0;
    let tenderEdits = 0;
    let projectEdits = 0;
    let docInteractions = 0;
    let securityBlocks = 0;
    let deliveryEdits = 0;

    // Count from global log
    const globalLog = state.globalAuditLog || [];
    totalEntries = globalLog.length;

    globalLog.forEach(e => {
      if (e.targetType === 'boq') boqEdits++;
      else if (e.targetType === 'tender') tenderEdits++;
      else if (e.targetType === 'project') projectEdits++;
      else if (e.targetType === 'document') docInteractions++;
      else if (e.targetType === 'security') securityBlocks++;
      else if (e.targetType === 'delivery' || e.targetType === 'delivery_note') deliveryEdits++;
    });

    // Fallback if global is empty - sum up lists
    if (totalEntries === 0) {
      (state.boqs || []).forEach(b => {
        const count = b.auditTrail?.length || 0;
        boqEdits += count;
        totalEntries += count;
      });
      (state.tenders || []).forEach(t => {
        const count = t.auditTrail?.length || 0;
        tenderEdits += count;
        totalEntries += count;
      });
      (state.projects || []).forEach(p => {
        const count = p.auditTrail?.length || 0;
        projectEdits += count;
        totalEntries += count;
      });
      (state.deliveryNotes || []).forEach(dn => {
        const count = dn.auditTrail?.length || 0;
        deliveryEdits += count;
        totalEntries += count;
      });
      allUploadedFiles.forEach(f => {
        const count = f.file.auditTrail?.length || 0;
        docInteractions += count;
        totalEntries += count;
      });
    }

    return { totalEntries, boqEdits, tenderEdits, projectEdits, docInteractions, securityBlocks, deliveryEdits };
  }, [state.boqs, state.tenders, state.projects, state.deliveryNotes, state.globalAuditLog, allUploadedFiles]);

  // Visual helper to get colored badge for roles
  const getRoleBadgeClass = (role: string) => {
    const roleLower = role.toLowerCase();
    if (['admin', 'administrator', 'director'].includes(roleLower)) {
      return 'bg-purple-100 text-purple-800 border-purple-200';
    }
    if (roleLower === 'accountant') {
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    }
    if (['engineer', 'site engineer', 'surveyor'].includes(roleLower)) {
      return 'bg-sky-100 text-sky-800 border-sky-200';
    }
    return 'bg-slate-100 text-slate-800 border-slate-200';
  };

  // Visual helper to get icon and color for actions
  const getActionStyles = (action: string) => {
    const actionLower = action.toLowerCase();
    if (actionLower.includes('create') || actionLower.includes('upload')) {
      return {
        icon: PlusCircle,
        bgClass: 'bg-emerald-50 text-emerald-600',
        borderClass: 'border-emerald-100'
      };
    }
    if (actionLower.includes('edit') || actionLower.includes('update') || actionLower.includes('modify')) {
      return {
        icon: Edit3,
        bgClass: 'bg-amber-50 text-amber-600',
        borderClass: 'border-amber-100'
      };
    }
    if (actionLower.includes('approve') || actionLower.includes('verify') || actionLower.includes('accept')) {
      return {
        icon: CheckCircle,
        bgClass: 'bg-purple-50 text-purple-600',
        borderClass: 'border-purple-100'
      };
    }
    if (actionLower.includes('submit')) {
      return {
        icon: FileCheck,
        bgClass: 'bg-sky-50 text-sky-600',
        borderClass: 'border-sky-100'
      };
    }
    if (actionLower.includes('view') || actionLower.includes('preview')) {
      return {
        icon: Eye,
        bgClass: 'bg-blue-50 text-blue-600',
        borderClass: 'border-blue-100'
      };
    }
    if (actionLower.includes('download')) {
      return {
        icon: Download,
        bgClass: 'bg-indigo-50 text-indigo-600',
        borderClass: 'border-indigo-100'
      };
    }
    if (actionLower.includes('block') || actionLower.includes('quarantine') || actionLower.includes('mitigate') || actionLower.includes('deflect') || actionLower.includes('intercept') || actionLower.includes('scam')) {
      return {
        icon: AlertCircle,
        bgClass: 'bg-red-50 text-red-600 border-red-200',
        borderClass: 'border-red-100'
      };
    }
    return {
      icon: Clock,
      bgClass: 'bg-slate-50 text-slate-600',
      borderClass: 'border-slate-100'
    };
  };

  const handlePrintAudit = () => {
    window.print();
  };

  return (
    <div className="space-y-6 animate-fade-in font-sans">
      
      {/* ==================== TITLE HEADER ==================== */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-150 pb-5 print:hidden">
        <div>
          <div className="flex items-center space-x-2 text-rose-700">
            <ShieldCheck className="h-6 w-6" />
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Compliance Audit Trail</h1>
          </div>
          <p className="text-slate-500 text-xs mt-1">
            Enterprise grade historical logs tracking modifications, status handshakes, and access activities for all legal dossier records.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handlePrintAudit}
            disabled={activeSubTab === 'explorer' && !selectedItemId}
            className="px-4 py-2 bg-slate-950 text-white font-bold text-[11px] uppercase tracking-wider rounded-xl cursor-pointer hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 transition-all shadow-sm"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Compliance Report
          </button>
        </div>
      </div>

      {/* ==================== SIMULATION ALERT BANNER ==================== */}
      {simulationAlert && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3 animate-pulse print:hidden shadow-sm">
          <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-xs font-black text-red-950 uppercase tracking-wider">Scam Attack Intercepted & Deflected</h4>
            <p className="text-[11px] text-red-800 leading-normal font-medium">{simulationAlert}</p>
          </div>
        </div>
      )}

      {/* ==================== ANALYTICS STATS CARDS ==================== */}
      <div className="grid grid-cols-2 lg:grid-cols-7 gap-4 print:hidden">
        <div className="bg-white border border-slate-150 rounded-2xl p-4 shadow-xs">
          <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">Logged System Audit</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-black text-slate-900 leading-none">{stats.totalEntries}</span>
            <span className="text-[9px] text-emerald-600 font-bold font-mono">100% SECURE</span>
          </div>
          <div className="h-1 bg-slate-100 rounded-full mt-3 overflow-hidden">
            <div className="h-full bg-slate-400 rounded-full w-full" />
          </div>
        </div>

        <div className="bg-white border border-slate-150 rounded-2xl p-4 shadow-xs">
          <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">BOQ Modifications</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-black text-slate-900 leading-none">{stats.boqEdits}</span>
            <span className="text-[9px] text-slate-400 font-bold font-mono">Ledger updates</span>
          </div>
          <div className="h-1 bg-slate-100 rounded-full mt-3 overflow-hidden">
            <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${stats.totalEntries ? (stats.boqEdits / stats.totalEntries) * 100 : 0}%` }} />
          </div>
        </div>

        <div className="bg-white border border-slate-150 rounded-2xl p-4 shadow-xs">
          <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">Tender Audits</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-black text-slate-900 leading-none">{stats.tenderEdits}</span>
            <span className="text-[9px] text-slate-400 font-bold font-mono">Bidding tracks</span>
          </div>
          <div className="h-1 bg-slate-100 rounded-full mt-3 overflow-hidden">
            <div className="h-full bg-sky-500 rounded-full" style={{ width: `${stats.totalEntries ? (stats.tenderEdits / stats.totalEntries) * 100 : 0}%` }} />
          </div>
        </div>

        <div className="bg-white border border-slate-150 rounded-2xl p-4 shadow-xs">
          <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">Project Engagements</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-black text-slate-900 leading-none">{stats.projectEdits}</span>
            <span className="text-[9px] text-slate-400 font-bold font-mono">Dossier edits</span>
          </div>
          <div className="h-1 bg-slate-100 rounded-full mt-3 overflow-hidden">
            <div className="h-full bg-purple-500 rounded-full" style={{ width: `${stats.totalEntries ? (stats.projectEdits / stats.totalEntries) * 100 : 0}%` }} />
          </div>
        </div>

        <div className="bg-white border border-slate-150 rounded-2xl p-4 shadow-xs">
          <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">Document Interactions</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-black text-slate-900 leading-none">{stats.docInteractions}</span>
            <span className="text-[9px] text-slate-400 font-bold font-mono">Views & downloads</span>
          </div>
          <div className="h-1 bg-slate-100 rounded-full mt-3 overflow-hidden">
            <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${stats.totalEntries ? (stats.docInteractions / stats.totalEntries) * 100 : 0}%` }} />
          </div>
        </div>

        <div className="bg-white border border-slate-150 rounded-2xl p-4 shadow-xs">
          <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">Delivery Note Audits</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-black text-slate-900 leading-none">{stats.deliveryEdits}</span>
            <span className="text-[9px] text-slate-400 font-bold font-mono">Waybill traces</span>
          </div>
          <div className="h-1 bg-slate-100 rounded-full mt-3 overflow-hidden">
            <div className="h-full bg-blue-500 rounded-full" style={{ width: `${stats.totalEntries ? (stats.deliveryEdits / stats.totalEntries) * 100 : 0}%` }} />
          </div>
        </div>

        <div className="bg-red-50/50 border border-red-150 rounded-2xl p-4 shadow-xs">
          <span className="text-[10px] font-extrabold text-red-600 uppercase tracking-wider block">Scam Threats Blocked</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-black text-red-950 leading-none">{stats.securityBlocks || 0}</span>
            <span className="text-[9px] text-red-600 font-bold font-mono">SHIELD LIVE</span>
          </div>
          <div className="h-1 bg-red-100 rounded-full mt-3 overflow-hidden">
            <div className="h-full bg-red-600 rounded-full" style={{ width: `${stats.totalEntries ? ((stats.securityBlocks || 0) / stats.totalEntries) * 100 : 0}%` }} />
          </div>
        </div>
      </div>

      {/* ==================== COMPLIANCE ACTIVITY HEATMAP ==================== */}
      <div className="print:hidden">
        <ActivityHeatmap state={state} />
      </div>

      {/* ==================== NAVIGATION TABS ==================== */}
      <div className="flex border-b border-slate-200 gap-6 print:hidden">
        <button
          onClick={() => setActiveSubTab('explorer')}
          className={`pb-3 font-extrabold text-xs uppercase tracking-wider transition-all relative cursor-pointer ${activeSubTab === 'explorer' ? 'text-slate-950' : 'text-slate-400 hover:text-slate-600'}`}
        >
          Single Record Explorer
          {activeSubTab === 'explorer' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-rose-700" />}
        </button>
        <button
          onClick={() => setActiveSubTab('global')}
          className={`pb-3 font-extrabold text-xs uppercase tracking-wider transition-all relative cursor-pointer ${activeSubTab === 'global' ? 'text-slate-950' : 'text-slate-400 hover:text-slate-600'}`}
        >
          System-Wide Compliance Ledger
          {activeSubTab === 'global' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-rose-700" />}
        </button>
      </div>

      {/* ==================== EXPLORER VIEW ==================== */}
      {activeSubTab === 'explorer' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* LEFT SELECTOR BLOCK */}
          <div className="bg-white border border-slate-150 rounded-3xl p-5 space-y-5 shadow-xs print:hidden">
            <div>
              <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block mb-2">1. Select Record Category</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleCategoryChange('boq')}
                  className={`py-3 px-4 rounded-xl border font-bold text-xs flex flex-col items-center gap-2 cursor-pointer transition-all ${selectedCategory === 'boq' ? 'bg-rose-50 border-rose-200 text-rose-800 shadow-xs' : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'}`}
                >
                  <Building2 className="h-5 w-5" />
                  BOQs
                </button>
                <button
                  onClick={() => handleCategoryChange('tender')}
                  className={`py-3 px-4 rounded-xl border font-bold text-xs flex flex-col items-center gap-2 cursor-pointer transition-all ${selectedCategory === 'tender' ? 'bg-rose-50 border-rose-200 text-rose-800 shadow-xs' : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'}`}
                >
                  <FileText className="h-5 w-5" />
                  Tenders & RFQs
                </button>
                <button
                  onClick={() => handleCategoryChange('project')}
                  className={`py-3 px-4 rounded-xl border font-bold text-xs flex flex-col items-center gap-2 cursor-pointer transition-all ${selectedCategory === 'project' ? 'bg-rose-50 border-rose-200 text-rose-800 shadow-xs' : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'}`}
                >
                  <Briefcase className="h-5 w-5" />
                  Projects
                </button>
                <button
                  onClick={() => handleCategoryChange('document')}
                  className={`py-3 px-4 rounded-xl border font-bold text-xs flex flex-col items-center gap-2 cursor-pointer transition-all ${selectedCategory === 'document' ? 'bg-rose-50 border-rose-200 text-rose-800 shadow-xs' : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'}`}
                >
                  <FileCode className="h-5 w-5" />
                  Uploaded Docs
                </button>
                <button
                  onClick={() => handleCategoryChange('delivery')}
                  className={`py-3 px-4 rounded-xl border font-bold text-xs flex flex-col items-center gap-2 cursor-pointer transition-all ${selectedCategory === 'delivery' ? 'bg-rose-50 border-rose-200 text-rose-800 shadow-xs' : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'}`}
                >
                  <Truck className="h-5 w-5" />
                  Delivery Notes
                </button>
                <button
                  onClick={() => handleCategoryChange('security')}
                  className={`py-3 px-4 rounded-xl border font-bold text-xs flex flex-col items-center gap-2 cursor-pointer transition-all ${selectedCategory === 'security' ? 'bg-red-50 border-red-200 text-red-800 shadow-xs' : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'}`}
                >
                  <ShieldCheck className="h-5 w-5 text-red-600 animate-pulse" />
                  Security Shields
                </button>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block mb-2">2. Choose Record Item</label>
              <div className="relative">
                <select
                  value={selectedItemId}
                  onChange={(e) => setSelectedItemId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl px-4 py-2.5 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-rose-500"
                >
                  <option value="">-- Choose a {selectedCategory.toUpperCase()} --</option>
                  {categoryItems.map(item => (
                    <option key={item.id} value={item.id}>
                      {item.name} ({item.detail})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Filter Panel */}
            <div className="border-t border-slate-150 pt-4 space-y-4">
              <div className="flex justify-between items-center">
                <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block">3. Filter Entries</label>
                {(roleFilter !== 'all' || actionFilter !== 'all' || startDate !== '' || endDate !== '' || searchTerm !== '') && (
                  <button
                    onClick={() => {
                      setRoleFilter('all');
                      setActionFilter('all');
                      setStartDate('');
                      setEndDate('');
                      setSearchTerm('');
                    }}
                    className="text-[9px] text-rose-700 font-bold uppercase tracking-wider hover:underline"
                  >
                    Reset
                  </button>
                )}
              </div>
              
              <div className="space-y-2">
                <span className="text-[10px] text-slate-500 font-semibold block">Action Category:</span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'create', label: 'Create' },
                    { id: 'edit', label: 'Edits' },
                    { id: 'approve', label: 'Approvals' },
                    { id: 'pay', label: 'Payments' },
                    { id: 'view', label: 'Views' }
                  ].map(btn => (
                    <button
                      key={btn.id}
                      onClick={() => setActionFilter(btn.id)}
                      className={`px-2 py-1 text-[9px] font-bold rounded-lg cursor-pointer border transition-colors ${actionFilter === btn.id ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'}`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-[10px] text-slate-500 font-semibold block">Operator Role:</span>
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-rose-500"
                >
                  <option value="all">All Roles</option>
                  <option value="admin">Administrator / Director</option>
                  <option value="accountant">Accountant</option>
                  <option value="engineer">Engineer / Site Engineer</option>
                  <option value="surveyor">Surveyor</option>
                  <option value="other">Other Roles</option>
                </select>
              </div>

              <div className="space-y-2">
                <span className="text-[10px] text-slate-500 font-semibold block">Timestamp Range:</span>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <span className="text-[9px] text-slate-400 font-medium">Start Date</span>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl px-2 py-1 focus:outline-none focus:ring-1 focus:ring-rose-500 text-[10px] font-medium"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[9px] text-slate-400 font-medium">End Date</span>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl px-2 py-1 focus:outline-none focus:ring-1 focus:ring-rose-500 text-[10px] font-medium"
                    />
                  </div>
                </div>
              </div>

              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search local logs..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 text-xs rounded-xl focus:outline-none focus:ring-1 focus:ring-rose-500 font-medium"
                />
              </div>
            </div>

            {/* CYBER SECURITY & SCAM DEFENSE SIMULATOR */}
            <div className="border-t border-slate-150 pt-5 space-y-3">
              <div className="flex items-center space-x-1.5 text-rose-800">
                <ShieldCheck className="h-4 w-4 text-red-600 shrink-0" />
                <span className="text-[10px] font-extrabold uppercase tracking-widest block text-slate-700">
                  Sentinel Scam Deflector
                </span>
              </div>
              <p className="text-[10px] text-slate-500 leading-normal font-medium">
                Test the enterprise system's real-time security deflectors. Click a threat scenario below to launch a simulated scam attempt.
              </p>
              
              <div className="grid grid-cols-1 gap-1.5 pt-1.5">
                {[
                  { id: 'brute_force', label: 'Stuff Admin Credentials', color: 'hover:bg-amber-50 hover:border-amber-200 text-amber-800 border-amber-100 bg-amber-50/20' },
                  { id: 'money_spoof', label: 'Spoof Airtel Push Callback', color: 'hover:bg-red-50 hover:border-red-200 text-red-800 border-red-100 bg-red-50/20' },
                  { id: 'bid_rigging', label: 'Attempt Bid-Rigging Scam', color: 'hover:bg-purple-50 hover:border-purple-200 text-purple-800 border-purple-100 bg-purple-50/20' },
                  { id: 'malware_upload', label: 'Upload Malware Invoice', color: 'hover:bg-cyan-50 hover:border-cyan-200 text-cyan-800 border-cyan-100 bg-cyan-50/20' },
                  { id: 'unauthorized_modify', label: 'Scan Rest Writable APIs', color: 'hover:bg-indigo-50 hover:border-indigo-200 text-indigo-800 border-indigo-100 bg-indigo-50/20' },
                ].map(sim => (
                  <button
                    key={sim.id}
                    type="button"
                    disabled={isSimulating}
                    onClick={() => handleSimulateAttack(sim.id)}
                    className={`w-full py-2 px-3 border rounded-xl text-left font-bold text-[10px] uppercase tracking-wider cursor-pointer transition-colors disabled:opacity-50 ${sim.color}`}
                  >
                    ⚡ {sim.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* TIMELINE LOG CANVAS */}
          <div className="lg:col-span-2 bg-white border border-slate-150 rounded-3xl p-6 shadow-xs min-h-[400px] print:border-none print:shadow-none print:p-0">
            {selectedItemId ? (
              <div className="space-y-6">
                
                {/* Selected Item Card Header */}
                <div className="border-b border-slate-100 pb-4 flex justify-between items-start gap-4">
                  <div>
                    <span className="text-[9px] bg-rose-50 border border-rose-100 text-rose-800 font-black px-2 py-0.5 rounded-md uppercase tracking-wider font-mono">
                      Target Audit Record Selected
                    </span>
                    <h2 className="text-base font-extrabold text-slate-900 mt-2">
                      {selectedCategory === 'document' 
                        ? (selectedItemMetadata as any)?.file.name 
                        : (selectedItemMetadata as any)?.title || (selectedItemMetadata as any)?.name}
                    </h2>
                    
                    {/* Item Metadata Details Line */}
                    <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-slate-500 font-medium mt-1.5">
                      {selectedCategory === 'boq' && (
                        <>
                          <span>Status: <strong className="uppercase font-mono text-slate-700">{(selectedItemMetadata as any)?.status}</strong></span>
                          <span>Total Estimate: <strong className="text-slate-800">ZMW {(selectedItemMetadata as any)?.totalAmount.toLocaleString()}</strong></span>
                        </>
                      )}
                      {selectedCategory === 'tender' && (
                        <>
                          <span>Ref No: <strong className="font-mono text-slate-700">{(selectedItemMetadata as any)?.referenceNumber}</strong></span>
                          <span>Deadline: <strong className="text-slate-700">{(selectedItemMetadata as any)?.submissionDeadline}</strong></span>
                        </>
                      )}
                      {selectedCategory === 'project' && (
                        <>
                          <span>Client: <strong className="text-slate-800">{(selectedItemMetadata as any)?.client}</strong></span>
                          <span>Value: <strong className="text-slate-800">ZMW {(selectedItemMetadata as any)?.budget?.toLocaleString() || 'N/A'}</strong></span>
                        </>
                      )}
                      {selectedCategory === 'document' && (
                        <>
                          <span>MIME: <strong className="font-mono">{(selectedItemMetadata as any)?.file.mimeType}</strong></span>
                          <span>Size: <strong className="font-mono">{(((selectedItemMetadata as any)?.file.size || 0) / 1024).toFixed(1)} KB</strong></span>
                          <span>Attached To: <strong className="text-rose-700">{(selectedItemMetadata as any)?.parentType} - {(selectedItemMetadata as any)?.parentName}</strong></span>
                        </>
                      )}
                      {selectedCategory === 'delivery' && (
                        <>
                          <span>Status: <strong className="uppercase font-mono text-blue-700">{(selectedItemMetadata as any)?.status}</strong></span>
                          <span>Customer: <strong className="text-slate-800">{(selectedItemMetadata as any)?.customerName}</strong></span>
                          <span>Delivered By: <strong className="text-slate-800">{(selectedItemMetadata as any)?.deliveredBy || 'N/A'}</strong></span>
                        </>
                      )}
                      {selectedCategory === 'security' && (
                        <>
                          <span>Shield Zone: <strong className="uppercase font-mono text-rose-700">{(selectedItemMetadata as any)?.detail}</strong></span>
                          <span>Description: <strong className="text-slate-700">{(selectedItemMetadata as any)?.description}</strong></span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="text-right text-[10px] text-slate-400 font-mono shrink-0 hidden sm:block">
                    <span>ID: {selectedItemId}</span>
                  </div>
                </div>

                {/* Print Only Header (Hidden in UI) */}
                <div className="hidden print:block pb-4 mb-4 border-b border-slate-900">
                  <h3 className="text-lg font-black uppercase text-slate-950">OFFICIAL RECONCILIATION DOSSIER AUDIT</h3>
                  <p className="text-xs text-slate-600">Generated: {new Date().toLocaleString()} | Requested by Auditor: {currentUser.name} ({currentUser.role})</p>
                </div>

                {/* THE VERTICAL TIMELINE CONTAINER */}
                {filteredItemAuditTrail.length > 0 ? (
                  <div className="relative pl-6 border-l-2 border-slate-100 py-2 space-y-6">
                    {filteredItemAuditTrail.map((entry, idx) => {
                      const style = getActionStyles(entry.action);
                      const ActionIcon = style.icon;

                      return (
                        <div key={entry.id || idx} className="relative group animate-fade-in">
                          
                          {/* Timeline node circle */}
                          <div className={`absolute -left-[37px] top-1.5 p-1.5 rounded-full border-2 border-white shadow-sm transition-transform group-hover:scale-110 ${style.bgClass}`}>
                            <ActionIcon className="h-3.5 w-3.5" />
                          </div>

                          <div className="space-y-1.5 bg-slate-50/50 group-hover:bg-slate-50 rounded-2xl p-4 border border-slate-100 transition-colors">
                            {/* Line 1: Action Title & User */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div className="flex items-center space-x-2.5">
                                <span className="text-xs font-black text-slate-800 capitalize">
                                  {entry.action}
                                </span>
                                <span className={`text-[9px] font-black uppercase font-mono px-2 py-0.5 rounded-md border ${getRoleBadgeClass(entry.userRole)}`}>
                                  {entry.userRole}
                                </span>
                              </div>

                              <div className="flex items-center space-x-1.5 text-[11px] text-slate-400 font-medium">
                                <Clock className="h-3 w-3" />
                                <span>{entry.timestamp}</span>
                              </div>
                            </div>

                            {/* Line 2: Details Description */}
                            <p className="text-slate-600 text-xs leading-relaxed font-medium">
                              {entry.details || `Performed ${entry.action} on document record.`}
                            </p>

                            {/* Line 3: Signature metadata */}
                            <div className="flex items-center space-x-1.5 text-[10px] text-slate-400 font-mono pt-1.5 border-t border-slate-100/60">
                              <User className="h-3 w-3 text-slate-400" />
                              <span>Actor: <strong>{entry.userName}</strong></span>
                              <span className="text-slate-300">|</span>
                              <span>Staff ID: <strong>{entry.userId}</strong></span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-16 text-center">
                    <div className="p-3 bg-slate-100 rounded-full text-slate-400">
                      <Filter className="h-6 w-6" />
                    </div>
                    <p className="text-slate-700 font-bold text-xs mt-4">No matching logs found in this dossier folder.</p>
                    <p className="text-slate-400 text-[11px] max-w-xs mt-1">Adjust your filter options or broaden your search criteria to scan archives.</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <div className="p-4 bg-rose-50 border border-rose-100 text-rose-700 rounded-full animate-pulse">
                  <ShieldCheck className="h-8 w-8" />
                </div>
                <h3 className="text-slate-800 font-extrabold text-sm mt-5">Ready for Compliance Inspection</h3>
                <p className="text-slate-400 text-xs max-w-sm mt-1.5">
                  Please select a record category and choose an active document or BOQ ledger from the panel to extract its certified compliance logs.
                </p>
                <div className="mt-6 flex items-center justify-center gap-1.5 text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">
                  <span>AES-256 SECURED</span>
                  <span>•</span>
                  <span>CENTRAL AUDIT ENGINE</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== GLOBAL AUDIT LIST VIEW ==================== */}
      {activeSubTab === 'global' && (
        <div className="bg-white border border-slate-150 rounded-3xl p-6 shadow-xs space-y-5 print:border-none print:shadow-none print:p-0">
          
          {/* Filters section */}
          <div className="space-y-4 border-b border-slate-100 pb-4 print:hidden">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-extrabold text-slate-800">Master Compliance Ledger</h2>
                <p className="text-slate-400 text-[11px] mt-0.5">Chronological system-wide logs detailing record modifications and interactions.</p>
              </div>
              
              {(roleFilter !== 'all' || actionFilter !== 'all' || startDate !== '' || endDate !== '' || searchTerm !== '') && (
                <button
                  onClick={() => {
                    setRoleFilter('all');
                    setActionFilter('all');
                    setStartDate('');
                    setEndDate('');
                    setSearchTerm('');
                  }}
                  className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-[10px] uppercase tracking-wider rounded-xl cursor-pointer transition-colors"
                >
                  Clear All Filters
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter global logs..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 text-xs rounded-xl focus:outline-none focus:ring-1 focus:ring-rose-500 font-medium"
                />
              </div>

              {/* Action Type */}
              <select
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs rounded-xl px-3 py-2 focus:outline-none focus:ring-1 focus:ring-rose-500"
              >
                <option value="all">All Actions</option>
                <option value="create">Create/Upload</option>
                <option value="edit">Edits</option>
                <option value="approve">Approvals</option>
                <option value="pay">Payments</option>
                <option value="view">Views/Downloads</option>
              </select>

              {/* Operator Role */}
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs rounded-xl px-3 py-2 focus:outline-none focus:ring-1 focus:ring-rose-500"
              >
                <option value="all">All Roles</option>
                <option value="admin">Administrator / Director</option>
                <option value="accountant">Accountant</option>
                <option value="engineer">Engineer / Site Engineer</option>
                <option value="surveyor">Surveyor</option>
                <option value="other">Other Roles</option>
              </select>

              {/* Start Date */}
              <div className="relative flex items-center">
                <span className="absolute left-2.5 text-[9px] font-black text-slate-400 uppercase tracking-wider">Start</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full pl-11 pr-2 py-2 bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-xl focus:outline-none focus:ring-1 focus:ring-rose-500"
                />
              </div>

              {/* End Date */}
              <div className="relative flex items-center">
                <span className="absolute left-2.5 text-[9px] font-black text-slate-400 uppercase tracking-wider">End</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full pl-10 pr-2 py-2 bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-xl focus:outline-none focus:ring-1 focus:ring-rose-500"
                />
              </div>
            </div>
          </div>

          {/* TABLE LOGS */}
          {filteredGlobalAuditLog.length > 0 ? (
            <div className="overflow-x-auto border border-slate-100 rounded-2xl">
              <table className="w-full text-left border-collapse font-sans text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 font-extrabold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4">Operator</th>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">Record Category</th>
                    <th className="py-3 px-4">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100/60 font-medium text-slate-700">
                  {filteredGlobalAuditLog.map((entry, idx) => {
                    const style = getActionStyles(entry.action);
                    const ActionIcon = style.icon;

                    return (
                      <tr key={entry.id || idx} className="hover:bg-slate-50/50 transition-colors">
                        <td className="py-3 px-4 text-slate-400 font-mono">{entry.timestamp}</td>
                        <td className="py-3 px-4">
                          <div className="flex flex-col">
                            <span className="font-extrabold text-slate-800">{entry.userName}</span>
                            <span className={`inline-self-start text-[9px] font-black uppercase font-mono px-1.5 py-0.2 mt-0.5 rounded border leading-none ${getRoleBadgeClass(entry.userRole)}`}>
                              {entry.userRole}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center space-x-1.5">
                            <span className={`p-1 rounded-full ${style.bgClass} border ${style.borderClass}`}>
                              <ActionIcon className="h-3 w-3" />
                            </span>
                            <span className="font-bold text-slate-800 capitalize">{entry.action}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="uppercase font-mono font-black text-rose-700 bg-rose-50/60 px-1.5 py-0.5 rounded text-[10px] border border-rose-100/40">
                            {entry.targetType}
                          </span>
                        </td>
                        <td className="py-3 px-4 max-w-sm text-slate-600 font-medium leading-relaxed truncate group" title={entry.details}>
                          {entry.details}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="p-3 bg-slate-100 rounded-full text-slate-400">
                <Search className="h-6 w-6" />
              </div>
              <p className="text-slate-800 font-bold text-xs mt-4">Zero audit records matched your filter constraints.</p>
              <p className="text-slate-400 text-[11px] mt-1">Try to reset filters or clear search term to extract compliance ledger entries.</p>
            </div>
          )}
        </div>
      )}

      {/* ==================== FOOTER ==================== */}
      <div className="text-center text-[10px] text-slate-400 font-mono py-4 border-t border-slate-100/80 print:hidden">
        PURVEYOLS COMPLIANCE ASSURANCE SHIELD • DIGITAL LEDGER TRACK • SHA-256 INTEGRITY CHECK
      </div>
    </div>
  );
}
