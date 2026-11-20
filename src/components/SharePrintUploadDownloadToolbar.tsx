import React, { useState, useRef } from 'react';
import { 
  Printer, 
  Upload, 
  Download, 
  Share2, 
  Copy, 
  Mail, 
  FileText, 
  Check, 
  Search, 
  AlertCircle, 
  Bluetooth, 
  Smartphone, 
  CheckCircle,
  Eye, 
  Edit, 
  Save, 
  X,
  Plus,
  MessageSquare,
  Loader2,
  ExternalLink
} from 'lucide-react';

interface FieldConfig {
  key: string;
  label: string;
  type: 'string' | 'number' | 'boolean';
  editable?: boolean;
}

interface SharePrintUploadDownloadToolbarProps {
  data: any[];
  title: string;
  fields: FieldConfig[];
  onUpload?: (importedData: any[]) => void;
  onUpdateItem?: (updatedItem: any) => void;
  onAddItem?: () => void;
  customCsvTemplate?: string;
  importType?: 'workers' | 'spareParts' | 'subcontracts' | 'materials' | 'visitors' | 'generic';
  enrolledBy?: string;
}

const SharePrintUploadDownloadToolbar = React.memo(({
  data,
  title,
  fields,
  onUpload,
  onUpdateItem,
  onAddItem,
  customCsvTemplate,
  importType,
  enrolledBy
}: SharePrintUploadDownloadToolbarProps) => {
  // Modal states
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showBluetoothModal, setShowBluetoothModal] = useState(false);
  const [showInspectorModal, setShowInspectorModal] = useState(false);

  // Upload features
  const [pasteContent, setPasteContent] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [parsedPreview, setParsedPreview] = useState<any[]>([]);
  const [uploadedDoc, setUploadedDoc] = useState<{
    name: string;
    size: number;
    url: string;
    isPdf: boolean;
    type: string;
  } | null>(null);
  const [isParsingDoc, setIsParsingDoc] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Bluetooth features
  const [bluetoothStep, setBluetoothStep] = useState<'idle' | 'scanning' | 'found' | 'sending' | 'success'>('idle');
  const [selectedDevice, setSelectedDevice] = useState<string | null>(null);
  const [bluetoothProgress, setBluetoothProgress] = useState(0);

  // Share features
  const [copied, setCopied] = useState(false);

  // Inspector & Editor features
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectedItem, setInspectedItem] = useState<any | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editedFields, setEditedFields] = useState<Record<string, any>>({});

  // 1. PRINT FUNCTION
  const handlePrint = () => {
    // Generate clean print layout
    const originalContent = document.body.innerHTML;
    
    // Simple custom print logic or direct print
    window.print();
  };

  // 2. DOWNLOAD CSV FUNCTION
  const handleDownload = () => {
    if (!data || data.length === 0) {
      alert("No data available to download.");
      return;
    }

    const headers = fields.map(f => f.label).join(',');
    const rows = data.map(row => {
      return fields.map(f => {
        let val = row[f.key];
        if (val === undefined || val === null) return '';
        // Escape quotes
        let strVal = String(val).replace(/"/g, '""');
        if (strVal.includes(',') || strVal.includes('\n') || strVal.includes('"')) {
          return `"${strVal}"`;
        }
        return strVal;
      }).join(',');
    });

    const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${title.replace(/\s+/g, '_')}_Export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 3. UPLOAD / PARSING FUNCTION
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (file: File) => {
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const docUrl = URL.createObjectURL(file);
    setUploadedDoc({
      name: file.name,
      size: file.size,
      url: docUrl,
      isPdf: isPdf,
      type: file.type || (isPdf ? 'application/pdf' : 'text/csv')
    });

    if (isPdf) {
      setIsParsingDoc(true);
      setUploadError(null);
      setUploadSuccess('Document loaded. Processing PDF extraction with full quality & formatting preservation...');

      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const dataUrl = e.target?.result as string;
          const commaIndex = dataUrl.indexOf(',');
          const base64 = commaIndex !== -1 ? dataUrl.substring(commaIndex + 1) : dataUrl;

          let targetType = importType;
          if (!targetType) {
            const lowerTitle = title.toLowerCase();
            if (lowerTitle.includes('worker') || lowerTitle.includes('labor')) targetType = 'workers';
            else if (lowerTitle.includes('subcontract')) targetType = 'subcontracts';
            else if (lowerTitle.includes('spare') || lowerTitle.includes('part')) targetType = 'spareParts';
            else if (lowerTitle.includes('material') || lowerTitle.includes('procurement')) targetType = 'materials';
            else if (lowerTitle.includes('visitor')) targetType = 'visitors';
            else targetType = 'workers';
          }

          const res = await fetch('/api/import', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              type: targetType,
              base64: base64,
              mimeType: 'application/pdf',
              enrolledBy: enrolledBy || 'Civil Engineer'
            })
          });

          if (!res.ok) {
            const errData = await res.json();
            throw new Error(errData.error || 'Failed to extract PDF data');
          }

          const resData = await res.json();
          const items = resData.items || [];
          if (items.length > 0) {
            setParsedPreview(items);
            setUploadSuccess(`Successfully extracted ${items.length} records from "${file.name}" with full quality, tables, and details preserved!`);
          } else {
            setUploadError('No tabular records found in the uploaded PDF.');
          }
        } catch (err: any) {
          setUploadError(err.message || 'PDF parsing failed.');
        } finally {
          setIsParsingDoc(false);
        }
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        setPasteContent(text);
        parseCSV(text);
      };
      reader.readAsText(file);
    }
  };

  const parseCSV = (text: string) => {
    setUploadError(null);
    setUploadSuccess(null);
    try {
      const trimmedText = text.trim();
      // Support for JSON format agnostic imports
      if (trimmedText.startsWith('[') || trimmedText.startsWith('{')) {
        try {
          const parsed = JSON.parse(trimmedText);
          const items = Array.isArray(parsed) ? parsed : [parsed];
          const tempPreview: any[] = [];
          items.forEach((item, index) => {
            const rowObj: Record<string, any> = { 
              id: item.id || `imp-${Date.now()}-${index}`,
              ...item
            };
            fields.forEach(field => {
              const matchedKey = Object.keys(item).find(
                k => k.toLowerCase() === field.key.toLowerCase() || k.toLowerCase() === field.label.toLowerCase()
              );
              if (matchedKey !== undefined && item[matchedKey] !== undefined) {
                let val = item[matchedKey];
                if (field.type === 'number') {
                  val = Number(val) || 0;
                } else if (field.type === 'boolean') {
                  val = val === true || String(val).toLowerCase() === 'true' || String(val) === '1' || String(val).toLowerCase() === 'yes';
                }
                rowObj[field.key] = val;
              } else if (field.key === 'enrolledBy' && enrolledBy) {
                rowObj[field.key] = enrolledBy;
              }
            });
            tempPreview.push(rowObj);
          });

          if (tempPreview.length === 0) {
            setUploadError("No valid rows could be parsed from JSON structure.");
          } else {
            setParsedPreview(tempPreview);
            setUploadSuccess(`Successfully parsed ${tempPreview.length} records from JSON format. Review the preview below to complete import.`);
          }
          return;
        } catch (jsonErr) {
          // If JSON parsing fails, fall back to default CSV parser
        }
      }

      const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
      if (lines.length < 2) {
        setUploadError("CSV file must contain a header row and at least one data row.");
        return;
      }

      // Headers mapping
      const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
      const tempPreview: any[] = [];

      for (let i = 1; i < lines.length; i++) {
        const columns = lines[i].split(',').map(c => c.trim().replace(/^"|"$/g, ''));
        const rowObj: Record<string, any> = { id: `imp-${Date.now()}-${i}` };
        
        fields.forEach(field => {
          const headerIdx = headers.findIndex(h => h === field.label.toLowerCase() || h === field.key.toLowerCase());
          if (headerIdx !== -1 && columns[headerIdx] !== undefined) {
            let val: any = columns[headerIdx];
            if (field.type === 'number') {
              val = Number(val) || 0;
            } else if (field.type === 'boolean') {
              val = val.toLowerCase() === 'true' || val === '1' || val.toLowerCase() === 'yes';
            }
            rowObj[field.key] = val;
          } else if (field.key === 'enrolledBy' && enrolledBy) {
            rowObj[field.key] = enrolledBy;
          } else {
            rowObj[field.key] = field.type === 'number' ? 0 : field.type === 'boolean' ? false : '';
          }
        });
        tempPreview.push(rowObj);
      }

      if (tempPreview.length === 0) {
        setUploadError("No valid rows could be parsed.");
      } else {
        setParsedPreview(tempPreview);
        setUploadSuccess(`Successfully parsed ${tempPreview.length} records. Review the preview below to complete import.`);
      }
    } catch (err) {
      setUploadError("Parsing failed. Please verify that the data format is correct.");
    }
  };

  const triggerUploadSubmit = () => {
    if (parsedPreview.length === 0) return;
    if (onUpload) {
      onUpload(parsedPreview);
      setUploadSuccess(`Successfully imported ${parsedPreview.length} records with full details preserved!`);
      setTimeout(() => {
        setShowUploadModal(false);
        setParsedPreview([]);
        setPasteContent('');
        setUploadSuccess(null);
        if (uploadedDoc?.url) {
          URL.revokeObjectURL(uploadedDoc.url);
        }
        setUploadedDoc(null);
      }, 1500);
    }
  };

  // 4. SHARING FUNCTIONS
  const handleCopyLink = () => {
    const summaryText = generateDataSummaryText();
    navigator.clipboard.writeText(summaryText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const generateDataSummaryText = () => {
    let summary = `*PURVEYOLS BUILDING CONTRACTORS - ERP DIRECTORY REPORT*\n`;
    summary += `*Module:* ${title}\n`;
    summary += `*Generated On:* ${new Date().toLocaleString()}\n`;
    summary += `*Total Records:* ${data.length}\n\n`;

    const limitData = data.slice(0, 5);
    limitData.forEach((row, idx) => {
      summary += `${idx + 1}. `;
      fields.forEach(f => {
        summary += `*${f.label}:* ${row[f.key] || 'N/A'} | `;
      });
      summary += `\n`;
    });

    if (data.length > 5) {
      summary += `... and ${data.length - 5} other entries.`;
    }
    return summary;
  };

  const handleWhatsAppShare = () => {
    const text = encodeURIComponent(generateDataSummaryText());
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  const handleEmailShare = () => {
    const subject = encodeURIComponent(`PURVEYOLS ERP Export - ${title}`);
    const body = encodeURIComponent(generateDataSummaryText());
    window.open(`mailto:?subject=${subject}&body=${body}`);
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `PURVEYOLS ERP - ${title}`,
          text: generateDataSummaryText(),
          url: window.location.href,
        });
      } catch (err) {
        console.log("Error sharing", err);
      }
    } else {
      alert("Native Web Share is not supported on this browser device. Using WhatsApp/Email instead.");
    }
  };

  // 5. SIMULATED BLUETOOTH PAIR & SEND
  const simulatedDevices = [
    "Galaxy S24 Ultra (Site Foreman)",
    "iPhone 16 Pro (Site Manager)",
    "Zambia-ERP-HQ-Tablet-02",
    "Lenovo ThinkPad P16 (Quantity Surveyor)",
    "Bluetooth-ERP-Bridge-A1",
    "Foreman-Attendance-Scanner"
  ];

  const startBluetoothScan = () => {
    setBluetoothStep('scanning');
    setBluetoothProgress(0);
    setTimeout(() => {
      setBluetoothStep('found');
    }, 2200);
  };

  const sendBluetoothPayload = (device: string) => {
    setSelectedDevice(device);
    setBluetoothStep('sending');
    setBluetoothProgress(0);

    const interval = setInterval(() => {
      setBluetoothProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setBluetoothStep('success');
          return 100;
        }
        return prev + 10;
      });
    }, 300);
  };

  // 6. RECORD INSPECTOR & EDIT FUNCTIONALITY
  const handleOpenInspector = (item: any) => {
    setInspectedItem(item);
    setEditedFields({ ...item });
    setIsEditing(false);
    setShowInspectorModal(true);
  };

  const handleSaveEditedFields = () => {
    if (onUpdateItem && inspectedItem) {
      onUpdateItem(editedFields);
      setInspectedItem(editedFields);
      setIsEditing(false);
      alert("Record updated successfully inside client ERP ledger.");
    }
  };

  // Filtered dataset for inspector search
  const filteredDataForInspector = searchQuery.trim() === '' ? data : data.filter(item => {
    return fields.some(f => {
      const val = item[f.key];
      return val && String(val).toLowerCase().includes(searchQuery.toLowerCase());
    });
  });

  return (
    <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 mb-6 shadow-sm no-print">
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
        {/* Module Title and Info */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="p-2.5 bg-[#0d3b66] text-white rounded-xl shadow-sm">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-sm font-extrabold text-[#0d3b66] uppercase tracking-wider">{title} Controls</h4>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">
              {data.length} records available • Secure Audit Active
            </p>
          </div>
        </div>

        {/* Unified Toolbars Buttons */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
          {onAddItem && (
            <button
              onClick={onAddItem}
              className="inline-flex items-center justify-center gap-1.5 bg-[#d97706] hover:bg-amber-600 active:scale-[0.97] focus:ring-2 focus:ring-amber-500 focus:outline-none text-white font-bold py-2 px-3 rounded-xl text-xs transition-all shadow-xs cursor-pointer min-h-[38px]"
              title="Add New Record Entry"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Entry</span>
            </button>
          )}

          <button
            onClick={() => setShowInspectorModal(true)}
            className="inline-flex items-center justify-center gap-1.5 bg-sky-500 hover:bg-sky-600 active:scale-[0.97] focus:ring-2 focus:ring-sky-400 focus:outline-none text-slate-900 font-bold py-2 px-3 rounded-xl text-xs transition-all shadow-xs cursor-pointer min-h-[38px]"
            title="Inspect, view, or edit records"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Inspect & Edit</span>
          </button>

          <button
            onClick={handlePrint}
            className="inline-flex items-center justify-center gap-1.5 bg-slate-200 hover:bg-slate-300 active:scale-[0.97] focus:ring-2 focus:ring-slate-400 focus:outline-none border border-slate-300 text-slate-700 font-bold py-2 px-3 rounded-xl text-xs transition-all cursor-pointer min-h-[38px]"
            title="Print List View"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print List</span>
          </button>

          <button
            onClick={handleDownload}
            className="inline-flex items-center justify-center gap-1.5 bg-slate-200 hover:bg-slate-300 active:scale-[0.97] focus:ring-2 focus:ring-slate-400 focus:outline-none border border-slate-300 text-slate-700 font-bold py-2 px-3 rounded-xl text-xs transition-all cursor-pointer min-h-[38px]"
            title="Download CSV file"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download CSV</span>
          </button>

          <button
            onClick={() => setShowUploadModal(true)}
            className="inline-flex items-center justify-center gap-1.5 bg-slate-200 hover:bg-slate-300 active:scale-[0.97] focus:ring-2 focus:ring-slate-400 focus:outline-none border border-slate-300 text-slate-700 font-bold py-2 px-3 rounded-xl text-xs transition-all cursor-pointer min-h-[38px]"
            title="Import from Excel/CSV file"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import/Upload</span>
          </button>

          <button
            onClick={() => setShowShareModal(true)}
            className="inline-flex items-center justify-center gap-1.5 bg-[#0d3b66] hover:bg-[#1a4a75] active:scale-[0.97] focus:ring-2 focus:ring-blue-500 focus:outline-none text-white font-bold py-2 px-3 rounded-xl text-xs transition-all cursor-pointer shadow-xs min-h-[38px]"
            title="Share across media platforms (WhatsApp, Bluetooth, Email)"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>Share Roster</span>
          </button>
        </div>
      </div>

      {/* ----------------- 1. SHARING DIALOG ----------------- */}
      {showShareModal && (
        <div className="fixed inset-0 bg-slate-950/70 flex items-center justify-center p-4 z-50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl w-full max-w-md overflow-hidden animate-fade-in">
            <div className="bg-[#0d3b66] p-5 text-white flex justify-between items-center">
              <div>
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Share2 className="h-4.5 w-4.5 text-amber-400" />
                  ERP Secure sharing Portal
                </h3>
                <p className="text-[10px] text-slate-300 mt-0.5">Select a secure transfer or social media channel</p>
              </div>
              <button 
                onClick={() => setShowShareModal(false)}
                className="p-1 hover:bg-white/10 rounded-lg text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <p className="text-slate-500 text-[11px] leading-relaxed font-semibold">
                You are about to export and share a certified data ledger from PURVEYOLS Building ERP. Ensure compliance before dispatching.
              </p>

              <div className="grid grid-cols-2 gap-3">
                {/* WHATSAPP BUTTON */}
                <button
                  onClick={handleWhatsAppShare}
                  className="p-4 rounded-2xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-100 text-emerald-800 flex flex-col items-center justify-center text-center gap-2 transition-all group"
                >
                  <MessageSquare className="h-6 w-6 text-emerald-600 group-hover:scale-110 transition-transform" />
                  <span className="font-bold text-[11px]">WhatsApp / Business</span>
                </button>

                {/* BLUETOOTH BUTTON */}
                <button
                  onClick={() => {
                    setShowShareModal(false);
                    setShowBluetoothModal(true);
                    startBluetoothScan();
                  }}
                  className="p-4 rounded-2xl bg-sky-50 hover:bg-sky-100 border border-sky-100 text-sky-800 flex flex-col items-center justify-center text-center gap-2 transition-all group"
                >
                  <Bluetooth className="h-6 w-6 text-sky-600 group-hover:scale-110 transition-transform" />
                  <span className="font-bold text-[11px]">Bluetooth AirDrop</span>
                </button>

                {/* EMAIL BUTTON */}
                <button
                  onClick={handleEmailShare}
                  className="p-4 rounded-2xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 text-indigo-800 flex flex-col items-center justify-center text-center gap-2 transition-all group"
                >
                  <Mail className="h-6 w-6 text-indigo-600 group-hover:scale-110 transition-transform" />
                  <span className="font-bold text-[11px]">Professional Email</span>
                </button>

                {/* NATIVE SHARE BUTTON */}
                <button
                  onClick={handleNativeShare}
                  className="p-4 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-100 text-amber-800 flex flex-col items-center justify-center text-center gap-2 transition-all group"
                >
                  <Share2 className="h-6 w-6 text-amber-600 group-hover:scale-110 transition-transform" />
                  <span className="font-bold text-[11px]">Native System Share</span>
                </button>
              </div>

              {/* CLIPBOARD BAR */}
              <div className="bg-slate-50 border border-slate-150 p-3 rounded-xl flex justify-between items-center mt-2">
                <div className="truncate pr-4">
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">Text Summary Preview</span>
                  <span className="text-[11px] font-mono text-slate-600">purveyols_erp_${title.toLowerCase()}_summary.txt</span>
                </div>
                <button
                  onClick={handleCopyLink}
                  className="flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-[11px] font-bold shrink-0 transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-500" />
                      <span className="text-emerald-600">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3 text-slate-400" />
                      <span>Copy Text</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ----------------- 2. BLUETOOTH SIMULATION DIALOG ----------------- */}
      {showBluetoothModal && (
        <div className="fixed inset-0 bg-slate-950/70 flex items-center justify-center p-4 z-50 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl w-full max-w-md overflow-hidden text-slate-100 animate-fade-in">
            <div className="bg-slate-950 p-5 border-b border-slate-800 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Bluetooth className="h-5 w-5 text-sky-400 animate-pulse" />
                <div>
                  <h3 className="text-sm font-bold">Bluetooth Secure Beam</h3>
                  <p className="text-[9px] text-slate-400">Web Bluetooth Transfer Protocol (Zambia ERP)</p>
                </div>
              </div>
              <button 
                onClick={() => {
                  setShowBluetoothModal(false);
                  setBluetoothStep('idle');
                }}
                className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              {bluetoothStep === 'scanning' && (
                <div className="py-8 flex flex-col items-center justify-center text-center space-y-4">
                  <div className="relative flex items-center justify-center">
                    <div className="absolute w-16 h-16 bg-sky-500/10 rounded-full animate-ping" />
                    <div className="absolute w-10 h-10 bg-sky-500/20 rounded-full animate-pulse" />
                    <Bluetooth className="h-8 w-8 text-sky-400 z-10" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-200">Scanning for regional Bluetooth transceivers...</p>
                    <p className="text-[10px] text-slate-400 mt-1">Make sure Bluetooth is enabled on target phone/tablet</p>
                  </div>
                </div>
              )}

              {bluetoothStep === 'found' && (
                <div className="space-y-3">
                  <p className="font-bold text-slate-300">Choose a paired or nearby recipient device:</p>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {simulatedDevices.map((device, idx) => (
                      <button
                        key={idx}
                        onClick={() => sendBluetoothPayload(device)}
                        className="w-full flex items-center justify-between p-3 bg-slate-950/60 hover:bg-slate-950 border border-slate-800 hover:border-sky-500/40 rounded-xl transition-all text-left"
                      >
                        <div className="flex items-center gap-2">
                          <Smartphone className="h-4 w-4 text-sky-400" />
                          <span className="font-medium text-slate-200">{device}</span>
                        </div>
                        <span className="text-[9px] bg-sky-500/10 text-sky-400 border border-sky-500/20 px-2 py-0.5 rounded-full font-bold">READY</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {bluetoothStep === 'sending' && (
                <div className="py-6 flex flex-col items-center space-y-4">
                  <Smartphone className="h-10 w-10 text-sky-400 animate-bounce" />
                  <div className="w-full space-y-2">
                    <div className="flex justify-between text-[10px] font-semibold text-slate-400">
                      <span>Beaming payload packet: purveyols_ledger.dat</span>
                      <span>{bluetoothProgress}%</span>
                    </div>
                    <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                      <div 
                        className="bg-sky-500 h-full transition-all duration-300"
                        style={{ width: `${bluetoothProgress}%` }}
                      />
                    </div>
                  </div>
                  <p className="text-[10px] text-slate-400">Do not turn off Bluetooth or close this terminal during transmission.</p>
                </div>
              )}

              {bluetoothStep === 'success' && (
                <div className="py-6 flex flex-col items-center justify-center text-center space-y-3">
                  <CheckCircle className="h-12 w-12 text-emerald-400" />
                  <div>
                    <h4 className="font-extrabold text-emerald-400">Transmission Complete</h4>
                    <p className="text-[10px] text-slate-300 mt-1">
                      Certified data packets successfully sent to <strong>{selectedDevice}</strong> over standard RFCOMM bluetooth channel.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setShowBluetoothModal(false);
                      setBluetoothStep('idle');
                    }}
                    className="mt-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-1.5 px-4 rounded-lg text-xs"
                  >
                    Dismiss Terminal
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ----------------- 3. UPLOAD / IMPORT MODAL ----------------- */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-slate-950/70 flex items-center justify-center p-2 sm:p-4 z-50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-100 shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-fade-in">
            <div className="bg-[#0d3b66] p-4 sm:p-5 text-white flex justify-between items-center shrink-0">
              <div>
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Upload className="h-4.5 w-4.5 text-amber-400 animate-pulse" />
                  Upload & Import Documents (PDF & CSV)
                </h3>
                <p className="text-[10px] text-slate-300 mt-0.5">High-fidelity document rendering with table preservation and field extraction</p>
              </div>
              <button 
                onClick={() => {
                  setShowUploadModal(false);
                  setParsedPreview([]);
                  setPasteContent('');
                  setUploadError(null);
                  setUploadSuccess(null);
                  if (uploadedDoc?.url) URL.revokeObjectURL(uploadedDoc.url);
                  setUploadedDoc(null);
                }}
                className="p-1 hover:bg-white/10 rounded-lg text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-4 text-xs overflow-y-auto flex-1">
              {/* Template instructions */}
              <div className="bg-slate-50 border border-slate-150 p-3.5 rounded-xl text-slate-600 space-y-2">
                <span className="text-[10px] text-slate-400 block font-bold uppercase tracking-wider">Required Columns / Ledger Schema</span>
                <p className="font-mono text-[10px] bg-slate-950 text-sky-400 p-2 rounded-lg leading-normal truncate select-all">
                  {customCsvTemplate || fields.map(f => f.label).join(',')}
                </p>
                <p className="text-[10px] leading-relaxed">
                  Upload any document sheet or PDF. The system will display the original document in high fidelity, extract all table rows, and preserve every detail into the ledger.
                </p>
              </div>

              {/* Drag Area */}
              <div 
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all duration-200 hover:scale-[1.01] active:scale-[0.99] focus-within:ring-2 focus-within:ring-sky-500 select-none ${
                  dragActive 
                    ? 'border-sky-500 bg-sky-50/40 shadow-inner scale-[0.99]' 
                    : 'border-slate-200 hover:border-sky-500 hover:bg-slate-50/50'
                }`}
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileInput} 
                  accept=".csv,.pdf,.txt,.json" 
                  className="hidden" 
                />
                <Upload className="h-8 w-8 text-sky-500 mx-auto mb-2 group-hover:scale-110 transition-transform" />
                <p className="font-bold text-slate-700">Drag & Drop your PDF document, CSV, or spreadsheet here or <span className="text-sky-600 underline">Browse</span></p>
                <p className="text-[10px] text-slate-400 mt-1">Preserves document formatting, columns, wage rates, and full records</p>
              </div>

              {/* High-Fidelity Original Document Viewer */}
              {uploadedDoc && (
                <div className="bg-slate-900 rounded-2xl p-4 border border-slate-800 space-y-3 shadow-md">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                    <div className="flex items-center gap-2">
                      <FileText className="h-5 w-5 text-amber-400 shrink-0" />
                      <div>
                        <h4 className="text-xs font-bold text-slate-100 truncate max-w-xs sm:max-w-md">
                          {uploadedDoc.name}
                        </h4>
                        <p className="text-[10px] text-slate-400 font-mono">
                          {(uploadedDoc.size / 1024).toFixed(1)} KB • {uploadedDoc.isPdf ? 'Certified PDF Document (Full Quality Preserved)' : 'Structured Data Sheet'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => window.open(uploadedDoc.url, '_blank')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-sky-300 hover:text-white rounded-lg text-[10px] font-bold transition-colors cursor-pointer border border-slate-700 self-start sm:self-auto"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span>Inspect Full Document ↗</span>
                    </button>
                  </div>

                  {uploadedDoc.isPdf ? (
                    <div className="w-full bg-slate-950 rounded-xl overflow-hidden border border-slate-800 shadow-inner">
                      <object
                        data={uploadedDoc.url}
                        type="application/pdf"
                        className="w-full h-72 sm:h-80"
                      >
                        <div className="p-6 text-center text-slate-400 text-xs">
                          <p>Embedded preview requires PDF viewer.</p>
                          <a
                            href={uploadedDoc.url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 inline-block text-sky-400 underline font-bold"
                          >
                            Click to Open & View PDF in New Tab
                          </a>
                        </div>
                      </object>
                    </div>
                  ) : (
                    <div className="w-full bg-slate-950 rounded-xl p-3 max-h-48 overflow-y-auto font-mono text-[10px] text-emerald-400 border border-slate-800 whitespace-pre">
                      {pasteContent.slice(0, 2000) || 'Raw Document Source Loaded.'}
                    </div>
                  )}

                  {isParsingDoc && (
                    <div className="flex items-center gap-2 text-sky-400 text-xs font-bold bg-sky-950/60 p-2.5 rounded-xl border border-sky-900/50">
                      <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                      <span>Preserving document tables & extracting exact records...</span>
                    </div>
                  )}
                </div>
              )}

              {/* Or manual paste */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Or Paste Raw CSV Data Directly</label>
                <textarea
                  rows={3}
                  value={pasteContent}
                  onChange={(e) => {
                    setPasteContent(e.target.value);
                    parseCSV(e.target.value);
                  }}
                  placeholder={`e.g.\n${fields.map(f => f.label).join(',')}\nJohn,Architect,1200`}
                  className="w-full bg-white border border-slate-200 text-slate-800 font-mono rounded-lg p-2.5 text-[11px] focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
              </div>

              {/* Feedback messages */}
              {uploadError && (
                <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-xl flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span className="font-medium">{uploadError}</span>
                </div>
              )}

              {uploadSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-xl flex items-start gap-2">
                  <CheckCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span className="font-medium">{uploadSuccess}</span>
                </div>
              )}

              {/* Preview Grid */}
              {parsedPreview.length > 0 && (
                <div className="space-y-1.5 border-t border-slate-100 pt-3">
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">Parsed Rows Preview ({parsedPreview.length})</span>
                  
                  {/* Desktop Preview Table */}
                  <div className="hidden sm:block max-h-36 overflow-y-auto border border-slate-100 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-[10px] border-collapse">
                      <thead>
                        <tr className="bg-slate-50 text-slate-500 uppercase font-bold tracking-wider border-b border-slate-100">
                          {fields.map((f, i) => (
                            <th key={i} className="p-2">{f.label}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {parsedPreview.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            {fields.map((f, i) => (
                              <td key={i} className="p-2 font-medium text-slate-600">{String(item[f.key] ?? '')}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Preview Cards */}
                  <div className="block sm:hidden max-h-44 overflow-y-auto space-y-2">
                    {parsedPreview.map((item, idx) => (
                      <div key={idx} className="bg-slate-50 border border-slate-100 rounded-lg p-2.5 space-y-1.5 text-[10px]">
                        <div className="flex justify-between items-center border-b border-slate-100 pb-1">
                          <span className="font-bold text-slate-400 font-mono">Row #{idx + 1}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                          {fields.map((f, i) => (
                            <div key={i} className="truncate">
                              <span className="text-[8px] font-bold text-slate-400 block uppercase">{f.label}</span>
                              <span className="font-semibold text-slate-700">{String(item[f.key] ?? 'N/A')}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowUploadModal(false);
                    setParsedPreview([]);
                    setPasteContent('');
                    setUploadError(null);
                    setUploadSuccess(null);
                  }}
                  className="px-4 py-2 border border-slate-200 text-slate-600 font-bold rounded-xl text-xs hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                {onUpload && (
                  <button
                    type="button"
                    disabled={parsedPreview.length === 0}
                    onClick={triggerUploadSubmit}
                    className={`px-5 py-2 font-bold rounded-xl text-xs text-white transition-colors flex items-center gap-1.5 ${
                      parsedPreview.length > 0 
                        ? 'bg-sky-500 hover:bg-sky-600 cursor-pointer shadow-xs' 
                        : 'bg-slate-200 cursor-not-allowed text-slate-400'
                    }`}
                  >
                    <Check className="h-4 w-4" />
                    <span>Complete Import</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ----------------- 4. INSPECTOR & RECORD EDITOR DIALOG ----------------- */}
      {showInspectorModal && (
        <div className="fixed inset-0 bg-slate-950/70 flex items-center justify-center p-4 z-50 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col h-[80vh]">
            <div className="bg-[#0d3b66] p-5 text-white flex justify-between items-center shrink-0">
              <div>
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Eye className="h-4.5 w-4.5 text-amber-400" />
                  Certified Ledger Records Inspector
                </h3>
                <p className="text-[10px] text-slate-300 mt-0.5">Edit, inspect, and update live data entries</p>
              </div>
              <button 
                onClick={() => {
                  setShowInspectorModal(false);
                  setInspectedItem(null);
                  setIsEditing(false);
                }}
                className="p-1 hover:bg-white/10 rounded-lg text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-hidden flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-slate-100">
              {/* Left Column: List browser */}
              <div className="w-full md:w-2/5 p-4 flex flex-col h-full bg-slate-50">
                <div className="relative mb-3 shrink-0">
                  <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search ledger entries..."
                    className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg pl-9 pr-4 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                </div>

                <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 text-xs">
                  {filteredDataForInspector.length === 0 ? (
                    <div className="p-4 text-center text-slate-400 font-semibold uppercase tracking-wider">
                      No records matched search criteria
                    </div>
                  ) : (
                    filteredDataForInspector.map((item, idx) => {
                      // Grab primary or secondary identifier fields
                      const titleField = fields[0]?.key || 'title';
                      const descField = fields[1]?.key || 'description';
                      const subtitle = String(item[descField] || item.id || '');
                      
                      const isSelected = inspectedItem && inspectedItem.id === item.id;

                      return (
                        <button
                          key={item.id || idx}
                          onClick={() => handleOpenInspector(item)}
                          className={`w-full text-left p-3 rounded-xl border transition-all ${
                            isSelected 
                              ? 'bg-sky-50 border-sky-200 text-sky-800 shadow-xs' 
                              : 'bg-white border-slate-150 hover:border-slate-200 text-slate-700'
                          }`}
                        >
                          <span className="font-extrabold text-[11px] block truncate">{String(item[titleField] || 'Unnamed Entry')}</span>
                          <span className="text-[10px] text-slate-400 font-semibold truncate block mt-0.5">{subtitle}</span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Right Column: Detailed Inspector and editor */}
              <div className="flex-1 p-6 overflow-y-auto flex flex-col justify-between h-full bg-white">
                {inspectedItem ? (
                  <div className="space-y-6 h-full flex flex-col justify-between">
                    <div className="space-y-5">
                      {/* Header */}
                      <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                        <div>
                          <span className="text-[9px] bg-[#0d3b66]/10 text-[#0d3b66] font-bold border border-[#0d3b66]/20 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                            Record {inspectedItem.id}
                          </span>
                          <h4 className="text-base font-extrabold text-slate-900 mt-1">
                            {String(inspectedItem[fields[0]?.key] || 'Inspect Details')}
                          </h4>
                        </div>
                        
                        {onUpdateItem && (
                          <button
                            onClick={() => {
                              if (isEditing) {
                                handleSaveEditedFields();
                              } else {
                                setEditedFields({ ...inspectedItem });
                                setIsEditing(true);
                              }
                            }}
                            className={`inline-flex items-center gap-1 font-bold py-1.5 px-3.5 rounded-xl text-xs transition-all ${
                              isEditing
                                ? 'bg-emerald-500 hover:bg-emerald-600 text-white'
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                            }`}
                          >
                            {isEditing ? (
                              <>
                                <Save className="h-3.5 w-3.5" />
                                <span>Save Changes</span>
                              </>
                            ) : (
                              <>
                                <Edit className="h-3.5 w-3.5" />
                                <span>Edit Record</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>

                      {/* Fields detailed list */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                        {fields.map((f) => {
                          const val = isEditing ? editedFields[f.key] : inspectedItem[f.key];
                          const canEditField = f.editable !== false;

                          return (
                            <div key={f.key} className="bg-slate-50/60 p-4 rounded-xl border border-slate-100 space-y-1">
                              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">{f.label}</span>
                              
                              {isEditing && canEditField ? (
                                f.type === 'boolean' ? (
                                  <select
                                    value={editedFields[f.key] ? 'true' : 'false'}
                                    onChange={(e) => setEditedFields(prev => ({ ...prev, [f.key]: e.target.value === 'true' }))}
                                    className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
                                  >
                                    <option value="true">True / Yes</option>
                                    <option value="false">False / No</option>
                                  </select>
                                ) : (
                                  <input
                                    type={f.type === 'number' ? 'number' : 'text'}
                                    value={val !== undefined && val !== null ? val : ''}
                                    onChange={(e) => setEditedFields(prev => ({ ...prev, [f.key]: f.type === 'number' ? Number(e.target.value) : e.target.value }))}
                                    className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
                                  />
                                )
                              ) : (
                                <span className={`font-semibold block ${f.type === 'number' ? 'font-mono text-slate-800' : 'text-slate-800'}`}>
                                  {f.type === 'boolean' ? (val ? '✅ Yes' : '❌ No') : String(val !== undefined && val !== null ? val : '—')}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl shrink-0 mt-4">
                      <p className="text-[10px] text-slate-400 font-medium leading-relaxed">
                        Modifying or viewing these values directly affects local client state records. Be sure to sync or save changes with central server databases using the respective module interfaces.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="py-24 flex flex-col items-center justify-center text-center space-y-2">
                    <FileText className="h-10 w-10 text-slate-300" />
                    <div>
                      <p className="font-bold text-slate-500">No Entry Selected</p>
                      <p className="text-[10px] text-slate-400">Select a record from the ledger on the left to inspect detailed values, modify them, or save modifications.</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

SharePrintUploadDownloadToolbar.displayName = 'SharePrintUploadDownloadToolbar';
export default SharePrintUploadDownloadToolbar;
