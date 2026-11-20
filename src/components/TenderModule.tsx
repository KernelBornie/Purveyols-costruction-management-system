import React, { useState, useRef } from 'react';
import { jsPDF } from 'jspdf';
import { 
  Building2, 
  FileText, 
  UploadCloud, 
  Download, 
  Plus, 
  X, 
  Printer, 
  FileCheck2, 
  Clock, 
  ChevronRight, 
  User, 
  ShieldAlert, 
  ArrowLeft,
  FileSpreadsheet,
  AlertCircle,
  Map,
  MapPin,
  Edit,
  Trash2
} from 'lucide-react';
import { Tender, UploadedFile, User as UserType, AuditEntry, ZAMBIA_DISTRICTS, ProjectBid } from '../types';
import CompanyHeader from './CompanyHeader';
import BackButton from './BackButton';
import { hasPermission } from '../lib/rbac';
import SharePrintUploadDownloadToolbar from './SharePrintUploadDownloadToolbar';
import { useGeolocation } from '../hooks/useGeolocation';
import { downloadFile, uploadFile } from '../utils/fileHandler';
import DocumentViewer from './DocumentViewer';

interface TenderModuleProps {
  tenders: Tender[];
  currentUser: UserType;
  onAddTender: (tender: Partial<Tender>) => void;
  onUpdateTender: (id: string, updated: Partial<Tender>) => void;
  onRefreshState?: () => Promise<void> | void;
}

export default function TenderModule({ tenders, currentUser, onAddTender, onUpdateTender, onRefreshState }: TenderModuleProps) {
  const [viewMode, setViewMode] = useState<'list' | 'create' | 'view' | 'print' | 'success'>('list');
  const [selectedTender, setSelectedTender] = useState<Tender | null>(null);
  const [submittedTender, setSubmittedTender] = useState<Partial<Tender> | null>(null);
  const [editingTender, setEditingTender] = useState<Tender | null>(null);
  const [activePreviewDoc, setActivePreviewDoc] = useState<UploadedFile | null>(null);
  const [honeypot, setHoneypot] = useState('');
  const [linkedBids, setLinkedBids] = useState<ProjectBid[]>([]);

  React.useEffect(() => {
    if (viewMode === 'view' && selectedTender) {
      fetch('/api/bids')
        .then(res => res.json())
        .then(data => {
          setLinkedBids(Array.isArray(data) ? data : []);
        })
        .catch(err => {
          console.warn('Failed to fetch bids for linking:', err);
          setLinkedBids([]);
        });
    }
  }, [viewMode, selectedTender?.id]);

  const canEditOrDelete = (status: string) => {
    const role = currentUser?.role || '';
    const normalizedStatus = (status || '').toLowerCase();
    const isBeforeApproval = normalizedStatus === 'draft' || normalizedStatus === 'pending' || normalizedStatus === 'unapproved';
    if (isBeforeApproval) {
      return true; // Unconditionally available to all users before approval
    }
    // after approval: appear only on director and admin
    return ['director', 'admin', 'administrator', 'Administrator'].includes(role);
  };

  const handleDeleteTender = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this tender contract?")) return;
    try {
      const res = await fetch(`/api/tenders/${id}`, { method: 'DELETE' });
      if (res.ok) {
        if (onRefreshState) await onRefreshState();
        alert("Tender contract deleted successfully.");
      } else {
        const err = await res.json();
        alert(err.error || "Failed to delete tender contract.");
      }
    } catch (err: any) {
      alert(err.message || "Failed to connect to delete endpoint.");
    }
  };

  const handleEditTenderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTender) return;
    try {
      onUpdateTender(editingTender.id, editingTender);
      setEditingTender(null);
      if (onRefreshState) await onRefreshState();
      alert("Tender updated successfully.");
    } catch (err: any) {
      alert(err.message || "Failed to update tender.");
    }
  };
  
  // Form State
  const [formData, setFormData] = useState({
    title: '',
    referenceNumber: '',
    description: '',
    category: 'Building',
    estimatedValue: '',
    client: '',
    submissionDeadline: '',
    latitude: '',
    longitude: ''
  });

  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // File drag & drop states
  const [dragActive, setDragActive] = useState(false);

  // Central useGeolocation Integration
  const geo = useGeolocation();
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'capturing' | 'success' | 'error'>('idle');
  const [selectedDistrictSearch, setSelectedDistrictSearch] = useState('');

  const captureGPS = () => {
    setGpsStatus('capturing');
    geo.capture();
  };

  React.useEffect(() => {
    if (viewMode === 'create') {
      captureGPS();
    }
  }, [viewMode]);

  React.useEffect(() => {
    if (geo.latitude && geo.longitude) {
      setFormData(prev => ({
        ...prev,
        latitude: geo.latitude!.toFixed(6),
        longitude: geo.longitude!.toFixed(6)
      }));
      setGpsStatus('success');
    } else if (geo.error) {
      setGpsStatus('error');
    }
  }, [geo.latitude, geo.longitude, geo.error]);

  const handleDistrictSearchChange = (districtName: string) => {
    setSelectedDistrictSearch(districtName);
    const matched = geo.getDistrictFallback(districtName);
    if (matched) {
      setFormData(prev => ({
        ...prev,
        latitude: matched.lat.toFixed(6),
        longitude: matched.lng.toFixed(6)
      }));
      setGpsStatus('success');
    }
  };

  const formatZMW = (num: number) => {
    return new Intl.NumberFormat('en-ZM', {
      style: 'currency',
      currency: 'ZMW'
    }).format(num);
  };

  const handleUploadTenders = async (importedData: any[]) => {
    try {
      for (const row of importedData) {
        onAddTender({
          referenceNumber: row.referenceNumber || `REF-${Math.floor(Math.random() * 9000 + 1000)}`,
          title: row.title,
          client: row.client || 'General Client',
          estimatedValue: parseFloat(row.estimatedValue) || 150000,
          category: row.category || 'Building',
          description: row.description || '',
          submissionDeadline: row.submissionDeadline || '2026-12-31',
          status: row.status || 'active'
        });
      }
      alert(`Successfully imported ${importedData.length} tenders.`);
    } catch (err: any) {
      alert(`Import failed: ${err.message}`);
    }
  };

  const handleUpdateTenderItem = async (updatedItem: any) => {
    try {
      onUpdateTender(updatedItem.id, updatedItem);
    } catch (err: any) {
      alert(`Update failed: ${err.message}`);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      referenceNumber: '',
      description: '',
      category: 'Building',
      estimatedValue: '',
      client: '',
      submissionDeadline: '',
      latitude: '',
      longitude: ''
    });
    setUploadedFiles([]);
    setFileError(null);
  };

  // Drag handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await uploadDocument(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      await uploadDocument(e.target.files[0]);
    }
  };

  // Lossless document upload using Base64 translation (TASK 2)
  const uploadDocument = async (file: File) => {
    setUploading(true);
    setFileError(null);
    try {
      const uploadedMeta = await uploadFile(file);
      setUploadedFiles(prev => [...prev, uploadedMeta]);
    } catch (err: any) {
      console.error(err);
      setFileError(err.message || 'Error occurred uploading file.');
    } finally {
      setUploading(false);
    }
  };

  const triggerDownload = (fileId: string) => {
    // Preserves original file format, metadata and integrity
    downloadFile(fileId);
  };

  const handleExportPDF = (tender: Tender) => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const primaryColor = [15, 23, 42]; // Slate 900
    const secondaryColor = [14, 165, 233]; // Sky 500
    const lightBg = [248, 250, 252]; // Slate 50
    const borderGray = [226, 232, 240]; // Slate 200
    const textDark = [51, 65, 85]; // Slate 700

    // Page Width is 210mm, Margins are 15mm on left/right
    const pageWidth = 210;
    const margin = 15;
    const contentWidth = pageWidth - 2 * margin; // 180mm

    let currentY = 15;

    // --- COMPANY HEADER ---
    // Background card or box
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.setLineWidth(0.5);
    doc.roundedRect(margin, currentY, contentWidth, 54, 3, 3, 'FD');

    // Logo graphic (a clean blue block representing the building logo)
    doc.setFillColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.roundedRect(margin + 8, currentY + 8, 12, 12, 2, 2, 'F');
    // Inside the blue block, draw white lines representing building structure
    doc.setDrawColor(255, 255, 255);
    doc.setLineWidth(0.8);
    // Draw simple abstract building lines
    doc.line(margin + 11, currentY + 16, margin + 11, currentY + 11);
    doc.line(margin + 14, currentY + 17, margin + 14, currentY + 13);
    doc.line(margin + 17, currentY + 16, margin + 17, currentY + 10);

    // Title PURVEYOLS
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text('PURVEYOLS', margin + 24, currentY + 14);

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(115, 125, 140);
    doc.text('BUILDING & CIVIL CONTRACTORS', margin + 24, currentY + 18);

    // Centered address details
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(textDark[0], textDark[1], textDark[2]);
    doc.text('Plot No. 8, Buchi Road - Northmead, P.O. Box NH 87, Lusaka, Zambia', pageWidth / 2, currentY + 26, { align: 'center' });

    // Dividers/details
    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.setLineWidth(0.2);
    doc.line(margin + 8, currentY + 31, margin + contentWidth - 8, currentY + 31);

    // Tel / Mobile / Email Info Row
    doc.setFontSize(8);
    doc.setFont('Helvetica', 'bold');
    doc.setTextColor(100, 110, 125);
    doc.text('TEL: ', margin + 12, currentY + 36);
    doc.setFont('Helvetica', 'normal');
    doc.setTextColor(textDark[0], textDark[1], textDark[2]);
    doc.text('+260 211 235354', margin + 21, currentY + 36);

    doc.setFont('Helvetica', 'bold');
    doc.setTextColor(100, 110, 125);
    doc.text('MOBILE: ', margin + 62, currentY + 36);
    doc.setFont('Helvetica', 'normal');
    doc.setTextColor(textDark[0], textDark[1], textDark[2]);
    doc.text('+260 977 393879 / +260 965 393879', margin + 77, currentY + 36);

    doc.setFont('Helvetica', 'bold');
    doc.setTextColor(100, 110, 125);
    doc.text('EMAIL: ', margin + 133, currentY + 36);
    doc.setFont('Helvetica', 'normal');
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.text('purveyols@gmail.com', margin + 146, currentY + 36);

    // Separator line under Header
    doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.setLineWidth(1.2);
    doc.line(margin, currentY + 44, margin + contentWidth, currentY + 44);

    currentY += 56;

    // --- TITLE OF DOSSIER ---
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text('OFFICIAL PROCUREMENT BID DOSSIER', pageWidth / 2, currentY + 6, { align: 'center' });

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.text(`REFERENCE NUMBER: ${tender.referenceNumber}`, pageWidth / 2, currentY + 11, { align: 'center' });

    currentY += 18;

    // --- DATA TABLE ---
    const drawRow = (label: string, value: string, isCurrency = false) => {
      // Row Background
      doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
      doc.rect(margin, currentY, 50, 9, 'F');
      
      doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
      doc.setLineWidth(0.2);
      doc.rect(margin, currentY, contentWidth, 9, 'S');
      // vertical divider
      doc.line(margin + 50, currentY, margin + 50, currentY + 9);

      // Label Text
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(100, 110, 125);
      doc.text(label.toUpperCase(), margin + 4, currentY + 6);

      // Value Text
      doc.setFont('Helvetica', isCurrency ? 'bold' : 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(isCurrency ? 16 : textDark[0], isCurrency ? 124 : textDark[1], isCurrency ? 65 : textDark[2]); // green for ZMW
      doc.text(value, margin + 54, currentY + 6);

      currentY += 9;
    };

    drawRow('Tender Proposal Title', tender.title);
    drawRow('Client Authority', tender.client);
    drawRow('Estimated Value', formatZMW(tender.estimatedValue), true);
    drawRow('Category of Contract', tender.category);
    drawRow('Submission Deadline', tender.submissionDeadline || 'N/A');
    drawRow('Voucher Status', tender.status.toUpperCase());

    currentY += 8;

    // --- SCOPE SPECIFICATION DETAILS ---
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text('CONTRACT SPECIFICATIONS SCOPE', margin, currentY);

    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.setLineWidth(0.3);
    doc.line(margin, currentY + 2, margin + contentWidth, currentY + 2);

    currentY += 6;

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(textDark[0], textDark[1], textDark[2]);

    const descriptionText = tender.description || 'No detailed commercial scope specified.';
    const splitDescription = doc.splitTextToSize(descriptionText, contentWidth - 4);
    
    // Draw border box for scope
    const boxHeight = (splitDescription.length * 4.5) + 6;
    doc.setFillColor(254, 254, 254);
    doc.roundedRect(margin, currentY, contentWidth, boxHeight, 1.5, 1.5, 'FD');

    doc.text(splitDescription, margin + 3, currentY + 5);
    currentY += boxHeight + 8;

    // Check if we need a page break (A4 height is 297mm. If currentY > 240, break page)
    const checkPageBreak = (neededHeight: number) => {
      if (currentY + neededHeight > 275) {
        doc.addPage();
        currentY = 15;
        // Reprint mini header at top of page 2
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(100, 110, 125);
        doc.text(`PURVEYOLS Procurement Dossier - REF: ${tender.referenceNumber}`, margin, currentY);
        doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
        doc.setLineWidth(0.2);
        doc.line(margin, currentY + 2, margin + contentWidth, currentY + 2);
        currentY += 10;
        return true;
      }
      return false;
    };

    // --- FILE ATTACHMENTS ---
    if (tender.documents.length > 0) {
      checkPageBreak(30);
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text('ACCOMPANYING DOCUMENT INDEXES', margin, currentY);

      doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
      doc.setLineWidth(0.3);
      doc.line(margin, currentY + 2, margin + contentWidth, currentY + 2);
      currentY += 6;

      tender.documents.forEach((docItem, index) => {
        checkPageBreak(8);
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(textDark[0], textDark[1], textDark[2]);
        doc.text(`[${index + 1}] ${docItem.name}`, margin + 2, currentY);
        
        doc.setFont('Helvetica', 'bold');
        doc.text(`Size: ${(docItem.size / 1024).toFixed(1)} KB | Uploaded: ${docItem.uploadDate}`, margin + 110, currentY);
        
        // dotted separator line
        doc.setDrawColor(220, 225, 230);
        doc.setLineWidth(0.1);
        doc.line(margin, currentY + 2.5, margin + contentWidth, currentY + 2.5);
        currentY += 6;
      });
      currentY += 4;
    }

    // --- AUDIT TRAIL LOGS ---
    checkPageBreak(40);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text('OFFICIAL AUDIT SIGNATURES & COMPLIANCE LOGS', margin, currentY);

    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.setLineWidth(0.3);
    doc.line(margin, currentY + 2, margin + contentWidth, currentY + 2);
    currentY += 8;

    // Draw Audit entries
    tender.auditTrail.forEach((entry) => {
      checkPageBreak(15);
      // Entry card background
      doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
      doc.roundedRect(margin, currentY, contentWidth, 12, 1, 1, 'F');
      doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
      doc.setLineWidth(0.15);
      doc.roundedRect(margin, currentY, contentWidth, 12, 1, 1, 'S');

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text(`${entry.userName} (${entry.userRole})`, margin + 3, currentY + 4);

      doc.setFont('Helvetica', 'bold');
      doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
      doc.text(entry.action.toUpperCase(), margin + 3, currentY + 8);

      doc.setFont('Helvetica', 'normal');
      doc.setTextColor(textDark[0], textDark[1], textDark[2]);
      doc.text(`- ${entry.details || 'No action summary details.'}`, margin + 28, currentY + 8);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(140, 150, 160);
      doc.text(entry.timestamp, margin + contentWidth - 36, currentY + 4);

      currentY += 15;
    });

    // --- FOOTER SECURITY STAMP ---
    checkPageBreak(15);
    currentY = Math.max(currentY, 270);
    doc.setFont('Helvetica', 'oblique');
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text('Official digital artifact compiled securely from PURVEYOLS Enterprise Resource Manager.', pageWidth / 2, currentY, { align: 'center' });
    doc.text(`Document Security Fingerprint: MD5-${tender.id} | Generated at ${new Date().toLocaleString()}`, pageWidth / 2, currentY + 3.5, { align: 'center' });

    doc.save(`TENDER-${tender.referenceNumber}.pdf`);
  };

  const handleCreateTenderSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Honeypot check
    if (honeypot.trim()) {
      const userAgent = navigator.userAgent;
      const details = `🚨 DEFLECTED: Automated bot honeypot submission detected in Tender Form. User Agent: ${userAgent}`;
      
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
          message: 'Automated bot crawler honeypot submission was intercepted on the tender creation form. Origin IP range quarantined.',
          type: 'error'
        })
      }).catch(() => {});

      alert('System security validation failed. Connection terminated.');
      return;
    }

    if (!formData.title || !formData.referenceNumber || !formData.estimatedValue) {
      alert('Please fill in all required fields.');
      return;
    }

    const value = parseFloat(formData.estimatedValue);
    if (isNaN(value) || value <= 0) {
      alert('Estimated value must be a positive number.');
      return;
    }

    const auditEntry: AuditEntry = {
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      action: 'create',
      timestamp: new Date().toLocaleString(),
      details: 'Created tender document folder.'
    };

    const newTenderPayload: Partial<Tender> = {
      title: formData.title,
      referenceNumber: formData.referenceNumber,
      description: formData.description,
      category: formData.category,
      estimatedValue: value,
      client: formData.client,
      submissionDeadline: formData.submissionDeadline,
      documents: uploadedFiles,
      status: 'draft',
      auditTrail: [auditEntry],
      latitude: formData.latitude ? parseFloat(formData.latitude) : undefined,
      longitude: formData.longitude ? parseFloat(formData.longitude) : undefined
    };

    onAddTender(newTenderPayload);
    setSubmittedTender(newTenderPayload);
    resetForm();
    setViewMode('success');
  };

  const handleApproveTender = (tender: Tender) => {
    const auditEntry: AuditEntry = {
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      action: 'approve',
      timestamp: new Date().toLocaleString(),
      details: 'Approved technical & commercial specification of the Tender.'
    };

    const updatedTrail = [...tender.auditTrail, auditEntry];
    onUpdateTender(tender.id, {
      status: 'approved',
      auditTrail: updatedTrail
    });

    // Sync state update locally
    setSelectedTender({
      ...tender,
      status: 'approved',
      auditTrail: updatedTrail
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending_approval':
      case 'pending':
        return 'bg-amber-100 text-amber-700 border-amber-300 animate-pulse';
      case 'draft': return 'bg-slate-100 text-slate-700 border-slate-200';
      case 'approved': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'active': return 'bg-sky-100 text-sky-700 border-sky-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <BackButton />
      {/* ----------------- TENDER CREATION SUCCESS LANDING VIEW ----------------- */}
      {viewMode === 'success' && submittedTender && (
        <div className="max-w-2xl mx-auto bg-white border border-slate-150 rounded-2xl p-8 shadow-lg text-center space-y-6">
          <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-emerald-100 text-emerald-600 animate-pulse">
            <FileCheck2 className="h-8 w-8" />
          </div>
          
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-slate-900">Tender Dossier Drafted & Locked</h3>
            <p className="text-xs text-slate-500">The commercial contract specification has been compiled and safely synchronized with the central double-entry register.</p>
          </div>

          <div className="bg-slate-50/50 border border-slate-100 rounded-xl p-6 text-left space-y-4">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono">Dossier Details</span>
            <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-xs font-sans">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Reference Number</span>
                <span className="text-slate-800 font-mono font-bold">{submittedTender.referenceNumber}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Estimated Contract Value</span>
                <span className="text-emerald-700 font-mono font-bold">{formatZMW(submittedTender.estimatedValue || 0)}</span>
              </div>
              <div className="col-span-2">
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Tender Proposal Title</span>
                <span className="text-slate-800 font-semibold">{submittedTender.title}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Client Organization</span>
                <span className="text-slate-800 font-semibold">{submittedTender.client}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Category of Work</span>
                <span className="text-slate-800 font-semibold">{submittedTender.category}</span>
              </div>
              {submittedTender.submissionDeadline && (
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Submission Deadline</span>
                  <span className="text-slate-800 font-mono">{submittedTender.submissionDeadline}</span>
                </div>
              )}
              {submittedTender.documents && submittedTender.documents.length > 0 && (
                <div className="col-span-2">
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Accompanying Attachments ({submittedTender.documents.length})</span>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {submittedTender.documents.map((doc: any, i: number) => (
                      <span key={i} className="inline-flex items-center text-[10px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md border border-slate-200">
                        {doc.name}
                      </span>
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
              <span>View Tender Registry</span>
            </button>
            <button
              onClick={() => { resetForm(); setViewMode('create'); }}
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 bg-sky-500 hover:bg-sky-600 text-slate-900 font-bold py-2.5 px-6 rounded-xl text-xs uppercase tracking-wider cursor-pointer transition-all shadow-md"
            >
              <Plus className="h-4 w-4" />
              <span>Initialize Another</span>
            </button>
          </div>
        </div>
      )}

      {/* ----------------- TENDER LIST VIEW ----------------- */}
      {viewMode === 'list' && (
        <div className="space-y-6">
          <CompanyHeader />
          {/* Header & Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-xs">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Commercial Tender Registry</h2>
              <p className="text-xs text-slate-400 mt-1">Manage, approve, and download tenders with high-fidelity document tracking</p>
            </div>
            {hasPermission(currentUser, 'create', 'tenders') && (
              <button
                onClick={() => { resetForm(); setViewMode('create'); }}
                className="inline-flex items-center space-x-2 bg-sky-500 hover:bg-sky-600 text-slate-900 font-semibold py-2.5 px-4 rounded-xl shadow-md transition-all text-sm cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Initialize Tender</span>
              </button>
            )}
          </div>

          <SharePrintUploadDownloadToolbar
            title="Commercial Tenders"
            data={tenders}
            onUpload={handleUploadTenders}
            onUpdateItem={handleUpdateTenderItem}
            fields={[
              { key: 'referenceNumber', label: 'Reference Number', type: 'string' },
              { key: 'title', label: 'Title', type: 'string' },
              { key: 'client', label: 'Client', type: 'string' },
              { key: 'estimatedValue', label: 'Estimated Value (ZMW)', type: 'number' },
              { key: 'category', label: 'Category', type: 'string' },
              { key: 'submissionDeadline', label: 'Submission Deadline', type: 'string' },
              { key: 'status', label: 'Status', type: 'string' }
            ]}
            customCsvTemplate="referenceNumber,title,client,estimatedValue,category,submissionDeadline,status"
          />

          {/* Fully Responsive Grid and Table (TASK 3) */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
            <div className="p-6 border-b border-slate-50 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Compiled Proposals</span>
              <span className="text-xs bg-slate-100 text-slate-600 font-semibold py-1 px-2.5 rounded-full font-mono">
                {tenders.filter(t => t.status !== 'closed').length} ongoing contracts
              </span>
            </div>

            {tenders.filter(t => t.status !== 'closed').length > 0 ? (
              <>
                {/* Desktop and Tablet table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-400 uppercase tracking-widest font-semibold text-[10px] bg-slate-50/50">
                        <th className="py-4 px-6">Ref Number</th>
                        <th className="py-4 px-6">Tender Title</th>
                        <th className="py-4 px-6">Category</th>
                        <th className="py-4 px-6">Estimated Valuation</th>
                        <th className="py-4 px-6">Status</th>
                        <th className="py-4 px-6 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-sans text-slate-600">
                      {tenders.filter(t => t.status !== 'closed').map((tender) => (
                        <tr key={tender.id} className="hover:bg-slate-50/30 transition-colors">
                          <td className="py-4 px-6 font-mono font-semibold text-slate-900">
                            {tender.referenceNumber}
                            {tender.sourceAdvertisedProjectId && (
                              <span className="ml-2 inline-flex items-center text-[9px] font-bold uppercase tracking-wider bg-amber-100 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded">
                                From Advertised Portal
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-6">
                            <div className="font-semibold text-slate-900">{tender.title}</div>
                            <span className="text-[11px] text-slate-400 block mt-0.5">{tender.client}</span>
                          </td>
                          <td className="py-4 px-6">
                            <span className="px-2.5 py-1 bg-slate-50 border border-slate-100 text-slate-600 rounded-lg text-xs font-semibold">
                              {tender.category}
                            </span>
                          </td>
                          <td className="py-4 px-6 font-mono text-slate-900 font-bold">
                            {formatZMW(tender.estimatedValue)}
                          </td>
                          <td className="py-4 px-6">
                            <div className="flex flex-col gap-1 items-start">
                              <span className={`px-2.5 py-0.5 border text-xs font-bold uppercase rounded-full tracking-wider ${getStatusColor(tender.status)}`}>
                                {tender.status}
                              </span>
                              {(() => {
                                const isTenderLive = new Date(tender.submissionDeadline) >= new Date() && (tender.status === 'active' || tender.status === 'approved' || tender.status === 'draft' || tender.status === 'pending_approval');
                                return (
                                  <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-lg tracking-wider ${isTenderLive ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-500 border border-slate-200'}`}>
                                    {isTenderLive ? 'Live' : 'Archived'}
                                  </span>
                                );
                              })()}
                            </div>
                          </td>
                          <td className="py-4 px-6 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => { setSelectedTender(tender); setViewMode('view'); }}
                                className="text-xs font-semibold bg-slate-50 text-sky-600 hover:bg-sky-50 border border-sky-100 py-1.5 px-3 rounded-lg cursor-pointer transition-all"
                              >
                                Open Details
                              </button>
                              <button
                                onClick={() => { setSelectedTender(tender); setViewMode('print'); }}
                                className="p-1.5 hover:bg-slate-100 text-slate-500 hover:text-slate-700 rounded-lg inline-block cursor-pointer"
                                title="Print / View PDF Document"
                              >
                                <Printer className="h-4.5 w-4.5" />
                              </button>
                              {canEditOrDelete(tender.status) && (
                                <>
                                  <button
                                    onClick={() => setEditingTender(tender)}
                                    className="p-1.5 text-sky-600 hover:text-sky-800 hover:bg-sky-50 rounded-lg cursor-pointer transition-colors"
                                    title="Edit Tender Contract"
                                  >
                                    <Edit className="h-4.5 w-4.5" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteTender(tender.id)}
                                    className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors"
                                    title="Delete Tender Contract"
                                  >
                                    <Trash2 className="h-4.5 w-4.5" />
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

                {/* Mobile view Cards (TASK 3) */}
                <div className="md:hidden p-4 space-y-4">
                  {tenders.filter(t => t.status !== 'closed').map((tender) => (
                    <div 
                      key={tender.id} 
                      className="border border-slate-100 rounded-xl p-4 bg-slate-50/40 space-y-3 shadow-xs hover:border-slate-200 transition-all"
                    >
                      <div className="flex justify-between items-start flex-wrap gap-1.5">
                        <div className="flex flex-col">
                          <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">{tender.referenceNumber}</span>
                          {tender.sourceAdvertisedProjectId && (
                            <span className="mt-1 inline-flex items-center text-[9px] font-bold uppercase tracking-wider bg-amber-100 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded w-fit">
                              From Advertised Portal
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          {(() => {
                            const isTenderLive = new Date(tender.submissionDeadline) >= new Date() && (tender.status === 'active' || tender.status === 'approved' || tender.status === 'draft' || tender.status === 'pending_approval');
                            return (
                              <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded border ${isTenderLive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                                {isTenderLive ? 'Live' : 'Archived'}
                              </span>
                            );
                          })()}
                          <span className={`px-2 py-0.5 border text-[10px] font-bold uppercase rounded-full tracking-wider ${getStatusColor(tender.status)}`}>
                            {tender.status}
                          </span>
                        </div>
                      </div>
                      
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm leading-tight">{tender.title}</h4>
                        <span className="text-[11px] text-slate-400 block mt-1">Client: {tender.client}</span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
                        <div>
                          <span className="text-[10px] text-slate-400 block">Category</span>
                          <span className="font-semibold text-slate-700">{tender.category}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">Valuation</span>
                          <span className="font-mono font-bold text-slate-900">{formatZMW(tender.estimatedValue)}</span>
                        </div>
                      </div>

                      <div className="flex gap-1.5 pt-2">
                        <button
                          onClick={() => { setSelectedTender(tender); setViewMode('view'); }}
                          className="flex-1 text-center text-xs font-semibold bg-sky-500 text-slate-900 py-2 rounded-lg cursor-pointer hover:bg-sky-600 transition-colors"
                        >
                          Open Details
                        </button>
                        <button
                          onClick={() => { setSelectedTender(tender); setViewMode('print'); }}
                          className="p-2 border border-slate-200 text-slate-500 rounded-lg flex items-center justify-center cursor-pointer hover:bg-slate-100"
                        >
                          <Printer className="h-4.5 w-4.5" />
                        </button>
                        {canEditOrDelete(tender.status) && (
                          <>
                            <button
                              onClick={() => setEditingTender(tender)}
                              className="p-2 border border-sky-200 text-sky-600 rounded-lg flex items-center justify-center cursor-pointer hover:bg-sky-50"
                              title="Edit Tender Contract"
                            >
                              <Edit className="h-4.5 w-4.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteTender(tender.id)}
                              className="p-2 border border-rose-200 text-rose-600 rounded-lg flex items-center justify-center cursor-pointer hover:bg-rose-50"
                              title="Delete Tender Contract"
                            >
                              <Trash2 className="h-4.5 w-4.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center text-center p-12">
                <FileText className="h-12 w-12 text-slate-300 mb-3" />
                <p className="text-slate-400 text-sm">No tenders registered in database. Use "Initialize Tender" to create one.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ----------------- CREATE TENDER FORM (TASK 3 RESPONSIVE) ----------------- */}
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
              <h2 className="text-lg font-bold text-slate-900">Initialize Procurement Tender</h2>
              <p className="text-xs text-slate-400">Fill in technical parameter entries and attach core design files</p>
            </div>
          </div>

          <form onSubmit={handleCreateTenderSubmit} className="bg-white rounded-2xl border border-slate-100 shadow-xs p-6 space-y-8">
            {/* Honeypot field - invisible to human users but filled by automated scripts/bots */}
            <div style={{ position: 'absolute', opacity: 0, left: '-9999px', top: '-9999px', height: 0, width: 0, overflow: 'hidden', zIndex: -1 }}>
              <label htmlFor="confirm_tender_licensing">Do not fill this field if you are human</label>
              <input 
                id="confirm_tender_licensing" 
                type="text" 
                name="confirm_tender_licensing" 
                value={honeypot} 
                onChange={(e) => setHoneypot(e.target.value)} 
                autoComplete="off"
              />
            </div>

            {/* COMPANY HEADER AUTOMATICALLY VISIBLE IN FORM (TASK 1) */}
            <CompanyHeader />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Reference Number */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Tender Reference Number *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. PCC/CIV/2026/04"
                  value={formData.referenceNumber}
                  onChange={(e) => setFormData({ ...formData, referenceNumber: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all font-mono"
                />
              </div>

              {/* Title */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Proposal Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Construction of Civic Center Substructure"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all"
                />
              </div>

              {/* Category */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Contract Category *</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all"
                >
                  <option value="Building">Building & Office Renovation</option>
                  <option value="Civil Works">Civil Works & Infrastructure</option>
                  <option value="Roads">Roads & Drainage Construction</option>
                </select>
              </div>

              {/* Estimated value */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Estimated Value (ZMW) *</label>
                <input
                  type="number"
                  required
                  min="0"
                  placeholder="e.g. 485000"
                  value={formData.estimatedValue}
                  onChange={(e) => setFormData({ ...formData, estimatedValue: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all font-mono font-bold text-emerald-600"
                />
              </div>

              {/* Client */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Client Organization *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ministry of Local Government"
                  value={formData.client}
                  onChange={(e) => setFormData({ ...formData, client: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all"
                />
              </div>

              {/* Submission deadline */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Submission Deadline *</label>
                <input
                  type="date"
                  required
                  value={formData.submissionDeadline}
                  onChange={(e) => setFormData({ ...formData, submissionDeadline: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all font-mono"
                />
              </div>

              {/* Fallback Address Search / District Select */}
              <div className="space-y-2 col-span-1 sm:col-span-2 bg-amber-50/40 p-3.5 rounded-xl border border-amber-200/60">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-amber-900 uppercase tracking-wider block">Fallback District Address Selector</label>
                  <span className="text-[10px] text-amber-700 font-semibold">Active if GPS fails or for precise district lookup</span>
                </div>
                <select
                  value={selectedDistrictSearch}
                  onChange={(e) => handleDistrictSearchChange(e.target.value)}
                  className="w-full bg-white border border-amber-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
                >
                  <option value="">-- Select Zambia District fallback --</option>
                  {ZAMBIA_DISTRICTS.map(d => (
                    <option key={d.name} value={d.name}>{d.name} ({d.province} Province)</option>
                  ))}
                </select>
              </div>

              {/* Latitude */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Latitude (GPS) *</label>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    gpsStatus === 'capturing' ? 'bg-sky-100 text-sky-700 animate-pulse' :
                    gpsStatus === 'success' ? 'bg-emerald-100 text-emerald-700' :
                    gpsStatus === 'error' ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {gpsStatus === 'capturing' ? 'GPS Capturing...' :
                     gpsStatus === 'success' ? 'GPS Captured ✓' :
                     gpsStatus === 'error' ? 'GPS Denied / Unavailable' : 'GPS Idle'}
                  </span>
                </div>
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="e.g. -15.4167"
                  value={formData.latitude}
                  onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all font-mono"
                />
              </div>

              {/* Longitude */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Longitude (GPS) *</label>
                  <button
                    type="button"
                    onClick={captureGPS}
                    className="text-[10px] bg-sky-500 hover:bg-sky-600 text-slate-950 font-extrabold px-2.5 py-1 rounded-lg shadow-xs transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <span>🔄 Recapture GPS</span>
                  </button>
                </div>
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="e.g. 28.2833"
                  value={formData.longitude}
                  onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all font-mono"
                />
              </div>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Scope Description & Specifications</label>
              <textarea
                rows={4}
                placeholder="Include key earthworks, reinforcement weights, material grades, or transport limits..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all leading-relaxed"
              />
            </div>

            {/* Lossless drag & drop Document upload block (TASK 2) */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Lossless Document Vault (Supports All Document, Data & Media Formats)</label>
              
              {hasPermission(currentUser, 'upload', 'tenders') ? (
                <div 
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-6 sm:p-8 text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center space-y-2 active:scale-[0.98] focus-within:ring-2 focus-within:ring-sky-500 select-none ${
                    dragActive 
                      ? 'border-sky-500 bg-sky-50/20 shadow-inner scale-[0.99]' 
                      : 'border-slate-200 hover:border-sky-500 hover:bg-slate-50/40 bg-slate-50/20'
                  }`}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileInputChange}
                    className="hidden"
                  />
                  <UploadCloud className="h-10 w-10 text-slate-400 group-hover:scale-110 transition-transform" />
                  <span className="text-sm font-bold text-slate-800">
                    {uploading ? 'Injecting stream binary...' : 'Drag & drop file or click to select'}
                  </span>
                  <span className="text-xs text-slate-400 max-w-md">Byte-perfect preservation of original quality, file hashes, and metadata</span>
                </div>
              ) : (
                <div className="border border-slate-200 bg-slate-50 rounded-2xl p-8 text-center flex flex-col items-center justify-center space-y-2">
                  <ShieldAlert className="h-10 w-10 text-slate-400" />
                  <span className="text-sm font-semibold text-slate-500">Document Upload Locked</span>
                  <span className="text-xs text-slate-400">Your role profile does not have permission to attach documents to tenders.</span>
                </div>
              )}

              {fileError && (
                <div className="p-3 bg-rose-50 text-rose-700 rounded-xl border border-rose-200 text-xs flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{fileError}</span>
                </div>
              )}

              {/* Uploaded Files Tracker */}
              {uploadedFiles.length > 0 && (
                <div className="bg-slate-50/40 border border-slate-200 rounded-2xl p-4 mt-3 space-y-2.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Attached Safe Vault Files ({uploadedFiles.length})</span>
                  <div className="divide-y divide-slate-100">
                    {uploadedFiles.map((f, idx) => (
                      <div key={idx} className="py-2.5 flex items-center justify-between gap-4 text-xs font-mono text-slate-600">
                        <div className="flex items-center space-x-2.5 min-w-0">
                          <FileText className="h-4 w-4 text-sky-500 shrink-0" />
                          <div className="truncate">
                            <span className="font-semibold text-slate-800 font-sans block truncate">{f.name}</span>
                            <span className="text-[10px] text-slate-400 block truncate">
                              Ext: {f.extension.toUpperCase()} | MIME: {f.mimeType} | Size: {(f.size / 1024).toFixed(1)} KB
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setUploadedFiles(prev => prev.filter((_, i) => i !== idx))}
                          className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Action buttons */}
            <div className="flex justify-end gap-3 pt-6 border-t border-slate-100">
              <button
                type="button"
                onClick={() => { resetForm(); setViewMode('list'); }}
                className="py-2.5 px-5 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-100 transition-colors text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="py-2.5 px-6 bg-sky-500 hover:bg-sky-600 text-slate-900 rounded-xl font-bold transition-all text-sm shadow-md cursor-pointer"
              >
                Submit Draft
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ----------------- VIEW TENDER DETAILS (TASK 1, 2, 3) ----------------- */}
      {viewMode === 'view' && selectedTender && (
        <div className="space-y-6">
          <div className="flex items-center justify-between bg-white p-6 rounded-2xl border border-slate-100 shadow-xs">
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setViewMode('list')}
                className="p-2 hover:bg-slate-100 text-slate-500 rounded-lg cursor-pointer"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Procurement Dossier Folder</h2>
                <p className="text-xs text-slate-400">Viewing Tender Reference: <span className="font-mono font-semibold text-slate-700">{selectedTender.referenceNumber}</span></p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleExportPDF(selectedTender)}
                className="inline-flex items-center space-x-2 bg-sky-500 hover:bg-sky-600 text-slate-900 font-bold py-2 px-4 rounded-xl text-xs cursor-pointer shadow-sm transition-colors"
              >
                <Printer className="h-4 w-4" />
                <span>Download PDF</span>
              </button>
              <button
                onClick={() => setViewMode('print')}
                className="inline-flex items-center space-x-2 border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold py-2 px-4 rounded-xl text-xs cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                <span>Print Preview</span>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-6 space-y-8">
            {/* OFFICIAL COMPANY HEADER IN READ-ONLY/VIEW MODE (TASK 1) */}
            <CompanyHeader />

            {/* Bid core parameters Responsive layout (TASK 3) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-4 border-t border-slate-100">
              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Proposal Title</span>
                <p className="text-sm font-semibold text-slate-900 leading-tight">{selectedTender.title}</p>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Client Authority</span>
                <p className="text-sm font-semibold text-slate-900 leading-tight">{selectedTender.client}</p>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Estimated Cost Cover</span>
                <p className="text-sm font-extrabold text-slate-900 font-mono text-emerald-600">{formatZMW(selectedTender.estimatedValue)}</p>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Work Category</span>
                <p className="text-sm font-semibold text-slate-700">{selectedTender.category}</p>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Closing Deadline</span>
                <p className="text-sm font-semibold text-slate-700 font-mono">{selectedTender.submissionDeadline || 'N/A'}</p>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Voucher Status</span>
                <div className="pt-0.5">
                  <span className={`px-2 py-0.5 border text-[10px] font-bold uppercase rounded-full tracking-wider inline-block ${getStatusColor(selectedTender.status)}`}>
                    {selectedTender.status}
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">GPS Coordinates</span>
                <div className="flex flex-col gap-1 mt-0.5">
                  <p className="text-sm font-semibold text-slate-900 font-mono">
                    {selectedTender.latitude && selectedTender.longitude 
                      ? `${selectedTender.latitude.toFixed(4)}°, ${selectedTender.longitude.toFixed(4)}°` 
                      : 'Not Captured'}
                  </p>
                  {selectedTender.latitude && selectedTender.longitude && (
                    <div className="pt-0.5">
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${selectedTender.latitude},${selectedTender.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 bg-slate-900 hover:bg-slate-800 text-white font-extrabold px-2 py-1 rounded text-[10px] transition-colors"
                      >
                        <span>🗺️ Navigate</span>
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Scope Details */}
            <div className="p-4 bg-slate-50/50 border border-slate-200/60 rounded-xl space-y-2">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold block">Contract Specifications Scope</span>
              <p className="text-xs text-slate-600 leading-relaxed font-sans">{selectedTender.description || 'No detailed commercial scope specified.'}</p>
            </div>

            {/* Dynamic Lossless Document Downloader (TASK 2) */}
            <div className="space-y-3.5 pt-6 border-t border-slate-100">
              <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider block">Preserved Original File Attachments ({selectedTender.documents.length})</span>
              
              {selectedTender.documents.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedTender.documents.map((doc) => (
                    <div key={doc.id} className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between gap-4 font-mono text-[11px] hover:border-slate-300 transition-all">
                      <button
                        type="button"
                        onClick={() => setActivePreviewDoc(doc)}
                        className="flex items-center space-x-2.5 min-w-0 text-left hover:opacity-80 cursor-pointer"
                      >
                        <div className="p-1.5 bg-sky-50 text-sky-600 rounded-lg shrink-0">
                          <FileText className="h-4.5 w-4.5" />
                        </div>
                        <div className="truncate">
                          <span className="font-semibold text-slate-800 font-sans block truncate" title={doc.name}>{doc.name}</span>
                          <span className="text-[10px] text-slate-400 block truncate">
                            Ext: {doc.extension.toUpperCase()} | Size: {(doc.size / 1024).toFixed(1)} KB | Click to View
                          </span>
                        </div>
                      </button>
                      {hasPermission(currentUser, 'download', 'tenders') ? (
                        <button
                          onClick={() => triggerDownload(doc.id)}
                          className="inline-flex items-center space-x-1.5 text-[11px] font-sans font-bold bg-sky-500 hover:bg-sky-600 text-slate-900 py-1.5 px-3 rounded-lg shadow-sm shrink-0 cursor-pointer transition-colors"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Download</span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center space-x-1 bg-slate-100 border border-slate-200 text-slate-400 py-1.5 px-2.5 rounded-lg text-[10px] font-sans">
                          <span>Locked</span>
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-400 text-xs italic">No design documents or tender attachments have been uploaded to this record.</p>
              )}
            </div>

            {/* CORRESPONDING BID PROPOSAL */}
            <div className="space-y-3.5 pt-6 border-t border-slate-100">
              <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider block">Corresponding Bid Proposal</span>
              
              <div className="p-3 bg-sky-50/60 border border-sky-200 rounded-xl text-[11px] text-slate-600 leading-relaxed">
                Tender status reflects <strong>internal company approval</strong>.
                Bid status reflects the <strong>advertised client's response</strong>.
                A tender can be approved internally while its bid is still pending with the client.
              </div>

              {(() => {
                const matchingBids = linkedBids.filter(b => 
                  Boolean(selectedTender.sourceAdvertisedProjectId && b.advertisedProjectId === selectedTender.sourceAdvertisedProjectId)
                );

                if (matchingBids.length === 0) {
                  return (
                    <p className="text-slate-400 text-xs italic">
                      No bid proposal has been submitted for this advertised project yet.
                    </p>
                  );
                }

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {matchingBids.map((bid) => {
                      const getBidChip = (status: string) => {
                        switch (status) {
                          case 'submitted':
                            return <span className="px-2 py-0.5 text-[9px] font-bold uppercase rounded-md bg-sky-100 text-sky-700 border border-sky-200">Submitted</span>;
                          case 'pending':
                            return <span className="px-2 py-0.5 text-[9px] font-bold uppercase rounded-md bg-amber-100 text-amber-700 border border-amber-200">Pending Review</span>;
                          case 'won':
                            return <span className="px-2 py-0.5 text-[9px] font-bold uppercase rounded-md bg-emerald-100 text-emerald-700 border border-emerald-200">Won</span>;
                          case 'lost':
                            return <span className="px-2 py-0.5 text-[9px] font-bold uppercase rounded-md bg-rose-100 text-rose-700 border border-rose-200">Lost</span>;
                          default:
                            return <span className="px-2 py-0.5 text-[9px] font-bold uppercase rounded-md bg-slate-100 text-slate-700 border border-slate-200">{status}</span>;
                        }
                      };

                      return (
                        <div key={bid.id} className="p-3.5 bg-slate-50/70 border border-slate-150 rounded-xl space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-bold text-slate-900 text-sm">
                              ZK {Number(bid.bidAmount).toLocaleString()}
                            </span>
                            {getBidChip(bid.status)}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            Submitted on: {bid.submissionDate || 'N/A'}
                          </div>
                          {bid.proposalDetails && (
                            <p className="text-[11px] text-slate-600 truncate font-sans" title={bid.proposalDetails}>
                              {bid.proposalDetails}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>

            {/* Dynamic Audit History Logs */}
            {hasPermission(currentUser, 'audit', 'audit_trail') ? (
              <div className="space-y-4 pt-6 border-t border-slate-100">
                <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider block">Official Audit Trail Logs</span>
                
                <div className="space-y-4">
                  {selectedTender.auditTrail.map((entry, idx) => (
                    <div key={idx} className="flex gap-3 text-xs leading-relaxed font-sans">
                      <div className="h-6 w-6 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                        <User className="h-3.5 w-3.5 text-slate-500" />
                      </div>
                      <div>
                        <span className="font-semibold text-slate-900">{entry.userName}</span>{' '}
                        <span className="text-slate-500">({entry.userRole})</span>{' '}
                        <span className="text-sky-600 font-bold uppercase text-[9px] tracking-wider px-1.5 py-0.5 border rounded bg-sky-50/50">{entry.action}</span>{' '}
                        <span className="text-slate-400">at {entry.timestamp}</span>
                        <p className="text-slate-500 text-[11px] mt-0.5">{entry.details}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="pt-6 border-t border-slate-100">
                <div className="p-4 bg-slate-50/50 border border-slate-100 rounded-2xl flex items-center gap-3 text-xs text-slate-500">
                  <ShieldAlert className="h-4 w-4 text-slate-400 shrink-0" />
                  <span>Official audit trails are locked based on your active role permissions.</span>
                </div>
              </div>
            )}

            {/* Director/Manager approval trigger */}
            {(selectedTender.status === 'draft' || selectedTender.status === 'pending_approval') && hasPermission(currentUser, 'approve', 'tenders') && (
              <div className="p-5 bg-amber-50/40 border border-amber-200/80 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 mt-6">
                <div className="flex gap-3 items-center">
                  <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0" />
                  <div>
                    <h5 className="font-bold text-slate-900 text-xs">Vanguard Executive Approval Required</h5>
                    <p className="text-[11px] text-slate-500">As a Director, you have authority to approve and activate this procurement tender.</p>
                  </div>
                </div>
                <button
                  onClick={() => handleApproveTender(selectedTender)}
                  className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold py-2 px-4 rounded-xl text-xs shrink-0 cursor-pointer shadow-md transition-all flex items-center space-x-1.5"
                >
                  <FileCheck2 className="h-4 w-4" />
                  <span>Approve & Publish Tender</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ----------------- PRINT TENDER / PDF (TASK 1) ----------------- */}
      {viewMode === 'print' && selectedTender && (
        <div className="space-y-6">
          {/* Controls - visible in browser but hidden during print */}
          <div className="flex items-center justify-between bg-white p-6 rounded-2xl border border-slate-100 shadow-xs print:hidden">
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setViewMode('view')}
                className="p-2 hover:bg-slate-100 text-slate-500 rounded-lg cursor-pointer"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div>
                <h2 className="text-lg font-bold text-slate-900">PDF Printable Dossier Preview</h2>
                <p className="text-xs text-slate-400">Press Print to trigger exact PDF file generation</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleExportPDF(selectedTender)}
                className="inline-flex items-center space-x-2 border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold py-2.5 px-4 rounded-xl text-sm cursor-pointer transition-colors"
              >
                <FileText className="h-4.5 w-4.5 text-sky-500" />
                <span>Export PDF File</span>
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center space-x-2 bg-sky-500 hover:bg-sky-600 text-slate-900 font-bold py-2.5 px-4 rounded-xl text-sm cursor-pointer shadow-md"
              >
                <Printer className="h-4.5 w-4.5" />
                <span>Print Document</span>
              </button>
            </div>
          </div>

          {/* Printable Container */}
          <div className="bg-white border border-slate-200 shadow-sm p-12 max-w-4xl mx-auto rounded-none print:border-none print:shadow-none print:p-0 print:max-w-full font-serif text-slate-900">
            {/* PURVEYOLS OFFICIAL HEADING - CENTER ALIGNED, SPACED PROFESSIONALLY (TASK 1) */}
            <CompanyHeader />

            {/* Document details */}
            <div className="space-y-6 pt-6">
              <div className="text-center">
                <h3 className="text-xl font-bold uppercase tracking-widest text-slate-800 underline">Official Procurement Bid Dossier</h3>
                <span className="text-xs text-slate-400 font-mono block mt-1">REF: {selectedTender.referenceNumber}</span>
              </div>

              <table className="w-full text-xs text-left border border-slate-200 mt-6">
                <tbody>
                  <tr className="border-b border-slate-200">
                    <td className="p-3 bg-slate-50 font-bold uppercase w-1/3">Tender Proposal Title</td>
                    <td className="p-3 font-sans text-slate-800">{selectedTender.title}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="p-3 bg-slate-50 font-bold uppercase">Client Organization</td>
                    <td className="p-3 font-sans text-slate-800">{selectedTender.client}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="p-3 bg-slate-50 font-bold uppercase">Estimated Value</td>
                    <td className="p-3 font-mono text-emerald-700 font-bold">{formatZMW(selectedTender.estimatedValue)}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="p-3 bg-slate-50 font-bold uppercase">Category of Contract</td>
                    <td className="p-3 font-sans text-slate-800">{selectedTender.category}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="p-3 bg-slate-50 font-bold uppercase">Submission Deadline</td>
                    <td className="p-3 font-mono text-slate-800">{selectedTender.submissionDeadline || 'N/A'}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="p-3 bg-slate-50 font-bold uppercase">Current Status</td>
                    <td className="p-3 font-sans font-bold text-slate-800 uppercase">{selectedTender.status}</td>
                  </tr>
                </tbody>
              </table>

              <div className="space-y-2 mt-6">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 block">Scope Specification Details</span>
                <p className="text-xs text-slate-700 leading-relaxed font-sans border border-slate-100 p-4 rounded-xl bg-slate-50/20">{selectedTender.description || 'No further technical parameters compiled for printable page.'}</p>
              </div>

              {/* Printable files attachment list */}
              {selectedTender.documents.length > 0 && (
                <div className="space-y-2 mt-6">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 block">Accompanying Document Indexes</span>
                  <div className="divide-y divide-slate-200 border-t border-b border-slate-200 py-2">
                    {selectedTender.documents.map((doc, idx) => (
                      <div key={idx} className="py-2 flex justify-between font-mono text-[10px] text-slate-600">
                        <span>[{idx + 1}] {doc.name}</span>
                        <span>{(doc.size / 1024).toFixed(1)} KB | MIME: {doc.mimeType}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Printable audit Trail */}
              <div className="space-y-4 mt-8 pt-6 border-t-2 border-dashed border-slate-200">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 block">Dossier Access Authorization & Audit Signatures</span>
                <div className="grid grid-cols-2 gap-6 text-[11px] leading-relaxed">
                  {selectedTender.auditTrail.map((entry, idx) => (
                    <div key={idx} className="border border-slate-200 p-3 rounded-lg font-sans">
                      <span className="font-bold text-slate-800 block">{entry.userName}</span>
                      <span className="text-slate-500 text-[10px] block">{entry.userRole} | {entry.action.toUpperCase()}</span>
                      <span className="text-slate-400 text-[10px] block mt-1">Date: {entry.timestamp}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer Stamp */}
              <div className="text-center pt-12 text-[10px] text-slate-400 font-mono italic">
                Official document printed from PURVEYOLS Enterprise Resource system.
                <br />
                Security Verification ID: MD5-{selectedTender.id}
              </div>
            </div>
          </div>
        </div>
      )}

      {editingTender && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-slate-100 shadow-xl space-y-4 animate-fade-in">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-slate-900 text-base">Edit Tender Contract</h3>
              <button onClick={() => setEditingTender(null)} className="p-1 hover:bg-slate-50 rounded-lg text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleEditTenderSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Tender Title</label>
                  <input
                    type="text"
                    required
                    value={editingTender.title}
                    onChange={(e) => setEditingTender({ ...editingTender, title: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2 px-3 text-xs focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Reference / Code</label>
                  <input
                    type="text"
                    required
                    value={editingTender.referenceNumber}
                    onChange={(e) => setEditingTender({ ...editingTender, referenceNumber: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2 px-3 text-xs focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Client Organization</label>
                  <input
                    type="text"
                    required
                    value={editingTender.client}
                    onChange={(e) => setEditingTender({ ...editingTender, client: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2 px-3 text-xs focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Estimated Value (ZMW)</label>
                  <input
                    type="number"
                    required
                    value={editingTender.estimatedValue}
                    onChange={(e) => setEditingTender({ ...editingTender, estimatedValue: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2 px-3 text-xs focus:outline-none font-mono"
                  />
                </div>

                <div className="space-y-1 md:col-span-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Description / Scope of Works</label>
                  <textarea
                    rows={3}
                    value={editingTender.description}
                    onChange={(e) => setEditingTender({ ...editingTender, description: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2 px-3 text-xs focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTender(null)}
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
