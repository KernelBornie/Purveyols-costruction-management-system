import React, { useState, useEffect, useMemo } from 'react';
import { jsPDF } from 'jspdf';
import { 
  Users, 
  CheckSquare, 
  Calendar, 
  Briefcase, 
  Hammer, 
  Wrench, 
  BookOpen, 
  ShieldAlert, 
  FileSpreadsheet, 
  FileText, 
  MessageSquare, 
  Send, 
  Clock, 
  Plus, 
  AlertCircle, 
  CheckCircle2, 
  DollarSign, 
  UserPlus, 
  ExternalLink,
  MapPin,
  ClipboardList,
  QrCode,
  Sun,
  CloudRain,
  Wind,
  Cloud,
  CloudLightning,
  BarChart2,
  TrendingUp,
  PieChart,
  Info,
  X,
  Mic,
  Sparkles,
  RefreshCw,
  Search,
  Video,
  Truck,
  Printer,
  Trash2,
  Edit3,
  UploadCloud,
  Download,
  Loader2
} from 'lucide-react';
import { 
  SystemState, 
  User, 
  Worker, 
  AttendanceRecord, 
  VisitorLog, 
  Subcontract, 
  SparePart, 
  SiteDiaryEntry, 
  SafetyReport, 
  MaterialRequest, 
  DrawingSheet, 
  AdvertisedProject, 
  ProjectBid, 
  SystemMessage,
  DeliveryNote,
  DeliveryNoteItem,
  UploadedFile
} from '../types';
import {
  ResponsiveContainer,
  ComposedChart,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  AreaChart,
  Area
} from 'recharts';
import SignaturePad from './SignaturePad';
import DrawingCanvas from './DrawingCanvas';
import VideoCall from './VideoCall';
import CompanyHeader from './CompanyHeader';
import BackButton from './BackButton';
import SharePrintUploadDownloadToolbar from './SharePrintUploadDownloadToolbar';
import DocumentViewer from './DocumentViewer';
import { uploadFile, downloadFile } from '../utils/fileHandler';

interface OperationsModuleProps {
  state: SystemState;
  currentUser: User;
  onRefreshState: () => Promise<void>;
  activeSubTab?: SubTabType;
  onSubTabChange?: (tab: SubTabType) => void;
  preselectedDrawing?: any;
  onClearPreselectedDrawing?: () => void;
}

type SubTabType = 
  | 'workers' 
  | 'drivers'
  | 'site_logs' 
  | 'subcontracts_spares' 
  | 'procurement' 
  | 'delivery'
  | 'drawings' 
  | 'bids' 
  | 'messaging'
  | 'analytics';

type ForecastDay = {
  label: string;
  condition: string;
  high: number;
  low: number;
  wind: number;
  directive: string;
};

const CONDITIONS = [
  { name: 'Clear & Sunny',   highOffset:  2, lowOffset:  0, wind: 11,
    directive: 'Excellent. Recommended for concrete casting, earth excavation & high scaffold work.' },
  { name: 'Clear Skies',     highOffset:  3, lowOffset:  1, wind:  8,
    directive: 'Excellent. Ideal for deep excavation, masonry curing & heavy equipment operation.' },
  { name: 'Partly Cloudy',   highOffset:  0, lowOffset: -1, wind: 15,
    directive: 'Good. Secure light scaffolding, dry dusty conditions are possible.' },
  { name: 'Showers Likely',  highOffset: -4, lowOffset: -2, wind: 18,
    directive: 'Caution. Cover loose cement bag storage; hold structural exterior paint work.' },
  { name: 'T-Storms Risk',   highOffset: -1, lowOffset: -3, wind: 22,
    directive: 'Advisory. Shut down high cranage; keep arc welding and electrical inside.' },
];

const BASE_TEMP_HIGH = 26;
const BASE_TEMP_LOW  = 14;

function buildFiveDayForecast(): ForecastDay[] {
  const today = new Date();
  return Array.from({ length: 5 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const c = CONDITIONS[i % CONDITIONS.length];
    const label = i === 0
      ? 'Today'
      : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    return {
      label,
      condition: c.name,
      high: BASE_TEMP_HIGH + c.highOffset,
      low:  BASE_TEMP_LOW  + c.lowOffset,
      wind: c.wind,
      directive: c.directive,
    };
  });
}

export default function OperationsModule({ 
  state, 
  currentUser, 
  onRefreshState,
  activeSubTab: propActiveSubTab,
  onSubTabChange,
  preselectedDrawing,
  onClearPreselectedDrawing
}: OperationsModuleProps) {
  const [localActiveSubTab, setLocalActiveSubTab] = useState<SubTabType>('workers');

  const [forecast, setForecast] = useState<ForecastDay[]>(() => buildFiveDayForecast());

  // Re-roll labels once per minute so the card rolls over correctly if the
  // tab is left open past midnight.
  useEffect(() => {
    const t = setInterval(() => setForecast(buildFiveDayForecast()), 60_000);
    return () => clearInterval(t);
  }, []);

  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  // AI Bulk Importer States
  const [importLoading, setImportLoading] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);

  // --- Analytics Data Processing ---
  const getProjectName = (id: string) => {
    const proj = (state.projects || []).find(p => p.id === id);
    return proj ? proj.title : id;
  };

  // 1. Labor & Attendance Analytics
  const workerTradeCounts = (state.workers || []).reduce((acc: {[key: string]: number}, worker) => {
    const trade = worker.trade || 'General Labor';
    acc[trade] = (acc[trade] || 0) + 1;
    return acc;
  }, {});

  const workerTradeData = Object.keys(workerTradeCounts).map(trade => ({
    name: trade,
    value: workerTradeCounts[trade]
  }));

  const attendanceRecords = state.attendance || [];
  const attendanceByDate = attendanceRecords.reduce((acc: {[key: string]: {present: number, late: number, absent: number}}, rec) => {
    const date = rec.date;
    if (!acc[date]) {
      acc[date] = { present: 0, late: 0, absent: 0 };
    }
    if (rec.status === 'present') acc[date].present++;
    if (rec.status === 'late') acc[date].late++;
    if (rec.status === 'absent') acc[date].absent++;
    return acc;
  }, {});

  const sortedAttendanceDates = Object.keys(attendanceByDate).sort();
  const attendanceTrendData = sortedAttendanceDates.map(date => ({
    date,
    Present: attendanceByDate[date].present,
    Late: attendanceByDate[date].late,
    Absent: attendanceByDate[date].absent,
    Total: attendanceByDate[date].present + attendanceByDate[date].late + attendanceByDate[date].absent
  })).slice(-7);

  // 2. Site Diary & Activity
  const diariesByProject = (state.siteDiary || []).reduce((acc: {[key: string]: number}, entry) => {
    const projName = getProjectName(entry.projectId);
    acc[projName] = (acc[projName] || 0) + 1;
    return acc;
  }, {});

  const diariesProjectData = Object.keys(diariesByProject).map(name => ({
    name,
    count: diariesByProject[name]
  }));

  const weatherCounts = (state.siteDiary || []).reduce((acc: {[key: string]: number}, entry) => {
    const weather = entry.weather || 'Unknown';
    acc[weather] = (acc[weather] || 0) + 1;
    return acc;
  }, {});

  const weatherData = Object.keys(weatherCounts).map(weather => ({
    name: weather,
    value: weatherCounts[weather]
  }));

  // 3. Requisitions & Spending
  const materialSpendByStatus = (state.materialRequests || []).reduce((acc: {[key: string]: { count: number, cost: number }}, req) => {
    const status = req.status || 'pending';
    if (!acc[status]) {
      acc[status] = { count: 0, cost: 0 };
    }
    acc[status].count++;
    acc[status].cost += req.estimatedCost || 0;
    return acc;
  }, {});

  const materialStatusData = Object.keys(materialSpendByStatus).map(status => ({
    status: status.charAt(0).toUpperCase() + status.slice(1),
    Count: materialSpendByStatus[status].count,
    Cost: materialSpendByStatus[status].cost
  }));

  const materialSpendByPriority = (state.materialRequests || []).reduce((acc: {[key: string]: { count: number, cost: number }}, req) => {
    const priority = req.priority || 'medium';
    if (!acc[priority]) {
      acc[priority] = { count: 0, cost: 0 };
    }
    acc[priority].count++;
    acc[priority].cost += req.estimatedCost || 0;
    return acc;
  }, {});

  const materialPriorityData = Object.keys(materialSpendByPriority).map(priority => ({
    priority: priority.charAt(0).toUpperCase() + priority.slice(1),
    Count: materialSpendByPriority[priority].count,
    Cost: materialSpendByPriority[priority].cost
  }));

  // 4. Subcontracts & Spares
  const subcontractsData = (state.subcontracts || []).map(sub => ({
    name: sub.subcontractorName || sub.contactPerson || 'Subcontractor',
    'Contract Value': sub.contractValue || 0,
    'Amount Paid': sub.paidAmount || 0,
    Remaining: Math.max(0, (sub.contractValue || 0) - (sub.paidAmount || 0))
  }));

  const sparePartsData = (state.spareParts || []).map(part => ({
    name: part.partName,
    'In Stock': part.quantityInStock || 0,
    'Min Required': part.minimumRequired || 0
  }));

  const CHART_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#64748b'];

  useEffect(() => {
    if (preselectedDrawing) {
      setEditingDrawing(preselectedDrawing);
      if (onClearPreselectedDrawing) {
        onClearPreselectedDrawing();
      }
    }
  }, [preselectedDrawing]);

  useEffect(() => {
    if (!state.workers || !state.notifications) return;
    
    const triggerExpiryAlerts = async () => {
      const now = new Date();
      let shouldRefresh = false;
      
      for (const worker of state.workers) {
        // 1. Check PSV License
        if (worker.psvLicenseExpiry) {
          const expiry = new Date(worker.psvLicenseExpiry);
          const diffDays = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
          if (diffDays <= 30) {
            const textMatch = `${worker.name}'s PSV license`;
            const alreadyExists = state.notifications.some((n: any) => 
              n.title?.includes(textMatch) || n.message?.includes(textMatch) || n.message?.includes(worker.name) && n.message?.includes("PSV")
            );
            if (!alreadyExists) {
              await fetch('/api/notifications', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  title: `PSV Expiry Alert: ${worker.name}`,
                  message: `${worker.name}'s PSV license is expiring in ${diffDays} days (${worker.psvLicenseExpiry}). Immediate renewal recommended.`,
                  type: 'warning'
                })
              });
              shouldRefresh = true;
            }
          }
        }
        
        // 2. Check Medical Certificate
        if (worker.medicalExpiry) {
          const expiry = new Date(worker.medicalExpiry);
          const diffDays = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
          if (diffDays <= 30) {
            const textMatch = `${worker.name}'s Medical Certificate`;
            const alreadyExists = state.notifications.some((n: any) => 
              n.title?.includes(textMatch) || n.message?.includes(textMatch) || n.message?.includes(worker.name) && n.message?.includes("Medical")
            );
            if (!alreadyExists) {
              await fetch('/api/notifications', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  title: `Medical Certificate Expiry Alert: ${worker.name}`,
                  message: `${worker.name}'s Medical Certificate is expiring in ${diffDays} days (${worker.medicalExpiry}). Immediate renewal recommended.`,
                  type: 'warning'
                })
              });
              shouldRefresh = true;
            }
          }
        }
      }
      
      if (shouldRefresh) {
        onRefreshState();
      }
    };
    
    triggerExpiryAlerts();
  }, [state.workers, state.notifications]);

  // Advanced digital workstream states
  const [editingDrawing, setEditingDrawing] = useState<any | null>(null);
  const [signingItem, setSigningItem] = useState<{ id: string; type: 'safety' | 'material' | 'diary'; title: string } | null>(null);
  const [activeMeeting, setActiveMeeting] = useState<boolean>(false);
  const [showVideoSelector, setShowVideoSelector] = useState<boolean>(false);
  const [selectedVideoStaff, setSelectedVideoStaff] = useState<Record<string, boolean>>({});

  // Delivery Notes states
  const [showDeliveryForm, setShowDeliveryForm] = useState<boolean>(false);
  const [editingDeliveryNote, setEditingDeliveryNote] = useState<DeliveryNote | null>(null);
  const [delNoteNumber, setDelNoteNumber] = useState<string>('');
  const [delNoteCustomer, setDelNoteCustomer] = useState<string>('');
  const [delNoteDate, setDelNoteDate] = useState<string>('');
  const [delNoteDeliveredBy, setDelNoteDeliveredBy] = useState<string>('');
  const [delNoteReceivedBy, setDelNoteReceivedBy] = useState<string>('');
  const [delNoteItems, setDelNoteItems] = useState<DeliveryNoteItem[]>([]);
  const [delNoteStatus, setDelNoteStatus] = useState<'draft' | 'dispatched' | 'delivered' | 'cancelled'>('delivered');
  const [delNoteProjectId, setDelNoteProjectId] = useState<string>('');
  const [selectedPreviewNote, setSelectedPreviewNote] = useState<DeliveryNote | null>(null);
  const [activePreviewDoc, setActivePreviewDoc] = useState<UploadedFile | null>(null);
  
  // Drawing & Document searching states
  const [drawingSearch, setDrawingSearch] = useState<string>('');
  const [documentSearch, setDocumentSearch] = useState<string>('');

  // Memoize all uploaded documents across the system
  const allUploadedDocuments = useMemo(() => {
    const files: { id: string; name: string; size: number; filePath: string; mimeType: string; extension: string; uploadDate: string; parentType: string; parentName: string; parentId: string; revisionNumber?: string; canvasData?: string }[] = [];
    
    // Tenders
    if (state.tenders) {
      state.tenders.forEach(t => {
        if (t.documents) {
          t.documents.forEach(d => {
            files.push({
              ...d,
              parentType: 'Tender',
              parentName: t.title,
              parentId: t.id,
              revisionNumber: 'R0'
            });
          });
        }
      });
    }

    // Projects
    if (state.projects) {
      state.projects.forEach(p => {
        if (p.documents) {
          p.documents.forEach(d => {
            files.push({
              ...d,
              parentType: 'Project',
              parentName: p.name,
              parentId: p.id,
              revisionNumber: 'R0'
            });
          });
        }
      });
    }

    // BOQs
    if (state.boqs) {
      state.boqs.forEach(b => {
        if (b.documents) {
          b.documents.forEach(d => {
            files.push({
              ...d,
              parentType: 'BOQ',
              parentName: b.title || 'Untitled BOQ',
              parentId: b.id,
              revisionNumber: 'R0'
            });
          });
        }
      });
    }

    // Delivery Notes
    if (state.deliveryNotes) {
      state.deliveryNotes.forEach(dn => {
        if (dn.documents) {
          dn.documents.forEach(d => {
            files.push({
              ...d,
              parentType: 'Delivery Note',
              parentName: `DN: ${dn.number}`,
              parentId: dn.id,
              revisionNumber: 'R0'
            });
          });
        }
      });
    }

    return files;
  }, [state.tenders, state.projects, state.boqs, state.deliveryNotes]);

  // Filtered Drawings based on user query
  const filteredDrawings = useMemo(() => {
    return (state.drawings || []).filter(drw => {
      if (!drawingSearch) return true;
      const term = drawingSearch.toLowerCase();
      const titleMatches = (drw.title || '').toLowerCase().includes(term);
      const revMatches = (drw.revisionNumber || '').toLowerCase().includes(term);
      const sheetMatches = (drw.sheetNumber || '').toLowerCase().includes(term);
      
      const proj = (state.projects || []).find(p => p.id === drw.projectId);
      const projMatches = proj ? (proj.name || '').toLowerCase().includes(term) || (proj.client || '').toLowerCase().includes(term) : false;
      
      return titleMatches || revMatches || sheetMatches || projMatches;
    });
  }, [state.drawings, state.projects, drawingSearch]);

  // Filtered Documents based on user query
  const filteredDocuments = useMemo(() => {
    return allUploadedDocuments.filter(doc => {
      if (!documentSearch) return true;
      const term = documentSearch.toLowerCase();
      const nameMatches = (doc.name || '').toLowerCase().includes(term);
      const revMatches = (doc.revisionNumber || '').toLowerCase().includes(term);
      const parentMatches = (doc.parentName || '').toLowerCase().includes(term) || (doc.parentType || '').toLowerCase().includes(term);
      
      let projectMatches = false;
      if (doc.parentType === 'Project') {
        const proj = (state.projects || []).find(p => p.id === doc.parentId);
        projectMatches = proj ? (proj.name || '').toLowerCase().includes(term) : false;
      } else if (doc.parentType === 'Tender') {
        const tender = (state.tenders || []).find(t => t.id === doc.parentId);
        projectMatches = tender ? (tender.title || '').toLowerCase().includes(term) : false;
      } else if (doc.parentType === 'BOQ') {
        const boq = (state.boqs || []).find(b => b.id === doc.parentId);
        projectMatches = boq ? (boq.title || '').toLowerCase().includes(term) : false;
      } else if (doc.parentType === 'Delivery Note') {
        const dn = (state.deliveryNotes || []).find(d => d.id === doc.parentId);
        projectMatches = dn ? (dn.customerName || '').toLowerCase().includes(term) : false;
      }

      return nameMatches || revMatches || parentMatches || projectMatches;
    });
  }, [allUploadedDocuments, state.projects, state.tenders, state.boqs, state.deliveryNotes, documentSearch]);

  const [newItemQty, setNewItemQty] = useState<string>('');
  const [newItemDesc, setNewItemDesc] = useState<string>('');
  const [newItemAction, setNewItemAction] = useState<string>('');

  // Voice Input States & Methods
  const [isListeningDiary, setIsListeningDiary] = useState(false);
  const [isListeningSafety, setIsListeningSafety] = useState(false);

  // Voice Reports Sync & Broadcast States
  const [diarySubTab, setDiarySubTab] = useState<'log' | 'voice'>('log');
  const [voiceReports, setVoiceReports] = useState<any[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [recordedAudioBase64, setRecordedAudioBase64] = useState<string | null>(null);
  const [recordedTranscript, setRecordedTranscript] = useState('');
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [timerInterval, setTimerInterval] = useState<any>(null);

  // Fetch Voice Reports from Backend
  const fetchVoiceReports = async () => {
    try {
      const res = await fetch('/api/voicereports');
      if (res.ok) {
        const data = await res.json();
        // Merge with local unsynced (pending) reports from localStorage
        const locals = JSON.parse(localStorage.getItem('purveyols_local_voice_reports') || '[]');
        // Filter out locals that have been synced
        const activeLocals = locals.filter((l: any) => !data.some((s: any) => s.id === l.id));
        setVoiceReports([...activeLocals, ...data]);
      }
    } catch (err) {
      console.error("Error fetching voice reports", err);
      // Fallback to localStorage if offline
      const locals = JSON.parse(localStorage.getItem('purveyols_local_voice_reports') || '[]');
      setVoiceReports(locals);
    }
  };

  useEffect(() => {
    fetchVoiceReports();
  }, []);

  const startRecordingVoice = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const audioUrl = URL.createObjectURL(blob);
        setRecordedAudioUrl(audioUrl);

        // Convert Blob to Base64 to store in localStorage and send to server
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = () => {
          const base64data = reader.result as string;
          setRecordedAudioBase64(base64data);
        };
      };

      // Trigger Web Speech Recognition API at the exact same time
      const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      let recognitionInstance: any = null;
      let partialTranscript = '';
      if (SpeechRec) {
        recognitionInstance = new SpeechRec();
        recognitionInstance.continuous = true;
        recognitionInstance.interimResults = false;
        recognitionInstance.lang = 'en-US';
        recognitionInstance.onresult = (event: any) => {
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              partialTranscript += event.results[i][0].transcript + ' ';
            }
          }
          setRecordedTranscript(partialTranscript.trim());
        };
        recognitionInstance.start();
        (recorder as any).speechRecognition = recognitionInstance;
      }

      setMediaRecorder(recorder);
      recorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      setRecordedTranscript('');
      setRecordedAudioUrl(null);
      setRecordedAudioBase64(null);

      const interval = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
      setTimerInterval(interval);

    } catch (err) {
      console.error("Error starting voice recorder", err);
      alert("Please ensure microphone permission is granted and try again.");
    }
  };

  const stopRecordingVoice = () => {
    if (mediaRecorder) {
      mediaRecorder.stop();
      if ((mediaRecorder as any).speechRecognition) {
        try {
          (mediaRecorder as any).speechRecognition.stop();
        } catch (e) {
          console.error("Speech recognition stop error", e);
        }
      }
      mediaRecorder.stream.getTracks().forEach(track => track.stop());
    }
    if (timerInterval) {
      clearInterval(timerInterval);
    }
    setIsRecording(false);
  };

  const handleSaveVoiceReport = async (broadcast: boolean) => {
    const formattedDuration = `${Math.floor(recordingSeconds / 60)}:${(recordingSeconds % 60).toString().padStart(2, '0')}`;
    const transcriptText = recordedTranscript || "Foreman progress report dictation.";
    
    const newReport = {
      id: `voice-${Date.now()}`,
      date: attendanceDate,
      duration: formattedDuration,
      transcript: transcriptText,
      audioData: recordedAudioBase64 || '',
      syncStatus: broadcast ? 'synced' : 'pending',
      broadcast: broadcast,
      foremanName: currentUser.name || 'Foreman'
    };

    if (!broadcast) {
      // "Save to listen and broadcast later" -> save to local storage first
      const locals = JSON.parse(localStorage.getItem('purveyols_local_voice_reports') || '[]');
      locals.push(newReport);
      localStorage.setItem('purveyols_local_voice_reports', JSON.stringify(locals));
      setVoiceReports(prev => [newReport, ...prev]);
      
      // Clear current recorder states
      setRecordedAudioUrl(null);
      setRecordedAudioBase64(null);
      setRecordedTranscript('');
      setRecordingSeconds(0);
      
      alert("Voice report saved locally! Check the 'Voice Sync & Broadcast' tab to play back and broadcast when ready.");
    } else {
      // "Broadcast immediately" -> send to server!
      try {
        const res = await fetch('/api/voicereports', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newReport)
        });
        if (res.ok) {
          // Also automatically add a site diary entry if requested!
          const diaryPayload = {
            date: attendanceDate,
            weather: newDiaryWeather || 'Sunny',
            siteConditions: newDiaryConditions || 'Normal',
            progressSummary: `[Voice Dictation Broadcast] ${transcriptText}`,
            challenges: newDiaryChallenges || 'None',
            foremanId: currentUser.id,
            projectId: state.projects?.[0]?.id || 'prj-1'
          };
          await fetch('/api/sitediary', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(diaryPayload)
          });
          
          await onRefreshState();
          await fetchVoiceReports();
          
          // Clear current recorder states
          setRecordedAudioUrl(null);
          setRecordedAudioBase64(null);
          setRecordedTranscript('');
          setRecordingSeconds(0);
          
          setSuccessState({
            formType: 'Voice Broadcast Feed',
            title: 'Progress Dictation Broadcasted',
            message: `Your voice progress report has been processed, transcribed, and broadcasted to all active site managers.`,
            details: {
              'Foreman': newReport.foremanName,
              'Duration': newReport.duration,
              'Dictation': transcriptText
            }
          });
        }
      } catch (err) {
        console.error("Error uploading voice report", err);
        // Save as pending (failed) if upload fails
        const failedReport = { ...newReport, syncStatus: 'pending' as const };
        const locals = JSON.parse(localStorage.getItem('purveyols_local_voice_reports') || '[]');
        locals.push(failedReport);
        localStorage.setItem('purveyols_local_voice_reports', JSON.stringify(locals));
        setVoiceReports(prev => [failedReport, ...prev]);
        
        // Clear current recorder states
        setRecordedAudioUrl(null);
        setRecordedAudioBase64(null);
        setRecordedTranscript('');
        setRecordingSeconds(0);
        
        alert("Upload failed due to connection. Saved report locally as pending.");
      }
    }
  };

  const handleRetryUpload = async (report: any) => {
    try {
      const updatedReport = { ...report, syncStatus: 'synced' as const, broadcast: true };
      const res = await fetch('/api/voicereports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedReport)
      });
      if (res.ok) {
        // Create associated site diary entry too!
        const diaryPayload = {
          date: report.date,
          weather: newDiaryWeather || 'Sunny',
          siteConditions: newDiaryConditions || 'Normal',
          progressSummary: `[Voice Dictation Sync] ${report.transcript}`,
          challenges: newDiaryChallenges || 'None',
          foremanId: currentUser.id,
          projectId: state.projects?.[0]?.id || 'prj-1'
        };
        await fetch('/api/sitediary', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(diaryPayload)
        });

        // Remove from local storage
        const locals = JSON.parse(localStorage.getItem('purveyols_local_voice_reports') || '[]');
        const filteredLocals = locals.filter((l: any) => l.id !== report.id);
        localStorage.setItem('purveyols_local_voice_reports', JSON.stringify(filteredLocals));

        await onRefreshState();
        await fetchVoiceReports();
        
        alert("Voice report successfully uploaded and broadcasted to the site feed!");
      } else {
        throw new Error("Server error");
      }
    } catch (err) {
      console.error("Error retrying sync", err);
      alert("Sync retry failed. Please verify network connectivity and try again.");
    }
  };

  const handleDeleteVoiceReport = async (id: string, syncStatus: string) => {
    if (!window.confirm("Delete this voice recording?")) return;
    if (syncStatus === 'pending') {
      const locals = JSON.parse(localStorage.getItem('purveyols_local_voice_reports') || '[]');
      const filtered = locals.filter((l: any) => l.id !== id);
      localStorage.setItem('purveyols_local_voice_reports', JSON.stringify(filtered));
      setVoiceReports(filtered);
    } else {
      try {
        const res = await fetch(`/api/voicereports/${id}`, { method: 'DELETE' });
        if (res.ok) {
          fetchVoiceReports();
        }
      } catch (err) {
        console.error("Error deleting voice report", err);
      }
    }
  };

  const startVoiceInput = (target: 'diary' | 'safety') => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      alert("Web Speech Recognition API is not supported in this browser. Please use Chrome or Safari.");
      return;
    }

    const recognition = new SpeechRec();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    if (target === 'diary') {
      setIsListeningDiary(true);
    } else {
      setIsListeningSafety(true);
    }

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      if (target === 'diary') {
        setNewDiaryProgress(prev => prev ? prev + " " + transcript : transcript);
      } else {
        setNewSafetyHazards(prev => prev ? prev + " " + transcript : transcript);
      }
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error", event.error);
      alert(`Speech recognition error: ${event.error}`);
    };

    recognition.onend = () => {
      if (target === 'diary') {
        setIsListeningDiary(false);
      } else {
        setIsListeningSafety(false);
      }
    };

    recognition.start();
  };

  // Universal Editing & Deletion States & Handlers
  const [editingItem, setEditingItem] = useState<{ id: string; type: string; data: any } | null>(null);
  const isTopStaff = currentUser && (
    currentUser.role === 'director' || 
    currentUser.role === 'admin' || 
    currentUser.role === 'civil-engineer' || 
    currentUser.role === 'foreman' || 
    currentUser.role === 'procurement officer' || 
    currentUser.role === 'quantity-surveyor' || 
    currentUser.role === 'procurement-officer' ||
    currentUser.role === 'safety-officer' ||
    currentUser.role === 'safety'
  );

  const canEditOrDelete = (status?: string) => {
    const role = currentUser?.role || '';
    const normalizedStatus = (status || '').toLowerCase();
    const isBeforeApproval = !normalizedStatus || normalizedStatus === 'pending' || normalizedStatus === 'draft' || normalizedStatus === 'unapproved';
    if (isBeforeApproval) {
      return true; // Available to all users before approval
    }
    return ['director', 'admin', 'administrator', 'Administrator'].includes(role);
  };

  const handleDeleteItem = async (endpoint: string, id: string) => {
    if (!window.confirm('Are you sure you want to delete this record permanently?')) return;
    try {
      const res = await fetch(`/api/${endpoint}/${id}`, { method: 'DELETE' });
      if (res.ok) {
        alert('Record removed successfully.');
        await onRefreshState();
      } else {
        alert('Failed to delete item.');
      }
    } catch (err) {
      console.error(err);
      alert('Error deleting item.');
    }
  };

  const handleSaveItemEdit = async (endpoint: string, id: string, updatedFields: any) => {
    try {
      const res = await fetch(`/api/${endpoint}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedFields)
      });
      if (res.ok) {
        setEditingItem(null);
        await onRefreshState();
      } else {
        alert('Failed to update item.');
      }
    } catch (err) {
      console.error(err);
      alert('Error updating item.');
    }
  };

  const handleWorkerCheckIn = async (workerId: string, projectId: string) => {
    try {
      const res = await fetch(`/api/workers/${workerId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checkedInProjectId: projectId || null })
      });
      if (res.ok) {
        await onRefreshState();
      } else {
        alert('Failed to check in worker');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveSignature = async (signatureDataUrl: string) => {
    if (!signingItem) return;
    try {
      const endpointMap = {
        safety: `/api/safetyreports/${signingItem.id}/signature`,
        material: `/api/materialrequests/${signingItem.id}/signature`,
        diary: `/api/sitediary/${signingItem.id}/signature`
      };
      
      const res = await fetch(endpointMap[signingItem.type], {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ signature: signatureDataUrl })
      });
      if (res.ok) {
        alert('Digital signature securely applied & locked.');
        setSigningItem(null);
        await onRefreshState();
      } else {
        alert('Failed to authorize digital signature key.');
      }
    } catch (err) {
      console.error(err);
      alert('Error applying digital signature.');
    }
  };

  const handleSaveDrawingCanvas = async (canvasJson: string) => {
    if (!editingDrawing) return;
    try {
      const res = await fetch(`/api/drawings/${editingDrawing.id}/canvas`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ canvasData: canvasJson })
      });
      if (res.ok) {
        alert('Blueprint revision locked and compiled to central repository.');
        setEditingDrawing(null);
        await onRefreshState();
      } else {
        alert('Failed to upload blueprint vector state.');
      }
    } catch (err) {
      console.error(err);
      alert('Error uploading blueprint state.');
    }
  };

  // Delivery Note Handlers
  const handleOpenNewDeliveryNote = () => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const todayStr = `${yyyy}${mm}${dd}`;
    
    const count = (state.deliveryNotes || []).length + 57;
    const countStr = String(count).padStart(3, '0');
    
    setEditingDeliveryNote(null);
    setDelNoteNumber(`${todayStr}-${countStr}`);
    setDelNoteCustomer('');
    setDelNoteDate(`${mm}/${dd}/${yyyy}`); // Match template 07/17/2026 format
    setDelNoteDeliveredBy(currentUser.name);
    setDelNoteReceivedBy('');
    setDelNoteItems([]);
    setDelNoteStatus('delivered');
    setDelNoteProjectId('');
    setShowDeliveryForm(true);
    
    setNewItemQty('');
    setNewItemDesc('');
    setNewItemAction('');
  };

  const handleOpenEditDeliveryNote = (note: DeliveryNote) => {
    setEditingDeliveryNote(note);
    setDelNoteNumber(note.number);
    setDelNoteCustomer(note.customerName);
    setDelNoteDate(note.date);
    setDelNoteDeliveredBy(note.deliveredBy);
    setDelNoteReceivedBy(note.receivedBy);
    setDelNoteItems([...note.items]);
    setDelNoteStatus(note.status);
    setDelNoteProjectId(note.projectId || '');
    setShowDeliveryForm(true);
    
    setNewItemQty('');
    setNewItemDesc('');
    setNewItemAction('');
  };

  const handleSaveDeliveryNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!delNoteNumber || !delNoteCustomer) {
      alert("Please provide a note number and customer name (M/S).");
      return;
    }
    if (delNoteItems.length === 0) {
      alert("Please add at least one item to the delivery note.");
      return;
    }
    
    const payload = {
      number: delNoteNumber,
      customerName: delNoteCustomer,
      date: delNoteDate,
      deliveredBy: delNoteDeliveredBy,
      receivedBy: delNoteReceivedBy,
      items: delNoteItems,
      status: delNoteStatus,
      projectId: delNoteProjectId
    };
    
    try {
      const url = editingDeliveryNote 
        ? `/api/delivery_notes/${editingDeliveryNote.id}` 
        : '/api/delivery_notes';
      const method = editingDeliveryNote ? 'PATCH' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (res.ok) {
        setShowDeliveryForm(false);
        setEditingDeliveryNote(null);
        await onRefreshState();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to save delivery note.");
      }
    } catch (err) {
      console.error(err);
      alert("An error occurred while saving the delivery note.");
    }
  };

  const handleDeleteDeliveryNote = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this delivery note?")) return;
    try {
      const res = await fetch(`/api/delivery_notes/${id}`, { method: 'DELETE' });
      if (res.ok) {
        alert("Delivery note removed successfully.");
        await onRefreshState();
      } else {
        alert("Failed to delete delivery note.");
      }
    } catch (err) {
      console.error(err);
      alert("An error occurred.");
    }
  };

  const handleAddItemToDeliveryNote = () => {
    if (!newItemQty || !newItemDesc) {
      alert("Please provide both quantity and description.");
      return;
    }
    const qtyNum = parseFloat(newItemQty);
    if (isNaN(qtyNum)) {
      alert("Quantity must be a number.");
      return;
    }
    
    const newItem: DeliveryNoteItem = {
      qty: qtyNum,
      description: newItemDesc,
      action: newItemAction || 'Delivered'
    };
    
    setDelNoteItems([...delNoteItems, newItem]);
    setNewItemQty('');
    setNewItemDesc('');
    setNewItemAction('');
  };

  const handleRemoveItemFromDeliveryNote = (idx: number) => {
    setDelNoteItems(delNoteItems.filter((_, i) => i !== idx));
  };

  const activeSubTab = propActiveSubTab || localActiveSubTab;
  const setActiveSubTab = (tab: SubTabType) => {
    if (onSubTabChange) {
      onSubTabChange(tab);
    } else {
      setLocalActiveSubTab(tab);
    }
  };

  // --- Sub-Tab Forms States ---
  // Workers / Attendance
  const [newWorkerName, setNewWorkerName] = useState('');
  const [newWorkerTrade, setNewWorkerTrade] = useState('Mason');
  const [newWorkerPhone, setNewWorkerPhone] = useState('');
  const [newWorkerRate, setNewWorkerRate] = useState('150');
  const [newWorkerPSVExpiry, setNewWorkerPSVExpiry] = useState('');
  const [newWorkerMedicalExpiry, setNewWorkerMedicalExpiry] = useState('');
  const [newWorkerEnroller, setNewWorkerEnroller] = useState(currentUser?.name ? `${currentUser.name} (${currentUser.role || 'Staff'})` : 'Civil Engineer');
  const [bulkImportDoc, setBulkImportDoc] = useState<{
    type: 'workers' | 'spareParts';
    name: string;
    url: string;
    isPdf: boolean;
    count: number;
    items: any[];
  } | null>(null);
  const [attendanceDate, setAttendanceDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedQRWorker, setSelectedQRWorker] = useState<Worker | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanSuccess, setScanSuccess] = useState(false);
  const [selectedScanProject, setSelectedScanProject] = useState('');

  // Site Diary / Visitors / Safety
  const [newDiaryWeather, setNewDiaryWeather] = useState('Sunny');
  const [newDiaryConditions, setNewDiaryConditions] = useState('Excellent, clear access');
  const [newDiaryProgress, setNewDiaryProgress] = useState('');
  const [newDiaryChallenges, setNewDiaryChallenges] = useState('None');
  const [newVisitorName, setNewVisitorName] = useState('');
  const [newVisitorCompany, setNewVisitorCompany] = useState('');
  const [newVisitorPurpose, setNewVisitorPurpose] = useState('');
  const [newVisitorContact, setNewVisitorContact] = useState('');
  const [newVisitorType, setNewVisitorType] = useState<'site' | 'office'>('site');
  const [newVisitorPhone, setNewVisitorPhone] = useState('');
  const [newVisitorLocation, setNewVisitorLocation] = useState('Main Construction Site');
  const [newVisitorTimeIn, setNewVisitorTimeIn] = useState(() => new Date().toTimeString().slice(0, 5));
  const [newVisitorTimeOut, setNewVisitorTimeOut] = useState('17:00');
  const [visitorFilterTab, setVisitorFilterTab] = useState<'all' | 'site' | 'office'>('all');
  const [newSafetyInspector, setNewSafetyInspector] = useState(currentUser.name);
  const [newSafetyHazards, setNewSafetyHazards] = useState('');
  const [newSafetyIncidents, setNewSafetyIncidents] = useState('None');
  const [newSafetyPlan, setNewSafetyPlan] = useState('');
  const [newSafetySeverity, setNewSafetySeverity] = useState<'low' | 'medium' | 'high'>('low');

  // Daily Summary Report States
  const [showDailySummaryModal, setShowDailySummaryModal] = useState(false);
  const [dailySummaryText, setDailySummaryText] = useState('');
  const [loadingDailySummary, setLoadingDailySummary] = useState(false);
  const [dailySummaryIsOffline, setDailySummaryIsOffline] = useState(false);

  // Professional Attendance Register Modal States
  const [showAttendanceRegisterModal, setShowAttendanceRegisterModal] = useState(false);
  const [searchWorkerQuery, setSearchWorkerQuery] = useState('');
  const [exportProjectId, setExportProjectId] = useState('');

  const handleExportProjectAttendancePDF = (projId: string) => {
    const selectedProj = (state.projects || []).find(p => p.id === projId);
    const projectTitle = selectedProj ? selectedProj.title : "All Sites & Projects";

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const primaryColor = [15, 23, 42]; // Slate 900
    const accentColor = [14, 165, 233]; // Sky 500
    const lightBg = [248, 250, 252]; // Slate 50
    const borderGray = [226, 232, 240]; // Slate 200
    const textDark = [51, 65, 85]; // Slate 700

    const pageWidth = 210;
    const margin = 15;
    const contentWidth = pageWidth - 2 * margin; // 180mm

    let currentY = 15;

    // Header Board
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.roundedRect(margin, currentY, contentWidth, 35, 3, 3, 'F');

    // Title
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text("PURVEYOLS ERP - ATTENDANCE & PAYROLL REGISTER", margin + 8, currentY + 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(186, 230, 253); // light blue
    doc.text(`Project Site: ${projectTitle.toUpperCase()}`, margin + 8, currentY + 19);
    doc.text(`Generated On: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()} (UTC)`, margin + 8, currentY + 25);

    // Right-aligned stats in header
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    doc.text("CONFIDENTIAL OFFICE LEDGER", margin + contentWidth - 65, currentY + 12);
    
    currentY += 45;

    // Summary Section
    const projectWorkers = (state.workers || []).filter(w => {
      if (!projId) return true;
      const isCheckedIn = w.checkedInProjectId === projId;
      const hasRecord = (state.attendance || []).some(r => r.workerId === w.id && r.projectId === projId);
      return isCheckedIn || hasRecord;
    });

    const totalEarnedAll = projectWorkers.reduce((sum, w) => {
      const records = (state.attendance || []).filter(r => r.workerId === w.id && (!projId || r.projectId === projId));
      const presentCount = records.filter(r => r.status === 'present' || r.status === 'late').length;
      return sum + (presentCount * w.dailyRate);
    }, 0);

    const totalDisbursedAll = projectWorkers.reduce((sum, w) => {
      const paymentsForWorker = (state.payments || []).filter(
        p => p.moduleType === 'Worker Payments' && p.referenceId === w.id && p.status !== 'rejected'
      );
      return sum + paymentsForWorker.reduce((pSum, p) => pSum + (p.amount || 0), 0);
    }, 0);

    const totalUnpaidAll = Math.max(0, totalEarnedAll - totalDisbursedAll);

    // Summary Card Box
    doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.setLineWidth(0.5);
    doc.roundedRect(margin, currentY, contentWidth, 22, 2, 2, 'FD');

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(100, 116, 139); // Gray 500
    doc.text("TOTAL ACTIVE WORKERS", margin + 8, currentY + 8);
    doc.text("TOTAL WAGES EARNED", margin + 55, currentY + 8);
    doc.text("TOTAL DISBURSED", margin + 105, currentY + 8);
    doc.text("TOTAL UNPAID LIABILITY", margin + 142, currentY + 8);

    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42); // slate 900
    doc.text(`${projectWorkers.length} Workers`, margin + 8, currentY + 15);
    doc.text(`ZMW ${totalEarnedAll.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`, margin + 55, currentY + 15);
    doc.text(`ZMW ${totalDisbursedAll.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`, margin + 105, currentY + 15);
    
    doc.setTextColor(220, 38, 38); // red 600
    doc.text(`ZMW ${totalUnpaidAll.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`, margin + 142, currentY + 15);

    currentY += 30;

    // Table Header
    doc.setFillColor(30, 41, 59); // Slate 800
    doc.rect(margin, currentY, contentWidth, 8, 'F');

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    doc.text("Worker Details / Trade", margin + 4, currentY + 5.5);
    doc.text("Rate", margin + 46, currentY + 5.5);
    doc.text("Attendance Summary", margin + 64, currentY + 5.5);
    doc.text("Earned", margin + 110, currentY + 5.5);
    doc.text("Disbursed", margin + 138, currentY + 5.5);
    doc.text("Balance", margin + 164, currentY + 5.5);

    currentY += 8;

    // Table Body
    projectWorkers.forEach((worker, index) => {
      // If page is about to end, add new page
      if (currentY > 265) {
        doc.addPage();
        currentY = 20;

        // Draw header repeating on next page
        doc.setFillColor(30, 41, 59);
        doc.rect(margin, currentY, contentWidth, 8, 'F');
        doc.setFontSize(7.5);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(255, 255, 255);
        doc.text("Worker Details / Trade", margin + 4, currentY + 5.5);
        doc.text("Rate", margin + 46, currentY + 5.5);
        doc.text("Attendance Summary", margin + 64, currentY + 5.5);
        doc.text("Earned", margin + 110, currentY + 5.5);
        doc.text("Disbursed", margin + 138, currentY + 5.5);
        doc.text("Balance", margin + 164, currentY + 5.5);
        currentY += 8;
      }

      // Alternate row backgrounds
      if (index % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, currentY, contentWidth, 11, 'F');
      }

      // Draw bottom line
      doc.setDrawColor(241, 245, 249);
      doc.setLineWidth(0.3);
      doc.line(margin, currentY + 11, margin + contentWidth, currentY + 11);

      // Calculations
      const records = (state.attendance || []).filter(r => r.workerId === worker.id && (!projId || r.projectId === projId));
      const presentCount = records.filter(r => r.status === 'present').length;
      const lateCount = records.filter(r => r.status === 'late').length;
      const absentCount = records.filter(r => r.status === 'absent').length;

      const totalPresentDays = presentCount + lateCount;
      const totalEarned = totalPresentDays * worker.dailyRate;

      const paymentsForWorker = (state.payments || []).filter(
        p => p.moduleType === 'Worker Payments' && p.referenceId === worker.id && p.status !== 'rejected'
      );
      const totalPaidClaimed = paymentsForWorker.reduce((pAcc, curr) => pAcc + (curr.amount || 0), 0);
      const unpaidBalance = Math.max(0, totalEarned - totalPaidClaimed);

      // Text items
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(15, 23, 42); // slate 900
      doc.text(worker.name, margin + 4, currentY + 4.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139); // Gray 500
      doc.text(`${worker.trade} • ${worker.phone || 'No Phone'}`, margin + 4, currentY + 8.5);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(51, 65, 85);
      doc.text(`ZMW ${worker.dailyRate}`, margin + 46, currentY + 6.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.text(`${presentCount} Pres, ${lateCount} Late, ${absentCount} Abs`, margin + 64, currentY + 6.5);

      doc.setFont('helvetica', 'bold');
      doc.text(`ZMW ${totalEarned.toFixed(2)}`, margin + 110, currentY + 6.5);
      doc.text(`ZMW ${totalPaidClaimed.toFixed(2)}`, margin + 138, currentY + 6.5);

      if (unpaidBalance > 0) {
        doc.setTextColor(220, 38, 38);
        doc.text(`ZMW ${unpaidBalance.toFixed(2)}`, margin + 164, currentY + 6.5);
      } else {
        doc.setTextColor(22, 163, 74);
        doc.text("ZMW 0.00", margin + 164, currentY + 6.5);
      }

      currentY += 11;
    });

    // Add Signature/Verification Footer
    if (currentY > 230) {
      doc.addPage();
      currentY = 20;
    }

    currentY += 15;
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.5);
    doc.line(margin, currentY, margin + contentWidth, currentY);

    currentY += 12;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text("PREPARED BY (OPERATIONS & LOGISTICS):", margin + 5, currentY);
    doc.text("APPROVED BY (CIVIL ENGINEER / DIRECTOR):", margin + contentWidth - 75, currentY);

    currentY += 14;
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.35);
    doc.line(margin + 5, currentY, margin + 65, currentY);
    doc.line(margin + contentWidth - 75, currentY, margin + contentWidth - 10, currentY);

    currentY += 4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.text("Signature & Stamp", margin + 5, currentY);
    doc.text("Authorized Signature & Date", margin + contentWidth - 75, currentY);

    // Save
    doc.save(`attendance-ledger-${projectTitle.toLowerCase().replace(/\s+/g, '-')}-${attendanceDate}.pdf`);
  };

  const handleGenerateDailySummary = async () => {
    setLoadingDailySummary(true);
    setDailySummaryText('');
    setShowDailySummaryModal(true);
    try {
      const res = await fetch('/api/operations/daily-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: attendanceDate })
      });
      if (!res.ok) throw new Error('API returned error status');
      const data = await res.json();
      setDailySummaryText(data.text);
      setDailySummaryIsOffline(!!data.isOffline);
    } catch (err) {
      console.error('Failed to generate summary:', err);
      // Client-side instant fallback if the backend fetch fails entirely
      const filteredDiaries = (state.siteDiary || []).filter(d => d.date === attendanceDate);
      const filteredSafety = (state.safetyReports || []).filter(s => s.date === attendanceDate);
      const offlineMarkdown = `## **DAILY OPERATIONS SUMMARY REPORT - ${attendanceDate}**
*Generated in Client-Side Fallback Mode*

### **1. Executive Brief**
On **${attendanceDate}**, we compiled **${filteredDiaries.length} site diary logs** and **${filteredSafety.length} safety compliance audits** from local records.

### **2. Works Completed & Progress Summary**
${filteredDiaries.length > 0 ? filteredDiaries.map(d => `- **Project**: ${d.projectId}\n  - **Weather**: ${d.weather}\n  - **Conditions**: ${d.siteConditions}\n  - **Progress**: ${d.progressSummary}\n  - **Challenges**: ${d.challenges}`).join('\n\n') : 'No site diary records submitted for this date.'}

### **3. Safety & Compliance Analysis**
${filteredSafety.length > 0 ? filteredSafety.map(s => `- **Inspector**: ${s.inspectorName}\n  - **Hazards**: ${s.hazardsIdentified}\n  - **Incidents**: ${s.incidentsReported}\n  - **Resolution**: ${s.resolutionPlan}\n  - **Severity**: ${s.severity.toUpperCase()}\n  - **Status**: ${s.status.toUpperCase()}`).join('\n\n') : 'No site safety hazards or incidents reported for this date.'}

### **4. Critical Recommended Directives**
1. **Diary Review**: Review site logs and clear challenges before commencing work tomorrow.
2. **Safety Corrective Actions**: Address high-severity safety points immediately to ensure regulatory compliance.`;
      
      setDailySummaryText(offlineMarkdown);
      setDailySummaryIsOffline(true);
    } finally {
      setLoadingDailySummary(false);
    }
  };

  // Subcontracts / Spare Parts
  const [newSubName, setNewSubName] = useState('');
  const [newSubContact, setNewSubContact] = useState('');
  const [newSubTrade, setNewSubTrade] = useState('');
  const [newSubValue, setNewSubValue] = useState('30000');
  const [newPartName, setNewPartName] = useState('');
  const [newPartMachine, setNewPartMachine] = useState('');
  const [newPartNumber, setNewPartNumber] = useState('');
  const [newPartQty, setNewPartQty] = useState('10');
  const [newPartMin, setNewPartMin] = useState('5');
  const [newPartUom, setNewPartUom] = useState('pcs');

  // Procurement
  const [newMaterialName, setNewMaterialName] = useState('');
  const [newMaterialQty, setNewMaterialQty] = useState('100');
  const [newMaterialUnit, setNewMaterialUnit] = useState('bags');
  const [newMaterialCost, setNewMaterialCost] = useState('15000');
  const [newMaterialPriority, setNewMaterialPriority] = useState<'low' | 'medium' | 'high' | 'critical'>('medium');

  // Drawings
  const [newDrawingTitle, setNewDrawingTitle] = useState('');
  const [newDrawingNumber, setNewDrawingNumber] = useState('');
  const [newDrawingRev, setNewDrawingRev] = useState('R1');
  const [newDrawingCategory, setNewDrawingCategory] = useState<'Architectural' | 'Structural' | 'Electrical' | 'Plumbing'>('Architectural');

  // Bids
  const [selectedAdvProjectId, setSelectedAdvProjectId] = useState(state.advertisedProjects?.[0]?.id || '');
  const [newBidAmount, setNewBidAmount] = useState('500000');
  const [newBidDetails, setNewBidDetails] = useState('');

  // Messaging
  const [chatMessage, setChatMessage] = useState('');

  // Global Operations Success Landing state
  const [successState, setSuccessState] = useState<{
    formType: string;
    title: string;
    message: string;
    details?: Record<string, string | number>;
  } | null>(null);

  // Helper formatting for Zambian Kwacha (ZMW)
  const formatZMW = (val: number) => {
    return new Intl.NumberFormat('en-ZM', { style: 'currency', currency: 'ZMW' }).format(val);
  };

  const filteredWorkers = (state.workers || []).filter(w => 
    w.name.toLowerCase().includes(searchWorkerQuery.toLowerCase()) || 
    w.trade.toLowerCase().includes(searchWorkerQuery.toLowerCase())
  );

  const checkExpiryStatus = (expiryDateStr?: string) => {
    if (!expiryDateStr) {
      return { 
        label: 'Not Provided', 
        color: 'text-slate-400 bg-slate-50 border-slate-100', 
        isNear: false, 
        isExpired: false 
      };
    }
    const expiry = new Date(expiryDateStr);
    const now = new Date();
    const diffTime = expiry.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) {
      return { 
        label: `Expired (${expiryDateStr})`, 
        color: 'text-rose-700 bg-rose-50 border-rose-100 font-bold', 
        isNear: true, 
        isExpired: true 
      };
    } else if (diffDays <= 30) {
      return { 
        label: `Expiring in ${diffDays}d`, 
        color: 'text-amber-700 bg-amber-50 border-amber-100 font-bold animate-pulse', 
        isNear: true, 
        isExpired: false 
      };
    } else {
      return { 
        label: `Valid (${expiryDateStr})`, 
        color: 'text-emerald-700 bg-emerald-50 border-emerald-100', 
        isNear: false, 
        isExpired: false 
      };
    }
  };

  // --- SUBMISSIONS ---
  const handleAddWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWorkerName || !newWorkerPhone) {
      alert('Please fill out name and phone.');
      return;
    }
    try {
      const enroller = newWorkerEnroller || (currentUser?.name ? `${currentUser.name} (${currentUser.role || 'Staff'})` : 'Civil Engineer');
      const payload = {
        name: newWorkerName,
        trade: newWorkerTrade,
        phone: newWorkerPhone,
        status: 'active',
        dailyRate: parseFloat(newWorkerRate) || 120,
        psvLicenseExpiry: newWorkerPSVExpiry || undefined,
        medicalExpiry: newWorkerMedicalExpiry || undefined,
        enrolledBy: enroller
      };
      const res = await fetch('/api/workers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Failed to register worker.');
      setNewWorkerName('');
      setNewWorkerPhone('');
      setNewWorkerPSVExpiry('');
      setNewWorkerMedicalExpiry('');
      await onRefreshState();
      setSuccessState({
        formType: 'Labor Registration',
        title: 'Field Worker Registered',
        message: `Worker ${payload.name} has been enrolled by ${payload.enrolledBy} and active daily rate has been locked in the operational system.`,
        details: {
          'Full Name': payload.name,
          'Trade Specialization': payload.trade,
          'Phone Number': payload.phone,
          'Daily Wage Rate': formatZMW(payload.dailyRate),
          'Enrolled By': payload.enrolledBy,
          'PSV License Expiry': payload.psvLicenseExpiry || 'Not Provided',
          'Medical Certificate Expiry': payload.medicalExpiry || 'Not Provided'
        }
      });
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleMarkAttendance = async (workerId: string, status: 'present' | 'absent' | 'late') => {
    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workerId,
          status,
          date: attendanceDate,
          projectId: state.projects?.[0]?.id || 'prj-1'
        })
      });
      if (!res.ok) throw new Error('Failed to submit attendance.');
      await onRefreshState();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleSimulateScan = () => {
    setIsScanning(true);
    setScanSuccess(false);
    setTimeout(() => {
      setIsScanning(false);
      setScanSuccess(true);
    }, 1500);
  };

  const handleScanMarkAttendance = async (status: 'present' | 'absent' | 'late') => {
    if (!selectedQRWorker) return;
    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workerId: selectedQRWorker.id,
          status,
          date: attendanceDate,
          projectId: selectedScanProject || state.projects?.[0]?.id || 'prj-1'
        })
      });
      if (!res.ok) throw new Error('Failed to submit attendance.');
      
      if (selectedScanProject) {
        await handleWorkerCheckIn(selectedQRWorker.id, selectedScanProject);
      }
      
      await onRefreshState();
      
      // Close the modal and reset states
      setSelectedQRWorker(null);
      setScanSuccess(false);
      setIsScanning(false);
      setSelectedScanProject('');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleAddDiary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDiaryProgress) {
      alert('Please fill out the progress summary.');
      return;
    }
    try {
      const payload = {
        date: attendanceDate,
        weather: newDiaryWeather,
        siteConditions: newDiaryConditions,
        progressSummary: newDiaryProgress,
        challenges: newDiaryChallenges,
        foremanId: currentUser.id,
        projectId: state.projects?.[0]?.id || 'prj-1'
      };
      const res = await fetch('/api/sitediary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Failed to save Site Diary log.');
      setNewDiaryProgress('');
      await onRefreshState();
      setSuccessState({
        formType: 'Site Diary Log',
        title: 'Site Progress Recorded',
        message: `The site diary progress summary has been synchronized with the master operations calendar.`,
        details: {
          'Weather': payload.weather,
          'Conditions': payload.siteConditions,
          'Progress Summary': payload.progressSummary,
          'Challenges': payload.challenges
        }
      });
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleAddVisitor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVisitorName || !newVisitorCompany) {
      alert('Visitor name and company are required.');
      return;
    }
    try {
      const payload = {
        name: newVisitorName,
        company: newVisitorCompany,
        purpose: newVisitorPurpose || 'Official Consultation',
        date: attendanceDate,
        contactPerson: newVisitorContact || currentUser.name,
        timeIn: newVisitorTimeIn || new Date().toTimeString().slice(0, 5),
        timeOut: newVisitorTimeOut || '17:00',
        visitorType: newVisitorType,
        phone: newVisitorPhone,
        location: newVisitorLocation || (newVisitorType === 'office' ? 'HQ Northmead Lusaka' : 'Main Construction Site'),
        status: 'checked_in' as const,
        projectId: newVisitorType === 'site' ? (state.projects?.[0]?.id || 'prj-1') : ''
      };
      const res = await fetch('/api/visitors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Failed to log visitor.');
      setNewVisitorName('');
      setNewVisitorCompany('');
      setNewVisitorPurpose('');
      setNewVisitorPhone('');
      await onRefreshState();
      setSuccessState({
        formType: newVisitorType === 'office' ? 'Office Visitor Log' : 'Site Visitor Log',
        title: `${newVisitorType === 'office' ? 'Office' : 'Site'} Visitor Admission Saved`,
        message: `Authorized access for the guest company representative has been recorded and stamped.`,
        details: {
          'Visitor Type': newVisitorType === 'office' ? 'Office Visitor' : 'Site Visitor',
          'Visitor Name': payload.name,
          'Organization': payload.company,
          'Location': payload.location,
          'Visit Time': `${payload.timeIn} - ${payload.timeOut}`,
          'Visiting Purpose': payload.purpose,
          'Host Personnel': payload.contactPerson
        }
      });
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCheckOutVisitor = async (visitor: VisitorLog) => {
    try {
      const nowTime = new Date().toTimeString().slice(0, 5);
      const res = await fetch(`/api/visitors/${visitor.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...visitor,
          timeOut: nowTime,
          status: 'checked_out'
        })
      });
      if (!res.ok) throw new Error('Failed to check out visitor.');
      await onRefreshState();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleAddSafetyReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSafetyHazards) {
      alert('Hazards detail is required.');
      return;
    }
    try {
      const payload = {
        date: attendanceDate,
        inspectorName: newSafetyInspector,
        hazardsIdentified: newSafetyHazards,
        incidentsReported: newSafetyIncidents,
        resolutionPlan: newSafetyPlan,
        severity: newSafetySeverity,
        status: 'resolved',
        projectId: state.projects?.[0]?.id || 'prj-1'
      };
      const res = await fetch('/api/safety', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Failed to save safety audit.');
      setNewSafetyHazards('');
      setNewSafetyPlan('');
      await onRefreshState();
      setSuccessState({
        formType: 'Safety Audit',
        title: 'HSE Report Filed',
        message: `Safety inspection checklist and resolution plans have been uploaded to site records.`,
        details: {
          'Inspector': payload.inspectorName,
          'Hazards Identified': payload.hazardsIdentified,
          'Resolution Plan': payload.resolutionPlan || 'None',
          'Risk Severity': payload.severity.toUpperCase()
        }
      });
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleAddSubcontract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubName || !newSubTrade) {
      alert('Subcontractor name and trade are required.');
      return;
    }
    try {
      const payload = {
        subcontractorName: newSubName,
        contactPerson: newSubContact,
        trade: newSubTrade,
        contractValue: parseFloat(newSubValue) || 0,
        paidAmount: 0,
        status: 'active',
        projectId: state.projects?.[0]?.id || 'prj-1'
      };
      const res = await fetch('/api/subcontracts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Failed to log subcontract.');
      setNewSubName('');
      setNewSubContact('');
      setNewSubTrade('');
      await onRefreshState();
      setSuccessState({
        formType: 'Subcontract Agreement',
        title: 'Subcontract Recorded',
        message: `Contractual parameters and assigned value trade details are safely synchronized.`,
        details: {
          'Subcontractor': payload.subcontractorName,
          'Contact Person': payload.contactPerson || 'N/A',
          'Trade Specialty': payload.trade,
          'Contract Sum': formatZMW(payload.contractValue)
        }
      });
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleAddSparePart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPartName || !newPartMachine) {
      alert('Part name and machine name are required.');
      return;
    }
    try {
      const payload = {
        partName: newPartName,
        machineName: newPartMachine,
        partNumber: newPartNumber,
        quantityInStock: parseInt(newPartQty) || 0,
        minimumRequired: parseInt(newPartMin) || 0,
        unitOfMeasure: newPartUom,
        status: (parseInt(newPartQty) || 0) < (parseInt(newPartMin) || 0) ? 'critical' : 'normal'
      };
      const res = await fetch('/api/spareparts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Failed to register spare part.');
      setNewPartName('');
      setNewPartMachine('');
      setNewPartNumber('');
      await onRefreshState();
      setSuccessState({
        formType: 'Machinery Inventory',
        title: 'Spare Part Registered',
        message: `Stock level details have been updated in the maintenance system registry.`,
        details: {
          'Part Name': payload.partName,
          'Equipment Name': payload.machineName,
          'Part Number': payload.partNumber || 'N/A',
          'Current Stock': `${payload.quantityInStock} ${payload.unitOfMeasure}`
        }
      });
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleAddMaterialRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMaterialName) {
      alert('Material item name is required.');
      return;
    }
    try {
      const cost = parseFloat(newMaterialCost) || 0;
      const payload = {
        itemName: newMaterialName,
        quantityRequired: parseFloat(newMaterialQty) || 1,
        unit: newMaterialUnit,
        estimatedCost: cost,
        status: 'pending',
        priority: newMaterialPriority,
        requestedBy: currentUser.name,
        projectId: state.projects?.[0]?.id || 'prj-1'
      };
      const res = await fetch('/api/materials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Failed to submit material request.');
      setNewMaterialName('');
      await onRefreshState();
      setSuccessState({
        formType: 'Procurement Request',
        title: 'Material Order Submitted',
        message: `The material purchase request has been submitted for approval and central disbursement.`,
        details: {
          'Item Description': payload.itemName,
          'Quantity Required': `${payload.quantityRequired} ${payload.unit}`,
          'Estimated Cost': formatZMW(payload.estimatedCost),
          'Requested By': payload.requestedBy
        }
      });
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleApproveMaterialAndDisburse = async (reqItem: MaterialRequest) => {
    try {
      // First, update material request status to approved
      const statusRes = await fetch(`/api/materials/${reqItem.id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'approved' })
      });
      if (!statusRes.ok) throw new Error('Failed to approve material request.');

      // Second, file a corresponding payment voucher via the Central Payment Engine!
      const paymentRes = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moduleType: 'Material Purchases',
          referenceId: reqItem.id,
          title: `Material Procurement: ${reqItem.quantityRequired} ${reqItem.unit} of ${reqItem.itemName}`,
          amount: reqItem.estimatedCost,
          payeeName: `Approved Supplier - ${reqItem.itemName}`,
          payeeAccount: 'Disbursement Ledger Acct',
          user: currentUser
        })
      });
      if (!paymentRes.ok) {
        const errData = await paymentRes.json();
        throw new Error(errData.error || 'Failed to file centralized payout request.');
      }

      alert('Material request approved & Central Payment Voucher successfully generated!');
      await onRefreshState();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleAddDrawing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDrawingTitle || !newDrawingNumber) {
      alert('Drawing title and sheet number are required.');
      return;
    }
    try {
      const payload = {
        title: newDrawingTitle,
        sheetNumber: newDrawingNumber,
        revisionNumber: newDrawingRev,
        category: newDrawingCategory,
        status: 'approved_for_construction',
        projectId: state.projects?.[0]?.id || 'prj-1'
      };
      const res = await fetch('/api/drawings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Failed to record blueprint.');
      setNewDrawingTitle('');
      setNewDrawingNumber('');
      await onRefreshState();
      setSuccessState({
        formType: 'Drawing blueprint',
        title: 'Engineering Blueprint Filed',
        message: `The construction drawing sheet has been updated and registered.`,
        details: {
          'Blueprint Title': payload.title,
          'Sheet Number': payload.sheetNumber,
          'Revision Level': payload.revisionNumber,
          'Discipline Category': payload.category
        }
      });
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleAddBid = async (e: React.FormEvent) => {
    e.preventDefault();
    const projId = selectedAdvProjectId || state.advertisedProjects?.[0]?.id;
    if (!projId) {
      alert('No advertised project selected.');
      return;
    }
    const matchedProj = state.advertisedProjects.find(p => p.id === projId);
    try {
      const payload = {
        advertisedProjectId: projId,
        advertisedProjectTitle: matchedProj ? matchedProj.title : 'External Tender',
        bidAmount: parseFloat(newBidAmount) || 0,
        proposalDetails: newBidDetails,
        status: 'submitted'
      };
      const res = await fetch('/api/bids', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Failed to record bid submission.');
      setNewBidDetails('');
      await onRefreshState();
      setSuccessState({
        formType: 'Tender Bidding',
        title: 'Contract Bid Filed',
        message: `Proposal and tender bid pricing details have been successfully uploaded to the central commercial pipeline.`,
        details: {
          'Bidding Project': payload.advertisedProjectTitle,
          'Offered Bid Amount': formatZMW(payload.bidAmount),
          'Technical Details': payload.proposalDetails || 'Standard compliant bid dossier.'
        }
      });
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleFileWorkerWagePayment = async (worker: Worker, amount: number) => {
    if (isNaN(amount) || amount <= 0) {
      alert('Invalid wage amount specified.');
      return;
    }
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moduleType: 'Worker Payments',
          referenceId: worker.id,
          title: `Labor Wage Disbursement: ${worker.name} (${worker.trade})`,
          amount: amount,
          payeeName: worker.name,
          payeeAccount: worker.phone || 'MTN Mobile Money Acct',
          user: currentUser
        })
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to file wage claim.');
      }
      alert(`Successfully filed centralized wage claim of ${formatZMW(amount)} for ${worker.name}! This has been routed to the Accountant and Director for central approval and mobile money disbursement.`);
      await onRefreshState();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleFileSubcontractPayment = async (sub: Subcontract, amount: number) => {
    if (isNaN(amount) || amount <= 0) {
      alert('Invalid disbursement amount specified.');
      return;
    }
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moduleType: 'Subcontracts',
          referenceId: sub.id,
          title: `Subcontract Milestone: ${sub.subcontractorName} - ${sub.trade}`,
          amount: amount,
          payeeName: sub.subcontractorName,
          payeeAccount: sub.contactPerson || 'Subcontractor corporate Account',
          user: currentUser
        })
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to submit milestone payment request.');
      }
      
      alert(`Successfully generated a central subcontractor milestone claim of ${formatZMW(amount)} for ${sub.subcontractorName}! This has been submitted to the Central Payment Engine for validation and disbursement.`);
      await onRefreshState();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatMessage.trim()) return;
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderName: currentUser.name,
          senderRole: currentUser.role,
          message: chatMessage
        })
      });
      if (!res.ok) throw new Error('Failed to transmit message.');
      setChatMessage('');
      await onRefreshState();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleBulkImport = async (type: 'workers' | 'spareParts', file: File) => {
    setImportLoading(true);
    setImportError(null);
    setImportSuccess(null);

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const dataUrl = event.target?.result as string;
        const commaIndex = dataUrl.indexOf(',');
        if (commaIndex === -1) {
          throw new Error('Invalid file format data URL.');
        }
        const base64 = dataUrl.substring(commaIndex + 1);
        const mimeType = file.type || (file.name.endsWith('.csv') ? 'text/csv' : 'application/pdf');

        const enroller = currentUser?.name ? `${currentUser.name} (${currentUser.role || 'Staff'})` : 'Civil Engineer';
        const res = await fetch('/api/import', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ type, base64, mimeType, enrolledBy: enroller })
        });

        if (!res.ok) {
          const errData = await res.json();
          throw new Error(errData.error || 'Bulk parsing and import failed.');
        }

        const data = await res.json();
        const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
        setBulkImportDoc({
          type,
          name: file.name,
          url: URL.createObjectURL(file),
          isPdf,
          count: data.count || (data.items || []).length,
          items: data.items || []
        });
        setImportSuccess(data.message || `Successfully imported items into the ERP.`);
        await onRefreshState();
      } catch (err: any) {
        console.error(err);
        setImportError(err.message || 'Failed to parse and import data.');
      } finally {
        setImportLoading(false);
      }
    };

    reader.onerror = () => {
      setImportError('Failed to read the file.');
      setImportLoading(false);
    };

    reader.readAsDataURL(file);
  };

  // ----------------------------------------------------
  // UNIVERSAL SHARING, PRINT, DOWNLOAD, UPLOAD HANDLERS
  // ----------------------------------------------------
  
  // Workers
  const handleUploadWorkers = async (importedData: any[]) => {
    try {
      const enroller = currentUser?.name ? `${currentUser.name} (${currentUser.role || 'Staff'})` : 'Civil Engineer';
      for (const row of importedData) {
        await fetch('/api/workers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: row.name,
            trade: row.trade || 'General Laborer',
            phone: row.phone || '+260 977 123456',
            dailyRate: parseFloat(row.dailyRate) || 120,
            status: row.status || 'active',
            enrolledBy: row.enrolledBy || enroller,
            psvLicenseExpiry: row.psvLicenseExpiry,
            medicalExpiry: row.medicalExpiry
          })
        });
      }
      await onRefreshState();
      alert(`Successfully imported ${importedData.length} workers with all details preserved.`);
    } catch (err: any) {
      alert(`Import failed: ${err.message}`);
    }
  };

  const handleUpdateWorker = async (updatedWorker: any) => {
    try {
      const res = await fetch(`/api/workers/${updatedWorker.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedWorker)
      });
      if (!res.ok) throw new Error('Failed to update worker.');
      await onRefreshState();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Visitors
  const handleUploadVisitors = async (importedData: any[]) => {
    try {
      for (const row of importedData) {
        await fetch('/api/visitors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: row.name,
            company: row.company || 'External',
            purpose: row.purpose || 'Site Inspection',
            contactPerson: row.contactPerson || 'Foreman',
            timeIn: row.timeIn || '08:00',
            timeOut: row.timeOut || '17:00'
          })
        });
      }
      await onRefreshState();
      alert(`Successfully imported ${importedData.length} site visitors.`);
    } catch (err: any) {
      alert(`Import failed: ${err.message}`);
    }
  };

  const handleUpdateVisitor = async (updatedVisitor: any) => {
    try {
      const res = await fetch(`/api/visitors/${updatedVisitor.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedVisitor)
      });
      if (!res.ok) throw new Error('Failed to update visitor.');
      await onRefreshState();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Subcontracts
  const handleUploadSubcontracts = async (importedData: any[]) => {
    try {
      for (const row of importedData) {
        await fetch('/api/subcontracts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subcontractor: row.subcontractor,
            trade: row.trade || 'Specialist Installer',
            contact: row.contact || '+260 965 112233',
            value: parseFloat(row.value) || 50000,
            status: row.status || 'Active',
            completionPercentage: parseFloat(row.completionPercentage) || 0
          })
        });
      }
      await onRefreshState();
      alert(`Successfully imported ${importedData.length} subcontracts.`);
    } catch (err: any) {
      alert(`Import failed: ${err.message}`);
    }
  };

  const handleUpdateSubcontract = async (updatedSub: any) => {
    try {
      const res = await fetch(`/api/subcontracts/${updatedSub.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedSub)
      });
      if (!res.ok) throw new Error('Failed to update subcontract.');
      await onRefreshState();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Spare Parts
  const handleUploadSpareParts = async (importedData: any[]) => {
    try {
      for (const row of importedData) {
        await fetch('/api/spareparts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: row.name,
            partNumber: row.partNumber || 'GEN-PART',
            quantity: parseInt(row.quantity) || 1,
            machinery: row.machinery || 'Site Plant',
            status: row.status || 'In Stock'
          })
        });
      }
      await onRefreshState();
      alert(`Successfully imported ${importedData.length} spare parts.`);
    } catch (err: any) {
      alert(`Import failed: ${err.message}`);
    }
  };

  const handleUpdateSparePart = async (updatedPart: any) => {
    try {
      const res = await fetch(`/api/spareparts/${updatedPart.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedPart)
      });
      if (!res.ok) throw new Error('Failed to update spare part.');
      await onRefreshState();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Procurement / Materials Requests
  const handleUploadMaterials = async (importedData: any[]) => {
    try {
      for (const row of importedData) {
        await fetch('/api/materials', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            itemName: row.itemName,
            quantity: parseFloat(row.quantity) || 1,
            unit: row.unit || 'pcs',
            projectTitle: row.projectTitle || (state.projects?.[0]?.title || 'Main Site'),
            status: row.status || 'Draft'
          })
        });
      }
      await onRefreshState();
      alert(`Successfully imported ${importedData.length} material requests.`);
    } catch (err: any) {
      alert(`Import failed: ${err.message}`);
    }
  };

  const handleUpdateMaterial = async (updatedMat: any) => {
    try {
      const res = await fetch(`/api/materialrequests/${updatedMat.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedMat)
      });
      if (!res.ok) throw new Error('Failed to update material request.');
      await onRefreshState();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <BackButton />
      <CompanyHeader />
      {/* SECTION HEADER CARD */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <ClipboardList className="h-6 w-6 text-sky-500" />
            Operational & Field Management Console
          </h2>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Real-time management of personnel, equipment logs, site diaries, blueprints, and local material procurement.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-400">Field Log Date:</span>
          <input
            type="date"
            value={attendanceDate}
            onChange={(e) => setAttendanceDate(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-slate-800 text-xs font-semibold rounded-xl px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
          />
        </div>
      </div>

      {/* OPERATIONS SUBMODULE TABS */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-px">
        {[
          { id: 'workers', label: 'Labor & Attendance', icon: Users },
          { id: 'site_logs', label: 'Diary, Visitors & Safety', icon: BookOpen },
          { id: 'subcontracts_spares', label: 'Subcontracts & Spares', icon: Hammer },
          { id: 'procurement', label: 'Procurement & Stock', icon: FileSpreadsheet },
          { id: 'delivery', label: 'Delivery Notes', icon: Truck },
          { id: 'drawings', label: 'Drawings & Plans', icon: FileText },
          { id: 'bids', label: 'Tenders & Bidding', icon: Briefcase },
          { id: 'messaging', label: 'Team Messaging', icon: MessageSquare },
          { id: 'analytics', label: 'Analytics & Insights', icon: BarChart2 }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as SubTabType)}
              className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-bold rounded-t-xl border-t border-x transition-all duration-150 cursor-pointer ${
                isActive
                  ? 'bg-white border-slate-200 text-sky-600 shadow-sm'
                  : 'bg-slate-50/50 border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SUB-TABS INTERACTIVE VIEWPORT */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-6">
        
        {/* ==================== GLOBAL OPERATIONS FORM SUCCESS LANDING SCREEN ==================== */}
        {successState && (
          <div className="max-w-2xl mx-auto bg-white border-2 border-dashed border-emerald-200/80 rounded-2xl p-8 text-center space-y-6 animate-fade-in my-6 shadow-md">
            <div className="mx-auto flex items-center justify-center h-14 w-14 rounded-full bg-emerald-100 text-emerald-600 animate-pulse">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            
            <div className="space-y-2">
              <span className="text-[10px] font-extrabold text-emerald-600 uppercase tracking-widest block font-mono">{successState.formType} Log Completed</span>
              <h3 className="text-lg font-black text-slate-900">{successState.title}</h3>
              <p className="text-xs text-slate-500 leading-relaxed max-w-md mx-auto">{successState.message}</p>
            </div>

            {successState.details && (
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-5 text-left space-y-3 max-w-lg mx-auto">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block font-mono">Ledger Record Fields</span>
                <div className="grid grid-cols-2 gap-y-3 gap-x-6 text-xs font-sans">
                  {Object.entries(successState.details).map(([key, val]) => (
                    <div key={key}>
                      <span className="text-slate-400 block text-[10px] uppercase font-semibold">{key}</span>
                      <span className="text-slate-800 font-bold font-mono">{val}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => setSuccessState(null)}
                className="inline-flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 px-6 rounded-xl text-xs uppercase tracking-wider cursor-pointer transition-all shadow-sm"
              >
                <span>Acknowledge & Continue</span>
              </button>
            </div>
          </div>
        )}
        
        {/* ==================== WORKERS & ATTENDANCE ==================== */}
        {activeSubTab === 'workers' && (
          <div className="space-y-8 animate-fade-in">
            {/* AI Bulk Importer (CSV/PDF) Box */}
            <div className="bg-gradient-to-br from-teal-50 to-emerald-50 dark:from-teal-950/20 dark:to-emerald-950/20 border border-teal-150 dark:border-teal-900/40 rounded-2xl p-5 space-y-4 shadow-xs">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-extrabold text-teal-900 dark:text-teal-200 flex items-center gap-1.5 uppercase tracking-wide font-sans">
                    ✨ AI Workers Bulk Importer (CSV & PDF)
                  </h3>
                  <p className="text-xs text-teal-700/80 dark:text-slate-400 mt-1">
                    Instantly import dozens of workers at once. Upload any worker roster PDF sheet or CSV file, and Gemini AI will automatically extract and structure their profiles into your labor database.
                  </p>
                </div>
                <span className="text-[10px] font-bold bg-teal-600 text-white px-2 py-0.5 rounded-full font-mono uppercase">
                  AI Parser
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                <div className="md:col-span-2">
                  <label className="relative flex flex-col items-center justify-center border-2 border-dashed border-teal-200 dark:border-teal-900/40 hover:border-teal-500 hover:bg-teal-50/10 dark:hover:bg-teal-950/20 bg-white dark:bg-slate-900/40 rounded-xl p-5 cursor-pointer text-center transition-all duration-200 active:scale-[0.98] focus-within:ring-2 focus-within:ring-teal-500 group shadow-xs select-none min-h-[110px]">
                    <input
                      type="file"
                      accept=".csv,application/pdf"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleBulkImport('workers', file);
                      }}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                      disabled={importLoading}
                    />
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        {importLoading ? 'Analyzing document structure...' : 'Choose or drop worker PDF / CSV list'}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        Auto-detects names, roles, contacts, daily rates
                      </p>
                    </div>
                  </label>
                </div>

                <div className="space-y-1.5">
                  {importLoading && (
                    <div className="flex items-center space-x-2 text-teal-600 dark:text-teal-400 font-bold text-xs animate-pulse bg-white dark:bg-slate-900/85 p-3 rounded-xl border border-teal-100 dark:border-teal-950">
                      <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                      <span>AI mapping columns...</span>
                    </div>
                  )}

                  {importError && (
                    <div className="p-3 bg-rose-50 dark:bg-rose-950/25 border border-rose-150 dark:border-rose-900/40 text-rose-600 dark:text-rose-400 rounded-xl text-xs font-semibold leading-normal">
                      ⚠️ {importError}
                    </div>
                  )}

                  {importSuccess && (
                    <div className="p-3 bg-emerald-50 dark:bg-emerald-950/25 border border-emerald-150 dark:border-emerald-900/40 text-emerald-600 dark:text-emerald-400 rounded-xl text-xs font-semibold leading-normal">
                      ✅ {importSuccess}
                    </div>
                  )}

                  {!importLoading && !importError && !importSuccess && (
                    <div className="p-3 bg-slate-50/50 dark:bg-slate-900/30 rounded-xl text-[11px] text-slate-400 italic text-center">
                      Ready to stream bulk worker rosters.
                    </div>
                  )}
                </div>
              </div>

              {bulkImportDoc && bulkImportDoc.type === 'workers' && (
                <div className="bg-slate-900 rounded-xl p-4 border border-teal-500/30 text-white space-y-3 mt-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <div className="flex items-center gap-2">
                      <FileText className="h-5 w-5 text-teal-400" />
                      <span className="font-bold text-xs">{bulkImportDoc.name} ({bulkImportDoc.count} workers enrolled with full quality preserved)</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => window.open(bulkImportDoc.url, '_blank')}
                      className="text-xs text-sky-400 hover:text-sky-300 font-bold underline cursor-pointer"
                    >
                      View Original Fullscreen ↗
                    </button>
                  </div>
                  {bulkImportDoc.isPdf ? (
                    <object data={bulkImportDoc.url} type="application/pdf" className="w-full h-64 rounded-lg bg-white border border-slate-800" />
                  ) : (
                    <div className="p-3 bg-slate-950 rounded-lg text-emerald-400 font-mono text-[11px] max-h-40 overflow-y-auto">
                      {JSON.stringify(bulkImportDoc.items, null, 2)}
                    </div>
                  )}
                </div>
              )}
            </div>

            <SharePrintUploadDownloadToolbar
              title="Field Labor Register"
              data={state.workers || []}
              onUpload={handleUploadWorkers}
              onUpdateItem={handleUpdateWorker}
              importType="workers"
              enrolledBy={currentUser?.name ? `${currentUser.name} (${currentUser.role || 'Staff'})` : 'Civil Engineer'}
              fields={[
                { key: 'name', label: 'Full Name', type: 'string' },
                { key: 'trade', label: 'Trade', type: 'string' },
                { key: 'phone', label: 'Phone', type: 'string' },
                { key: 'dailyRate', label: 'Daily Rate', type: 'number' },
                { key: 'enrolledBy', label: 'Enrolled By', type: 'string' },
                { key: 'status', label: 'Status', type: 'string' }
              ]}
              customCsvTemplate="Full Name,Trade,Phone,Daily Rate,Enrolled By,Status"
            />

            {/* Visual Analytics Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 bg-slate-50/50 p-6 rounded-2xl border border-slate-100 shadow-2xs">
              <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-100 shadow-3xs space-y-3">
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="font-bold text-slate-800 text-xs">Labor Attendance Over Time</h4>
                    <p className="text-[10px] text-slate-400">Chronological attendance tracking across last 7 recorded days</p>
                  </div>
                  <div className="flex items-center gap-3 text-[10px] font-semibold text-slate-500">
                    <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-500 inline-block"></span>Present</span>
                    <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-500 inline-block"></span>Late</span>
                    <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-rose-500 inline-block"></span>Absent</span>
                  </div>
                </div>
                <div className="h-48 w-full font-mono text-[10px]">
                  {attendanceTrendData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={attendanceTrendData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="date" stroke="#94a3b8" />
                        <YAxis stroke="#94a3b8" />
                        <Tooltip />
                        <Bar dataKey="Present" stackId="a" fill="#10b981" />
                        <Bar dataKey="Late" stackId="a" fill="#f59e0b" />
                        <Bar dataKey="Absent" stackId="a" fill="#ef4444" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-400 font-sans">No attendance records found</div>
                  )}
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-3xs flex flex-col justify-between">
                <div>
                  <h4 className="font-bold text-slate-800 text-xs mb-0.5">Worker Trade Distribution</h4>
                  <p className="text-[10px] text-slate-400 mb-2">Breakdown of site labor specialized trades</p>
                </div>
                <div className="h-32 w-full font-mono text-[10px] flex items-center justify-center relative">
                  {workerTradeData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsPieChart>
                        <Pie
                          data={workerTradeData}
                          cx="50%"
                          cy="50%"
                          innerRadius={25}
                          outerRadius={45}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {workerTradeData.map((entry, idx) => (
                            <Cell key={`cell-${idx}`} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value, name) => [`${value} Workers`, name]} />
                      </RechartsPieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="text-slate-400 font-sans">No workers registered</div>
                  )}
                </div>
                <div className="flex flex-wrap justify-center gap-x-2.5 gap-y-1 text-[9px] font-semibold text-slate-500 mt-2">
                  {workerTradeData.slice(0, 4).map((entry, idx) => (
                    <span key={entry.name} className="flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full inline-block" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}></span>
                      {entry.name} ({entry.value})
                    </span>
                  ))}
                  {workerTradeData.length > 4 && <span className="text-slate-400">+{workerTradeData.length - 4} more</span>}
                </div>
              </div>
            </div>

            {/* Project Attendance Heatmap Visualization (TASK 2) */}
            {(() => {
              const projectsList = state.projects || [];
              const workersList = state.workers || [];
              const attendanceList = state.attendance || [];
              const trades = ['Mason', 'Carpenter', 'Steel Fixer', 'Plumber', 'Electrician', 'General Laborer'];

              // Calculate deployment density: project ID -> trade -> count
              const heatmapData = projectsList.map(proj => {
                const tradeCounts: Record<string, number> = {};
                trades.forEach(t => {
                  tradeCounts[t] = 0;
                });

                // Find all attendance for this project where worker was present or late
                const projAttendance = attendanceList.filter(att => att.projectId === proj.id && (att.status === 'present' || att.status === 'late'));
                
                projAttendance.forEach(att => {
                  const worker = workersList.find(w => w.id === att.workerId);
                  if (worker) {
                    const normalizedTrade = trades.find(t => worker.trade && worker.trade.toLowerCase().includes(t.toLowerCase()));
                    if (normalizedTrade) {
                      tradeCounts[normalizedTrade] += 1;
                    }
                  }
                });

                return {
                  project: proj,
                  tradeCounts,
                  totalCount: Object.values(tradeCounts).reduce((a, b) => a + b, 0)
                };
              });

              return (
                <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs space-y-4">
                  <div>
                    <h4 className="font-bold text-slate-900 text-base flex items-center gap-2">
                      <ClipboardList className="h-5 w-5 text-sky-500" />
                      Labor Force & Project Deployment Heatmap
                    </h4>
                    <p className="text-xs text-slate-400 mt-1">Cross-referencing active field attendance frequency by project and trade specialization to audit high-activity zones and staffing gaps</p>
                  </div>

                  <div className="hidden lg:block border border-slate-100 rounded-xl overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[700px]">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                          <th className="py-3.5 px-5 font-sans">Active Project</th>
                          {trades.map(t => (
                            <th key={t} className="py-3.5 px-4 text-center font-sans">{t}</th>
                          ))}
                          <th className="py-3.5 px-5 text-right font-sans">Total Shifts</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700 text-xs">
                        {heatmapData.map((row) => (
                          <tr key={row.project.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="py-4 px-5 font-semibold text-slate-900 max-w-[200px] truncate">
                              <div>{row.project.title}</div>
                              <span className="text-[10px] text-slate-400 font-normal">{row.project.client}</span>
                            </td>
                            {trades.map(t => {
                              const count = row.tradeCounts[t] || 0;
                              // Cell color logic
                              let cellBg = 'bg-slate-50/75 border-slate-100 text-slate-300';
                              let borderHover = 'hover:border-rose-400';
                              let intensityLabel = 'Zero deployments (Possible Staffing Gap)';
                              
                              if (count > 0 && count <= 2) {
                                cellBg = 'bg-sky-50 text-sky-700 font-bold border-sky-100/50';
                                borderHover = 'hover:border-sky-400';
                                intensityLabel = 'Light Deployment';
                              } else if (count > 2 && count <= 5) {
                                cellBg = 'bg-sky-100 text-sky-800 font-extrabold border-sky-200';
                                borderHover = 'hover:border-sky-500 hover:scale-105';
                                intensityLabel = 'Moderate Deployment';
                              } else if (count > 5) {
                                cellBg = 'bg-sky-600 text-white font-extrabold border-sky-700 shadow-xs';
                                borderHover = 'hover:border-sky-800 hover:scale-105';
                                intensityLabel = 'Heavy Deployment (High-Activity Zone)';
                              }

                              return (
                                <td key={t} className="py-3 px-2 text-center relative group">
                                  <div className={`mx-auto h-9 w-14 rounded-lg flex items-center justify-center border text-xs transition-all cursor-pointer ${cellBg} ${borderHover}`}>
                                    {count}
                                    
                                    {/* Floating Interactive Hover Card */}
                                    <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 w-48 bg-slate-900 border border-slate-800 text-slate-100 rounded-xl p-3 shadow-xl z-20 opacity-0 pointer-events-none group-hover:opacity-100 transition-all duration-200 scale-95 group-hover:scale-100 text-left">
                                      <div className="font-extrabold text-[10px] text-sky-400 border-b border-slate-800 pb-1 mb-1">{t}s</div>
                                      <div className="text-[9px] text-slate-300 space-y-1 mt-1.5 font-sans leading-relaxed">
                                        <div className="truncate"><span className="text-slate-500 font-bold">Project:</span> {row.project.title}</div>
                                        <div><span className="text-slate-500 font-bold">Shifts Logged:</span> <span className={count > 0 ? "text-emerald-400 font-bold" : "text-rose-400 font-bold"}>{count}</span></div>
                                        <div><span className="text-slate-500 font-bold">Level:</span> {intensityLabel}</div>
                                      </div>
                                      {count === 0 && (
                                        <div className="mt-2 text-[8px] text-rose-400 font-extrabold bg-rose-500/10 border border-rose-500/20 p-1 rounded-md text-center flex items-center justify-center gap-1 uppercase tracking-wider">
                                          <AlertCircle className="h-2.5 w-2.5" />
                                          <span>Staffing Gap Risk</span>
                                        </div>
                                      )}
                                      {count > 5 && (
                                        <div className="mt-2 text-[8px] text-sky-400 font-extrabold bg-sky-500/10 border border-sky-500/20 p-1 rounded-md text-center flex items-center justify-center gap-1 uppercase tracking-wider animate-pulse">
                                          <TrendingUp className="h-2.5 w-2.5" />
                                          <span>High-Activity Zone</span>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </td>
                              );
                            })}
                            <td className="py-4 px-5 text-right font-mono font-bold text-slate-900 bg-slate-50/20">{row.totalCount}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile/Tablet Card-Based View for Heatmap */}
                  <div className="block lg:hidden space-y-4">
                    {heatmapData.map((row) => (
                      <div key={row.project.id} className="bg-slate-50/50 p-4 rounded-xl border border-slate-100 space-y-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <h5 className="font-bold text-slate-900 text-xs">{row.project.title}</h5>
                            <span className="text-[10px] text-slate-400">{row.project.client}</span>
                          </div>
                          <div className="bg-slate-100 px-2 py-1 rounded text-[10px] font-mono font-bold text-slate-700">
                            {row.totalCount} Shifts
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          {trades.map(t => {
                            const count = row.tradeCounts[t] || 0;
                            let badgeStyle = "bg-slate-100 text-slate-400 border-slate-200";
                            if (count > 0 && count <= 2) badgeStyle = "bg-sky-50 text-sky-700 border-sky-100";
                            else if (count > 2 && count <= 5) badgeStyle = "bg-sky-100 text-sky-800 border-sky-200";
                            else if (count > 5) badgeStyle = "bg-sky-600 text-white border-sky-700 font-bold";
                            return (
                              <div key={t} className={`flex items-center justify-between p-2 rounded-lg border ${badgeStyle}`}>
                                <span className="font-sans text-[10px] uppercase font-bold tracking-wider">{t}s</span>
                                <span className="font-mono font-bold">{count}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Heatmap Legend */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-50 p-3 rounded-xl border border-slate-100 text-[10px] text-slate-500 font-semibold font-sans">
                    <div className="flex flex-wrap items-center gap-4">
                      <span className="uppercase font-bold tracking-wider text-slate-400 text-[9px]">Legend Density:</span>
                      <div className="flex items-center gap-1">
                        <span className="h-3 w-3 rounded-md bg-slate-100 border border-slate-200 inline-block"></span>
                        <span>0 (Potential Gap)</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="h-3 w-3 rounded-md bg-sky-50 border border-sky-200/50 inline-block"></span>
                        <span>1 - 2 (Light)</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="h-3 w-3 rounded-md bg-sky-100 border border-sky-300/50 inline-block"></span>
                        <span>3 - 5 (Moderate)</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="h-3 w-3 rounded-md bg-sky-600 border border-sky-700 inline-block"></span>
                        <span>5+ (Heavy Zone)</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-[9px] text-slate-400">
                      <Info className="h-3.5 w-3.5 text-sky-500 shrink-0" />
                      <span>Interactive tiles. Hover to evaluate detailed micro-parameters.</span>
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Add worker form */}
              <div className="lg:col-span-1 bg-slate-50 rounded-2xl p-5 border border-slate-100 space-y-4">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <UserPlus className="h-4 w-4 text-sky-500" />
                  Register New Field Worker
                </h3>
                <form onSubmit={handleAddWorker} className="space-y-3.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={newWorkerName}
                      onChange={(e) => setNewWorkerName(e.target.value)}
                      placeholder="e.g. Kelvin Mulenga"
                      className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">Trade Specialization</label>
                    <select
                      value={newWorkerTrade}
                      onChange={(e) => setNewWorkerTrade(e.target.value)}
                      className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
                    >
                      <option value="Mason">Mason / Bricklayer</option>
                      <option value="Carpenter">Carpenter</option>
                      <option value="Steel Fixer">Steel Fixer</option>
                      <option value="Plumber">Plumber</option>
                      <option value="Electrician">Electrician</option>
                      <option value="General Laborer">General Laborer</option>
                      <option value="Site Security">Site Security</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">Contact Phone</label>
                    <input
                      type="text"
                      required
                      value={newWorkerPhone}
                      onChange={(e) => setNewWorkerPhone(e.target.value)}
                      placeholder="+260 9xx xxxxxx"
                      className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">Daily Wage Rate (ZMW)</label>
                    <input
                      type="number"
                      required
                      value={newWorkerRate}
                      onChange={(e) => setNewWorkerRate(e.target.value)}
                      className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">PSV License Expiry (Optional)</label>
                    <input
                      type="date"
                      value={newWorkerPSVExpiry}
                      onChange={(e) => setNewWorkerPSVExpiry(e.target.value)}
                      className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">Medical Certificate Expiry (Optional)</label>
                    <input
                      type="date"
                      value={newWorkerMedicalExpiry}
                      onChange={(e) => setNewWorkerMedicalExpiry(e.target.value)}
                      className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">Enrolled By (Engineer / Supervisor)</label>
                    <input
                      type="text"
                      required
                      value={newWorkerEnroller}
                      onChange={(e) => setNewWorkerEnroller(e.target.value)}
                      placeholder="e.g. Kelvin Banda (Civil Engineer)"
                      className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full bg-sky-500 hover:bg-sky-600 text-slate-900 font-bold py-2 rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Register Worker
                  </button>
                </form>
              </div>

              {/* Attendance Sheet & Roster */}
              <div className="lg:col-span-2 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-slate-50 p-3 rounded-xl border border-slate-200/60 shadow-3xs">
                  <div className="space-y-0.5">
                    <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <CheckSquare className="h-4 w-4 text-sky-500" />
                      Daily Attendance Register: <span className="text-sky-600 font-mono">{attendanceDate}</span>
                    </h3>
                    <p className="text-[10px] text-slate-500 font-medium">Click the button to open the professional ledger-linked register.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAttendanceRegisterModal(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-600 hover:to-indigo-700 text-white text-[11px] font-bold rounded-lg cursor-pointer shadow-3xs transition-all active:scale-95"
                    >
                      <CheckSquare className="h-3.5 w-3.5 text-sky-100" />
                      <span>Open Attendance & Balance Dialog</span>
                    </button>
                    <span className="text-[10px] bg-slate-100 text-slate-700 font-bold border border-slate-200 py-1 px-2.5 rounded-full shrink-0">
                      {state.workers?.length || 0} Workers
                    </span>
                  </div>
                </div>

                {/* Desktop-Only Tabular View */}
                <div className="hidden lg:block border border-slate-100 rounded-2xl overflow-x-auto shadow-xs">
                  <table className="w-full text-left border-collapse min-w-[1000px]">
                    <thead>
                      <tr className="bg-slate-50 text-slate-400 text-[10px] uppercase font-bold tracking-wider border-b border-slate-100">
                        <th className="p-4">Name</th>
                        <th className="p-4">Trade</th>
                        <th className="p-4">Daily Rate</th>
                        <th className="p-4">Enrolled By</th>
                        <th className="p-4">Continuous Check-In</th>
                        <th className="p-4">Roster Status</th>
                        <th className="p-4 text-center">QR Code & Credentials</th>
                        <th className="p-4">Central Payroll Stream</th>
                        <th className="p-4">Interactive Attendance Mark</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 text-xs">
                      {(state.workers || []).map((worker) => {
                        const todaysRecord = (state.attendance || []).find(
                          r => r.workerId === worker.id && r.date === attendanceDate
                        );
                        return (
                          <tr key={worker.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="p-4 font-bold text-slate-800">{worker.name}</td>
                            <td className="p-4 text-slate-600 font-medium">{worker.trade}</td>
                            <td className="p-4 font-mono font-semibold text-slate-700">{formatZMW(worker.dailyRate)}</td>
                            <td className="p-4">
                              <div className="flex flex-col">
                                <span className="font-semibold text-slate-800 text-[11px]">{worker.enrolledBy || 'Civil Engineer'}</span>
                                {worker.enrolledAt && (
                                  <span className="text-[9px] text-slate-400 font-mono">{new Date(worker.enrolledAt).toLocaleDateString()}</span>
                                )}
                              </div>
                            </td>
                            <td className="p-4">
                              <select
                                value={worker.checkedInProjectId || ''}
                                onChange={(e) => handleWorkerCheckIn(worker.id, e.target.value)}
                                className="bg-white border border-slate-200 text-slate-800 rounded-lg p-1.5 text-[11px] focus:outline-none focus:ring-1 focus:ring-sky-500 w-36 max-w-full font-medium"
                              >
                                <option value="">-- Checked Out --</option>
                                {(state.projects || []).map(p => (
                                  <option key={p.id} value={p.id}>Checked In: {p.title}</option>
                                ))}
                              </select>
                            </td>
                            <td className="p-4">
                              {todaysRecord ? (
                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                                  todaysRecord.status === 'present'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                                    : todaysRecord.status === 'late'
                                    ? 'bg-amber-50 text-amber-700 border-amber-100'
                                    : 'bg-rose-50 text-rose-700 border-rose-100'
                                }`}>
                                  {todaysRecord.status.toUpperCase()}
                                </span>
                              ) : (
                                <span className="text-slate-400 font-medium italic">Unmarked</span>
                              )}
                            </td>
                            <td className="p-4 text-center">
                              <div className="flex flex-col items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setSelectedQRWorker(worker)}
                                  className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-sky-50 text-slate-700 hover:text-sky-800 font-bold px-2.5 py-1.5 border border-slate-200 hover:border-sky-200 rounded-lg text-[10px] cursor-pointer transition-all shadow-2xs"
                                >
                                  <QrCode className="h-3.5 w-3.5 text-sky-500" />
                                  QR Badge / Scan
                                </button>
                                <div className="flex flex-col gap-0.5 w-full max-w-[125px]">
                                  {worker.psvLicenseExpiry && (
                                    <div className={`px-1.5 py-0.5 rounded text-[9px] text-center border truncate ${checkExpiryStatus(worker.psvLicenseExpiry).color}`}>
                                      PSV: {checkExpiryStatus(worker.psvLicenseExpiry).label}
                                    </div>
                                  )}
                                  {worker.medicalExpiry && (
                                    <div className={`px-1.5 py-0.5 rounded text-[9px] text-center border truncate ${checkExpiryStatus(worker.medicalExpiry).color}`}>
                                      MED: {checkExpiryStatus(worker.medicalExpiry).label}
                                    </div>
                                  )}
                                  {!worker.psvLicenseExpiry && !worker.medicalExpiry && (
                                     <span className="text-[9px] text-slate-400 italic">No expiries loaded</span>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="p-4">
                              <button
                                type="button"
                                onClick={() => {
                                  const amtStr = prompt(`Request Labor Wage central disbursement for ${worker.name} (ZMW):`, worker.dailyRate.toString());
                                  if (amtStr) {
                                    handleFileWorkerWagePayment(worker, parseFloat(amtStr));
                                  }
                                }}
                                className="bg-sky-500 hover:bg-sky-600 text-slate-900 font-bold px-2.5 py-1 rounded-lg text-[10px] cursor-pointer flex items-center gap-0.5 transition-colors"
                              >
                                <DollarSign className="h-3 w-3" />
                                File Wage Claim
                              </button>
                            </td>
                            <td className="p-4">
                              <div className="inline-flex rounded-lg border border-slate-200 overflow-hidden text-[10px]">
                                <button
                                  onClick={() => handleMarkAttendance(worker.id, 'present')}
                                  className={`px-2.5 py-1.5 font-bold border-r border-slate-200 cursor-pointer transition-colors ${
                                    todaysRecord?.status === 'present'
                                      ? 'bg-emerald-500 text-slate-950 font-black'
                                      : 'bg-white hover:bg-slate-50 text-slate-600'
                                  }`}
                                >
                                  Present
                                </button>
                                <button
                                  onClick={() => handleMarkAttendance(worker.id, 'late')}
                                  className={`px-2.5 py-1.5 font-bold border-r border-slate-200 cursor-pointer transition-colors ${
                                    todaysRecord?.status === 'late'
                                      ? 'bg-amber-500 text-slate-950 font-black'
                                      : 'bg-white hover:bg-slate-50 text-slate-600'
                                  }`}
                                >
                                  Late
                                </button>
                                <button
                                  onClick={() => handleMarkAttendance(worker.id, 'absent')}
                                  className={`px-2.5 py-1.5 font-bold cursor-pointer transition-colors ${
                                    todaysRecord?.status === 'absent'
                                      ? 'bg-rose-500 text-slate-950 font-black'
                                      : 'bg-white hover:bg-slate-50 text-slate-600'
                                  }`}
                                >
                                  Absent
                                </button>
                              </div>
                            </td>
                            <td className="p-4 text-right whitespace-nowrap space-x-1">
                              <button
                                onClick={() => setEditingItem({ id: worker.id, type: 'worker', data: worker })}
                                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-md text-[10px] cursor-pointer transition-colors"
                              >
                                Edit
                              </button>
                              {isTopStaff && (
                                <button
                                  onClick={() => handleDeleteItem('workers', worker.id)}
                                  className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-md text-[10px] cursor-pointer transition-colors"
                                >
                                  Delete
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile/Tablet Card-Based View (no horizontal sliding) */}
                <div className="block lg:hidden space-y-4">
                  {(state.workers || []).map((worker) => {
                    const todaysRecord = (state.attendance || []).find(
                      r => r.workerId === worker.id && r.date === attendanceDate
                    );
                    const expiryPsv = worker.psvLicenseExpiry ? checkExpiryStatus(worker.psvLicenseExpiry) : null;
                    const expiryMed = worker.medicalExpiry ? checkExpiryStatus(worker.medicalExpiry) : null;

                    return (
                      <div 
                        key={worker.id} 
                        className="bg-white border border-slate-150 rounded-2xl p-4 shadow-2xs space-y-3.5"
                      >
                        {/* Header: Name and Trade */}
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-bold text-slate-850 text-xs uppercase">{worker.name}</h4>
                            <span className="text-[10px] text-slate-500 font-semibold">{worker.trade}</span>
                            <div className="text-[9px] text-slate-400 font-medium mt-0.5">
                              Enrolled by: <span className="font-semibold text-sky-700">{worker.enrolledBy || 'Civil Engineer'}</span>
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <span className="font-mono text-[10px] font-bold text-slate-700 bg-slate-50 px-2 py-0.5 rounded border border-slate-100">
                              {formatZMW(worker.dailyRate)}/day
                            </span>
                            {todaysRecord ? (
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-black border uppercase ${
                                todaysRecord.status === 'present'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                                  : todaysRecord.status === 'late'
                                  ? 'bg-amber-50 text-amber-700 border-amber-100'
                                  : 'bg-rose-50 text-rose-700 border-rose-100'
                              }`}>
                                {todaysRecord.status}
                              </span>
                            ) : (
                              <span className="text-[9px] text-slate-400 font-medium italic">Unmarked</span>
                            )}
                          </div>
                        </div>

                        {/* Mid Section: Check-In Select and Actions */}
                        <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
                          <div className="space-y-1">
                            <label className="block text-[9px] font-extrabold text-slate-400 uppercase tracking-wider">Continuous Check-In</label>
                            <select
                              value={worker.checkedInProjectId || ''}
                              onChange={(e) => handleWorkerCheckIn(worker.id, e.target.value)}
                              className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-1.5 text-[11px] focus:outline-none focus:ring-1 focus:ring-sky-500 font-medium"
                            >
                              <option value="">-- Checked Out --</option>
                              {(state.projects || []).map(p => (
                                <option key={p.id} value={p.id}>Checked In: {p.title}</option>
                              ))}
                            </select>
                          </div>

                          <div className="space-y-1">
                            <label className="block text-[9px] font-extrabold text-slate-400 uppercase tracking-wider">Credentials & Badges</label>
                            <button
                              type="button"
                              onClick={() => setSelectedQRWorker(worker)}
                              className="w-full inline-flex items-center justify-center gap-1.5 bg-slate-100 hover:bg-sky-50 text-slate-700 hover:text-sky-800 font-bold px-2 py-1.5 border border-slate-200 hover:border-sky-200 rounded-lg text-[10px] cursor-pointer transition-all shadow-2xs"
                            >
                              <QrCode className="h-3.5 w-3.5 text-sky-500" />
                              QR / Scan Badge
                            </button>
                          </div>
                        </div>

                        {/* Expiry Statuses if they exist */}
                        {(expiryPsv || expiryMed) && (
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {expiryPsv && (
                              <div className={`px-2 py-0.5 rounded text-[9px] font-semibold border truncate ${expiryPsv.color}`}>
                                PSV Expiry: {expiryPsv.label}
                              </div>
                            )}
                            {expiryMed && (
                              <div className={`px-2 py-0.5 rounded text-[9px] font-semibold border truncate ${expiryMed.color}`}>
                                MED Expiry: {expiryMed.label}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Wage Claims Row */}
                        <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between gap-2">
                          <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Payroll stream</div>
                          <button
                            type="button"
                            onClick={() => {
                              const amtStr = prompt(`Request Labor Wage central disbursement for ${worker.name} (ZMW):`, worker.dailyRate.toString());
                              if (amtStr) {
                                handleFileWorkerWagePayment(worker, parseFloat(amtStr));
                              }
                            }}
                            className="bg-sky-500 hover:bg-sky-600 text-slate-900 font-bold px-3 py-1.5 rounded-lg text-[10px] cursor-pointer inline-flex items-center gap-1 transition-colors"
                          >
                            <DollarSign className="h-3.5 w-3.5" />
                            File Wage Claim
                          </button>
                        </div>

                        {/* Interactive Attendance Mark */}
                        <div className="space-y-1 pt-1.5 border-t border-slate-100">
                          <label className="block text-[9px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">Interactive Attendance Mark</label>
                          <div className="grid grid-cols-3 rounded-lg border border-slate-200 overflow-hidden text-[10px]">
                            <button
                              onClick={() => handleMarkAttendance(worker.id, 'present')}
                              className={`py-2 font-bold text-center cursor-pointer border-r border-slate-200 transition-colors ${
                                todaysRecord?.status === 'present'
                                  ? 'bg-emerald-500 text-slate-950 font-black'
                                  : 'bg-white hover:bg-slate-50 text-slate-600'
                              }`}
                            >
                              Present
                            </button>
                            <button
                              onClick={() => handleMarkAttendance(worker.id, 'late')}
                              className={`py-2 font-bold text-center cursor-pointer border-r border-slate-200 transition-colors ${
                                todaysRecord?.status === 'late'
                                  ? 'bg-amber-500 text-slate-950 font-black'
                                  : 'bg-white hover:bg-slate-50 text-slate-600'
                              }`}
                            >
                              Late
                            </button>
                            <button
                              onClick={() => handleMarkAttendance(worker.id, 'absent')}
                              className={`py-2 font-bold text-center cursor-pointer transition-colors ${
                                todaysRecord?.status === 'absent'
                                  ? 'bg-rose-500 text-slate-950 font-black'
                                  : 'bg-white hover:bg-slate-50 text-slate-600'
                              }`}
                            >
                              Absent
                            </button>
                          </div>
                        </div>

                        {/* Edit & Delete Action Buttons */}
                        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                          <button
                            onClick={() => setEditingItem({ id: worker.id, type: 'worker', data: worker })}
                            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-[10px] cursor-pointer transition-colors"
                          >
                            Edit
                          </button>
                          {isTopStaff && (
                            <button
                              onClick={() => handleDeleteItem('workers', worker.id)}
                              className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-lg text-[10px] cursor-pointer transition-colors"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {(state.workers || []).length === 0 && (
                    <div className="bg-slate-50 rounded-2xl p-8 border border-slate-100 text-center text-slate-400 font-medium text-xs">
                      No personnel currently registered. Use the register form to begin.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== SITE DIARY, VISITORS & SAFETY ==================== */}
        {activeSubTab === 'site_logs' && (
          <div className="space-y-6 animate-fade-in">
            {/* Header Row & AI daily summary button */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-gradient-to-r from-sky-50 to-indigo-50/40 p-4.5 rounded-2xl border border-sky-100 shadow-3xs">
              <div>
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  <BookOpen className="h-4 w-4 text-sky-600" />
                  Construction Site Logs & Daily Intelligence
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Analyze today's logs, safety audits, and weather projections to plan site activity with precision.
                </p>
              </div>
              <button
                onClick={handleGenerateDailySummary}
                className="flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-600 hover:to-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer transition-all hover:shadow-sm shrink-0 active:scale-95"
              >
                <Sparkles className="h-3.5 w-3.5 text-sky-200 animate-pulse" />
                <span>Generate Daily Summary Report</span>
              </button>
            </div>

            {/* 5-Day Weather Forecast Widget */}
            <div className="bg-white p-4.5 rounded-2xl border border-slate-200/80 shadow-3xs space-y-3">
              <div className="flex justify-between items-center">
                <div>
                  <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                    <Sun className="h-4 w-4 text-amber-500 animate-spin-slow" />
                    5-Day Regional Weather Forecast & Work Planning
                  </h4>
                  <p className="text-[10px] text-slate-400">Predicted atmospheric conditions and suitability directives for site foremen</p>
                </div>
                <span className="text-[9px] font-mono font-bold bg-amber-50 text-amber-700 px-2.5 py-1 rounded-full border border-amber-150">
                  Lusaka-Kafue Metro Grid
                </span>
              </div>

              <span className="text-[10px] font-mono text-slate-400 block mb-1">
                {now.toLocaleString('en-GB', { dateStyle: 'full', timeStyle: 'short' })}
              </span>

              {/* Forecast Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-3.5">
                {forecast.map((w, idx) => {
                  const isSunny = w.condition === 'Clear & Sunny' || w.condition === 'Clear Skies';
                  const isCloudy = w.condition === 'Partly Cloudy';
                  const isRain = w.condition === 'Showers Likely';
                  const isLightning = w.condition === 'T-Storms Risk';
                  const color = isSunny ? 'text-amber-500' : isCloudy ? 'text-slate-400' : isRain ? 'text-sky-400' : 'text-indigo-500';

                  return (
                    <div key={idx} className="bg-slate-50/50 hover:bg-slate-50 border border-slate-150 rounded-xl p-3 flex flex-col justify-between transition-all duration-200">
                      <div>
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-xs font-bold text-slate-800">{w.label}</span>
                          </div>
                          {isSunny && <Sun className={`h-5 w-5 ${color}`} />}
                          {isCloudy && <Cloud className={`h-5 w-5 ${color}`} />}
                          {isRain && <CloudRain className={`h-5 w-5 ${color}`} />}
                          {isLightning && <CloudLightning className={`h-5 w-5 ${color}`} />}
                        </div>
                        <div className="mt-2">
                          <span className="text-xs font-bold text-slate-700 block">{w.condition}</span>
                          <span className="text-[10px] font-mono text-slate-400 font-medium block">
                            {w.high}°C / {w.low}°C
                          </span>
                        </div>
                      </div>
                      <div className="mt-2.5 pt-2 border-t border-slate-100">
                        <div className="flex items-center gap-1 text-[9px] font-mono text-slate-400 mb-1">
                          <Wind className="h-3 w-3 shrink-0 text-slate-400" />
                          <span>Wind: {w.wind} km/h</span>
                        </div>
                        <p className="text-[9px] text-slate-500 leading-normal italic font-sans font-medium">
                          {w.directive}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Visual Analytics Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 bg-slate-50/50 p-6 rounded-2xl border border-slate-100 shadow-2xs">
              <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-100 shadow-3xs space-y-3">
                <h4 className="font-bold text-slate-800 text-xs">Site Diaries Submitted per Project</h4>
                <p className="text-[10px] text-slate-400">Total operational diary logs submitted across construction sites</p>
                <div className="h-44 w-full font-mono text-[10px]">
                  {diariesProjectData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={diariesProjectData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="name" stroke="#94a3b8" />
                        <YAxis stroke="#94a3b8" />
                        <Tooltip />
                        <Bar dataKey="count" fill="#3b82f6" name="Diary Logs" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-400 font-sans">No diaries submitted yet</div>
                  )}
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-3xs flex flex-col justify-between">
                <div>
                  <h4 className="font-bold text-slate-800 text-xs mb-0.5">Recorded Weather Conditions</h4>
                  <p className="text-[10px] text-slate-400 mb-2">Access & conditions breakdown across log submissions</p>
                </div>
                <div className="h-32 w-full font-mono text-[10px] flex items-center justify-center relative">
                  {weatherData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsPieChart>
                        <Pie
                          data={weatherData}
                          cx="50%"
                          cy="50%"
                          innerRadius={25}
                          outerRadius={45}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {weatherData.map((entry, idx) => (
                            <Cell key={`cell-${idx}`} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value, name) => [`${value} Logs`, name]} />
                      </RechartsPieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="text-slate-400 font-sans">No weather records found</div>
                  )}
                </div>
                <div className="flex flex-wrap justify-center gap-x-2.5 gap-y-1 text-[9px] font-semibold text-slate-500 mt-2">
                  {weatherData.slice(0, 4).map((entry, idx) => (
                    <span key={entry.name} className="flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full inline-block" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}></span>
                      {entry.name} ({entry.value})
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* Daily Site Diary Column */}
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <BookOpen className="h-4.5 w-4.5 text-sky-500" />
                    Foreman site Diary: <span className="text-sky-600 font-mono font-bold">{attendanceDate}</span>
                  </h3>

                  {/* Sub Tab Buttons */}
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setDiarySubTab('log')}
                      className={`px-3 py-1.5 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                        diarySubTab === 'log' ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      📝 Log Form
                    </button>
                    <button
                      type="button"
                      onClick={() => setDiarySubTab('voice')}
                      className={`px-3 py-1.5 text-[10px] font-bold rounded-lg transition-all cursor-pointer relative ${
                        diarySubTab === 'voice' ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      🎙️ Voice & Sync
                      {voiceReports.filter(v => v.syncStatus === 'pending').length > 0 && (
                        <span className="absolute -top-1 -right-1 bg-amber-500 text-white rounded-full text-[8px] h-3.5 w-3.5 flex items-center justify-center font-black animate-pulse">
                          {voiceReports.filter(v => v.syncStatus === 'pending').length}
                        </span>
                      )}
                    </button>
                  </div>
                </div>

                {diarySubTab === 'log' ? (
                  <form onSubmit={handleAddDiary} className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-4 animate-fade-in">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="col-span-2">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Weather conditions</label>
                        <div className="flex flex-wrap gap-1.5 p-1.5 bg-white border border-slate-200 rounded-xl">
                          {[
                            { name: 'Sunny', icon: Sun, color: 'text-amber-500 bg-amber-50 border-amber-200' },
                            { name: 'Rainy', icon: CloudRain, color: 'text-blue-500 bg-blue-50 border-blue-200' },
                            { name: 'Windy', icon: Wind, color: 'text-teal-500 bg-teal-50 border-teal-200' },
                            { name: 'Cloudy', icon: Cloud, color: 'text-slate-500 bg-slate-50 border-slate-200' },
                            { name: 'Stormy', icon: CloudLightning, color: 'text-purple-500 bg-purple-50 border-purple-200' }
                          ].map((w) => {
                            const Icon = w.icon;
                            const isSelected = newDiaryWeather === w.name;
                            return (
                              <button
                                key={w.name}
                                type="button"
                                onClick={() => setNewDiaryWeather(w.name)}
                                className={`flex-1 min-w-[70px] inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                                  isSelected 
                                    ? `${w.color} shadow-xs border-2` 
                                    : 'text-slate-500 bg-white hover:bg-slate-50 border-slate-150'
                                }`}
                              >
                                <Icon className="h-4 w-4 shrink-0" />
                                <span>{w.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div className="col-span-2">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Access / Site Conditions</label>
                        <input
                          type="text"
                          required
                          value={newDiaryConditions}
                          onChange={(e) => setNewDiaryConditions(e.target.value)}
                          className="w-full bg-white border border-slate-200 text-slate-800 rounded-xl p-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Daily Progress summary</label>
                        <button
                          type="button"
                          onClick={() => startVoiceInput('diary')}
                          className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border transition-all cursor-pointer ${
                            isListeningDiary 
                              ? 'bg-rose-500 text-white animate-pulse border-rose-600' 
                              : 'bg-sky-50 text-sky-700 hover:bg-sky-100 border-sky-200'
                          }`}
                        >
                          <span>{isListeningDiary ? '🔴 Recording...' : '🎙️ Log Hands-free'}</span>
                        </button>
                      </div>
                      <textarea
                        required
                        value={newDiaryProgress}
                        onChange={(e) => setNewDiaryProgress(e.target.value)}
                        placeholder="Specify material laid, work volume completed, concrete poured, etc."
                        className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none h-20"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Challenges or Delays</label>
                      <input
                        type="text"
                        value={newDiaryChallenges}
                        onChange={(e) => setNewDiaryChallenges(e.target.value)}
                        className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full bg-sky-500 hover:bg-sky-600 text-slate-900 font-bold py-2 rounded-xl text-xs transition-colors cursor-pointer"
                    >
                      Save Diary Entry
                    </button>
                  </form>
                ) : (
                  <div className="space-y-4 bg-slate-50 p-5 rounded-2xl border border-slate-100 animate-fade-in">
                    
                    {/* Active Audio Dictation Tool */}
                    <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-xs">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">Live Dictation Tool</span>
                        {isRecording && (
                          <span className="flex items-center gap-1.5 text-xs font-bold text-rose-600 animate-pulse">
                            <span className="h-2 w-2 rounded-full bg-rose-600"></span>
                            {Math.floor(recordingSeconds / 60)}:{(recordingSeconds % 60).toString().padStart(2, '0')}
                          </span>
                        )}
                      </div>

                      {isRecording ? (
                        <div className="flex flex-col items-center justify-center p-4 space-y-3">
                          <div className="flex space-x-1.5 items-center justify-center h-8">
                            <div className="w-1.5 bg-rose-500 rounded animate-bounce h-5" style={{ animationDelay: '0ms' }} />
                            <div className="w-1.5 bg-rose-500 rounded animate-bounce h-8" style={{ animationDelay: '150ms' }} />
                            <div className="w-1.5 bg-rose-500 rounded animate-bounce h-6" style={{ animationDelay: '300ms' }} />
                            <div className="w-1.5 bg-rose-500 rounded animate-bounce h-7" style={{ animationDelay: '450ms' }} />
                            <div className="w-1.5 bg-rose-500 rounded animate-bounce h-4" style={{ animationDelay: '600ms' }} />
                          </div>
                          <p className="text-[11px] font-semibold text-slate-500 font-sans text-center">Recording foreman dictation... Speak clearly to transcribe.</p>
                          <button
                            type="button"
                            onClick={stopRecordingVoice}
                            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow cursor-pointer transition-all"
                          >
                            Stop Dictation & Transcribe
                          </button>
                        </div>
                      ) : recordedAudioUrl ? (
                        <div className="space-y-3 animate-fade-in">
                          <audio src={recordedAudioUrl} controls className="w-full h-9 rounded-lg" />
                          
                          <div>
                            <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">Parsed Transcription (Editable)</label>
                            <textarea
                              value={recordedTranscript}
                              onChange={(e) => setRecordedTranscript(e.target.value)}
                              placeholder="Listening for speech results..."
                              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-700 focus:ring-1 focus:ring-sky-500 font-medium"
                              rows={3}
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => handleSaveVoiceReport(true)}
                              className="w-full py-2 bg-sky-500 hover:bg-sky-600 text-slate-900 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm transition-colors"
                            >
                              📢 Broadcast Feed
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveVoiceReport(false)}
                              className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer border border-slate-200 transition-colors"
                            >
                              💾 Save to listen & broadcast later
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={startRecordingVoice}
                          className="w-full py-4 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 rounded-xl flex flex-col items-center justify-center gap-2 transition-all cursor-pointer shadow-2xs group"
                        >
                          <div className="p-3 bg-indigo-600 text-white rounded-full group-hover:scale-110 transition-transform shadow">
                            <Mic className="h-5 w-5" />
                          </div>
                          <div>
                            <span className="text-xs font-bold block text-slate-800">Dictate Report On-the-go</span>
                            <span className="text-[10px] text-slate-400 font-sans block">Mic dictation transcribes speech automatically</span>
                          </div>
                        </button>
                      )}
                    </div>

                    {/* Dedicated 'Sync Status' View */}
                    <div className="space-y-3">
                      <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center justify-between">
                        <span>🎙️ Local Voice Reports & Sync Status</span>
                        <span className="text-slate-500 lowercase font-sans font-normal">Offline database records</span>
                      </h4>

                      {voiceReports.length === 0 ? (
                        <div className="text-center py-6 bg-white rounded-xl border border-dashed border-slate-200 text-xs text-slate-400">
                          No voice memos logged. Press Record above to begin.
                        </div>
                      ) : (
                        <div className="space-y-2.5 max-h-[250px] overflow-y-auto pr-1">
                          {voiceReports.map((report) => (
                            <div key={report.id} className="bg-white border border-slate-150 p-3.5 rounded-xl shadow-2xs space-y-2.5">
                              <div className="flex justify-between items-start gap-2">
                                <div>
                                  <span className="text-[11px] font-bold text-slate-800 block">Dictation by {report.foremanName}</span>
                                  <span className="text-[10px] text-slate-400 font-mono block">{report.date} • Duration {report.duration}</span>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  {report.syncStatus === 'pending' ? (
                                    <span className="px-2 py-0.5 bg-amber-50 border border-amber-100 text-amber-700 rounded text-[9px] font-extrabold uppercase animate-pulse">
                                      pending / local
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded text-[9px] font-extrabold uppercase">
                                      synced
                                    </span>
                                  )}
                                  <button
                                    onClick={() => handleDeleteVoiceReport(report.id, report.syncStatus)}
                                    className="p-1 text-slate-400 hover:text-rose-600 hover:bg-slate-50 rounded transition-colors"
                                    title="Delete Recording"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>

                              <p className="text-xs text-slate-600 bg-slate-50 p-2 rounded-lg italic font-medium leading-relaxed">
                                "{report.transcript}"
                              </p>

                              {/* Playback Audio for both Synced and Pending reports */}
                              {report.audioData && (
                                <div className="pt-1">
                                  <audio src={report.audioData} controls className="w-full h-8 rounded-md" />
                                </div>
                              )}

                              {report.syncStatus === 'pending' && (
                                <button
                                  type="button"
                                  onClick={() => handleRetryUpload(report)}
                                  className="w-full py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold rounded-lg text-[10px] uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer shadow-3xs transition-colors"
                                >
                                  <RefreshCw className="h-3 w-3" />
                                  <span>Retry Upload / Broadcast Now</span>
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Render diaries list */}
                <div className="space-y-3 mt-4">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Diary Log Feed</h4>
                  {(state.siteDiary || []).map((log) => (
                    <div key={log.id} className="border border-slate-100 rounded-xl p-4 hover:border-slate-200 transition-colors">
                      <div className="flex justify-between items-start text-xs mb-1.5">
                        <span className="font-bold text-slate-800">Date: {log.date}</span>
                        <span className="font-mono text-slate-400">ID: {log.id}</span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed font-medium">{log.progressSummary}</p>
                      <div className="mt-2.5 flex items-center gap-3 text-[10px] text-slate-500 font-semibold bg-slate-50 p-2 rounded-lg">
                        <span>🌤️ {log.weather}</span>
                        <span>⚠️ Challenge: {log.challenges}</span>
                      </div>
                      <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setEditingItem({ id: log.id, type: 'sitediary', data: log })}
                            className="py-1 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[9px] rounded-lg cursor-pointer transition-colors"
                          >
                            Edit
                          </button>
                          {isTopStaff && (
                            <button
                              onClick={() => handleDeleteItem('sitediary', log.id)}
                              className="py-1 px-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[9px] rounded-lg cursor-pointer transition-colors"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                        {log.signature ? (
                          <div className="flex items-center gap-2">
                            <span className="text-[9px] text-slate-400 font-bold uppercase">Signed:</span>
                            <img src={log.signature} className="h-6 object-contain bg-slate-50 border border-slate-200 rounded p-0.5" alt="Foreman Signature" />
                          </div>
                        ) : (
                          <button
                            onClick={() => setSigningItem({ id: log.id, type: 'diary', title: `Site diary: ${log.date}` })}
                            className="py-1 px-2.5 bg-sky-50 hover:bg-sky-100 border border-sky-100 text-sky-700 font-bold text-[9px] rounded-lg cursor-pointer"
                          >
                            ✍ Sign Diary Entry
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Safety Logs & Visitors List */}
              <div className="space-y-6">
                
                {/* Safety section */}
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <ShieldAlert className="h-4.5 w-4.5 text-rose-500" />
                    Safety & Hazard Inspections
                  </h3>
                  <form onSubmit={handleAddSafetyReport} className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Inspector</label>
                        <input
                          type="text"
                          required
                          value={newSafetyInspector}
                          onChange={(e) => setNewSafetyInspector(e.target.value)}
                          className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Severity</label>
                        <select
                          value={newSafetySeverity}
                          onChange={(e) => setNewSafetySeverity(e.target.value as any)}
                          className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none"
                        >
                          <option value="low">Low - Minor issue</option>
                          <option value="medium">Medium - Action required</option>
                          <option value="high">High - Stop Work warning</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Hazards Identified</label>
                        <button
                          type="button"
                          onClick={() => startVoiceInput('safety')}
                          className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border transition-all cursor-pointer ${
                            isListeningSafety 
                              ? 'bg-rose-500 text-white animate-pulse border-rose-600' 
                              : 'bg-sky-50 text-sky-700 hover:bg-sky-100 border-sky-200'
                          }`}
                        >
                          <span>{isListeningSafety ? '🔴 Recording...' : '🎙️ Log Hands-free'}</span>
                        </button>
                      </div>
                      <input
                        type="text"
                        required
                        value={newSafetyHazards}
                        onChange={(e) => setNewSafetyHazards(e.target.value)}
                        placeholder="e.g. Scaffolding lacking intermediate kickboards"
                        className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Accidents / Incidents</label>
                        <input
                          type="text"
                          value={newSafetyIncidents}
                          onChange={(e) => setNewSafetyIncidents(e.target.value)}
                          className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Resolution Plan</label>
                        <input
                          type="text"
                          value={newSafetyPlan}
                          onChange={(e) => setNewSafetyPlan(e.target.value)}
                          placeholder="Corrective actions initiated..."
                          className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="w-full bg-rose-500 hover:bg-rose-600 text-slate-900 font-bold py-2 rounded-xl text-xs transition-colors cursor-pointer"
                    >
                      Log Safety Audit
                    </button>
                  </form>

                  <div className="space-y-2 mt-2">
                    {(state.safetyReports || []).map(rep => (
                      <div key={rep.id} className="border border-slate-100 rounded-xl p-3 bg-white flex justify-between items-start text-xs">
                        <div>
                          <p className="font-bold text-slate-800 flex items-center gap-1.5">
                            <span className={`h-2 w-2 rounded-full ${rep.severity === 'high' ? 'bg-rose-500' : rep.severity === 'medium' ? 'bg-amber-500' : 'bg-emerald-500'}`}></span>
                            Hazard: {rep.hazardsIdentified}
                          </p>
                          <p className="text-slate-500 text-[10px] mt-0.5">Inspector: {rep.inspectorName} | Status: <span className="text-emerald-600 font-bold">{rep.status}</span></p>
                          {rep.resolutionPlan && <p className="text-[10px] text-slate-600 font-mono mt-1">Resolution: {rep.resolutionPlan}</p>}
                          
                          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => setEditingItem({ id: rep.id, type: 'safetyreport', data: rep })}
                                className="py-1 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[9px] rounded-lg cursor-pointer transition-colors"
                              >
                                Edit
                              </button>
                              {isTopStaff && (
                                <button
                                  onClick={() => handleDeleteItem('safetyreports', rep.id)}
                                  className="py-1 px-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[9px] rounded-lg cursor-pointer transition-colors"
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                            {rep.signature ? (
                              <div className="flex items-center gap-2">
                                <span className="text-[9px] text-slate-400 font-bold uppercase">Digitally Signed:</span>
                                <img src={rep.signature} className="h-6 object-contain bg-slate-50 border border-slate-200 rounded p-0.5" alt="Inspector signature" />
                              </div>
                            ) : (
                              <button
                                onClick={() => setSigningItem({ id: rep.id, type: 'safety', title: `Safety report: ${rep.hazardsIdentified}` })}
                                className="py-1 px-2.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-bold text-[9px] rounded-lg cursor-pointer"
                              >
                                ✍ Affix Inspector Signature
                              </button>
                            )}
                          </div>
                        </div>
                        <span className="text-[10px] font-semibold text-slate-400">{rep.date}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Visitors section: Site & Office Visitors */}
                <div className="space-y-4 border-t border-slate-100 pt-6">
                  <SharePrintUploadDownloadToolbar
                    title="Site & Office Visitors Registry"
                    data={state.visitors || []}
                    onUpload={handleUploadVisitors}
                    onUpdateItem={handleUpdateVisitor}
                    fields={[
                      { key: 'visitorType', label: 'Visitor Type (site/office)', type: 'string' },
                      { key: 'name', label: 'Visitor Name', type: 'string' },
                      { key: 'company', label: 'Company', type: 'string' },
                      { key: 'phone', label: 'Phone', type: 'string' },
                      { key: 'location', label: 'Location / Site', type: 'string' },
                      { key: 'purpose', label: 'Purpose', type: 'string' },
                      { key: 'contactPerson', label: 'Host / Escort', type: 'string' },
                      { key: 'date', label: 'Visit Date', type: 'string' },
                      { key: 'timeIn', label: 'Time In', type: 'string' },
                      { key: 'timeOut', label: 'Time Out', type: 'string' }
                    ]}
                    customCsvTemplate="Visitor Type,Visitor Name,Company,Phone,Location,Purpose,Host,Date,Time In,Time Out"
                  />
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      <Users className="h-4.5 w-4.5 text-sky-500" />
                      Site & Office Visitors Registry Logbook
                    </h3>
                    <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => setVisitorFilterTab('all')}
                        className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${visitorFilterTab === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-700'}`}
                      >
                        All ({(state.visitors || []).length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setVisitorFilterTab('site')}
                        className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${visitorFilterTab === 'site' ? 'bg-amber-500 text-white shadow-xs' : 'text-slate-500 hover:text-slate-700'}`}
                      >
                        Site Visitors ({(state.visitors || []).filter(v => (v.visitorType || 'site') === 'site').length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setVisitorFilterTab('office')}
                        className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${visitorFilterTab === 'office' ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-500 hover:text-slate-700'}`}
                      >
                        Office Visitors ({(state.visitors || []).filter(v => v.visitorType === 'office').length})
                      </button>
                    </div>
                  </div>

                  <form onSubmit={handleAddVisitor} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Visitor Category</label>
                      <select
                        value={newVisitorType}
                        onChange={(e) => {
                          const val = e.target.value as 'site' | 'office';
                          setNewVisitorType(val);
                          setNewVisitorLocation(val === 'office' ? 'HQ Northmead Lusaka' : 'Main Construction Site');
                        }}
                        className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs font-semibold"
                      >
                        <option value="site">Site Visitor (Project Field)</option>
                        <option value="office">Office Visitor (Headquarters)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Visitor Name *</label>
                      <input
                        type="text"
                        placeholder="Full Name"
                        value={newVisitorName}
                        onChange={(e) => setNewVisitorName(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Company / Organization *</label>
                      <input
                        type="text"
                        placeholder="Company Name"
                        value={newVisitorCompany}
                        onChange={(e) => setNewVisitorCompany(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Phone Number</label>
                      <input
                        type="text"
                        placeholder="+260 97X XXX XXX"
                        value={newVisitorPhone}
                        onChange={(e) => setNewVisitorPhone(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Location / Site</label>
                      <input
                        type="text"
                        placeholder={newVisitorType === 'office' ? 'HQ Reception / Boardroom' : 'Project Site Name'}
                        value={newVisitorLocation}
                        onChange={(e) => setNewVisitorLocation(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Host / Person Visited</label>
                      <input
                        type="text"
                        placeholder="Host Staff Name"
                        value={newVisitorContact}
                        onChange={(e) => setNewVisitorContact(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2 lg:col-span-1">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Purpose of Visit</label>
                      <input
                        type="text"
                        placeholder="Inspection, Delivery, Tender Meeting..."
                        value={newVisitorPurpose}
                        onChange={(e) => setNewVisitorPurpose(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Time In</label>
                        <input
                          type="time"
                          value={newVisitorTimeIn}
                          onChange={(e) => setNewVisitorTimeIn(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Expected Out</label>
                        <input
                          type="time"
                          value={newVisitorTimeOut}
                          onChange={(e) => setNewVisitorTimeOut(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs font-mono"
                        />
                      </div>
                    </div>
                    <div className="flex items-end">
                      <button
                        type="submit"
                        className="w-full bg-sky-500 hover:bg-sky-600 text-slate-900 font-bold py-2 px-4 rounded-xl text-xs transition-colors cursor-pointer"
                      >
                        Record {newVisitorType === 'office' ? 'Office' : 'Site'} Visitor Entry
                      </button>
                    </div>
                  </form>

                  <div className="bg-white rounded-xl border border-slate-100 divide-y divide-slate-100 overflow-hidden">
                    {(() => {
                      const filteredVisitors = (state.visitors || []).filter(v => {
                        if (visitorFilterTab === 'all') return true;
                        return (v.visitorType || 'site') === visitorFilterTab;
                      });
                      if (filteredVisitors.length === 0) {
                        return (
                          <div className="p-8 text-center text-xs text-slate-400">
                            No {visitorFilterTab === 'all' ? '' : `${visitorFilterTab} `}visitors recorded yet.
                          </div>
                        );
                      }
                      return filteredVisitors.map(v => {
                        const isOffice = v.visitorType === 'office';
                        const isCheckedOut = v.status === 'checked_out';
                        return (
                          <div key={v.id} className="p-3.5 text-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 hover:bg-slate-50/60">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${isOffice ? 'bg-sky-100 text-sky-800 border border-sky-200' : 'bg-amber-100 text-amber-800 border border-amber-200'}`}>
                                  {isOffice ? 'Office Visitor' : 'Site Visitor'}
                                </span>
                                <span className="font-bold text-slate-900 text-sm">{v.name}</span>
                                <span className="text-slate-500 font-medium">({v.company})</span>
                                <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${isCheckedOut ? 'bg-slate-100 text-slate-600' : 'bg-emerald-100 text-emerald-700'}`}>
                                  {isCheckedOut ? 'Checked Out' : 'On Premises'}
                                </span>
                              </div>
                              <div className="text-xs text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
                                <span><strong>Purpose:</strong> {v.purpose || 'General Visit'}</span>
                                <span><strong>Host/Escort:</strong> {v.contactPerson || 'Reception'}</span>
                                {v.location && <span><strong>Location:</strong> {v.location}</span>}
                                {v.phone && <span className="font-mono"><strong>Phone:</strong> {v.phone}</span>}
                              </div>
                              <div className="flex items-center gap-3 pt-1">
                                {!isCheckedOut && (
                                  <button
                                    type="button"
                                    onClick={() => handleCheckOutVisitor(v)}
                                    className="text-[10px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded cursor-pointer"
                                  >
                                    Check Out Now
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setEditingItem({ id: v.id, type: 'visitor', data: v })}
                                  className="text-[10px] font-bold text-sky-600 hover:underline cursor-pointer"
                                >
                                  Edit Details
                                </button>
                                {isTopStaff && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteItem('visitors', v.id)}
                                    className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                                  >
                                    Delete
                                  </button>
                                )}
                              </div>
                            </div>
                            <div className="flex flex-col items-end shrink-0">
                              <span className="text-[11px] bg-slate-100 text-slate-700 font-mono font-bold py-1 px-2.5 rounded-lg">
                                {v.timeIn} – {v.timeOut || 'Active'}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono mt-1">{v.date}</span>
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>
                </div>

              </div>
            </div>
          </div>
        )}

        {/* ==================== SUBCONTRACTS & SPARE PARTS ==================== */}
        {activeSubTab === 'subcontracts_spares' && (
          <div className="space-y-8">
            {/* AI Spare Parts Bulk Importer Box */}
            <div className="bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-950/20 dark:to-purple-950/20 border border-indigo-150 dark:border-indigo-900/40 rounded-2xl p-5 space-y-4 shadow-xs">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-extrabold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5 uppercase tracking-wide font-sans">
                    ✨ AI Spare Parts Inventory Bulk Importer (CSV & PDF)
                  </h3>
                  <p className="text-xs text-indigo-700/80 dark:text-slate-400 mt-1">
                    Instantly load dozens of spare parts. Upload any inventory sheet, machine parts PDF catalogue, or CSV list, and Gemini AI will parse, reconcile, and register all parts into your stock inventory ledger.
                  </p>
                </div>
                <span className="text-[10px] font-bold bg-indigo-600 text-white px-2 py-0.5 rounded-full font-mono uppercase">
                  AI Stock Parser
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                <div className="md:col-span-2">
                  <label className="relative flex flex-col items-center justify-center border-2 border-dashed border-indigo-200 dark:border-indigo-900/40 hover:border-indigo-500 hover:bg-indigo-50/10 dark:hover:bg-indigo-950/20 bg-white dark:bg-slate-900/40 rounded-xl p-5 cursor-pointer text-center transition-all duration-200 active:scale-[0.98] focus-within:ring-2 focus-within:ring-indigo-500 group shadow-xs select-none min-h-[110px]">
                    <input
                      type="file"
                      accept=".csv,application/pdf"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleBulkImport('spareParts', file);
                      }}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                      disabled={importLoading}
                    />
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        {importLoading ? 'Analyzing inventory sheets...' : 'Choose or drop spare parts list PDF / CSV'}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        Auto-detects part names, stock quantities, numbers, and units
                      </p>
                    </div>
                  </label>
                </div>

                <div className="space-y-1.5">
                  {importLoading && (
                    <div className="flex items-center space-x-2 text-indigo-600 dark:text-indigo-400 font-bold text-xs animate-pulse bg-white dark:bg-slate-900/85 p-3 rounded-xl border border-indigo-100 dark:border-indigo-950">
                      <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                      <span>AI parsing stock columns...</span>
                    </div>
                  )}

                  {importError && (
                    <div className="p-3 bg-rose-50 dark:bg-rose-950/25 border border-rose-150 dark:border-rose-900/40 text-rose-600 dark:text-rose-400 rounded-xl text-xs font-semibold leading-normal">
                      ⚠️ {importError}
                    </div>
                  )}

                  {importSuccess && (
                    <div className="p-3 bg-emerald-50 dark:bg-emerald-950/25 border border-emerald-150 dark:border-emerald-900/40 text-emerald-600 dark:text-emerald-400 rounded-xl text-xs font-semibold leading-normal">
                      ✅ {importSuccess}
                    </div>
                  )}

                  {!importLoading && !importError && !importSuccess && (
                    <div className="p-3 bg-slate-50/50 dark:bg-slate-900/30 rounded-xl text-[11px] text-slate-400 italic text-center">
                      Ready to stream bulk spare parts inventory.
                    </div>
                  )}
                </div>
              </div>

              {bulkImportDoc && bulkImportDoc.type === 'spareParts' && (
                <div className="bg-slate-900 rounded-xl p-4 border border-indigo-500/30 text-white space-y-3 mt-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <div className="flex items-center gap-2">
                      <FileText className="h-5 w-5 text-indigo-400" />
                      <span className="font-bold text-xs">{bulkImportDoc.name} ({bulkImportDoc.count} spare parts catalogued with full quality preserved)</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => window.open(bulkImportDoc.url, '_blank')}
                      className="text-xs text-sky-400 hover:text-sky-300 font-bold underline cursor-pointer"
                    >
                      View Original Fullscreen ↗
                    </button>
                  </div>
                  {bulkImportDoc.isPdf ? (
                    <object data={bulkImportDoc.url} type="application/pdf" className="w-full h-64 rounded-lg bg-white border border-slate-800" />
                  ) : (
                    <div className="p-3 bg-slate-950 rounded-lg text-emerald-400 font-mono text-[11px] max-h-40 overflow-y-auto">
                      {JSON.stringify(bulkImportDoc.items, null, 2)}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Visual Analytics Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 bg-slate-50/50 p-6 rounded-2xl border border-slate-100 shadow-2xs">
              <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-3xs space-y-3">
                <h4 className="font-bold text-slate-800 text-xs">Subcontracts Financial Standings</h4>
                <p className="text-[10px] text-slate-400">Total Contract Value versus Amount Paid per subcontractor (ZMW)</p>
                <div className="h-44 w-full font-mono text-[10px]">
                  {subcontractsData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={subcontractsData} margin={{ top: 5, right: 5, left: -15, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="name" stroke="#94a3b8" />
                        <YAxis stroke="#94a3b8" />
                        <Tooltip formatter={(val) => `${parseFloat(val as string).toLocaleString()} ZMW`} />
                        <Legend />
                        <Bar dataKey="Contract Value" fill="#6366f1" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="Amount Paid" fill="#10b981" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-400 font-sans">No subcontract records found</div>
                  )}
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-3xs space-y-3">
                <h4 className="font-bold text-slate-800 text-xs">Spare Parts Availability Matrix</h4>
                <p className="text-[10px] text-slate-400">Current stock levels compared with mandatory minimum thresholds</p>
                <div className="h-44 w-full font-mono text-[10px]">
                  {sparePartsData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={sparePartsData} margin={{ top: 5, right: 5, left: -15, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="name" stroke="#94a3b8" />
                        <YAxis stroke="#94a3b8" />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="In Stock" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="Min Required" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-400 font-sans">No spare parts catalogued</div>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            {/* Subcontracts Log */}
            <div className="space-y-5">
              <SharePrintUploadDownloadToolbar
                title="Project Subcontracts"
                data={state.subcontracts || []}
                onUpload={handleUploadSubcontracts}
                onUpdateItem={handleUpdateSubcontract}
                importType="subcontracts"
                fields={[
                  { key: 'subcontractor', label: 'Subcontractor', type: 'string' },
                  { key: 'trade', label: 'Trade', type: 'string' },
                  { key: 'contact', label: 'Contact', type: 'string' },
                  { key: 'value', label: 'Value', type: 'number' },
                  { key: 'status', label: 'Status', type: 'string' },
                  { key: 'completionPercentage', label: 'Completion %', type: 'number' }
                ]}
                customCsvTemplate="Subcontractor,Trade,Contact,Value,Status,Completion %"
              />
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <Hammer className="h-4.5 w-4.5 text-sky-500" />
                  Project Subcontract Agreements
                </h3>
              </div>

              <form onSubmit={handleAddSubcontract} className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Subcontractor Name</label>
                    <input
                      type="text"
                      required
                      value={newSubName}
                      onChange={(e) => setNewSubName(e.target.value)}
                      placeholder="e.g. Apex Electricals"
                      className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Primary Trade</label>
                    <input
                      type="text"
                      required
                      value={newSubTrade}
                      onChange={(e) => setNewSubTrade(e.target.value)}
                      placeholder="e.g. Structural Steel"
                      className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Contact Person</label>
                    <input
                      type="text"
                      value={newSubContact}
                      onChange={(e) => setNewSubContact(e.target.value)}
                      className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Contract value (ZMW)</label>
                    <input
                      type="number"
                      required
                      value={newSubValue}
                      onChange={(e) => setNewSubValue(e.target.value)}
                      className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none font-mono"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full bg-sky-500 hover:bg-sky-600 text-slate-900 font-bold py-2 rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Log Subcontract Agreement
                </button>
              </form>

              <div className="space-y-2.5">
                {(state.subcontracts || []).map(sub => (
                  <div key={sub.id} className="border border-slate-100 rounded-xl p-4 bg-white hover:border-slate-200 transition-colors">
                    <div className="flex justify-between items-start text-xs">
                      <div>
                        <h4 className="font-bold text-slate-900">{sub.subcontractorName}</h4>
                        <p className="text-slate-500 text-[10px] mt-0.5">Scope: <span className="font-medium text-slate-700">{sub.trade}</span> | Representative: {sub.contactPerson}</p>
                      </div>
                      <span className="text-[10px] bg-emerald-50 text-emerald-800 font-bold py-0.5 px-2 rounded-full">
                        {sub.status.toUpperCase()}
                      </span>
                    </div>
                    <div className="mt-3 pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-3 justify-between sm:items-center">
                      <div className="text-xs">
                        <div className="flex items-center gap-1">
                          <span className="text-slate-400 font-semibold uppercase tracking-wider text-[9px]">Paid Progress:</span>
                          <span className="font-mono font-bold text-emerald-600">{formatZMW(sub.paidAmount || 0)}</span>
                        </div>
                        <div className="flex items-center gap-1 mt-0.5">
                          <span className="text-slate-400 font-semibold uppercase tracking-wider text-[9px]">Contract Value:</span>
                          <span className="font-mono font-semibold text-slate-700">{formatZMW(sub.contractValue)}</span>
                        </div>
                        <div className="flex items-center gap-2 mt-2">
                          <button
                            onClick={() => setEditingItem({ id: sub.id, type: 'subcontract', data: sub })}
                            className="text-[10px] font-bold text-sky-600 hover:underline cursor-pointer"
                          >
                            Edit
                          </button>
                          {isTopStaff && (
                            <button
                              onClick={() => handleDeleteItem('subcontracts', sub.id)}
                              className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const amtStr = prompt(`Enter progress or milestone disbursement amount for ${sub.subcontractorName} (ZMW):`);
                          if (amtStr) {
                            handleFileSubcontractPayment(sub, parseFloat(amtStr));
                          }
                        }}
                        className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold px-3 py-1.5 rounded-lg text-[10px] cursor-pointer flex items-center gap-1 transition-colors animate-pulse"
                      >
                        <DollarSign className="h-3 w-3" />
                        File Milestone Claim
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Spare Parts Inventory */}
            <div className="space-y-5">
              <SharePrintUploadDownloadToolbar
                title="Machinery Spare Parts"
                data={state.spareParts || []}
                onUpload={handleUploadSpareParts}
                onUpdateItem={handleUpdateSparePart}
                importType="spareParts"
                fields={[
                  { key: 'name', label: 'Item Name', type: 'string' },
                  { key: 'partNumber', label: 'Part Number', type: 'string' },
                  { key: 'quantity', label: 'Quantity', type: 'number' },
                  { key: 'machinery', label: 'Machinery', type: 'string' },
                  { key: 'status', label: 'Status', type: 'string' }
                ]}
                customCsvTemplate="Item Name,Part Number,Quantity,Machinery,Status"
              />
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Wrench className="h-4.5 w-4.5 text-sky-500" />
                Equipment Maintenance & Spare Parts Stock
              </h3>

              <form onSubmit={handleAddSparePart} className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Part Name</label>
                    <input
                      type="text"
                      required
                      value={newPartName}
                      onChange={(e) => setNewPartName(e.target.value)}
                      placeholder="e.g. Hydraulic Seal Kit"
                      className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Target Machinery / Equipment</label>
                    <input
                      type="text"
                      required
                      value={newPartMachine}
                      onChange={(e) => setNewPartMachine(e.target.value)}
                      placeholder="e.g. Excavator EX-02"
                      className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Part #</label>
                    <input
                      type="text"
                      value={newPartNumber}
                      onChange={(e) => setNewPartNumber(e.target.value)}
                      className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Stock Qty</label>
                    <input
                      type="number"
                      value={newPartQty}
                      onChange={(e) => setNewPartQty(e.target.value)}
                      className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Min Threshold</label>
                    <input
                      type="number"
                      value={newPartMin}
                      onChange={(e) => setNewPartMin(e.target.value)}
                      className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full bg-sky-500 hover:bg-sky-600 text-slate-900 font-bold py-2 rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Register Spare Part Stock
                </button>
              </form>

              {/* Visual notification banner for low stock parts */}
              {(() => {
                const lowStockItems = (state.spareParts || []).filter(p => p.quantityInStock < p.minimumRequired);
                if (lowStockItems.length > 0) {
                  return (
                    <div className="bg-rose-50 border border-rose-100 text-rose-800 p-4 rounded-xl flex items-start gap-3 shadow-xs mb-4 animate-fade-in">
                      <AlertCircle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5 animate-bounce" />
                      <div className="text-xs space-y-1">
                        <h4 className="font-bold">Inventory Deficiency Warning</h4>
                        <p className="text-rose-600">The following spare parts have fallen below their required minimum safety threshold. Immediate replenishment orders are recommended to avoid machinery downtime:</p>
                        <ul className="list-disc list-inside mt-2 font-mono text-[11px] space-y-1">
                          {lowStockItems.map(item => (
                            <li key={item.id}>
                              <span className="font-bold">{item.partName}</span> ({item.machineName}): currently <span className="text-rose-700 font-black">{item.quantityInStock}</span> in stock (Min required: <span className="font-semibold">{item.minimumRequired}</span>)
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  );
                }
                return null;
              })()}

              {/* Desktop-Only Tabular View */}
              <div className="hidden lg:block border border-slate-100 rounded-2xl overflow-x-auto shadow-xs">
                <table className="w-full text-left border-collapse min-w-[1000px]">
                  <thead>
                    <tr className="bg-slate-50 text-slate-400 text-[10px] uppercase font-bold border-b border-slate-100">
                      <th className="p-3">Part Details</th>
                      <th className="p-3">Machinery</th>
                      <th className="p-3">In Stock</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {(state.spareParts || []).map(part => {
                      const isLowStock = part.quantityInStock < part.minimumRequired;
                      return (
                        <tr key={part.id} className={`transition-all ${isLowStock ? 'bg-rose-50/40 hover:bg-rose-50/60 border-l-4 border-l-rose-500' : 'hover:bg-slate-50/50'}`}>
                          <td className="p-3">
                            <p className="font-bold text-slate-800 flex items-center gap-1.5">
                              {part.partName}
                              {isLowStock && (
                                <AlertCircle className="h-3.5 w-3.5 text-rose-500 animate-pulse shrink-0" />
                              )}
                            </p>
                            <p className="text-[10px] text-slate-400 font-mono mt-0.5">{part.partNumber || 'N/A'}</p>
                          </td>
                          <td className="p-3 font-medium text-slate-600">{part.machineName}</td>
                          <td className="p-3 font-mono font-semibold text-slate-700">{part.quantityInStock} / {part.minimumRequired} {part.unitOfMeasure}</td>
                          <td className="p-3">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold border ${
                              isLowStock
                                ? 'bg-rose-50 text-rose-700 border-rose-100 animate-pulse'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-100'
                            }`}>
                              {isLowStock ? 'CRITICAL' : 'NORMAL'}
                            </span>
                          </td>
                        <td className="p-3 text-right whitespace-nowrap space-x-1">
                          <button
                            onClick={() => setEditingItem({ id: part.id, type: 'sparepart', data: { id: part.id, partName: part.partName, machineType: part.machineName, partNumber: part.partNumber, quantity: part.quantityInStock, uom: part.unitOfMeasure } })}
                            className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded text-[9px] cursor-pointer"
                          >
                            Edit
                          </button>
                          {isTopStaff && (
                            <button
                              onClick={() => handleDeleteItem('spareparts', part.id)}
                              className="px-2 py-0.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold rounded text-[9px] cursor-pointer"
                            >
                              Delete
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  </tbody>
                </table>
              </div>

              {/* Mobile/Tablet Card-Based View */}
              <div className="block lg:hidden space-y-4">
                {(state.spareParts || []).map(part => {
                  const isLowStock = part.quantityInStock < part.minimumRequired;
                  return (
                    <div key={part.id} className={`p-4 rounded-xl border transition-all ${
                      isLowStock 
                        ? 'bg-rose-50/40 border-rose-200 shadow-xs border-l-4 border-l-rose-500' 
                        : 'bg-white border-slate-100'
                    } space-y-3`}>
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <p className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                            {part.partName}
                            {isLowStock && (
                              <AlertCircle className="h-3.5 w-3.5 text-rose-500 animate-pulse shrink-0" />
                            )}
                          </p>
                          <p className="text-[10px] text-slate-400 font-mono mt-0.5">{part.partNumber || 'N/A'}</p>
                        </div>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold border ${
                          isLowStock
                            ? 'bg-rose-50 text-rose-700 border-rose-100 animate-pulse'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-100'
                        }`}>
                          {isLowStock ? 'CRITICAL' : 'NORMAL'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 border-t border-slate-50 pt-2">
                        <div>
                          <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold block">Machinery</span>
                          <span className="font-medium">{part.machineName}</span>
                        </div>
                        <div>
                          <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold block">In Stock</span>
                          <span className="font-mono font-bold text-slate-700">{part.quantityInStock} / {part.minimumRequired} {part.unitOfMeasure}</span>
                        </div>
                      </div>

                      <div className="flex justify-end gap-1.5 border-t border-slate-50 pt-3">
                        <button
                          onClick={() => setEditingItem({ id: part.id, type: 'sparepart', data: { id: part.id, partName: part.partName, machineType: part.machineName, partNumber: part.partNumber, quantity: part.quantityInStock, uom: part.unitOfMeasure } })}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded text-[10px] cursor-pointer"
                        >
                          Edit
                        </button>
                        {isTopStaff && (
                          <button
                            onClick={() => handleDeleteItem('spareparts', part.id)}
                            className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded text-[10px] cursor-pointer"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          </div>
        )}

        {/* ==================== PROCUREMENT & STOCK ==================== */}
        {activeSubTab === 'procurement' && (
          <div className="space-y-6 animate-fade-in">
            <SharePrintUploadDownloadToolbar
              title="Material Purchase Requests"
              data={state.materialRequests || []}
              onUpload={handleUploadMaterials}
              onUpdateItem={handleUpdateMaterial}
              fields={[
                { key: 'itemName', label: 'Material Name', type: 'string' },
                { key: 'quantity', label: 'Quantity Requested', type: 'number' },
                { key: 'unit', label: 'Unit of Measure', type: 'string' },
                { key: 'projectTitle', label: 'Project Title', type: 'string' },
                { key: 'status', label: 'Status', type: 'string' }
              ]}
              customCsvTemplate="Material Name,Quantity Requested,Unit of Measure,Project Title,Status"
            />

            {/* Visual Analytics Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 bg-slate-50/50 p-6 rounded-2xl border border-slate-100 shadow-2xs">
              <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-100 shadow-3xs space-y-3">
                <h4 className="font-bold text-slate-800 text-xs">Procurement Spending by Status</h4>
                <p className="text-[10px] text-slate-400">Total accumulated ZMW budget of requested materials grouped by status</p>
                <div className="h-44 w-full font-mono text-[10px]">
                  {materialStatusData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={materialStatusData} margin={{ top: 5, right: 5, left: -15, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="status" stroke="#94a3b8" />
                        <YAxis stroke="#94a3b8" />
                        <Tooltip formatter={(value) => [`${parseFloat(value as string).toLocaleString()} ZMW`, 'Budget']} />
                        <Bar dataKey="Cost" fill="#10b981" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-400 font-sans">No requisitions logged</div>
                  )}
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-3xs flex flex-col justify-between">
                <div>
                  <h4 className="font-bold text-slate-800 text-xs mb-0.5">Requisition Urgency (Priority)</h4>
                  <p className="text-[10px] text-slate-400 mb-2">Breakdown of procurement logs priority levels</p>
                </div>
                <div className="h-32 w-full font-mono text-[10px] flex items-center justify-center relative">
                  {materialPriorityData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsPieChart>
                        <Pie
                          data={materialPriorityData}
                          cx="50%"
                          cy="50%"
                          innerRadius={25}
                          outerRadius={45}
                          paddingAngle={3}
                          dataKey="Count"
                          nameKey="priority"
                        >
                          {materialPriorityData.map((entry, idx) => (
                            <Cell key={`cell-${idx}`} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value, name) => [`${value} Requests`, name]} />
                      </RechartsPieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="text-slate-400 font-sans">No records found</div>
                  )}
                </div>
                <div className="flex flex-wrap justify-center gap-x-2.5 gap-y-1 text-[9px] font-semibold text-slate-500 mt-2">
                  {materialPriorityData.slice(0, 4).map((entry, idx) => (
                    <span key={entry.priority} className="flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full inline-block" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}></span>
                      {entry.priority} ({entry.Count})
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <FileSpreadsheet className="h-4.5 w-4.5 text-sky-500" />
                Material Purchase Requests & Procurement Logs
              </h3>
              <span className="text-xs text-emerald-600 font-semibold bg-emerald-50 px-2.5 py-1.5 rounded-xl border border-emerald-100">
                Treasury Pool: {formatZMW(state.cashBalance)}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Form to submit request */}
              <div className="lg:col-span-1 bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-4">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Plus className="h-4 w-4 text-sky-500" />
                  Log Material Requisition
                </h4>
                <form onSubmit={handleAddMaterialRequest} className="space-y-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Material Name / Description</label>
                    <input
                      type="text"
                      required
                      value={newMaterialName}
                      onChange={(e) => setNewMaterialName(e.target.value)}
                      placeholder="e.g. Cement Grade 42.5N"
                      className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Quantity Required</label>
                      <input
                        type="number"
                        required
                        value={newMaterialQty}
                        onChange={(e) => setNewMaterialQty(e.target.value)}
                        className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Unit of Measure</label>
                      <input
                        type="text"
                        required
                        value={newMaterialUnit}
                        onChange={(e) => setNewMaterialUnit(e.target.value)}
                        placeholder="bags, tonnes, m3"
                        className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Estimated Total Cost (ZMW)</label>
                    <input
                      type="number"
                      required
                      value={newMaterialCost}
                      onChange={(e) => setNewMaterialCost(e.target.value)}
                      className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Priority Level</label>
                    <select
                      value={newMaterialPriority}
                      onChange={(e) => setNewMaterialPriority(e.target.value as any)}
                      className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="critical">Critical 🚨</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="w-full bg-sky-500 hover:bg-sky-600 text-slate-900 font-bold py-2 rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Submit Procurement Request
                  </button>
                </form>
              </div>

              {/* Table of active requests */}
              <div className="lg:col-span-2 space-y-4">
                {/* Desktop-Only Procurement Table */}
                <div className="hidden lg:block border border-slate-100 rounded-2xl overflow-x-auto shadow-xs">
                  <table className="w-full text-left border-collapse min-w-[1000px]">
                    <thead>
                      <tr className="bg-slate-50 text-slate-400 text-[10px] uppercase font-bold border-b border-slate-100">
                        <th className="p-4">Material description</th>
                        <th className="p-4">Quantity Required</th>
                        <th className="p-4">Est. Cost</th>
                        <th className="p-4">Voucher state</th>
                        <th className="p-4 text-right">Approval Actions</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {(state.materialRequests || []).map(req => (
                        <tr key={req.id} className="hover:bg-slate-50/50">
                          <td className="p-4">
                            <p className="font-bold text-slate-800">{req.itemName}</p>
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                              <span className="text-[10px] text-slate-400">By: {req.requestedBy}</span>
                              <span className="text-[10px] text-slate-300">•</span>
                              <span className={`inline-flex items-center px-1.5 py-0.5 rounded-md text-[9px] font-extrabold uppercase border ${
                                req.priority === 'critical'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200 shadow-xs animate-pulse font-extrabold'
                                  : req.priority === 'high'
                                  ? 'bg-amber-50 text-amber-700 border-amber-200 font-extrabold'
                                  : req.priority === 'low'
                                  ? 'bg-slate-50 text-slate-500 border-slate-100'
                                  : 'bg-sky-50 text-sky-700 border-sky-100 font-bold'
                              }`}>
                                {req.priority || 'medium'}
                              </span>
                            </div>
                            {req.signature ? (
                              <div className="mt-1 flex items-center gap-1">
                                <span className="text-[8px] text-slate-400 uppercase font-bold">Signed:</span>
                                <img src={req.signature} className="h-5 object-contain bg-slate-50 border border-slate-200 rounded p-0.5" alt="Requisition Signature" />
                              </div>
                            ) : (
                              <button
                                onClick={() => setSigningItem({ id: req.id, type: 'material', title: `Material Req: ${req.itemName}` })}
                                className="mt-1 py-0.5 px-2 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-[8px] rounded cursor-pointer"
                              >
                                ✍ Sign Requisition
                              </button>
                            )}
                          </td>
                          <td className="p-4 font-mono font-semibold text-slate-700">{req.quantityRequired} {req.unit}</td>
                          <td className="p-4 font-mono font-bold text-slate-800">{formatZMW(req.estimatedCost)}</td>
                          <td className="p-4">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                              req.status === 'purchased'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                                : req.status === 'approved'
                                ? 'bg-sky-50 text-sky-700 border-sky-100'
                                : 'bg-amber-50 text-amber-700 border-amber-100'
                            }`}>
                              {req.status.toUpperCase()}
                            </span>
                          </td>
                          <td className="p-4 text-right">
                            {req.status === 'pending' ? (
                              <button
                                onClick={() => handleApproveMaterialAndDisburse(req)}
                                className="bg-sky-500 hover:bg-sky-600 text-slate-900 font-bold py-1.5 px-3 rounded-lg text-[10px] cursor-pointer"
                              >
                                Approve & File Payment Voucher
                              </button>
                            ) : (
                              <span className="text-slate-400 text-[10px] italic">No actions pending</span>
                            )}
                          </td>
                          <td className="p-4 text-right whitespace-nowrap space-x-1">
                            {canEditOrDelete(req.status) && (
                              <>
                                <button
                                  onClick={() => setEditingItem({ id: req.id, type: 'materialrequest', data: { id: req.id, itemName: req.itemName, quantity: req.quantityRequired, uom: req.unit, estimatedCost: req.estimatedCost } })}
                                  className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-md text-[10px] cursor-pointer transition-colors"
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => handleDeleteItem('materialrequests', req.id)}
                                  className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-md text-[10px] cursor-pointer transition-colors"
                                >
                                  Delete
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile/Tablet Card-Based Procurement View */}
                <div className="block lg:hidden space-y-4">
                  {(state.materialRequests || []).map(req => (
                    <div key={req.id} className="bg-white p-4 rounded-xl border border-slate-100 space-y-3 shadow-xs">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <p className="font-bold text-slate-800 text-xs">{req.itemName}</p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                            <span className="text-[10px] text-slate-400 font-medium">By: {req.requestedBy}</span>
                            <span className="text-[10px] text-slate-300">•</span>
                            <span className={`inline-flex items-center px-1.5 py-0.5 rounded-md text-[9px] font-extrabold uppercase border ${
                              req.priority === 'critical'
                                ? 'bg-rose-50 text-rose-700 border-rose-200 shadow-xs animate-pulse font-extrabold'
                                : req.priority === 'high'
                                ? 'bg-amber-50 text-amber-700 border-amber-200 font-extrabold'
                                : req.priority === 'low'
                                ? 'bg-slate-50 text-slate-500 border-slate-100'
                                : 'bg-sky-50 text-sky-700 border-sky-100 font-bold'
                            }`}>
                              {req.priority || 'medium'}
                            </span>
                          </div>
                        </div>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          req.status === 'purchased'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                            : req.status === 'approved'
                            ? 'bg-sky-50 text-sky-700 border-sky-100'
                            : 'bg-amber-50 text-amber-700 border-amber-100'
                        }`}>
                          {req.status.toUpperCase()}
                        </span>
                      </div>

                      {req.signature ? (
                        <div className="flex items-center gap-1.5 text-[10px] bg-slate-50 border border-slate-100 p-1.5 rounded-lg">
                          <span className="text-slate-400 uppercase font-bold">Signed:</span>
                          <img src={req.signature} className="h-5 object-contain bg-white border border-slate-200 rounded p-0.5" alt="Requisition Signature" />
                        </div>
                      ) : (
                        <button
                          onClick={() => setSigningItem({ id: req.id, type: 'material', title: `Material Req: ${req.itemName}` })}
                          className="py-1 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-[10px] rounded cursor-pointer w-full text-center"
                        >
                          ✍ Sign Requisition
                        </button>
                      )}

                      <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 border-t border-slate-50 pt-2">
                        <div>
                          <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold block">Quantity</span>
                          <span className="font-mono font-bold text-slate-700">{req.quantityRequired} {req.unit}</span>
                        </div>
                        <div>
                          <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold block">Est. Cost</span>
                          <span className="font-mono font-bold text-slate-800">{formatZMW(req.estimatedCost)}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap justify-between items-center gap-2 border-t border-slate-50 pt-3">
                        <div>
                          {req.status === 'pending' ? (
                            <button
                              onClick={() => handleApproveMaterialAndDisburse(req)}
                              className="bg-sky-500 hover:bg-sky-600 text-slate-900 font-bold py-1 px-2.5 rounded-lg text-[9px] cursor-pointer"
                            >
                              Approve & Disburse
                            </button>
                          ) : (
                            <span className="text-slate-400 text-[10px] italic">No actions pending</span>
                          )}
                        </div>
                        <div className="flex gap-1">
                          {canEditOrDelete(req.status) && (
                            <>
                              <button
                                onClick={() => setEditingItem({ id: req.id, type: 'materialrequest', data: { id: req.id, itemName: req.itemName, quantity: req.quantityRequired, uom: req.unit, estimatedCost: req.estimatedCost } })}
                                className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded text-[9px] cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleDeleteItem('materialrequests', req.id)}
                                className="px-2 py-0.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded text-[9px] cursor-pointer"
                              >
                                Delete
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* ==================== DELIVERY NOTES ==================== */}
        {activeSubTab === 'delivery' && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <Truck className="h-4.5 w-4.5 text-sky-500" />
                  Delivery Notes & Waybills Ledger
                </h3>
                <p className="text-[10px] text-slate-400 mt-0.5 font-sans">Generate, audit, and print official material delivery certificates for site operations</p>
              </div>
              <button
                type="button"
                onClick={handleOpenNewDeliveryNote}
                className="py-2 px-4 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-md shadow-sky-600/10 flex items-center gap-1.5 transition-all"
              >
                <Plus className="h-4 w-4" />
                New Delivery Note
              </button>
            </div>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-slate-50/50 p-4 rounded-2xl border border-slate-100 shadow-3xs">
              <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-3xs">
                <span className="text-[9px] font-bold text-slate-400 uppercase block font-mono">Total Issued</span>
                <span className="text-xl font-extrabold text-slate-800">{(state.deliveryNotes || []).length}</span>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-3xs">
                <span className="text-[9px] font-bold text-emerald-500 uppercase block font-mono">Delivered</span>
                <span className="text-xl font-extrabold text-emerald-600">
                  {(state.deliveryNotes || []).filter(n => n.status === 'delivered').length}
                </span>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-3xs">
                <span className="text-[9px] font-bold text-amber-500 uppercase block font-mono">Dispatched</span>
                <span className="text-xl font-extrabold text-amber-600">
                  {(state.deliveryNotes || []).filter(n => n.status === 'dispatched').length}
                </span>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-3xs">
                <span className="text-[9px] font-bold text-slate-500 uppercase block font-mono">Draft / Others</span>
                <span className="text-xl font-extrabold text-slate-600">
                  {(state.deliveryNotes || []).filter(n => n.status === 'draft' || n.status === 'cancelled').length}
                </span>
              </div>
            </div>

            {/* Delivery Notes Table */}
            <div className="bg-white rounded-xl border border-slate-100 shadow-3xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-[10px] text-slate-400 uppercase tracking-wider font-mono border-b border-slate-100">
                    <tr>
                      <th className="py-3 px-4">Note Number</th>
                      <th className="py-3 px-4">Customer (M/S)</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Delivered By</th>
                      <th className="py-3 px-4">Received By</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Items</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(state.deliveryNotes || []).length > 0 ? (
                      (state.deliveryNotes || []).map((note) => (
                        <tr key={note.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="py-3.5 px-4 font-bold font-mono text-slate-800">{note.number}</td>
                          <td className="py-3.5 px-4 font-semibold text-slate-700 max-w-xs truncate">{note.customerName}</td>
                          <td className="py-3.5 px-4 font-mono text-slate-500">{note.date}</td>
                          <td className="py-3.5 px-4 text-slate-600">{note.deliveredBy || '—'}</td>
                          <td className="py-3.5 px-4 text-slate-600">{note.receivedBy || '—'}</td>
                          <td className="py-3.5 px-4">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                              note.status === 'delivered' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                              note.status === 'dispatched' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                              note.status === 'cancelled' ? 'bg-rose-50 text-rose-700 border border-rose-100' :
                              'bg-slate-50 text-slate-700 border border-slate-150'
                            }`}>
                              {note.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-mono font-medium text-slate-500">
                            {note.items.length} {note.items.length === 1 ? 'item' : 'items'}
                          </td>
                          <td className="py-3.5 px-4 text-right space-x-1 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setSelectedPreviewNote(note)}
                              className="p-1 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded-lg cursor-pointer transition-colors inline-flex items-center gap-1"
                              title="Print & Waybill Preview"
                            >
                              <Printer className="h-3.5 w-3.5" />
                              <span className="text-[10px] font-bold hidden sm:inline">Print / View</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEditDeliveryNote(note)}
                              className="p-1 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg cursor-pointer transition-colors"
                              title="Edit Delivery Note"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteDeliveryNote(note.id)}
                              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors"
                              title="Delete Ledger Entry"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-slate-400 font-sans">
                          No official delivery notes compiled yet. Click "+ New Delivery Note" above to issue one.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================== CREATE / EDIT DELIVERY NOTE FORM MODAL ==================== */}
        {showDeliveryForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 sm:p-6 overflow-y-auto">
            <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-3xl flex flex-col overflow-hidden max-h-[90vh] animate-fade-in">
              {/* Header */}
              <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <div>
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                    <Truck className="h-4.5 w-4.5 text-sky-500" />
                    {editingDeliveryNote ? 'Edit Delivery Note' : 'Issue New Delivery Note'}
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-0.5 font-sans">Define material waybill particulars and site signoff personnel</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDeliveryForm(false)}
                  className="p-1.5 hover:bg-slate-200 text-slate-400 hover:text-slate-700 rounded-lg text-xs font-bold cursor-pointer transition-colors"
                >
                  ✕
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleSaveDeliveryNote} className="flex-1 overflow-y-auto p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 font-mono">Waybill / Note No. *</label>
                    <input
                      type="text"
                      required
                      value={delNoteNumber}
                      onChange={(e) => setDelNoteNumber(e.target.value)}
                      placeholder="e.g., 20260717-057"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-1 focus:ring-sky-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 font-mono">Issue Date *</label>
                    <input
                      type="text"
                      required
                      value={delNoteDate}
                      onChange={(e) => setDelNoteDate(e.target.value)}
                      placeholder="MM/DD/YYYY"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-1 focus:ring-sky-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 font-mono">Status</label>
                    <select
                      value={delNoteStatus}
                      onChange={(e: any) => setDelNoteStatus(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-1 focus:ring-sky-500"
                    >
                      <option value="draft">Draft (Unsaved Waybill)</option>
                      <option value="dispatched">Dispatched (En-route)</option>
                      <option value="delivered">Delivered & Confirmed</option>
                      <option value="cancelled">Cancelled Waybill</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 font-mono">Customer / Consignee (M/S) *</label>
                    <input
                      type="text"
                      required
                      value={delNoteCustomer}
                      onChange={(e) => setDelNoteCustomer(e.target.value)}
                      placeholder="Customer name or construction site complex..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-1 focus:ring-sky-500 font-sans"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 font-mono">Linked Project Charter (Optional)</label>
                    <select
                      value={delNoteProjectId}
                      onChange={(e) => setDelNoteProjectId(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-1 focus:ring-sky-500"
                    >
                      <option value="">No specific project link</option>
                      {(state.projects || []).map((p) => (
                        <option key={p.id} value={p.id}>{p.title}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 font-mono">Delivered By (Name) *</label>
                    <input
                      type="text"
                      required
                      value={delNoteDeliveredBy}
                      onChange={(e) => setDelNoteDeliveredBy(e.target.value)}
                      placeholder="Name of deliverer..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-1 focus:ring-sky-500 font-sans"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 font-mono">Received By (Name) *</label>
                    <input
                      type="text"
                      required
                      value={delNoteReceivedBy}
                      onChange={(e) => setDelNoteReceivedBy(e.target.value)}
                      placeholder="Name of receiver..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-1 focus:ring-sky-500 font-sans"
                    />
                  </div>
                </div>

                {/* Material Line Items Builder */}
                <div className="border border-slate-100 rounded-2xl p-4 bg-slate-50/50 space-y-4">
                  <div>
                    <h4 className="text-xs font-bold text-slate-700 font-mono">MATERIAL WAYBILL LINE ITEMS</h4>
                    <p className="text-[9px] text-slate-400 font-sans">Add physical material quantities, specs, and localized delivery coordinates</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                    <div className="md:col-span-2">
                      <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1 font-mono">Qty</label>
                      <input
                        type="text"
                        value={newItemQty}
                        onChange={(e) => setNewItemQty(e.target.value)}
                        placeholder="e.g., 5"
                        className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-1 focus:ring-sky-500 font-mono"
                      />
                    </div>
                    <div className="md:col-span-6">
                      <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1 font-mono">Description</label>
                      <input
                        type="text"
                        value={newItemDesc}
                        onChange={(e) => setNewItemDesc(e.target.value)}
                        placeholder="Item description or brand specification..."
                        className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-1 focus:ring-sky-500 font-sans"
                      />
                    </div>
                    <div className="md:col-span-3">
                      <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1 font-mono">Action / Location</label>
                      <input
                        type="text"
                        value={newItemAction}
                        onChange={(e) => setNewItemAction(e.target.value)}
                        placeholder="e.g., Delivered to Block B"
                        className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-1 focus:ring-sky-500 font-sans"
                      />
                    </div>
                    <div className="md:col-span-1">
                      <button
                        type="button"
                        onClick={handleAddItemToDeliveryNote}
                        className="w-full py-1.5 px-3 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-lg cursor-pointer transition-colors"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* List of current items */}
                  <div className="bg-white border border-slate-100 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs text-slate-600">
                      <thead className="bg-slate-50 text-[9px] text-slate-400 uppercase tracking-wider font-mono border-b border-slate-100">
                        <tr>
                          <th className="py-2 px-3 w-16 text-center">Qty</th>
                          <th className="py-2 px-3">Description</th>
                          <th className="py-2 px-3">Action</th>
                          <th className="py-2 px-3 text-right w-16">Remove</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {delNoteItems.length > 0 ? (
                          delNoteItems.map((item, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                              <td className="py-2 px-3 font-mono font-bold text-slate-700 text-center">{item.qty}</td>
                              <td className="py-2 px-3 font-semibold text-slate-800 font-sans">{item.description}</td>
                              <td className="py-2 px-3 text-slate-500 font-sans">{item.action}</td>
                              <td className="py-2 px-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveItemFromDeliveryNote(idx)}
                                  className="text-rose-500 hover:text-rose-700 font-bold px-2 cursor-pointer text-xs"
                                >
                                  ✕
                                </button>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={4} className="py-4 text-center text-slate-400 text-[11px] font-sans">
                              No items registered in this waybill. Add at least one item using the row above.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="pt-4 border-t border-slate-100 flex justify-end gap-3 bg-white">
                  <button
                    type="button"
                    onClick={() => setShowDeliveryForm(false)}
                    className="px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl cursor-pointer shadow-md shadow-sky-600/10 flex items-center gap-1.5 transition-all"
                  >
                    Save Delivery Note Ledger
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ==================== PRINT & WAYBILL PREVIEW MODAL ==================== */}
        {selectedPreviewNote && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 sm:p-6 overflow-y-auto print:p-0 print:bg-white print:static">
            <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-2xl flex flex-col overflow-hidden max-h-[95vh] print:max-h-full print:shadow-none print:border-none print:w-full">
              
              {/* Controls bar (Hidden during print) */}
              <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50 print:hidden">
                <div className="flex items-center space-x-2">
                  <Printer className="h-4.5 w-4.5 text-slate-500" />
                  <span className="text-xs font-bold text-slate-700">Official Document Print Center</span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-4 py-1.5 bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold rounded-lg cursor-pointer flex items-center gap-1 shadow-sm transition-all"
                  >
                    <Printer className="h-3 w-3" />
                    Print / PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedPreviewNote(null)}
                    className="px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-500 font-bold text-[11px] rounded-lg cursor-pointer transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>

              {/* Waybill Corporate Canvas */}
              <div className="p-8 overflow-y-auto bg-white flex-1 font-sans text-slate-800 print:p-0 print:overflow-visible" id="delivery-note-print-area">
                
                {/* Purveyols Professional Letterhead Header */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b-2 border-slate-900 pb-5 mb-6 gap-4">
                  <div className="text-left space-y-1">
                    {/* PURVEYOLS Logo Branding */}
                    <div className="flex items-center space-x-2.5">
                      <div className="h-9 w-9 bg-slate-900 text-white font-black text-sm flex items-center justify-center rounded-lg tracking-wider font-sans">
                        PIL
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-lg font-black tracking-widest text-slate-950 leading-none">PURVEYOLS</span>
                        <span className="text-[9px] font-extrabold text-slate-500 uppercase tracking-widest">Building & Civil Contractors</span>
                      </div>
                    </div>
                    <p className="text-[10px] text-slate-500 font-medium font-sans">
                      Plot No. 8, Buchi Road - Northmead, P.O. Box NH 87 Lusaka, Zambia
                    </p>
                    <p className="text-[9px] text-slate-400 font-medium font-sans">
                      Tel: +260 211 235354 | Mobile: +260 977 393879 / +260 965 393879 | Email: purveyols@gmail.com
                    </p>
                  </div>
                  <div className="text-right flex flex-col items-end md:self-end">
                    <span className="text-xs font-black text-rose-600 tracking-wider uppercase border-b-2 border-rose-500 pb-0.5 font-sans">DELIVERY NOTE</span>
                    <span className="text-[10px] text-slate-400 font-mono mt-1">Ref No.: <strong className="text-slate-800">{selectedPreviewNote.number}</strong></span>
                    <span className="text-[10px] text-slate-400 font-mono">Date: <strong className="text-slate-800">{selectedPreviewNote.date}</strong></span>
                  </div>
                </div>

                {/* M/S Details Block */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border border-slate-200 rounded-xl p-4 mb-6 text-xs bg-slate-50/50 print:border-slate-300">
                  <div className="space-y-1 text-left">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block font-mono">M/S (Consignee)</span>
                    <p className="font-extrabold text-slate-900 text-[13px] font-sans">{selectedPreviewNote.customerName}</p>
                    <p className="text-slate-500 text-[10px] font-sans">Delivered to designated construction zone</p>
                  </div>
                  <div className="space-y-1 md:text-right text-left">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block font-mono">Operational Context</span>
                    <p className="font-bold text-slate-700 font-sans">Purveyols Remote Logistics Waybill</p>
                    {selectedPreviewNote.projectId && (
                      <p className="text-[10px] text-sky-700 font-medium font-mono">
                        Project Linked: {state.projects?.find(p => p.id === selectedPreviewNote.projectId)?.title || selectedPreviewNote.projectId}
                      </p>
                    )}
                  </div>
                </div>

                {/* Items Table */}
                <div className="border border-slate-200 rounded-xl overflow-hidden mb-8 print:border-slate-300">
                  <table className="w-full text-left text-xs text-slate-700">
                    <thead className="bg-slate-900 text-white text-[10px] uppercase tracking-wider font-mono">
                      <tr>
                        <th className="py-2.5 px-4 w-16 text-center border-r border-slate-800">Qty</th>
                        <th className="py-2.5 px-4 border-r border-slate-800">Description</th>
                        <th className="py-2.5 px-4">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {selectedPreviewNote.items.map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/20">
                          <td className="py-3 px-4 font-mono font-black text-slate-900 text-center border-r border-slate-200 print:border-slate-300">{item.qty}</td>
                          <td className="py-3 px-4 font-bold text-slate-800 border-r border-slate-200 print:border-slate-300 font-sans">{item.description}</td>
                          <td className="py-3 px-4 text-slate-600 text-[11px] italic font-medium font-sans">{item.action}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Signature and Handover Details */}
                <div className="grid grid-cols-2 gap-8 pt-8 border-t border-dashed border-slate-300 text-xs">
                  <div className="space-y-4 text-left">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block font-mono">Delivered By</span>
                    <div className="space-y-2">
                      <div className="border-b border-slate-400 h-8 flex items-end">
                        <span className="font-bold text-slate-800 text-[11px] font-mono">{selectedPreviewNote.deliveredBy}</span>
                      </div>
                      <span className="text-[9px] text-slate-400 uppercase tracking-wide block font-sans">Authorized Signature & Seal</span>
                    </div>
                  </div>
                  <div className="space-y-4 text-left">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block font-mono">Received By</span>
                    <div className="space-y-2">
                      <div className="border-b border-slate-400 h-8 flex items-end">
                        <span className="font-bold text-slate-800 text-[11px] font-mono">{selectedPreviewNote.receivedBy || '_________________'}</span>
                      </div>
                      <span className="text-[9px] text-slate-400 uppercase tracking-wide block font-sans">Receiver's Full Name & Sign-off</span>
                    </div>
                  </div>
                </div>

                {/* Sub-text standard notice */}
                <div className="mt-12 text-center text-[9px] text-slate-400 space-y-1">
                  <p className="font-medium font-sans">
                    Please inspect all goods upon receipt. Any discrepancies must be reported to the supervisor within 24 hours.
                  </p>
                  <p className="font-mono text-[8px] text-slate-300">
                    Purveyols Logistics Digital Verification Sheet | Plot No. 8 Buchi Road
                  </p>
                </div>

              </div>

              {/* Supporting Scans / Signed Attachments */}
              <div className="p-6 bg-slate-50 border-t border-slate-100 space-y-4 print:hidden">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <div className="flex items-center gap-1.5">
                    <FileText className="h-4 w-4 text-slate-500" />
                    <span className="text-xs font-bold text-slate-700">Signed Waybills & Weighing Scans</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {selectedPreviewNote.documents?.length || 0} files
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* File Upload zone */}
                  <label className="flex flex-col items-center justify-center border border-dashed border-slate-300 hover:border-sky-500 hover:bg-sky-50/20 active:scale-[0.98] focus-within:ring-2 focus-within:ring-sky-500 bg-white rounded-xl p-4 cursor-pointer transition-all duration-200 select-none shadow-xs min-h-[90px]">
                    <UploadCloud className="h-6 w-6 text-slate-400 mb-1 group-hover:scale-110 transition-transform duration-200" />
                    <span className="text-[10px] font-bold text-slate-700">Attach Sign-off File</span>
                    <span className="text-[8px] text-slate-400 mt-0.5 text-center">Scan, PDF, or Photo image file</span>
                    <input
                      type="file"
                      accept="*"
                      className="hidden"
                      onChange={async (e) => {
                        if (e.target.files && e.target.files[0]) {
                          const file = e.target.files[0];
                          try {
                            const uploadedMeta = await uploadFile(file);
                            const currentDocs = selectedPreviewNote.documents || [];
                            const updatedDocs = [...currentDocs, uploadedMeta];
                            
                            // Perform PATCH to server
                            const res = await fetch(`/api/delivery_notes/${selectedPreviewNote.id}`, {
                              method: 'PATCH',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ documents: updatedDocs })
                            });
                            if (res.ok) {
                              const savedNote = await res.json();
                              setSelectedPreviewNote(savedNote);
                              if (onRefreshState) await onRefreshState();
                            }
                          } catch (err) {
                            console.error(err);
                            alert("Failed to upload delivery note document.");
                          }
                        }
                      }}
                    />
                  </label>

                  {/* List of files */}
                  <div className="space-y-1.5 max-h-[120px] overflow-y-auto pr-1">
                    {selectedPreviewNote.documents && selectedPreviewNote.documents.length > 0 ? (
                      selectedPreviewNote.documents.map((doc, dIdx) => (
                        <div key={dIdx} className="flex items-center justify-between p-2 bg-white border border-slate-200 rounded-lg text-[10px] font-sans">
                          <button
                            type="button"
                            onClick={() => setActivePreviewDoc(doc)}
                            className="flex items-center space-x-1.5 text-left min-w-0 hover:opacity-80 cursor-pointer"
                          >
                            <FileText className="h-3.5 w-3.5 text-sky-500 shrink-0" />
                            <span className="truncate font-semibold text-slate-700 block" title={doc.name}>{doc.name}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => downloadFile(doc.id, doc.name)}
                            className="p-0.5 hover:bg-slate-100 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
                          >
                            <Download className="h-3 w-3" />
                          </button>
                        </div>
                      ))
                    ) : (
                      <p className="text-slate-400 text-[10px] italic text-center py-5 bg-white border border-dashed border-slate-100 rounded-xl">
                        No signed waybill scan attached.
                      </p>
                    )}
                  </div>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* ==================== DRAWINGS & PLANS ==================== */}
        {activeSubTab === 'drawings' && (
          <div className="space-y-6">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <FileText className="h-4.5 w-4.5 text-sky-500" />
              Structural Drawings & Site Plans (Blueprint Vault)
            </h3>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Form to submit drawing */}
              <div className="lg:col-span-1 bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-4">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Log Blueprint Release</h4>
                <form onSubmit={handleAddDrawing} className="space-y-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Drawing Title</label>
                    <input
                      type="text"
                      required
                      value={newDrawingTitle}
                      onChange={(e) => setNewDrawingTitle(e.target.value)}
                      placeholder="e.g. Column Reinforcement Layout"
                      className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Sheet Number</label>
                    <input
                      type="text"
                      required
                      value={newDrawingNumber}
                      onChange={(e) => setNewDrawingNumber(e.target.value)}
                      placeholder="e.g. PUR-CCC-S-04"
                      className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Revision</label>
                      <input
                        type="text"
                        required
                        value={newDrawingRev}
                        onChange={(e) => setNewDrawingRev(e.target.value)}
                        placeholder="R1"
                        className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Category</label>
                      <select
                        value={newDrawingCategory}
                        onChange={(e) => setNewDrawingCategory(e.target.value as any)}
                        className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      >
                        <option value="Architectural">Architectural</option>
                        <option value="Structural">Structural</option>
                        <option value="Electrical">Electrical</option>
                        <option value="Plumbing">Plumbing</option>
                      </select>
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full bg-sky-500 hover:bg-sky-600 text-slate-900 font-bold py-2 rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Release Blueprint Sheet
                  </button>
                </form>
              </div>

              {/* Blueprint records list */}
              <div className="lg:col-span-2 space-y-6">
                
                {/* 1. BLUEPRINTS DIRECTORY */}
                <div className="border border-slate-100 rounded-2xl shadow-xs bg-white overflow-hidden">
                  <div className="p-4 bg-slate-50 border-b border-slate-100 flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                    <div>
                      <span className="text-xs font-bold text-slate-700 block">Released Blueprints Directory</span>
                      <span className="text-[10px] text-slate-400">Searchable blueprints and architectural engineering drawings</span>
                    </div>
                    <span className="text-[10px] bg-slate-100 text-slate-600 font-mono py-0.5 px-2.5 rounded-full self-start">
                      {filteredDrawings.length} of {state.drawings?.length || 0} Sheets
                    </span>
                  </div>

                  {/* Search Bar */}
                  <div className="p-3 border-b border-slate-100 bg-slate-50/30">
                    <input
                      type="text"
                      value={drawingSearch}
                      onChange={(e) => setDrawingSearch(e.target.value)}
                      placeholder="🔍 Filter drawings by title, rev, sheet, or project..."
                      className="w-full bg-white border border-slate-200 text-slate-800 rounded-xl p-2 text-xs focus:ring-1 focus:ring-sky-500 focus:outline-none"
                    />
                  </div>

                  <div className="divide-y divide-slate-100 max-h-[350px] overflow-y-auto">
                    {filteredDrawings.length > 0 ? (
                      filteredDrawings.map(drw => {
                        const proj = (state.projects || []).find(p => p.id === drw.projectId);
                        return (
                          <div key={drw.id} className="p-4 hover:bg-slate-50/50 transition-colors flex flex-col sm:flex-row justify-between sm:items-center gap-3 text-xs">
                            <div className="flex items-start space-x-3">
                              <div className="p-2.5 bg-sky-50 text-sky-600 rounded-xl shrink-0">
                                <FileText className="h-5 w-5" />
                              </div>
                              <div>
                                <h4 className="font-bold text-slate-800">{drw.title}</h4>
                                <p className="text-[10px] text-slate-500 mt-1 font-mono">
                                  Category: {drw.category} | Sheet: {drw.sheetNumber} | Rev: {drw.revisionNumber}
                                </p>
                                <p className="text-[10px] text-slate-600 font-medium mt-1">
                                  Project: <span className="text-slate-800 font-bold">{proj ? proj.name : 'Unassociated'}</span>
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 self-end sm:self-center">
                              <button
                                type="button"
                                onClick={() => setEditingDrawing(drw)}
                                className="py-1.5 px-3 bg-sky-500 hover:bg-sky-600 text-slate-950 font-bold rounded-lg text-[10px] cursor-pointer inline-flex items-center gap-1 transition-colors shadow-xs"
                              >
                                🎨 CAD Markup Canvas
                              </button>
                              <div className="text-right">
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold border bg-emerald-50 text-emerald-700 border-emerald-100">
                                  APPROVED FOR CONSTRUCTION
                                </span>
                                <p className="text-[9px] text-slate-400 font-medium mt-1">Uploaded: {drw.uploadDate}</p>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <p className="text-slate-400 text-xs italic text-center py-8 bg-slate-50/30">
                        No blueprints match your filter criteria.
                      </p>
                    )}
                  </div>
                </div>

                {/* 2. COMPLIANCE & PHYSICAL DOCUMENTS VAULT */}
                <div className="border border-slate-100 rounded-2xl shadow-xs bg-white overflow-hidden">
                  <div className="p-4 bg-slate-50 border-b border-slate-100 flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                    <div>
                      <span className="text-xs font-bold text-slate-700 block">Compliance & Physical Documents Vault</span>
                      <span className="text-[10px] text-slate-400">Attested document attachments compiled across all operations modules</span>
                    </div>
                    <span className="text-[10px] bg-slate-100 text-slate-600 font-mono py-0.5 px-2.5 rounded-full self-start">
                      {filteredDocuments.length} of {allUploadedDocuments.length} Files
                    </span>
                  </div>

                  {/* Search Bar */}
                  <div className="p-3 border-b border-slate-100 bg-slate-50/30">
                    <input
                      type="text"
                      value={documentSearch}
                      onChange={(e) => setDocumentSearch(e.target.value)}
                      placeholder="🔍 Filter documents by name, rev, source, or project..."
                      className="w-full bg-white border border-slate-200 text-slate-800 rounded-xl p-2 text-xs focus:ring-1 focus:ring-sky-500 focus:outline-none"
                    />
                  </div>

                  <div className="divide-y divide-slate-100 max-h-[350px] overflow-y-auto">
                    {filteredDocuments.length > 0 ? (
                      filteredDocuments.map((doc, idx) => (
                        <div key={idx} className="p-4 hover:bg-slate-50/50 transition-colors flex flex-col sm:flex-row justify-between sm:items-center gap-3 text-xs">
                          <div className="flex items-start space-x-3 min-w-0">
                            <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl shrink-0">
                              <FileText className="h-5 w-5" />
                            </div>
                            <div className="min-w-0">
                              <h4 className="font-bold text-slate-800 truncate" title={doc.name}>{doc.name}</h4>
                              <p className="text-[10px] text-slate-500 mt-1 font-mono">
                                Type: {doc.parentType} | Source: {doc.parentName} | Rev: {doc.revisionNumber || 'R0'}
                              </p>
                              <p className="text-[9px] text-slate-400 font-mono mt-0.5">
                                Size: {(doc.size / 1024).toFixed(1)} KB | Certified Compliance Document
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                            <button
                              type="button"
                              onClick={() => setEditingDrawing({
                                id: doc.id,
                                title: doc.name,
                                sheetNumber: `DOC-${doc.id.substring(0, 4).toUpperCase()}`,
                                revisionNumber: doc.revisionNumber || 'R0',
                                canvasData: doc.canvasData || '',
                              })}
                              className="py-1.5 px-3 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg text-[10px] cursor-pointer inline-flex items-center gap-1 transition-colors shadow-xs"
                            >
                              🎨 Markup Canvas
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadFile(doc.id, doc.name)}
                              className="p-2 hover:bg-slate-100 text-slate-500 hover:text-slate-800 border border-slate-200 rounded-lg cursor-pointer"
                              title="Download document copy"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-slate-400 text-xs italic text-center py-8 bg-slate-50/30">
                        No operations or compliance documents found.
                      </p>
                    )}
                  </div>
                </div>

              </div>

            </div>
          </div>
        )}

        {/* ==================== TENDERS & BIDDING ==================== */}
        {activeSubTab === 'bids' && (
          <div className="space-y-6">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Briefcase className="h-4.5 w-4.5 text-sky-500" />
              National Procurement Bids & Commercial Tenders Register
            </h3>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Form to submit bid */}
              <div className="lg:col-span-1 bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-4">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">File External Tender Proposal</h4>
                <form onSubmit={handleAddBid} className="space-y-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Select Open Tender</label>
                    <select
                      value={selectedAdvProjectId}
                      onChange={(e) => setSelectedAdvProjectId(e.target.value)}
                      className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                    >
                      {(state.advertisedProjects || []).map(adv => (
                        <option key={adv.id} value={adv.id}>{adv.title}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Proposal Bid Amount (ZMW)</label>
                    <input
                      type="number"
                      required
                      value={newBidAmount}
                      onChange={(e) => setNewBidAmount(e.target.value)}
                      className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Technical proposal Summary</label>
                    <textarea
                      required
                      value={newBidDetails}
                      onChange={(e) => setNewBidDetails(e.target.value)}
                      placeholder="Specify company credentials, timelines, structural specifications, etc."
                      className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs h-20 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full bg-sky-500 hover:bg-sky-600 text-slate-900 font-bold py-2 rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Submit Bid Proposal Dossier
                  </button>
                </form>
              </div>

              {/* Bids list */}
              <div className="lg:col-span-2 space-y-6">
                
                {/* Advertised list */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Open Procurement Bulletins</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(state.advertisedProjects || []).map(adv => (
                      <div key={adv.id} className="border border-slate-100 rounded-xl p-4 hover:border-slate-200 transition-colors bg-white shadow-xs">
                        <span className="text-[9px] font-bold text-sky-600 bg-sky-50 px-2 py-0.5 rounded-md border border-sky-100">
                          {adv.category}
                        </span>
                        <h5 className="font-bold text-slate-800 text-xs mt-2">{adv.title}</h5>
                        <p className="text-[10px] text-slate-500 mt-1">Client: {adv.client}</p>
                        <p className="text-[10px] text-slate-600 mt-1 font-mono">Closing: {adv.closingDate} | Budget: {adv.budgetRange}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Placed bids */}
                <div className="space-y-3 border-t border-slate-100 pt-6">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Placed Bid Submissions</h4>
                  <div className="space-y-2.5">
                    {(state.bids || []).map(bid => (
                      <div key={bid.id} className="border border-slate-100 rounded-xl p-4 bg-slate-50/50 text-xs">
                        <div className="flex justify-between items-start">
                          <div>
                            <h5 className="font-bold text-slate-800">{bid.advertisedProjectTitle}</h5>
                            <p className="text-[10px] text-slate-500 mt-0.5">Bid ID: {bid.id} | Placed: {bid.submissionDate}</p>
                          </div>
                          <span className="text-[10px] bg-sky-50 text-sky-800 font-bold py-0.5 px-2 rounded-full border border-sky-100">
                            {bid.status.toUpperCase()}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-600 font-medium bg-white p-2.5 rounded-lg border border-slate-100 mt-3 leading-relaxed">
                          {bid.proposalDetails}
                        </p>
                        <div className="mt-2.5 flex justify-between items-center text-[10px]">
                          <span className="text-slate-400 font-semibold uppercase tracking-wider">Bid Amount (ZMW):</span>
                          <span className="font-mono font-bold text-slate-800">{formatZMW(bid.bidAmount)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

            </div>
          </div>
        )}

        {/* ==================== TEAM MESSAGING ==================== */}
        {activeSubTab === 'messaging' && (
          <div className="space-y-6">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <MessageSquare className="h-4.5 w-4.5 text-sky-500" />
              Enterprise Collaboration Hub (Live Site Chat Logs)
            </h3>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Sidebar chat participants */}
              <div className="lg:col-span-1 bg-slate-50 rounded-2xl p-5 border border-slate-100 space-y-4">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Active Workspace Personnel</h4>
                <div className="space-y-2.5">
                  {(state.users || []).map(usr => (
                    <div key={usr.id} className="flex items-center space-x-2.5 text-xs bg-white p-2.5 rounded-xl border border-slate-150">
                      <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></div>
                      <div>
                        <p className="font-bold text-slate-800">{usr.name}</p>
                        <p className="text-[9px] text-slate-400 uppercase tracking-wider font-semibold mt-0.5">{usr.role}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Interactive Chat Console */}
              <div className="lg:col-span-2 flex flex-col h-[420px] bg-white border border-slate-150 rounded-2xl overflow-x-auto shadow-xs">
                {/* Channel Header */}
                <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-700">#site-coordination-room</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedVideoStaff({});
                        setShowVideoSelector(true);
                      }}
                      className="ml-2 py-1 px-3 bg-rose-500 hover:bg-rose-600 text-white font-bold text-[10px] rounded-lg cursor-pointer flex items-center gap-1 transition-colors animate-pulse"
                    >
                      🎥 Start Live Video Call
                    </button>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">Total Transmissions: {(state.messages || []).length}</span>
                </div>

                {/* Messages Feed */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 font-sans">
                  {(state.messages || []).map(msg => (
                    <div key={msg.id} className="flex flex-col text-xs bg-slate-50 p-3 rounded-xl border border-slate-100 max-w-[85%] self-start">
                      <div className="flex justify-between items-center text-[10px] mb-1 gap-4">
                        <span className="font-bold text-sky-600">{msg.senderName} ({msg.senderRole})</span>
                        <span className="text-slate-400 font-medium font-mono">{msg.timestamp}</span>
                      </div>
                      <p className="text-slate-700 leading-relaxed font-medium">{msg.message}</p>
                    </div>
                  ))}
                </div>

                {/* Input form */}
                <form onSubmit={handleSendMessage} className="p-3 border-t border-slate-100 bg-slate-50 flex items-center space-x-2">
                  <input
                    type="text"
                    value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                    placeholder="Enter coordination message or site status report..."
                    className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                  <button
                    type="submit"
                    className="p-2.5 bg-sky-500 hover:bg-sky-600 text-slate-900 rounded-xl transition-colors cursor-pointer"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>

            </div>
          </div>
        )}

        {/* ==================== ANALYTICS & INSIGHTS ==================== */}
        {activeSubTab === 'analytics' && (() => {
          // 1. Determine past 7 days based on actual records (to handle historical seed data)
          let maxDate = new Date();
          const allDates: string[] = [];
          if (state.siteDiary) state.siteDiary.forEach(d => d.date && allDates.push(d.date));
          if (state.attendance) state.attendance.forEach(a => a.date && allDates.push(a.date));
          if (state.safetyReports) state.safetyReports.forEach(s => s.date && allDates.push(s.date));
          
          if (allDates.length > 0) {
            const parsedDates = allDates.map(d => new Date(d)).filter(d => !isNaN(d.getTime()));
            if (parsedDates.length > 0) {
              maxDate = new Date(Math.max(...parsedDates.map(d => d.getTime())));
            }
          }
          
          const past7Days: string[] = [];
          for (let i = 6; i >= 0; i--) {
            const d = new Date(maxDate);
            d.setDate(maxDate.getDate() - i);
            const yyyy = d.getFullYear();
            const mm = String(d.getMonth() + 1).padStart(2, '0');
            const dd = String(d.getDate()).padStart(2, '0');
            past7Days.push(`${yyyy}-${mm}-${dd}`);
          }

          // 2. Compute Weekly Site Activity
          const activityData = past7Days.map(dateStr => {
            const diariesCount = (state.siteDiary || []).filter(d => d.date === dateStr).length;
            const safetyCount = (state.safetyReports || []).filter(s => s.date === dateStr).length;
            const visitorsCount = (state.visitors || []).filter(v => v.date === dateStr).length;
            
            const dateObj = new Date(dateStr);
            const label = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
            
            return {
              date: dateStr,
              label,
              "Site Diaries": diariesCount,
              "Safety Reports": safetyCount,
              "Visitor Logs": visitorsCount,
              "Total Logs": diariesCount + safetyCount + visitorsCount
            };
          });

          // 3. Compute Attendance Trends
          const attendanceData = past7Days.map(dateStr => {
            const records = (state.attendance || []).filter(a => a.date === dateStr);
            const present = records.filter(a => a.status === 'present').length;
            const late = records.filter(a => a.status === 'late').length;
            const absent = records.filter(a => a.status === 'absent').length;
            const total = records.length;
            const rate = total > 0 ? Math.round(((present + late) / total) * 100) : 0;
            
            const dateObj = new Date(dateStr);
            const label = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
            
            return {
              date: dateStr,
              label,
              Present: present,
              Late: late,
              Absent: absent,
              "Daily Presence (%)": rate,
              Total: total
            };
          });

          // 4. Compute Material procurement / allocation / efficiency
          // Status allocation
          const statusCostData = [
            { name: 'Pending', value: 0, color: '#f59e0b' },
            { name: 'Approved', value: 0, color: '#0ea5e9' },
            { name: 'Purchased', value: 0, color: '#10b981' }
          ];
          
          const priorityCountData = [
            { name: 'Critical', value: 0, color: '#ef4444' },
            { name: 'High', value: 0, color: '#f97316' },
            { name: 'Medium', value: 0, color: '#3b82f6' },
            { name: 'Low', value: 0, color: '#64748b' }
          ];

          let totalMaterialCost = 0;
          let purchasedCost = 0;
          let approvedCost = 0;
          let pendingCost = 0;
          
          (state.materialRequests || []).forEach(req => {
            const cost = req.estimatedCost || 0;
            totalMaterialCost += cost;
            
            if (req.status === 'purchased') purchasedCost += cost;
            else if (req.status === 'approved') approvedCost += cost;
            else if (req.status === 'pending') pendingCost += cost;

            const statusEntry = statusCostData.find(s => s.name.toLowerCase() === (req.status || '').toLowerCase());
            if (statusEntry) {
              statusEntry.value += cost;
            }
            
            const priorityLabel = req.priority ? req.priority.charAt(0).toUpperCase() + req.priority.slice(1) : 'Medium';
            const priorityEntry = priorityCountData.find(p => p.name === priorityLabel);
            if (priorityEntry) {
              priorityEntry.value += 1;
            }
          });

          // Efficiency indicator: percentage of total requests cost that has been approved/purchased
          const procurementEfficiencyRatio = totalMaterialCost > 0 
            ? Math.round(((approvedCost + purchasedCost) / totalMaterialCost) * 100) 
            : 0;

          // Average attendance rate over past 7 days
          const avgAttendanceRate = (() => {
            const daysWithRecords = attendanceData.filter(d => d.Total > 0);
            if (daysWithRecords.length === 0) return 0;
            const sum = daysWithRecords.reduce((acc, curr) => acc + curr["Daily Presence (%)"], 0);
            return Math.round(sum / daysWithRecords.length);
          })();

          // Total activity log count in past 7 days
          const totalActivityCount = activityData.reduce((acc, curr) => acc + curr["Total Logs"], 0);

          return (
            <div className="space-y-8 animate-fade-in">
              {/* Header and overview */}
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-50/50 p-6 rounded-2xl border border-slate-100">
                <div>
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <BarChart2 className="h-5 w-5 text-sky-500" />
                    Operations Intelligence & Analytics Hub
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Real-time visual reports and trends compiled from attendance logs, site diaries, and material request workflows.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono bg-white px-3 py-1.5 rounded-lg border border-slate-100 text-slate-500">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  <span>Aligned Range: {past7Days[0]} to {past7Days[6]}</span>
                </div>
              </div>

              {/* KPI metrics row */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* KPI 1: Attendance */}
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex items-center space-x-4">
                  <div className="p-3.5 bg-sky-50 rounded-xl text-sky-600">
                    <Users className="h-6 w-6" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block font-mono">7-Day Attendance Avg</span>
                    <div className="flex items-baseline space-x-1.5 mt-0.5">
                      <span className="text-2xl font-black text-slate-800">{avgAttendanceRate}%</span>
                      <span className="text-[10px] font-bold text-emerald-600 flex items-center">
                        <TrendingUp className="h-3 w-3 mr-0.5 animate-pulse" /> Present
                      </span>
                    </div>
                  </div>
                </div>

                {/* KPI 2: Site Activity */}
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex items-center space-x-4">
                  <div className="p-3.5 bg-indigo-50 rounded-xl text-indigo-600">
                    <TrendingUp className="h-6 w-6" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block font-mono">Weekly Operations Logged</span>
                    <div className="flex items-baseline space-x-1.5 mt-0.5">
                      <span className="text-2xl font-black text-slate-800">{totalActivityCount} logs</span>
                      <span className="text-[10px] font-medium text-slate-400">site diaries & reports</span>
                    </div>
                  </div>
                </div>

                {/* KPI 3: Procurement Efficiency */}
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex items-center space-x-4">
                  <div className="p-3.5 bg-emerald-50 rounded-xl text-emerald-600">
                    <PieChart className="h-6 w-6" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block font-mono">Procurement Action Ratio</span>
                    <div className="flex items-baseline space-x-1.5 mt-0.5">
                      <span className="text-2xl font-black text-slate-800">{procurementEfficiencyRatio}%</span>
                      <span className="text-[10px] font-bold text-emerald-600">approved / purchased</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Graphic breakdown grids */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Chart 1: Weekly Site Activity */}
                <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs space-y-4">
                  <div>
                    <h4 className="font-bold text-slate-800 text-sm">Weekly Site Administration Activity</h4>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Daily compilation of logged site diaries, safety exception reports, and visitor counts.
                    </p>
                  </div>
                  <div className="h-72 w-full text-xs font-mono">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={activityData} margin={{ top: 10, right: 10, left: -25, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="label" stroke="#94a3b8" />
                        <YAxis stroke="#94a3b8" allowDecimals={false} />
                        <Tooltip contentStyle={{ fontFamily: 'monospace', fontSize: '11px', borderRadius: '12px' }} />
                        <Legend wrapperStyle={{ fontSize: '11px' }} />
                        <Bar dataKey="Site Diaries" fill="#0ea5e9" stackId="a" radius={[0, 0, 0, 0]} />
                        <Bar dataKey="Safety Reports" fill="#ef4444" stackId="a" radius={[0, 0, 0, 0]} />
                        <Bar dataKey="Visitor Logs" fill="#6366f1" stackId="a" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Chart 2: Worker Attendance Trends */}
                <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs space-y-4">
                  <div>
                    <h4 className="font-bold text-slate-800 text-sm">Labor Allocation & Attendance Trends</h4>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Stack tracking of prompt, late, or absent workforce and daily cumulative attendance percentage.
                    </p>
                  </div>
                  <div className="h-72 w-full text-xs font-mono">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={attendanceData} margin={{ top: 10, right: -10, left: -25, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="label" stroke="#94a3b8" />
                        <YAxis yAxisId="left" stroke="#94a3b8" allowDecimals={false} />
                        <YAxis yAxisId="right" orientation="right" stroke="#10b981" domain={[0, 100]} unit="%" />
                        <Tooltip contentStyle={{ fontFamily: 'monospace', fontSize: '11px', borderRadius: '12px' }} />
                        <Legend wrapperStyle={{ fontSize: '11px' }} />
                        <Bar yAxisId="left" dataKey="Present" fill="#10b981" stackId="attendance" radius={[0, 0, 0, 0]} />
                        <Bar yAxisId="left" dataKey="Late" fill="#f59e0b" stackId="attendance" radius={[0, 0, 0, 0]} />
                        <Bar yAxisId="left" dataKey="Absent" fill="#ef4444" stackId="attendance" radius={[4, 4, 0, 0]} />
                        <Line yAxisId="right" type="monotone" dataKey="Daily Presence (%)" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Chart 3: Material Usage Efficiency & Capital Allocation */}
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs space-y-6">
                <div>
                  <h4 className="font-bold text-slate-800 text-sm">Material Procurement Capital & Efficiency Distribution</h4>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Comparison of capital allocation across request validation milestones and count distribution of active operational priority tags.
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  {/* Left Column: Pie Chart representing Status Capital Allocation */}
                  <div className="lg:col-span-7 space-y-4">
                    <div className="text-xs font-bold text-slate-600 block">Commitment and Payout Allocation Status</div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                      <div className="sm:col-span-6 h-56 w-full text-xs">
                        <ResponsiveContainer width="100%" height="100%">
                          <RechartsPieChart>
                            <Pie
                              data={statusCostData}
                              cx="50%"
                              cy="50%"
                              innerRadius={60}
                              outerRadius={80}
                              paddingAngle={4}
                              dataKey="value"
                            >
                              {statusCostData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip formatter={(val) => [`$${(val as number).toLocaleString()}`, 'Estimated Cost']} />
                          </RechartsPieChart>
                        </ResponsiveContainer>
                      </div>

                      {/* Details list for the pie chart */}
                      <div className="sm:col-span-6 space-y-3">
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">Budget Distribution</div>
                        <div className="space-y-2">
                          {statusCostData.map((s, idx) => {
                            const percent = totalMaterialCost > 0 ? Math.round((s.value / totalMaterialCost) * 100) : 0;
                            return (
                              <div key={idx} className="flex items-center justify-between text-xs font-mono bg-slate-50 p-2 rounded-xl border border-slate-100">
                                <div className="flex items-center space-x-2">
                                  <span className="h-3 w-3 rounded-full inline-block" style={{ backgroundColor: s.color }} />
                                  <span className="text-slate-600 font-bold">{s.name}</span>
                                </div>
                                <div className="text-right">
                                  <span className="text-slate-800 font-bold block">${s.value.toLocaleString()}</span>
                                  <span className="text-slate-400 text-[10px] font-semibold">{percent}% of total</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        <div className="text-[10px] text-right font-bold text-slate-500 font-mono pt-1">
                          Cumulative Capital: ${totalMaterialCost.toLocaleString()}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Bar Chart representing Priority count */}
                  <div className="lg:col-span-5 space-y-4 border-t lg:border-t-0 lg:border-l border-slate-100 pt-6 lg:pt-0 lg:pl-8">
                    <div className="text-xs font-bold text-slate-600 block">Material Request Urgency Profile</div>
                    <div className="h-56 w-full text-xs font-mono">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={priorityCountData} layout="vertical" margin={{ top: 5, right: 10, left: -25, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                          <XAxis type="number" stroke="#94a3b8" allowDecimals={false} />
                          <YAxis type="category" dataKey="name" stroke="#94a3b8" />
                          <Tooltip contentStyle={{ fontFamily: 'monospace', fontSize: '11px', borderRadius: '12px' }} />
                          <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                            {priorityCountData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="text-[10px] text-slate-400 font-medium leading-normal italic text-center">
                      *Categorization represents critical vs standard delivery schedules requested by construction lead engineers.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Vector CAD Drawing Editor Modal Overlay */}
        {editingDrawing && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4 sm:p-6 overflow-y-auto">
            <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden relative">
              <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Vector CAD Blueprint Workbench</h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">Editing: {editingDrawing.title} ({editingDrawing.sheetNumber})</p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingDrawing(null)}
                  className="p-1.5 hover:bg-slate-200 text-slate-400 hover:text-slate-700 rounded-lg text-xs font-bold cursor-pointer transition-colors"
                >
                  ✕ Close Workbench
                </button>
              </div>
              <div className="flex-1 overflow-hidden p-6 bg-slate-100">
                <DrawingCanvas
                  drawingId={editingDrawing.id}
                  drawingTitle={editingDrawing.title}
                  initialCanvasData={editingDrawing.canvasData}
                  onSave={handleSaveDrawingCanvas}
                  onClose={() => setEditingDrawing(null)}
                />
              </div>
            </div>
          </div>
        )}

        {/* Digital Signature Pad Modal Overlay */}
        {signingItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4 cursor-pointer">
            <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-md overflow-hidden relative p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Affix Approved Digital Signature</h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">Zambian Electronic Signature Act Compliance Key</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSigningItem(null)}
                  className="text-slate-400 hover:text-slate-700 font-bold text-xs cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <p className="text-[10px] text-slate-500 font-medium leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                You are about to sign <strong className="text-slate-700">"{signingItem.title}"</strong>. This will generate a cryptographically bound electronic signature lock.
              </p>
              <SignaturePad
                onSave={handleSaveSignature}
                onClose={() => setSigningItem(null)}
              />
            </div>
          </div>
        )}

        {/* Live Video Call Jitsi Overlay */}
        {activeMeeting && (
          <VideoCall
            currentUserId={currentUser.id}
            currentUserName={currentUser.name}
            initialInvitedIds={Object.keys(selectedVideoStaff).filter(k => selectedVideoStaff[k])}
            onClose={() => setActiveMeeting(false)}
          />
        )}

        {/* Video Call Personnel Selector Modal */}
        {showVideoSelector && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 sm:p-6 overflow-y-auto">
            <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-2xl flex flex-col overflow-hidden max-h-[90vh]">
              {/* Header */}
              <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <div>
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                    <Video className="h-4.5 w-4.5 text-rose-500 animate-pulse" />
                    Setup Live Collaboration Call
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">Select specific personnel to join this instant remote video room</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowVideoSelector(false)}
                  className="p-1.5 hover:bg-slate-200 text-slate-400 hover:text-slate-700 rounded-lg text-xs font-bold cursor-pointer transition-colors"
                >
                  ✕
                </button>
              </div>

              {/* Selector Content */}
              <div className="p-6 overflow-y-auto space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-600">Available Personnel ({((state.users || []).filter(u => u.id !== currentUser.id)).length})</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const allStaff: Record<string, boolean> = {};
                        (state.users || []).forEach(u => {
                          if (u.id !== currentUser.id) {
                            allStaff[u.id] = true;
                          }
                        });
                        setSelectedVideoStaff(allStaff);
                      }}
                      className="text-[10px] font-bold text-sky-600 hover:text-sky-700 hover:underline cursor-pointer"
                    >
                      Select All
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => setSelectedVideoStaff({})}
                      className="text-[10px] font-bold text-slate-500 hover:text-slate-600 hover:underline cursor-pointer"
                    >
                      Clear Selection
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[45vh] overflow-y-auto pr-1">
                  {(state.users || []).filter(usr => usr.id !== currentUser.id).map(usr => {
                    const isSelected = !!selectedVideoStaff[usr.id];
                    return (
                      <div 
                        key={usr.id} 
                        onClick={() => setSelectedVideoStaff(prev => ({ ...prev, [usr.id]: !prev[usr.id] }))}
                        className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                          isSelected 
                            ? 'bg-rose-50/50 border-rose-200 shadow-xs' 
                            : 'bg-white border-slate-150 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold uppercase ${
                            isSelected ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'
                          }`}>
                            {usr.name.charAt(0)}
                          </div>
                          <div className="text-left">
                            <p className="font-bold text-xs text-slate-800">{usr.name}</p>
                            <p className="text-[9px] text-slate-400 uppercase tracking-wider font-semibold mt-0.5">{usr.role}</p>
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}} // handled by div onClick
                          className="h-3.5 w-3.5 text-rose-600 border-slate-300 rounded focus:ring-rose-500 cursor-pointer"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Actions Footer */}
              <div className="p-5 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowVideoSelector(false)}
                  className="px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowVideoSelector(false);
                    setActiveMeeting(true);
                  }}
                  className="px-5 py-2 bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs rounded-xl cursor-pointer shadow-md shadow-rose-500/10 flex items-center gap-1.5 transition-all"
                >
                  <Video className="h-4 w-4" />
                  Launch Video Call ({Object.values(selectedVideoStaff).filter(Boolean).length} invited)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== UNIVERSAL EDIT MODAL ==================== */}
        {editingItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4 cursor-pointer" onClick={() => setEditingItem(null)}>
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                const endpointMap: Record<string, string> = {
                  worker: 'workers',
                  sitediary: 'sitediary',
                  safetyreport: 'safetyreports',
                  visitor: 'visitors',
                  subcontract: 'subcontracts',
                  sparepart: 'spareparts',
                  materialrequest: 'materialrequests'
                };
                handleSaveItemEdit(endpointMap[editingItem.type], editingItem.id, editingItem.data);
              }}
              className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-md overflow-hidden relative p-6 space-y-4" 
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Edit {editingItem.type.toUpperCase()} Record</h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">Secure operations ledger system</p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="text-slate-400 hover:text-slate-700 font-bold text-xs cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3 text-xs max-h-[60vh] overflow-y-auto pr-1">
                {editingItem.type === 'worker' && (
                  <>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Name</label>
                      <input 
                        type="text" 
                        required 
                        value={editingItem.data.name || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, name: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Trade</label>
                      <input 
                        type="text" 
                        required 
                        value={editingItem.data.trade || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, trade: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Phone</label>
                      <input 
                        type="text" 
                        required 
                        value={editingItem.data.phone || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, phone: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Daily Rate (ZMW)</label>
                      <input 
                        type="number" 
                        required 
                        value={editingItem.data.dailyRate || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, dailyRate: parseFloat(e.target.value) } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">PSV License Expiry</label>
                      <input 
                        type="date" 
                        value={editingItem.data.psvLicenseExpiry || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, psvLicenseExpiry: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Medical Certificate Expiry</label>
                      <input 
                        type="date" 
                        value={editingItem.data.medicalExpiry || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, medicalExpiry: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                  </>
                )}

                {editingItem.type === 'sitediary' && (
                  <>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Weather conditions</label>
                      <input 
                        type="text" 
                        required 
                        value={editingItem.data.weather || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, weather: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Access / Site Conditions</label>
                      <input 
                        type="text" 
                        required 
                        value={editingItem.data.siteConditions || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, siteConditions: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Daily Progress summary</label>
                      <textarea 
                        required 
                        value={editingItem.data.progressSummary || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, progressSummary: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs h-24"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Challenges or Delays</label>
                      <input 
                        type="text" 
                        value={editingItem.data.challenges || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, challenges: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                  </>
                )}

                {editingItem.type === 'safetyreport' && (
                  <>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Inspector</label>
                      <input 
                        type="text" 
                        required 
                        value={editingItem.data.inspectorName || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, inspectorName: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Hazards Identified</label>
                      <input 
                        type="text" 
                        required 
                        value={editingItem.data.hazardsIdentified || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, hazardsIdentified: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Severity</label>
                      <select 
                        value={editingItem.data.severity || 'low'} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, severity: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none"
                      >
                        <option value="low">Low - Minor issue</option>
                        <option value="medium">Medium - Action required</option>
                        <option value="high">High - Stop Work warning</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Accidents / Incidents</label>
                      <input 
                        type="text" 
                        value={editingItem.data.accidentsIncidents || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, accidentsIncidents: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Resolution Plan</label>
                      <input 
                        type="text" 
                        value={editingItem.data.resolutionPlan || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, resolutionPlan: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                  </>
                )}

                {editingItem.type === 'visitor' && (
                  <>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Visitor Category</label>
                      <select
                        value={editingItem.data.visitorType || 'site'}
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, visitorType: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs font-semibold"
                      >
                        <option value="site">Site Visitor</option>
                        <option value="office">Office Visitor</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Visitor Name</label>
                      <input 
                        type="text" 
                        required 
                        value={editingItem.data.name || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, name: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Company</label>
                      <input 
                        type="text" 
                        required 
                        value={editingItem.data.company || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, company: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Phone Number</label>
                      <input 
                        type="text" 
                        value={editingItem.data.phone || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, phone: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Location / Site</label>
                      <input 
                        type="text" 
                        value={editingItem.data.location || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, location: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Purpose</label>
                      <input 
                        type="text" 
                        required 
                        value={editingItem.data.purpose || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, purpose: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Host / Escort Person</label>
                      <input 
                        type="text" 
                        required 
                        value={editingItem.data.contactPerson || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, contactPerson: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Time In</label>
                        <input 
                          type="time" 
                          value={editingItem.data.timeIn || ''} 
                          onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, timeIn: e.target.value } })}
                          className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Time Out</label>
                        <input 
                          type="time" 
                          value={editingItem.data.timeOut || ''} 
                          onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, timeOut: e.target.value } })}
                          className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs font-mono"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Status</label>
                      <select
                        value={editingItem.data.status || 'checked_in'}
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, status: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs font-semibold"
                      >
                        <option value="checked_in">On Premises (Checked In)</option>
                        <option value="checked_out">Checked Out</option>
                      </select>
                    </div>
                  </>
                )}

                {editingItem.type === 'subcontract' && (
                  <>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Subcontractor Name</label>
                      <input 
                        type="text" 
                        required 
                        value={editingItem.data.subcontractorName || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, subcontractorName: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Trade/Scope</label>
                      <input 
                        type="text" 
                        required 
                        value={editingItem.data.trade || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, trade: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Representative / Contact</label>
                      <input 
                        type="text" 
                        required 
                        value={editingItem.data.contactPerson || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, contactPerson: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Contract Value (ZMW)</label>
                      <input 
                        type="number" 
                        required 
                        value={editingItem.data.contractValue || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, contractValue: parseFloat(e.target.value) } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                  </>
                )}

                {editingItem.type === 'sparepart' && (
                  <>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Part Name</label>
                      <input 
                        type="text" 
                        required 
                        value={editingItem.data.partName || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, partName: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Machine Type</label>
                      <input 
                        type="text" 
                        required 
                        value={editingItem.data.machineType || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, machineType: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Part Number</label>
                      <input 
                        type="text" 
                        required 
                        value={editingItem.data.partNumber || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, partNumber: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Quantity</label>
                      <input 
                        type="number" 
                        required 
                        value={editingItem.data.quantity || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, quantity: parseInt(e.target.value, 10) } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                  </>
                )}

                {editingItem.type === 'materialrequest' && (
                  <>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Material Item</label>
                      <input 
                        type="text" 
                        required 
                        value={editingItem.data.itemName || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, itemName: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Quantity</label>
                      <input 
                        type="number" 
                        required 
                        value={editingItem.data.quantity || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, quantity: parseFloat(e.target.value) } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Unit</label>
                      <input 
                        type="text" 
                        required 
                        value={editingItem.data.uom || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, uom: e.target.value } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Estimated Cost (ZMW)</label>
                      <input 
                        type="number" 
                        required 
                        value={editingItem.data.estimatedCost || ''} 
                        onChange={(e) => setEditingItem({ ...editingItem, data: { ...editingItem.data, estimatedCost: parseFloat(e.target.value) } })}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs"
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-sky-500 hover:bg-sky-600 text-slate-900 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ==================== WORKER QR PASSPORT MODAL ==================== */}
        {selectedQRWorker && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4 sm:p-6" onClick={() => {
            if (!isScanning) {
              setSelectedQRWorker(null);
              setScanSuccess(false);
            }
          }}>
            <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-md overflow-hidden relative p-6 space-y-5" onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                    <QrCode className="h-4.5 w-4.5 text-sky-500 animate-pulse" />
                    Field Worker QR Passport
                  </h3>
                  <p className="text-[10px] text-slate-400">Verifiable physical badge & encoded site profile</p>
                </div>
                <button
                  type="button"
                  disabled={isScanning}
                  onClick={() => {
                    setSelectedQRWorker(null);
                    setScanSuccess(false);
                  }}
                  className="p-1 text-slate-400 hover:text-slate-600 font-bold text-xs cursor-pointer disabled:opacity-30"
                >
                  ✕
                </button>
              </div>

              {!isScanning && !scanSuccess && (
                <div className="flex flex-col items-center text-center space-y-4 pt-2">
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl relative shadow-2xs group">
                    <img 
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(JSON.stringify({ workerId: selectedQRWorker.id, name: selectedQRWorker.name, phone: selectedQRWorker.phone }))}`}
                      alt="Worker QR Badge"
                      className="w-40 h-40 object-contain rounded-lg"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.target as any).src = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 4 4'><rect width='4' height='4' fill='white'/><rect width='1' height='1' fill='black'/><rect x='3' width='1' height='1' fill='black'/><rect y='3' width='1' height='1' fill='black'/><rect x='1' y='1' width='2' height='2' fill='black'/></svg>";
                      }}
                    />
                    <div className="absolute inset-0 border border-dashed border-sky-400/50 rounded-2xl pointer-events-none group-hover:scale-105 transition-transform" />
                  </div>

                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-slate-800">{selectedQRWorker.name}</h4>
                    <p className="text-[10px] text-slate-500 font-medium">{selectedQRWorker.trade} • {selectedQRWorker.phone}</p>
                    <p className="text-[10px] text-slate-400 font-mono">ID: {selectedQRWorker.id}</p>
                  </div>

                  <div className="w-full flex flex-col gap-2 pt-2">
                    <button
                      type="button"
                      onClick={handleSimulateScan}
                      className="w-full bg-sky-500 hover:bg-sky-600 text-slate-900 font-bold py-2 rounded-xl text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-md shadow-sky-500/10"
                    >
                      <QrCode className="h-4 w-4" />
                      Simulate Site Foreman QR Scan
                    </button>
                    
                    <button
                      type="button"
                      onClick={() => {
                        window.open(`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(JSON.stringify({ workerId: selectedQRWorker.id, name: selectedQRWorker.name, phone: selectedQRWorker.phone }))}`, '_blank');
                      }}
                      className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-1.5 rounded-xl text-[10px] transition-colors cursor-pointer"
                    >
                      Print/Download Physical QR Badge
                    </button>
                  </div>
                </div>
              )}

              {isScanning && (
                <div className="flex flex-col items-center justify-center py-10 space-y-4">
                  <div className="relative w-40 h-40 bg-slate-950 rounded-2xl flex items-center justify-center border border-slate-800 overflow-hidden shadow-inner">
                    <div className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-sky-400 rounded-tl" />
                    <div className="absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-sky-400 rounded-tr" />
                    <div className="absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-sky-400 rounded-bl" />
                    <div className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-sky-400 rounded-br" />
                    
                    <QrCode className="h-16 w-16 text-slate-800 animate-pulse" />
                    
                    <div className="absolute left-0 right-0 h-0.5 bg-rose-500 shadow-md shadow-rose-500/80 animate-bounce" style={{ animationDuration: '1.5s' }} />
                  </div>
                  
                  <div className="text-center">
                    <p className="text-xs font-bold text-slate-700 animate-pulse">Scanning Badge...</p>
                    <p className="text-[10px] text-slate-400 mt-1">Reading secure metadata</p>
                  </div>
                </div>
              )}

              {scanSuccess && (
                <div className="space-y-4 pt-1">
                  <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 flex items-center gap-3.5 shadow-2xs">
                    <div className="h-10 w-10 rounded-full bg-emerald-500 flex items-center justify-center text-slate-950 font-black text-lg">✓</div>
                    <div>
                      <h4 className="text-xs font-bold text-emerald-900">Worker Identity Verified</h4>
                      <p className="text-[10px] text-emerald-700 font-medium">Site Entry Auth Token validated successfully</p>
                    </div>
                  </div>

                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-2 text-xs">
                    <div className="flex justify-between border-b border-slate-100/80 pb-1.5">
                      <span className="text-slate-400 font-medium">Worker Name</span>
                      <span className="font-bold text-slate-800">{selectedQRWorker.name}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100/80 pb-1.5">
                      <span className="text-slate-400 font-medium">Specialization</span>
                      <span className="font-bold text-slate-800">{selectedQRWorker.trade}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100/80 pb-1.5">
                      <span className="text-slate-400 font-medium">Phone Contact</span>
                      <span className="font-bold font-mono text-slate-800">{selectedQRWorker.phone}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100/80 pb-1.5">
                      <span className="text-slate-400 font-medium">Wage Rate</span>
                      <span className="font-bold text-slate-800">{formatZMW(selectedQRWorker.dailyRate)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-medium">Enrolled By</span>
                      <span className="font-bold text-sky-700">{selectedQRWorker.enrolledBy || 'Civil Engineer'}</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h5 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Credential Expiry Statuses</h5>
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="bg-slate-50 border border-slate-100 rounded-xl p-2.5 flex flex-col space-y-1">
                        <span className="text-[10px] font-bold text-slate-500">PSV Driver's License</span>
                        {selectedQRWorker.psvLicenseExpiry ? (
                          <div className={`mt-1 font-medium text-center py-1 px-2 rounded-md border truncate text-[10px] ${checkExpiryStatus(selectedQRWorker.psvLicenseExpiry).color}`}>
                            {checkExpiryStatus(selectedQRWorker.psvLicenseExpiry).label}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic mt-1 text-[10px]">No Expiry Date</span>
                        )}
                      </div>
                      <div className="bg-slate-50 border border-slate-100 rounded-xl p-2.5 flex flex-col space-y-1">
                        <span className="text-[10px] font-bold text-slate-500">Medical Certificate</span>
                        {selectedQRWorker.medicalExpiry ? (
                          <div className={`mt-1 font-medium text-center py-1 px-2 rounded-md border truncate text-[10px] ${checkExpiryStatus(selectedQRWorker.medicalExpiry).color}`}>
                            {checkExpiryStatus(selectedQRWorker.medicalExpiry).label}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic mt-1 text-[10px]">No Expiry Date</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-3.5 space-y-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Check-In Active Project</label>
                      <select
                        value={selectedScanProject}
                        onChange={(e) => setSelectedScanProject(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none"
                      >
                        <option value="">-- Leave Checked-Out --</option>
                        {(state.projects || []).map(p => (
                          <option key={p.id} value={p.id}>{p.title}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Fast-Track Attendance</span>
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => handleScanMarkAttendance('present')}
                          className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold py-2 rounded-xl text-xs cursor-pointer transition-colors"
                        >
                          Mark Present
                        </button>
                        <button
                          type="button"
                          onClick={() => handleScanMarkAttendance('late')}
                          className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold py-2 rounded-xl text-xs cursor-pointer transition-colors"
                        >
                          Mark Late
                        </button>
                        <button
                          type="button"
                          onClick={() => handleScanMarkAttendance('absent')}
                          className="bg-rose-500 hover:bg-rose-600 text-slate-950 font-extrabold py-2 rounded-xl text-xs cursor-pointer transition-colors"
                        >
                          Mark Absent
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== DAILY OPERATIONS SUMMARY REPORT MODAL ==================== */}
        {showDailySummaryModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fade-in">
            <div className="relative w-full max-w-2xl bg-slate-900 rounded-2xl shadow-2xl border border-slate-800 overflow-hidden flex flex-col max-h-[85vh]">
              {/* Header */}
              <div className="p-4 bg-slate-800/80 border-b border-slate-800 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4.5 w-4.5 text-sky-400 animate-pulse" />
                  <div>
                    <h3 className="text-sm font-bold text-white">Daily Operations Intelligence Report</h3>
                    <p className="text-[10px] text-slate-400">AI-generated synthesis of diaries, visitors, and safety audit entries for {attendanceDate}</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowDailySummaryModal(false)}
                  className="p-1.5 hover:bg-slate-700/60 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Content Body */}
              <div className="p-5 overflow-y-auto space-y-4">
                {loadingDailySummary ? (
                  <div className="flex flex-col items-center justify-center py-16 space-y-4">
                    <RefreshCw className="h-8 w-8 text-sky-400 animate-spin" />
                    <p className="text-xs text-slate-400 font-mono text-center">
                      Synthesizing daily site diaries & safety audits via Gemini...
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4 bg-slate-950 p-4.5 rounded-xl border border-slate-800/80">
                    {dailySummaryIsOffline && (
                      <div className="bg-amber-950/40 border border-amber-900/60 rounded-lg p-2.5 flex items-start gap-2 text-amber-300">
                        <AlertCircle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
                        <div className="text-[10px]">
                          <span className="font-bold">Offline Analytics Active:</span> Displaying local cognitive rule-engine summary because of standard network limits or missing server credentials.
                        </div>
                      </div>
                    )}

                    <div className="prose prose-invert max-w-none text-slate-300 font-sans space-y-3.5">
                      {dailySummaryText.split('\n').map((line, idx) => {
                        // Bold replacements (**bold**)
                        const parts = line.split(/\*\*(.*?)\*\*/g);
                        const renderTextParts = () => {
                          return parts.map((part, i) => {
                            if (i % 2 === 1) {
                              return <strong key={i} className="font-bold text-white">{part}</strong>;
                            }
                            return part;
                          });
                        };

                        if (line.startsWith('##')) {
                          return <h2 key={idx} className="text-base font-extrabold text-white pt-2.5 border-b border-slate-800 pb-1">{line.replace('##', '').trim()}</h2>;
                        }
                        if (line.startsWith('###')) {
                          return <h3 key={idx} className="text-xs font-bold text-sky-400 pt-2">{line.replace('###', '').trim()}</h3>;
                        }
                        if (line.startsWith('-')) {
                          return (
                            <div key={idx} className="pl-4 flex items-start gap-2 text-slate-300 text-[11px] leading-relaxed">
                              <span className="text-sky-500 mt-1.5 shrink-0 h-1.5 w-1.5 rounded-full bg-sky-500"></span>
                              <span>{renderTextParts()}</span>
                            </div>
                          );
                        }
                        if (/^\d+\./.test(line)) {
                          return <div key={idx} className="pl-4 font-medium text-slate-200 text-[11px] my-1 leading-relaxed">{line}</div>;
                        }
                        if (line.trim() === '') {
                          return <div key={idx} className="h-1"></div>;
                        }
                        return <p key={idx} className="text-slate-300 text-[11px] leading-relaxed">{renderTextParts()}</p>;
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer buttons */}
              <div className="p-4 bg-slate-800/80 border-t border-slate-800 flex justify-between items-center gap-3">
                <span className="text-[9px] font-mono text-slate-400">
                  Data Scope: {attendanceDate} • Gemini System
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      const blob = new Blob([dailySummaryText], { type: 'text/plain;charset=utf-8' });
                      const url = URL.createObjectURL(blob);
                      const link = document.createElement('a');
                      link.href = url;
                      link.download = `daily-summary-${attendanceDate}.md`;
                      link.click();
                      URL.revokeObjectURL(url);
                    }}
                    disabled={loadingDailySummary || !dailySummaryText}
                    className="px-3.5 py-1.5 border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold rounded-lg hover:text-white transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Export Markdown
                  </button>
                  <button
                    onClick={() => setShowDailySummaryModal(false)}
                    className="px-4 py-1.5 bg-sky-500 hover:bg-sky-600 text-slate-950 text-[11px] font-bold rounded-lg cursor-pointer transition-colors"
                  >
                    Dismiss Report
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== PROFESSIONAL ATTENDANCE REGISTER DIALOG ==================== */}
        {showAttendanceRegisterModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fade-in">
            <div className="relative w-full max-w-5xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
              {/* Header */}
              <div className="p-5 bg-slate-50 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 bg-sky-500/10 rounded-xl text-sky-600 shrink-0">
                    <CheckSquare className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      Professional Ledger-Linked Attendance & Payroll Register
                    </h3>
                    <p className="text-[11px] text-slate-500 font-medium">
                      Real-time roll call linked with worker accounts. Marking workers as present immediately updates ledger balances based on daily wage rates.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 self-end sm:self-auto shrink-0">
                  {/* Target Date Picker */}
                  <div className="flex items-center gap-1.5 bg-white border border-slate-200 px-3 py-1.5 rounded-lg shadow-3xs">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-sans">Date:</span>
                    <input
                      type="date"
                      value={attendanceDate}
                      onChange={(e) => setAttendanceDate(e.target.value)}
                      className="bg-transparent border-none text-xs font-bold text-slate-700 focus:outline-none focus:ring-0 p-0 cursor-pointer font-mono"
                    />
                  </div>

                  <button
                    onClick={() => setShowAttendanceRegisterModal(false)}
                    className="p-2 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-700 transition-colors cursor-pointer border border-slate-200 bg-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Project Report Export Panel */}
              <div className="px-5 py-3 bg-sky-50/50 border-b border-slate-200/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-sky-500 animate-pulse"></span>
                  <span className="text-[11px] font-bold text-sky-800 uppercase tracking-wider font-sans">Project Financial & Attendance Ledger Export:</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={exportProjectId}
                    onChange={(e) => setExportProjectId(e.target.value)}
                    className="bg-white border border-slate-200 text-slate-750 text-xs font-semibold px-3 py-1.5 rounded-lg shadow-3xs focus:outline-none focus:ring-1 focus:ring-sky-500 cursor-pointer min-w-[200px]"
                  >
                    <option value="">All Projects & Sites combined</option>
                    {(state.projects || []).map(p => (
                      <option key={p.id} value={p.id}>{p.title}</option>
                    ))}
                  </select>
                  <button
                    onClick={() => handleExportProjectAttendancePDF(exportProjectId)}
                    className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold rounded-lg flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5 text-sky-400" />
                    <span>Compile & Export PDF Ledger</span>
                  </button>
                </div>
              </div>

              {/* Stats & Search Row */}
              <div className="px-5 py-4 bg-slate-50/50 border-b border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                {/* Search */}
                <div className="md:col-span-4 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    value={searchWorkerQuery}
                    onChange={(e) => setSearchWorkerQuery(e.target.value)}
                    placeholder="Search workers by name or trade..."
                    className="w-full bg-white border border-slate-250 text-slate-800 placeholder-slate-400 pl-9 pr-3 py-2 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-sky-500 transition-all font-medium"
                  />
                  {searchWorkerQuery && (
                    <button
                      onClick={() => setSearchWorkerQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-450 hover:text-slate-700 text-xs font-bold cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* KPI stats */}
                <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-3xs text-center flex flex-col justify-center">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Workforce Size</span>
                    <span className="text-sm font-extrabold text-slate-800 font-mono mt-0.5">{state.workers?.length || 0} Workers</span>
                  </div>
                  
                  {/* Today's roll stats */}
                  {(() => {
                    const todayRecords = (state.attendance || []).filter(r => r.date === attendanceDate);
                    const presentCount = todayRecords.filter(r => r.status === 'present' || r.status === 'late').length;
                    const absentCount = todayRecords.filter(r => r.status === 'absent').length;

                    return (
                      <>
                        <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-3xs text-center flex flex-col justify-center">
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Today Present</span>
                          <span className="text-sm font-extrabold text-emerald-600 font-mono mt-0.5">{presentCount} Workers</span>
                        </div>
                        <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-3xs text-center flex flex-col justify-center">
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Today Absent</span>
                          <span className="text-sm font-extrabold text-rose-500 font-mono mt-0.5">{absentCount} Workers</span>
                        </div>
                      </>
                    );
                  })()}

                  {/* Combined Unpaid Balance */}
                  {(() => {
                    const totalUnpaidAll = (state.workers || []).reduce((acc, w) => {
                      const records = (state.attendance || []).filter(r => r.workerId === w.id);
                      const totalPresentDays = records.filter(r => r.status === 'present' || r.status === 'late').length;
                      const totalEarned = totalPresentDays * w.dailyRate;
                      const workerPayments = (state.payments || []).filter(p => p.moduleType === 'Worker Payments' && p.referenceId === w.id && p.status !== 'rejected');
                      const totalClaimed = workerPayments.reduce((pAcc, pCurr) => pAcc + (pCurr.amount || 0), 0);
                      return acc + Math.max(0, totalEarned - totalClaimed);
                    }, 0);

                    return (
                      <div className="bg-sky-50/60 p-2.5 rounded-xl border border-sky-100 shadow-3xs text-center flex flex-col justify-center">
                        <span className="text-[9px] font-bold text-sky-700 uppercase tracking-wider block">Unpaid Balance</span>
                        <span className="text-sm font-black text-indigo-700 font-mono mt-0.5">{formatZMW(totalUnpaidAll)}</span>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Roster & Payroll Sheet Table */}
              <div className="p-5 overflow-y-auto flex-1">
                {filteredWorkers.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 space-y-3 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    <Users className="h-8 w-8 text-slate-400" />
                    <p className="text-xs text-slate-500 font-medium text-center">
                      No registered workforce workers matched your criteria.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Desktop View */}
                    <div className="hidden lg:block border border-slate-150 rounded-xl overflow-hidden shadow-3xs">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 text-slate-400 text-[10px] uppercase font-bold tracking-wider border-b border-slate-150">
                            <th className="p-3.5">Worker details</th>
                            <th className="p-3.5">Daily rate</th>
                            <th className="p-3.5">Attendance records</th>
                            <th className="p-3.5">Payroll ledger summary</th>
                            <th className="p-3.5 text-center">Daily roster status ({attendanceDate})</th>
                            <th className="p-3.5 text-right">Quick action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {filteredWorkers.map((worker) => {
                            // Find today's specific record
                            const todaysRecord = (state.attendance || []).find(
                              r => r.workerId === worker.id && r.date === attendanceDate
                            );

                            // History & Financial standing
                            const records = (state.attendance || []).filter(r => r.workerId === worker.id);
                            const presentCount = records.filter(r => r.status === 'present').length;
                            const lateCount = records.filter(r => r.status === 'late').length;
                            const absentCount = records.filter(r => r.status === 'absent').length;

                            const totalPresentDays = presentCount + lateCount;
                            const totalEarned = totalPresentDays * worker.dailyRate;

                            // Worker payments (Module Worker Payments)
                            const paymentsForWorker = (state.payments || []).filter(
                              p => p.moduleType === 'Worker Payments' && p.referenceId === worker.id && p.status !== 'rejected'
                            );
                            const totalPaidClaimed = paymentsForWorker.reduce((acc, curr) => acc + (curr.amount || 0), 0);
                            const unpaidBalance = Math.max(0, totalEarned - totalPaidClaimed);

                            // Style for trade avatar
                            let avatarColor = 'text-slate-700 bg-slate-100';
                            if (worker.trade === 'Mason') avatarColor = 'text-amber-700 bg-amber-50 border-amber-200';
                            else if (worker.trade === 'Carpenter') avatarColor = 'text-orange-700 bg-orange-50 border-orange-200';
                            else if (worker.trade === 'Steel Fixer') avatarColor = 'text-blue-700 bg-blue-50 border-blue-200';
                            else if (worker.trade === 'Plumber') avatarColor = 'text-sky-700 bg-sky-50 border-sky-200';
                            else if (worker.trade === 'Electrician') avatarColor = 'text-yellow-700 bg-yellow-50 border-yellow-250';

                            return (
                              <tr key={worker.id} className="hover:bg-slate-50/50 transition-all">
                                {/* Worker details */}
                                <td className="p-3.5">
                                  <div className="flex items-center gap-3">
                                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-extrabold text-xs border shrink-0 ${avatarColor}`}>
                                      {worker.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                                    </div>
                                    <div>
                                      <div className="font-bold text-slate-800">{worker.name}</div>
                                      <span className="text-[10px] text-slate-400 font-medium block">{worker.trade} • {worker.phone || 'No phone'}</span>
                                    </div>
                                  </div>
                                </td>

                                {/* Daily rate */}
                                <td className="p-3.5 font-mono font-bold text-slate-700 text-xs">
                                  {formatZMW(worker.dailyRate)}/day
                                </td>

                                {/* Attendance records */}
                                <td className="p-3.5 space-y-1">
                                  <div className="flex items-center gap-1.5 text-[10px] font-sans font-semibold text-slate-500">
                                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                    <span>{presentCount} Present</span>
                                    {lateCount > 0 && (
                                      <>
                                        <span className="text-slate-300">•</span>
                                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                                        <span>{lateCount} Late</span>
                                      </>
                                    )}
                                    {absentCount > 0 && (
                                      <>
                                        <span className="text-slate-300">•</span>
                                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-rose-400"></span>
                                        <span>{absentCount} Absent</span>
                                      </>
                                    )}
                                  </div>
                                  <span className="text-[9px] text-slate-400 font-mono block">History span: {records.length} days logged</span>
                                </td>

                                {/* Payroll ledger summary */}
                                <td className="p-3.5">
                                  <div className="space-y-1 text-[11px] max-w-[180px]">
                                    <div className="flex justify-between text-slate-500 gap-2">
                                      <span>Earned (Wages):</span>
                                      <span className="font-mono font-bold text-slate-700">{formatZMW(totalEarned)}</span>
                                    </div>
                                    <div className="flex justify-between text-slate-500 gap-2">
                                      <span>Claimed/Disbursed:</span>
                                      <span className="font-mono text-slate-600">{formatZMW(totalPaidClaimed)}</span>
                                    </div>
                                    <div className="flex justify-between font-bold border-t border-slate-100 pt-0.5 gap-4">
                                      <span>Unpaid Balance:</span>
                                      <span className={`font-mono ${unpaidBalance > 0 ? 'text-indigo-600 font-extrabold' : 'text-emerald-600 font-semibold'}`}>
                                        {formatZMW(unpaidBalance)}
                                      </span>
                                    </div>
                                  </div>
                                </td>

                                {/* Daily roster status and selection buttons */}
                                <td className="p-3.5 text-center">
                                  <div className="flex flex-col items-center gap-2">
                                    {/* Roster Badge */}
                                    <div>
                                      {todaysRecord ? (
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                                          todaysRecord.status === 'present'
                                            ? 'bg-emerald-50 text-emerald-700 border-emerald-100 shadow-3xs'
                                            : todaysRecord.status === 'late'
                                            ? 'bg-amber-50 text-amber-700 border-amber-100 shadow-3xs'
                                            : 'bg-rose-50 text-rose-700 border-rose-100 shadow-3xs'
                                        }`}>
                                          {todaysRecord.status.toUpperCase()}
                                        </span>
                                      ) : (
                                        <span className="text-[10px] text-slate-400 font-semibold bg-slate-50 border border-slate-150 px-2 py-0.5 rounded-full italic">Not Marked</span>
                                      )}
                                    </div>

                                    {/* Quick Toggle Buttons */}
                                    <div className="inline-flex rounded-lg border border-slate-200 overflow-hidden text-[10px] bg-white shadow-3xs">
                                      <button
                                        onClick={() => handleMarkAttendance(worker.id, 'present')}
                                        className={`px-3 py-1.5 font-bold border-r border-slate-200 cursor-pointer transition-colors ${
                                          todaysRecord?.status === 'present'
                                            ? 'bg-emerald-500 text-slate-950 font-black'
                                            : 'bg-white hover:bg-slate-50 text-slate-600'
                                        }`}
                                      >
                                        Present
                                      </button>
                                      <button
                                        onClick={() => handleMarkAttendance(worker.id, 'late')}
                                        className={`px-3 py-1.5 font-bold border-r border-slate-200 cursor-pointer transition-colors ${
                                          todaysRecord?.status === 'late'
                                            ? 'bg-amber-500 text-slate-950 font-black'
                                            : 'bg-white hover:bg-slate-50 text-slate-600'
                                        }`}
                                      >
                                        Late
                                      </button>
                                      <button
                                        onClick={() => handleMarkAttendance(worker.id, 'absent')}
                                        className={`px-3 py-1.5 font-bold cursor-pointer transition-colors ${
                                          todaysRecord?.status === 'absent'
                                            ? 'bg-rose-500 text-slate-950 font-black'
                                            : 'bg-white hover:bg-slate-50 text-slate-600'
                                        }`}
                                      >
                                        Absent
                                      </button>
                                    </div>
                                  </div>
                                </td>

                                {/* Action button */}
                                <td className="p-3.5 text-right">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const amountToClaim = unpaidBalance > 0 ? unpaidBalance : worker.dailyRate;
                                      const amtStr = prompt(`Enter Labor Wage disbursement to file for ${worker.name} (ZMW):`, amountToClaim.toString());
                                      if (amtStr) {
                                        handleFileWorkerWagePayment(worker, parseFloat(amtStr));
                                      }
                                    }}
                                    className={`inline-flex items-center gap-1 px-3 py-1.5 font-bold rounded-lg text-[10px] cursor-pointer transition-all shadow-3xs ${
                                      unpaidBalance > 0 
                                        ? 'bg-gradient-to-r from-sky-500 to-indigo-600 text-white hover:from-sky-600 hover:to-indigo-700' 
                                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                                    }`}
                                  >
                                    <DollarSign className="h-3 w-3" />
                                    <span>Disburse Wages</span>
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile/Tablet Card-Based View */}
                    <div className="block lg:hidden space-y-4">
                      {filteredWorkers.map((worker) => {
                        const todaysRecord = (state.attendance || []).find(
                          r => r.workerId === worker.id && r.date === attendanceDate
                        );

                        const records = (state.attendance || []).filter(r => r.workerId === worker.id);
                        const presentCount = records.filter(r => r.status === 'present').length;
                        const lateCount = records.filter(r => r.status === 'late').length;
                        const absentCount = records.filter(r => r.status === 'absent').length;

                        const totalPresentDays = presentCount + lateCount;
                        const totalEarned = totalPresentDays * worker.dailyRate;

                        const paymentsForWorker = (state.payments || []).filter(
                          p => p.moduleType === 'Worker Payments' && p.referenceId === worker.id && p.status !== 'rejected'
                        );
                        const totalPaidClaimed = paymentsForWorker.reduce((acc, curr) => acc + (curr.amount || 0), 0);
                        const unpaidBalance = Math.max(0, totalEarned - totalPaidClaimed);

                        let avatarColor = 'text-slate-700 bg-slate-100';
                        if (worker.trade === 'Mason') avatarColor = 'text-amber-700 bg-amber-50 border-amber-200';
                        else if (worker.trade === 'Carpenter') avatarColor = 'text-orange-700 bg-orange-50 border-orange-200';
                        else if (worker.trade === 'Steel Fixer') avatarColor = 'text-blue-700 bg-blue-50 border-blue-200';
                        else if (worker.trade === 'Plumber') avatarColor = 'text-sky-700 bg-sky-50 border-sky-200';
                        else if (worker.trade === 'Electrician') avatarColor = 'text-yellow-700 bg-yellow-50 border-yellow-250';

                        return (
                          <div key={worker.id} className="bg-white border border-slate-150 rounded-2xl p-4 shadow-3xs space-y-3">
                            {/* Worker Details with Trade Badge */}
                            <div className="flex justify-between items-start">
                              <div className="flex items-center gap-2.5">
                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-extrabold text-xs border shrink-0 ${avatarColor}`}>
                                  {worker.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                                </div>
                                <div>
                                  <h4 className="font-bold text-slate-850 text-xs">{worker.name}</h4>
                                  <span className="text-[10px] text-slate-400 font-medium block">
                                    {worker.trade} • {worker.phone || 'No phone'}
                                  </span>
                                </div>
                              </div>
                              <span className="font-mono text-[10px] font-bold text-slate-700 bg-slate-50 px-2 py-0.5 rounded border border-slate-100 shrink-0">
                                {formatZMW(worker.dailyRate)}/day
                              </span>
                            </div>

                            {/* Attendance summary row */}
                            <div className="grid grid-cols-3 gap-2 bg-slate-50/50 p-2 rounded-xl border border-slate-100 text-center text-[10px]">
                              <div>
                                <span className="text-slate-400 block text-[9px]">Present</span>
                                <span className="font-extrabold text-emerald-600">{presentCount} days</span>
                              </div>
                              <div>
                                <span className="text-slate-400 block text-[9px]">Late</span>
                                <span className="font-extrabold text-amber-600">{lateCount} days</span>
                              </div>
                              <div>
                                <span className="text-slate-400 block text-[9px]">Absent</span>
                                <span className="font-extrabold text-rose-500">{absentCount} days</span>
                              </div>
                            </div>

                            {/* Financial / Ledger block */}
                            <div className="bg-slate-50/20 rounded-xl border border-slate-100 p-2.5 space-y-1 text-[11px]">
                              <div className="flex justify-between text-slate-500">
                                <span>Total Wages Earned:</span>
                                <span className="font-mono font-bold text-slate-700">{formatZMW(totalEarned)}</span>
                              </div>
                              <div className="flex justify-between text-slate-500">
                                <span>Disbursed amount:</span>
                                <span className="font-mono text-slate-600">{formatZMW(totalPaidClaimed)}</span>
                              </div>
                              <div className="flex justify-between font-bold border-t border-slate-100 pt-1 mt-1">
                                <span>Outstanding Balance:</span>
                                <span className={`font-mono ${unpaidBalance > 0 ? 'text-indigo-600 font-extrabold' : 'text-emerald-600 font-semibold'}`}>
                                  {formatZMW(unpaidBalance)}
                                </span>
                              </div>
                            </div>

                            {/* Todays Status and quick toggles */}
                            <div className="space-y-1.5 pt-1">
                              <div className="flex justify-between items-center">
                                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Status ({attendanceDate})</span>
                                {todaysRecord ? (
                                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold border uppercase ${
                                    todaysRecord.status === 'present'
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                                      : todaysRecord.status === 'late'
                                      ? 'bg-amber-50 text-amber-700 border-amber-100'
                                      : 'bg-rose-50 text-rose-700 border-rose-100'
                                  }`}>
                                    {todaysRecord.status}
                                  </span>
                                ) : (
                                  <span className="text-[9px] text-slate-400 font-semibold bg-slate-50 border border-slate-150 px-2 py-0.5 rounded-full italic">Not Marked</span>
                                )}
                              </div>

                              {/* Attendance Quick marking button group */}
                              <div className="grid grid-cols-3 rounded-xl border border-slate-200 overflow-hidden text-[10px] bg-white">
                                <button
                                  type="button"
                                  onClick={() => handleMarkAttendance(worker.id, 'present')}
                                  className={`py-2 font-bold text-center cursor-pointer border-r border-slate-200 transition-colors ${
                                    todaysRecord?.status === 'present'
                                      ? 'bg-emerald-500 text-slate-950 font-black'
                                      : 'bg-white hover:bg-slate-50 text-slate-600'
                                  }`}
                                >
                                  Present
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMarkAttendance(worker.id, 'late')}
                                  className={`py-2 font-bold text-center cursor-pointer border-r border-slate-200 transition-colors ${
                                    todaysRecord?.status === 'late'
                                      ? 'bg-amber-500 text-slate-950 font-black'
                                      : 'bg-white hover:bg-slate-50 text-slate-600'
                                  }`}
                                >
                                  Late
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMarkAttendance(worker.id, 'absent')}
                                  className={`py-2 font-bold text-center cursor-pointer transition-colors ${
                                    todaysRecord?.status === 'absent'
                                      ? 'bg-rose-500 text-slate-950 font-black'
                                      : 'bg-white hover:bg-slate-50 text-slate-600'
                                  }`}
                                >
                                  Absent
                                </button>
                              </div>
                            </div>

                            {/* Disburse wages action button */}
                            <div className="pt-2 border-t border-slate-100">
                              <button
                                type="button"
                                onClick={() => {
                                  const amountToClaim = unpaidBalance > 0 ? unpaidBalance : worker.dailyRate;
                                  const amtStr = prompt(`Enter Labor Wage disbursement to file for ${worker.name} (ZMW):`, amountToClaim.toString());
                                  if (amtStr) {
                                    handleFileWorkerWagePayment(worker, parseFloat(amtStr));
                                  }
                                }}
                                className={`w-full inline-flex items-center justify-center gap-1 px-3 py-2 font-bold rounded-xl text-[11px] cursor-pointer transition-all shadow-3xs ${
                                  unpaidBalance > 0 
                                    ? 'bg-gradient-to-r from-sky-500 to-indigo-600 text-white' 
                                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-250'
                                }`}
                              >
                                <DollarSign className="h-3.5 w-3.5" />
                                <span>Disburse Wages</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>

              {/* Footer */}
              <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-slate-500">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
                  <span>Real-time Sync Active with General Cashbook & Procurement Ledger</span>
                </div>
                <button
                  onClick={() => setShowAttendanceRegisterModal(false)}
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-xs cursor-pointer transition-all active:scale-95 text-center"
                >
                  Close Register
                </button>
              </div>
            </div>
          </div>
        )}

        <DocumentViewer
          document={activePreviewDoc}
          onClose={() => setActivePreviewDoc(null)}
        />

      </div>
    </div>
  );
}
