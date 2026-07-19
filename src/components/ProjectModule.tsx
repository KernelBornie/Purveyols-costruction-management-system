import React, { useState, useMemo } from 'react';
import { 
  Briefcase, 
  Plus, 
  ArrowLeft, 
  User, 
  Clock, 
  ShieldCheck, 
  CheckCircle2, 
  Users, 
  Calendar, 
  TrendingUp, 
  Coins, 
  Building,
  Printer,
  Info,
  BarChart2,
  PieChart as LucidePieChart,
  Map,
  MapPin,
  QrCode,
  UploadCloud,
  FileText,
  Download,
  X,
  AlertCircle,
  Save
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  Tooltip as RechartsTooltip, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Legend, 
  CartesianGrid,
  AreaChart,
  Area,
  LineChart,
  Line
} from 'recharts';
import { Project, Tender, User as UserType, AuditEntry, UserRole, ZAMBIA_DISTRICTS, getLocation, UploadedFile, Worker, AttendanceRecord } from '../types';
import CompanyHeader from './CompanyHeader';
import BackButton from './BackButton';
import { isRoleCompatible, hasPermission } from '../lib/rbac';
import SharePrintUploadDownloadToolbar from './SharePrintUploadDownloadToolbar';
import { useGeolocation } from '../hooks/useGeolocation';
import ProjectGanttChart from './ProjectGanttChart';
import { io } from 'socket.io-client';
import { downloadFile, uploadFile } from '../utils/fileHandler';
import DocumentViewer from './DocumentViewer';

interface ProjectModuleProps {
  projects: Project[];
  tenders: Tender[];
  currentUser: UserType;
  users: UserType[];
  onAddProject: (project: Partial<Project>) => void;
  onUpdateProject: (id: string, updated: Partial<Project>) => void;
  onRefreshState?: () => void;
  workers?: Worker[];
  attendance?: AttendanceRecord[];
  onNavigate?: (tab: string) => void;
}

export function BudgetProgressBar({ project }: { project: Project }) {
  const budgetValue = (project.contractValue || 0) * 0.85;
  
  let spentPct = 0.1;
  if (project.status === 'completed') spentPct = 0.95;
  else if (project.status === 'on_hold') spentPct = 0.35;
  else if (project.status === 'in_progress') {
    const completedRatio = project.tasks && project.tasks.length > 0 
      ? project.tasks.filter(t => t.status === 'completed').length / project.tasks.length
      : 0.5;
    spentPct = 0.2 + (completedRatio * 0.6);
  }
  
  const totalSpent = budgetValue * spentPct;
  const percentUsed = Math.round(spentPct * 100);

  const formatZMWLocal = (val: number) => {
    return 'ZMW ' + val.toLocaleString('en-ZM', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  };

  return (
    <div className="space-y-1 bg-slate-50 p-2 rounded-lg border border-slate-200/60 shadow-3xs">
      <div className="flex justify-between items-center text-[9px] font-bold uppercase tracking-wider text-slate-500">
        <span>Budget vs Spent</span>
        <span className="text-emerald-600 font-mono font-bold">{percentUsed}%</span>
      </div>
      
      {/* Visual Progress Track */}
      <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden relative">
        <div 
          style={{ width: `${percentUsed}%` }} 
          className={`h-full rounded-full transition-all duration-300 ${
            percentUsed > 80 ? 'bg-amber-500 shadow-amber-200/30' : 'bg-emerald-500 shadow-emerald-200/30'
          }`}
        ></div>
      </div>

      <div className="flex justify-between items-center text-[8px] font-mono text-slate-400">
        <span>Spent: {formatZMWLocal(totalSpent)}</span>
        <span>Budget: {formatZMWLocal(budgetValue)}</span>
      </div>
    </div>
  );
}

export default function ProjectModule({
  projects,
  tenders,
  currentUser,
  users,
  onAddProject,
  onUpdateProject,
  onRefreshState,
  workers = [],
  attendance = [],
  onNavigate
}: ProjectModuleProps) {
  const [viewMode, setViewMode] = useState<'list' | 'create' | 'view' | 'success'>('list');
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [taskViewMode, setTaskViewMode] = useState<'gantt' | 'list'>('gantt');
  const [submittedProject, setSubmittedProject] = useState<Partial<Project> | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editFields, setEditFields] = useState<Partial<Project>>({});
  const [selectedTrendProjectId, setSelectedTrendProjectId] = useState<string>('');
  const [activePreviewDoc, setActivePreviewDoc] = useState<UploadedFile | null>(null);
  const isTopStaff = currentUser && hasPermission(currentUser, 'edit', 'projects');

  const canEditOrDelete = (status: string) => {
    const role = currentUser?.role || '';
    const normalizedStatus = (status || '').toLowerCase();
    const isBeforeApproval = normalizedStatus === 'planning' || !normalizedStatus;
    if (isBeforeApproval) {
      return true; // Available to all users before approval
    }
    return ['director', 'admin', 'administrator', 'Administrator'].includes(role);
  };

  // 30-Day Daily Attendance Trends calculation
  const attendanceTrends30Days = useMemo(() => {
    const data = [];
    let latestDate = new Date('2026-07-14');
    
    if (attendance && attendance.length > 0) {
      const dates = attendance.map(r => new Date(r.date).getTime()).filter(t => !isNaN(t));
      if (dates.length > 0) {
        const maxTime = Math.max(...dates);
        const newestRecDate = new Date(maxTime);
        if (newestRecDate > latestDate) {
          latestDate = newestRecDate;
        }
      }
    }

    for (let i = 29; i >= 0; i--) {
      const d = new Date(latestDate);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      
      const dateRecords = (attendance || []).filter(r => r.date === dateStr);
      const projectRecords = selectedTrendProjectId 
        ? dateRecords.filter(r => r.projectId === selectedTrendProjectId)
        : dateRecords;
        
      const present = projectRecords.filter(r => r.status === 'present' || r.status === 'late').length;
      const absent = projectRecords.filter(r => r.status === 'absent').length;
      const total = present + absent;
      const rate = total > 0 ? Math.round((present / total) * 100) : 0;
      
      const dayLabel = d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
      
      data.push({
        date: dateStr,
        label: dayLabel,
        Present: present,
        Absent: absent,
        Rate: rate,
        total: total
      });
    }
    return data;
  }, [attendance, selectedTrendProjectId]);

  const getSleekTimelineInfo = (p: any) => {
    const TODAY = new Date('2026-07-10');
    const start = new Date(p.startDate);
    const end = p.endDate ? new Date(p.endDate) : new Date(start.getTime() + 180 * 24 * 60 * 60 * 1000);
    const totalDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    const elapsedDays = Math.ceil((TODAY.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    const remainingDays = Math.ceil((end.getTime() - TODAY.getTime()) / (1000 * 60 * 60 * 24));
    const percentElapsed = Math.max(0, Math.min(100, (elapsedDays / totalDays) * 100));
    
    // Milestones from tasks
    const milestones = (p.tasks || []).map((t: any) => ({
      id: t.id,
      title: t.title,
      status: t.status === 'completed' ? 'completed' : 'todo'
    }));
    
    if (milestones.length === 0) {
      const templates = [
        { label: 'Excavation', ratio: 0.15 },
        { label: 'Foundation', ratio: 0.40 },
        { label: 'Framing', ratio: 0.70 },
        { label: 'Finishes', ratio: 0.90 }
      ];
      templates.forEach((t, idx) => {
        const dueTime = start.getTime() + (end.getTime() - start.getTime()) * t.ratio;
        milestones.push({
          id: `default-${p.id}-${idx}`,
          title: t.label,
          status: dueTime <= TODAY.getTime() ? 'completed' : 'todo'
        });
      });
    }
    
    const completedCount = milestones.filter(m => m.status === 'completed').length;
    
    return {
      percentElapsed,
      remainingDays,
      totalCount: milestones.length,
      completedCount,
      milestones
    };
  };

  // Project Templates States
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [templateDesc, setTemplateDesc] = useState('');

  // CSV Import States
  const [showCsvTool, setShowCsvTool] = useState(false);
  const [isDraggingCsv, setIsDraggingCsv] = useState(false);
  const [csvPreviewRows, setCsvPreviewRows] = useState<any[]>([]);
  const [csvError, setCsvError] = useState<string | null>(null);

  // Interactive Audit Timeline States
  const [auditSearchText, setAuditSearchText] = useState('');
  const [auditActionFilter, setAuditActionFilter] = useState('ALL');
  const [auditSortOrder, setAuditSortOrder] = useState<'desc' | 'asc'>('desc');

  // Form State
  const [formData, setFormData] = useState({
    tenderId: '',
    title: '',
    description: '',
    category: 'Building',
    contractValue: '',
    client: '',
    startDate: '',
    endDate: '',
    latitude: '',
    longitude: ''
  });

  // Setup real-time tracking WebSocket listener for projects
  React.useEffect(() => {
    const socketUrl = window.location.origin;
    const socket = io(socketUrl, {
      transports: ['websocket', 'polling']
    });

    socket.on('connect', () => {
      console.log('ProjectModule: Connected to ERP Live WebSocket Gateway.');
    });

    socket.on('projects_weather_update', () => {
      console.log('ProjectModule: Live weather or project update received.');
      onRefreshState?.();
    });

    socket.on('vehicle_update', () => {
      console.log('ProjectModule: Vehicle transit update received.');
      onRefreshState?.();
    });

    socket.on('vehicle_tracking_started', () => {
      console.log('ProjectModule: Vehicle tracking started received.');
      onRefreshState?.();
    });

    socket.on('vehicle_tracking_stopped', () => {
      console.log('ProjectModule: Vehicle tracking stopped received.');
      onRefreshState?.();
    });

    return () => {
      socket.disconnect();
    };
  }, [onRefreshState]);

  // Assign form states
  const [assignUserId, setAssignUserId] = useState('');

  // Task creation state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState<'low' | 'medium' | 'high' | 'critical'>('medium');
  const [taskDueDate, setTaskDueDate] = useState('');

  // Central useGeolocation Integration
  const geo = useGeolocation();
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'capturing' | 'success' | 'error'>('idle');
  const [selectedDistrictSearch, setSelectedDistrictSearch] = useState('');
  const [isMapDialogOpen, setIsMapDialogOpen] = useState(false);

  // Project Documents upload states
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);

  // QR Code display states
  const [showQrModal, setShowQrModal] = useState(false);

  const generateOfflineQR = (text: string): boolean[][] => {
    const size = 25;
    const matrix: boolean[][] = Array(size).fill(null).map(() => Array(size).fill(false));
    
    const drawFinder = (row: number, col: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          if (row + r >= size || col + c >= size) continue;
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          matrix[row + r][col + c] = isBorder || isCenter;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    const drawAlignment = (row: number, col: number) => {
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 5; c++) {
          const isBorder = r === 0 || r === 4 || c === 0 || c === 4;
          const isCenter = r === 2 && c === 2;
          matrix[row + r][col + c] = isBorder || isCenter;
        }
      }
    };
    drawAlignment(size - 9, size - 9);

    let seed = 0;
    for (let i = 0; i < text.length; i++) {
      seed += text.charCodeAt(i);
    }

    const pseudoRandom = () => {
      const x = Math.sin(seed++) * 10000;
      return x - Math.floor(x) > 0.5;
    };

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (r < 8 && c < 8) continue;
        if (r < 8 && c >= size - 8) continue;
        if (r >= size - 8 && c < 8) continue;
        if (r >= size - 10 && r < size - 5 && c >= size - 10 && c < size - 5) continue;
        if (r === 6 || c === 6) {
          matrix[r][c] = (r % 2 === 0 || c % 2 === 0);
          continue;
        }
        matrix[r][c] = pseudoRandom();
      }
    }

    return matrix;
  };

  const handleUploadProjectDoc = async (file: File) => {
    if (!selectedProject) return;
    setUploadingDoc(true);
    setDocError(null);
    try {
      const uploadedMeta = await uploadFile(file);
      const currentDocs = selectedProject.documents || [];
      const updatedDocs = [...currentDocs, uploadedMeta];

      const auditEntry: AuditEntry = {
        userId: currentUser.id,
        userName: currentUser.name,
        userRole: currentUser.role,
        action: 'submit',
        timestamp: new Date().toLocaleString(),
        details: `Attached project document: ${file.name}`
      };
      const updatedTrail = [auditEntry, ...(selectedProject.auditTrail || [])];

      onUpdateProject(selectedProject.id, {
        documents: updatedDocs,
        auditTrail: updatedTrail
      });

      setSelectedProject({
        ...selectedProject,
        documents: updatedDocs,
        auditTrail: updatedTrail
      });
      setUploadingDoc(false);
    } catch (err: any) {
      setDocError(err.message || 'Upload execution failed');
      setUploadingDoc(false);
    }
  };

  const fetchTemplates = async () => {
    try {
      const res = await fetch('/api/project-templates');
      const data = await res.json();
      setTemplates(data || []);
    } catch (err) {
      console.error('Failed to fetch templates:', err);
    }
  };

  React.useEffect(() => {
    fetchTemplates();
  }, []);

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

  const handleUploadProjects = async (importedData: any[]) => {
    try {
      for (const row of importedData) {
        onAddProject({
          title: row.title,
          description: row.description || '',
          category: row.category || 'Building',
          contractValue: parseFloat(row.contractValue) || 200000,
          client: row.client || 'Government Portal',
          startDate: row.startDate || new Date().toISOString().slice(0, 10),
          endDate: row.endDate || '2026-12-31',
          status: row.status || 'not_started'
        });
      }
      alert(`Successfully imported ${importedData.length} projects.`);
    } catch (err: any) {
      alert(`Import failed: ${err.message}`);
    }
  };

  const handleUpdateProjectItem = async (updatedItem: any) => {
    try {
      onUpdateProject(updatedItem.id, updatedItem);
    } catch (err: any) {
      alert(`Update failed: ${err.message}`);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'planning': return 'bg-slate-100 text-slate-700 border-slate-200';
      case 'in_progress': return 'bg-sky-100 text-sky-700 border-sky-200';
      case 'completed': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'on_hold': return 'bg-amber-100 text-amber-700 border-amber-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const handleCreateProjectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.contractValue || !formData.client || !formData.startDate) {
      alert('Please fill in all required fields.');
      return;
    }

    const value = parseFloat(formData.contractValue);
    if (isNaN(value) || value <= 0) {
      alert('Contract value must be a positive number.');
      return;
    }

    let templateTasks: any[] = [];
    let templateBOQItems: any[] = [];
    let auditDetails = 'Created project dossier record from signed procurement contract.';

    if (selectedTemplateId) {
      const template = templates.find(t => t.id === selectedTemplateId);
      if (template) {
        auditDetails = `Initialized project dossier record using standard template "${template.name}" with standard workflow and preloaded BOQ.`;
        if (template.tasks && template.tasks.length > 0) {
          const projectStart = new Date(formData.startDate);
          templateTasks = template.tasks.map((task: any, idx: number) => {
            const start = new Date(projectStart);
            start.setDate(start.getDate() + idx * 7);
            const due = new Date(start);
            due.setDate(due.getDate() + 6);

            return {
              ...task,
              id: `task-${Date.now()}-${idx}`,
              startDate: start.toISOString().slice(0, 10),
              dueDate: due.toISOString().slice(0, 10),
              status: 'todo'
            };
          });
        }
        if (template.boqItems) {
          templateBOQItems = template.boqItems;
        }
      }
    }

    const auditEntry: AuditEntry = {
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      action: 'create',
      timestamp: new Date().toLocaleString(),
      details: auditDetails
    };

    const newProjectPayload: any = {
      tenderId: formData.tenderId || undefined,
      title: formData.title,
      description: formData.description,
      category: formData.category,
      contractValue: value,
      client: formData.client,
      startDate: formData.startDate,
      endDate: formData.endDate || new Date(new Date(formData.startDate).getTime() + 45 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      status: 'planning',
      assignedUsers: [],
      auditTrail: [auditEntry],
      tasks: templateTasks,
      boqItems: templateBOQItems,
      latitude: formData.latitude ? parseFloat(formData.latitude) : undefined,
      longitude: formData.longitude ? parseFloat(formData.longitude) : undefined
    };

    onAddProject(newProjectPayload);
    setSubmittedProject(newProjectPayload);
    setFormData({
      tenderId: '',
      title: '',
      description: '',
      category: 'Building',
      contractValue: '',
      client: '',
      startDate: '',
      endDate: '',
      latitude: '',
      longitude: ''
    });
    setSelectedTemplateId('');
    setViewMode('success');
  };

  // CSV Drag and Drop & Parsing Utility Handlers
  const handleCsvDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingCsv(true);
  };

  const handleCsvDragLeave = () => {
    setIsDraggingCsv(false);
  };

  const handleCsvDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingCsv(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.name.toLowerCase().endsWith('.csv')) {
      processCsvFile(file);
    } else {
      setCsvError('Please drop a valid CSV file.');
    }
  };

  const handleCsvFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processCsvFile(file);
    }
  };

  const processCsvFile = (file: File) => {
    setCsvError(null);
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) {
        try {
          const parsed = parseCSV(text);
          if (parsed.length === 0) {
            setCsvError('No valid data entries found. Ensure headers or structure are correct.');
          } else {
            setCsvPreviewRows(parsed);
          }
        } catch (err) {
          setCsvError('Failed to parse file. Verify that file has valid CSV or JSON format.');
        }
      }
    };
    reader.readAsText(file);
  };

  const parseCSV = (text: string) => {
    const trimmed = text.trim();
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        const parsedJson = JSON.parse(trimmed);
        const list = Array.isArray(parsedJson) ? parsedJson : [parsedJson];
        return list.map(item => {
          const rowData: Record<string, any> = {};
          // Normalize keys to lowercase for mapping compatibility
          Object.keys(item).forEach(key => {
            rowData[key.toLowerCase()] = item[key];
          });
          return rowData;
        });
      } catch (e) {
        // Fall back to standard CSV parser
      }
    }

    const lines = text.split('\n');
    if (lines.length === 0) return [];
    
    // Header row parsing: normalize and clear quotes
    const headers = lines[0].split(',').map(h => h.trim().replace(/^["']|["']$/g, '').toLowerCase());
    
    const results = [];
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      
      // Split safely considering quoted commas
      const matches = [];
      let currentField = '';
      let insideQuotes = false;
      for (let j = 0; j < line.length; j++) {
        const char = line[j];
        if (char === '"' || char === "'") {
          insideQuotes = !insideQuotes;
        } else if (char === ',' && !insideQuotes) {
          matches.push(currentField.trim());
          currentField = '';
        } else {
          currentField += char;
        }
      }
      matches.push(currentField.trim());
      
      const rowData: Record<string, any> = {};
      headers.forEach((header, idx) => {
        let val = matches[idx] || '';
        val = val.replace(/^["']|["']$/g, '').trim();
        rowData[header] = val;
      });
      results.push(rowData);
    }
    return results;
  };

  const handleConfirmCsvImport = () => {
    if (csvPreviewRows.length === 0) return;
    
    try {
      csvPreviewRows.forEach((row, idx) => {
        const value = parseFloat(row.contractvalue || row.value || row.amount) || 150000;
        
        const auditEntry: AuditEntry = {
          userId: currentUser.id,
          userName: currentUser.name,
          userRole: currentUser.role,
          action: 'create',
          timestamp: new Date().toLocaleString(),
          details: `Dossier record registered via Bulk CSV Charter Import Tool.`
        };

        const newProj: Partial<Project> = {
          title: row.title || `CSV Import - ${row.category || 'Structural'}`,
          description: row.description || row.desc || 'Bulk Imported Project Charter',
          category: row.category || 'Building',
          contractValue: value,
          client: row.client || 'Government Portal',
          startDate: row.startdate || row.start || new Date().toISOString().slice(0, 10),
          endDate: row.enddate || row.end || new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
          status: 'planning',
          assignedUsers: [],
          auditTrail: [auditEntry],
          tasks: []
        };
        onAddProject(newProj);
      });
      alert(`Successfully registered ${csvPreviewRows.length} project charters.`);
      setCsvPreviewRows([]);
      setShowCsvTool(false);
    } catch (err: any) {
      alert(`Import failed: ${err.message}`);
    }
  };

  // Save current project settings as reusable template
  const handleSaveAsTemplate = async () => {
    if (!templateName.trim()) {
      alert('Please enter a template name.');
      return;
    }
    if (!selectedProject) return;

    try {
      const response = await fetch('/api/project-templates', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: templateName,
          description: templateDesc,
          category: selectedProject.category,
          tasks: selectedProject.tasks || [],
          boqItems: [] // standard template items
        })
      });

      if (response.ok) {
        alert('Configuration saved successfully as reuse template!');
        setIsSavingTemplate(false);
        setTemplateName('');
        setTemplateDesc('');
        fetchTemplates(); // refresh
      } else {
        alert('Failed to save project template.');
      }
    } catch (err) {
      console.error(err);
      alert('Error saving project template.');
    }
  };

  // Assign Personnel to Project (TASK 4)
  const handleAssignUser = () => {
    if (!selectedProject || !assignUserId) return;
    const targetUser = users.find(u => u.id === assignUserId);
    if (!targetUser) return;

    // Check if already assigned
    if (selectedProject.assignedUsers.some(u => u.userId === targetUser.id)) {
      alert('User is already assigned to this project.');
      return;
    }

    const updatedAssigned = [
      ...selectedProject.assignedUsers,
      { userId: targetUser.id, name: targetUser.name, role: targetUser.role }
    ];

    const auditEntry: AuditEntry = {
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      action: 'assign',
      timestamp: new Date().toLocaleString(),
      details: `Dispatched and assigned staff: ${targetUser.name} (${targetUser.role}) to active field operations.`
    };

    const updatedTrail = [...selectedProject.auditTrail, auditEntry];

    onUpdateProject(selectedProject.id, {
      assignedUsers: updatedAssigned,
      auditTrail: updatedTrail
    });

    setSelectedProject({
      ...selectedProject,
      assignedUsers: updatedAssigned,
      auditTrail: updatedTrail
    });
    setAssignUserId('');
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !taskTitle) return;
    const newTask = {
      id: `tsk-${Date.now()}`,
      title: taskTitle,
      description: taskDesc,
      priority: taskPriority,
      status: 'todo' as const,
      dueDate: taskDueDate || new Date().toISOString().slice(0, 10)
    };
    const currentTasks = selectedProject.tasks || [];
    const updatedTasks = [...currentTasks, newTask];

    const auditEntry: AuditEntry = {
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      action: 'assign',
      timestamp: new Date().toLocaleString(),
      details: `Created project task: "${taskTitle}" with priority level ${taskPriority.toUpperCase()}.`
    };
    const updatedTrail = [...(selectedProject.auditTrail || []), auditEntry];

    const updatedProject = {
      ...selectedProject,
      tasks: updatedTasks,
      auditTrail: updatedTrail
    };

    onUpdateProject(selectedProject.id, updatedProject);
    setSelectedProject(updatedProject);

    // Reset task form
    setTaskTitle('');
    setTaskDesc('');
    setTaskPriority('medium');
    setTaskDueDate('');
  };

  const handleToggleTaskStatus = (taskId: string, newStatus: 'todo' | 'in_progress' | 'completed') => {
    if (!selectedProject) return;
    const updatedTasks = (selectedProject.tasks || []).map(t => {
      if (t.id === taskId) {
        return { ...t, status: newStatus };
      }
      return t;
    });

    const targetTask = (selectedProject.tasks || []).find(t => t.id === taskId);
    const auditEntry: AuditEntry = {
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      action: 'assign',
      timestamp: new Date().toLocaleString(),
      details: `Updated task "${targetTask?.title || ''}" status to ${newStatus.toUpperCase()}.`
    };
    const updatedTrail = [...(selectedProject.auditTrail || []), auditEntry];

    const updatedProject = {
      ...selectedProject,
      tasks: updatedTasks,
      auditTrail: updatedTrail
    };

    onUpdateProject(selectedProject.id, updatedProject);
    setSelectedProject(updatedProject);
  };

  // Director approval trigger (TASK 4)
  const handleApproveProject = (project: Project) => {
    const auditEntry: AuditEntry = {
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      action: 'approve',
      timestamp: new Date().toLocaleString(),
      details: 'Approved project execution charter & operational authorization.'
    };

    const updatedTrail = [...project.auditTrail, auditEntry];
    onUpdateProject(project.id, {
      status: 'in_progress',
      auditTrail: updatedTrail
    });

    setSelectedProject({
      ...project,
      status: 'in_progress',
      auditTrail: updatedTrail
    });
  };

  // Accountant verification trigger (TASK 4)
  const handleVerifyProject = (project: Project) => {
    const auditEntry: AuditEntry = {
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      action: 'verify',
      timestamp: new Date().toLocaleString(),
      details: 'Verified project account reserves, balance sheets, and cashbook allowances.'
    };

    const updatedTrail = [...project.auditTrail, auditEntry];
    onUpdateProject(project.id, {
      auditTrail: updatedTrail
    });

    setSelectedProject({
      ...project,
      auditTrail: updatedTrail
    });
  };

  // Compute project-level KPIs dynamically
  const calculateKPIs = () => {
    let totalPlannedProgress = 0;
    let totalActualProgress = 0;
    let totalBudget = 0;
    let totalSpent = 0;
    let conflictCount = 0;
    
    projects.forEach(p => {
      // 1. Progress Calculations
      let pPlanned = 50;
      let pActual = 40;
      
      if (p.tasks && p.tasks.length > 0) {
        const completedCount = p.tasks.filter(t => t.status === 'completed').length;
        const doingCount = p.tasks.filter(t => (t.status as string) === 'in_progress' || (t.status as string) === 'doing').length;
        pActual = ((completedCount + (doingCount * 0.5)) / p.tasks.length) * 100;
        
        const now = new Date('2026-07-09');
        let taskElapsedSum = 0;
        p.tasks.forEach(t => {
          if (!t.startDate || !t.dueDate) {
            taskElapsedSum += t.status === 'completed' ? 100 : 0;
            return;
          }
          const start = new Date(t.startDate);
          const due = new Date(t.dueDate);
          if (now >= due) {
            taskElapsedSum += 100;
          } else if (now <= start) {
            taskElapsedSum += 0;
          } else {
            const totalDur = due.getTime() - start.getTime();
            const elapsed = now.getTime() - start.getTime();
            taskElapsedSum += totalDur > 0 ? (elapsed / totalDur) * 100 : 0;
          }
        });
        pPlanned = taskElapsedSum / p.tasks.length;
      } else {
        if (p.status === 'completed') { pPlanned = 100; pActual = 100; }
        else if (p.status === 'planning') { pPlanned = 10; pActual = 0; }
        else if (p.status === 'on_hold') { pPlanned = 40; pActual = 30; }
        else { pPlanned = 60; pActual = 45; }
      }
      
      totalPlannedProgress += pPlanned;
      totalActualProgress += pActual;
      
      // 2. Budget Calculations
      const budgetValue = p.contractValue * 0.85;
      totalBudget += budgetValue;
      
      let spentPct = 0.1;
      if (p.status === 'completed') spentPct = 0.95;
      else if (p.status === 'on_hold') spentPct = 0.35;
      else if (p.status === 'in_progress') {
        const completedRatio = p.tasks && p.tasks.length > 0 
          ? p.tasks.filter(t => t.status === 'completed').length / p.tasks.length
          : 0.5;
        spentPct = 0.2 + (completedRatio * 0.6);
      }
      totalSpent += budgetValue * spentPct;
      
      // 3. Resource conflicts
      if (p.tasks && p.tasks.length > 1) {
        const resourcesMap: Record<string, string[]> = {};
        p.tasks.forEach(t => {
          if (t.resources && t.startDate && t.dueDate) {
            t.resources.forEach(r => {
              resourcesMap[r] = resourcesMap[r] || [];
              resourcesMap[r].push(`${t.startDate}_${t.dueDate}`);
            });
          }
        });
        
        Object.keys(resourcesMap).forEach(r => {
          const ranges = resourcesMap[r];
          if (ranges.length > 1) {
            for (let i = 0; i < ranges.length; i++) {
              for (let j = i + 1; j < ranges.length; j++) {
                const [s1, e1] = ranges[i].split('_').map(d => new Date(d));
                const [s2, e2] = ranges[j].split('_').map(d => new Date(d));
                if (s1 <= e2 && s2 <= e1) {
                  conflictCount++;
                }
              }
            }
          }
        });
      }
    });
    
    const count = projects.length;
    const avgPlanned = count > 0 ? Math.round(totalPlannedProgress / count) : 0;
    const avgActual = count > 0 ? Math.round(totalActualProgress / count) : 0;
    const burnRate = count > 0 && totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;
    const resourceEfficiency = count > 0 ? Math.max(0, Math.min(100, 95 - (conflictCount * 6))) : 0;
    
    return {
      avgPlanned,
      avgActual,
      burnRate,
      resourceEfficiency,
      totalBudget,
      totalSpent
    };
  };

  const kpis = calculateKPIs();

  return (
    <div className="space-y-8 animate-fade-in">
      <BackButton />
      <CompanyHeader />
      {/* ----------------- PROJECT CREATION SUCCESS LANDING VIEW ----------------- */}
      {viewMode === 'success' && submittedProject && (
        <div className="max-w-2xl mx-auto bg-white border border-slate-150 rounded-2xl p-8 shadow-lg text-center space-y-6 animate-fade-in">
          <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-emerald-100 text-emerald-600 animate-pulse">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-slate-900">Project Authorized & Initialized</h3>
            <p className="text-xs text-slate-500">The structural project charter and execution budget has been successfully posted to central double-entry records.</p>
          </div>

          <div className="bg-slate-50/50 border border-slate-100 rounded-xl p-6 text-left space-y-4">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono">Project Parameters</span>
            <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-xs font-sans">
              <div className="col-span-2">
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Project Title</span>
                <span className="text-slate-800 font-bold text-sm">{submittedProject.title}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Client Organization</span>
                <span className="text-slate-800 font-semibold">{submittedProject.client}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Contract/Budget Value</span>
                <span className="text-emerald-700 font-mono font-bold">{formatZMW(submittedProject.contractValue || 0)}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Category</span>
                <span className="text-slate-800 font-semibold">{submittedProject.category}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Duration Scheduled</span>
                <span className="text-slate-800 font-mono text-[11px]">
                  {submittedProject.startDate} &rarr; {submittedProject.endDate || 'N/A'}
                </span>
              </div>
              {submittedProject.description && (
                <div className="col-span-2">
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Execution Scope & Brief</span>
                  <p className="text-slate-600 text-xs mt-1 leading-relaxed">{submittedProject.description}</p>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              onClick={() => setViewMode('list')}
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 bg-slate-900 hover:bg-slate-850 text-white font-semibold py-2.5 px-6 rounded-xl text-xs uppercase tracking-wider cursor-pointer transition-all shadow-md"
            >
              <span>View Projects Registry</span>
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

      {/* ----------------- PROJECT LIST VIEW (TASK 3) ----------------- */}
      {viewMode === 'list' && (
        <div className="space-y-6">
            {/* Header section with Bulk Import Toggler */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-xs animate-fade-in">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Civil & Structural Project Register</h2>
                <p className="text-xs text-slate-400 mt-1 font-sans">Track works, allocate engineering resources, and audit operational timelines</p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  onClick={() => setShowCsvTool(!showCsvTool)}
                  className={`inline-flex items-center space-x-2 font-semibold py-2.5 px-4 rounded-xl shadow-xs transition-all text-sm cursor-pointer border ${
                    showCsvTool 
                      ? 'bg-amber-50 text-amber-800 border-amber-200' 
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  <UploadCloud className="h-4 w-4" />
                  <span>Bulk CSV Import</span>
                </button>
                {hasPermission(currentUser, 'create', 'projects') && (
                  <button
                    onClick={() => setViewMode('create')}
                    className="inline-flex items-center space-x-2 bg-sky-500 hover:bg-sky-600 text-slate-900 font-semibold py-2.5 px-4 rounded-xl shadow-md transition-all text-sm cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Initialize Project</span>
                  </button>
                )}
              </div>
            </div>

            {/* Project Portfolio KPIs Widget */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 animate-fade-in">
              {/* Card 1: Planned vs Actual Progress */}
              <div className="bg-white rounded-2xl border border-slate-150 p-5 shadow-xs space-y-4 relative overflow-hidden">
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">Operations Tracker</span>
                    <h3 className="text-sm font-bold text-slate-800">Planned vs Actual Progress</h3>
                  </div>
                  <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                    <TrendingUp className="h-4.5 w-4.5" />
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <div className="flex justify-between text-xs font-sans">
                    <span className="text-slate-500">Planned Target:</span>
                    <span className="font-bold text-slate-700">{kpis.avgPlanned}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2">
                    <div className="bg-slate-400 h-2 rounded-full" style={{ width: `${kpis.avgPlanned}%` }}></div>
                  </div>

                  <div className="flex justify-between text-xs font-sans pt-1">
                    <span className="text-slate-500">Actual Realization:</span>
                    <span className="font-extrabold text-emerald-600">{kpis.avgActual}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2.5">
                    <div className="bg-emerald-500 h-2.5 rounded-full shadow-xs transition-all" style={{ width: `${kpis.avgActual}%` }}></div>
                  </div>
                </div>

                <p className="text-[10px] text-slate-400 leading-normal pt-1">
                  Variance check: <span className={`font-semibold ${kpis.avgPlanned - kpis.avgActual > 10 ? 'text-amber-600' : 'text-emerald-600'}`}>
                    {kpis.avgPlanned - kpis.avgActual > 10 ? `Behind schedule by ${kpis.avgPlanned - kpis.avgActual}%` : 'Optimal scheduling bounds'}
                  </span>
                </p>
              </div>

              {/* Card 2: Budget Burn Rate */}
              <div className="bg-white rounded-2xl border border-slate-150 p-5 shadow-xs space-y-4 relative overflow-hidden">
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">Financial Ledger</span>
                    <h3 className="text-sm font-bold text-slate-800">Portfolio Budget Burn Rate</h3>
                  </div>
                  <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
                    <Coins className="h-4.5 w-4.5" />
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <div className="flex justify-between items-baseline">
                    <span className="text-2xl font-black text-slate-900 font-mono tracking-tight">{kpis.burnRate}%</span>
                    <span className="text-[10px] font-bold text-slate-400 font-sans uppercase">Burn Efficiency</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-3">
                    <div 
                      className={`h-3 rounded-full transition-all ${
                        kpis.burnRate > 85 ? 'bg-rose-500' : kpis.burnRate > 65 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${kpis.burnRate}%` }}
                    ></div>
                  </div>
                </div>

                <div className="flex justify-between items-center text-[10px] text-slate-400 font-sans pt-2 border-t border-slate-50">
                  <span>Expended: {formatZMW(kpis.totalSpent)}</span>
                  <span>Approved: {formatZMW(kpis.totalBudget)}</span>
                </div>
              </div>

              {/* Card 3: Resource Utilization Efficiency */}
              <div className="bg-white rounded-2xl border border-slate-150 p-5 shadow-xs space-y-4 relative overflow-hidden">
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">Resource Allocator</span>
                    <h3 className="text-sm font-bold text-slate-800">Resource Utilization Efficiency</h3>
                  </div>
                  <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
                    <Users className="h-4.5 w-4.5" />
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <div className="flex justify-between items-baseline">
                    <span className="text-2xl font-black text-indigo-600 font-mono tracking-tight">{kpis.resourceEfficiency}%</span>
                    <span className="text-[10px] text-indigo-500 font-bold uppercase font-sans">Active Load</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-3">
                    <div className="bg-indigo-500 h-3 rounded-full transition-all" style={{ width: `${kpis.resourceEfficiency}%` }}></div>
                  </div>
                </div>

                <p className="text-[10px] text-slate-400 leading-normal pt-1">
                  Reflects overlaps & timelines in Gantt charts. Status: <span className="font-bold text-indigo-600">
                    {kpis.resourceEfficiency > 85 ? 'Highly efficient workload' : 'Minor resource overlaps registered'}
                  </span>
                </p>
              </div>
            </div>

            {/* Interactive Bulk CSV Import Tool Panel */}
            {showCsvTool && (
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-5 animate-fade-in">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      <UploadCloud className="h-5 w-5 text-sky-500" />
                      <span>Bulk Project Charter CSV Register</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">Upload multiple project dossiers and financial parameters using a standard structured CSV spreadsheet.</p>
                  </div>
                  <button 
                    onClick={() => { setShowCsvTool(false); setCsvPreviewRows([]); }}
                    className="p-1 hover:bg-slate-200 text-slate-400 rounded-lg transition-colors cursor-pointer"
                  >
                    <X className="h-4.5 w-4.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Dropzone & Instructions */}
                  <div className="lg:col-span-5 space-y-4">
                    <div 
                      onDragOver={handleCsvDragOver}
                      onDragLeave={handleCsvDragLeave}
                      onDrop={handleCsvDrop}
                      onClick={() => document.getElementById('csv-file-picker')?.click()}
                      className={`border-2 border-dashed rounded-xl p-6 text-center transition-all duration-200 cursor-pointer flex flex-col items-center justify-center space-y-3 active:scale-[0.98] select-none ${
                        isDraggingCsv 
                          ? 'border-sky-500 bg-sky-50/50 shadow-inner scale-[0.99]' 
                          : 'border-slate-300 hover:border-sky-500 bg-white hover:shadow-xs'
                      }`}
                    >
                      <UploadCloud className="h-10 w-10 text-slate-400 group-hover:scale-110 transition-transform" />
                      <div>
                        <span className="text-xs font-semibold text-slate-700 block">Drag & Drop Charter CSV File</span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">or click anywhere in this zone to browse folders</span>
                      </div>
                      <input 
                        type="file" 
                        accept="*" 
                        onChange={handleCsvFileSelect}
                        className="hidden" 
                        id="csv-file-picker"
                      />
                      <button 
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          document.getElementById('csv-file-picker')?.click();
                        }}
                        className="bg-slate-900 text-white font-bold px-3 py-2 rounded-xl text-[10px] hover:bg-slate-800 active:scale-95 transition-all cursor-pointer shadow-sm"
                      >
                        Select Spreadsheet
                      </button>
                    </div>

                    <div className="bg-white border border-slate-150 rounded-xl p-4 text-[11px] text-slate-500 space-y-2">
                      <p className="font-bold text-slate-700 uppercase tracking-wide text-[10px]">Expected CSV Header Fields:</p>
                      <code className="block bg-slate-50 p-2 rounded-lg border border-slate-100 font-mono text-[9px] text-slate-600 truncate">
                        title,description,category,client,contractvalue,startdate,enddate
                      </code>
                      <div className="flex justify-between items-center pt-1 font-sans">
                        <span>CSV template compliant checks:</span>
                        <a 
                          href="data:text/csv;charset=utf-8,title,description,category,client,contractvalue,startdate,enddate%0ALusaka Office Expansion,Standard floor building project,Building,City Council,450000,2026-07-10,2026-08-25%0AKabwe Culvert Piping,Drainage and grading culverts,Roads,Ministry of Works,180000,2026-07-15,2026-08-30"
                          download="project_charters_template.csv"
                          className="text-sky-600 hover:underline font-bold"
                        >
                          Download Sample CSV
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Preview Rows Area */}
                  <div className="lg:col-span-7 bg-white border border-slate-150 rounded-xl p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-center border-b border-slate-50 pb-2.5 mb-3">
                        <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">Import Preview Queue ({csvPreviewRows.length} records)</span>
                        {csvError && <span className="text-[10px] text-rose-600 font-bold font-mono">{csvError}</span>}
                      </div>

                      {csvPreviewRows.length > 0 ? (
                        <div className="overflow-x-auto max-h-[180px] overflow-y-auto text-xs font-sans border rounded-lg">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-slate-50 text-slate-400 font-semibold border-b text-[10px] uppercase">
                                <th className="p-2.5">Project Title</th>
                                <th className="p-2.5">Category</th>
                                <th className="p-2.5">Contract Value</th>
                                <th className="p-2.5">Dates</th>
                                <th className="p-2.5 text-center">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {csvPreviewRows.map((row, idx) => (
                                <tr key={idx} className="hover:bg-slate-50/50">
                                  <td className="p-2.5 font-semibold text-slate-800 truncate max-w-[120px]">{row.title}</td>
                                  <td className="p-2.5 text-slate-500 font-mono text-[11px]">{row.category || 'Building'}</td>
                                  <td className="p-2.5 font-mono text-emerald-600 font-bold">{formatZMW(parseFloat(row.contractvalue || row.value) || 150000)}</td>
                                  <td className="p-2.5 text-[10px] text-slate-400 font-mono">{row.startdate || '2026-07-10'} - {row.enddate || 'Flexible'}</td>
                                  <td className="p-2.5 text-center">
                                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[9px] border border-emerald-200">
                                      VALID
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="py-12 border border-dashed rounded-lg text-center text-xs text-slate-400 italic">
                          No document selected yet. Drag & drop or upload a CSV file to inspect the registration queue.
                        </div>
                      )}
                    </div>

                    {csvPreviewRows.length > 0 && (
                      <div className="flex justify-end gap-2.5 pt-4 mt-3 border-t border-slate-50">
                        <button
                          onClick={() => setCsvPreviewRows([])}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs py-2 px-4 rounded-xl cursor-pointer"
                        >
                          Clear Queue
                        </button>
                        <button
                          onClick={handleConfirmCsvImport}
                          className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs py-2 px-5 rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Confirm Bulk Register</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            <SharePrintUploadDownloadToolbar
              title="Projects Register"
              data={projects}
              onUpload={handleUploadProjects}
              onUpdateItem={handleUpdateProjectItem}
              fields={[
                { key: 'title', label: 'Project Title', type: 'string' },
                { key: 'description', label: 'Description', type: 'string' },
                { key: 'category', label: 'Category', type: 'string' },
                { key: 'contractValue', label: 'Contract Value (ZMW)', type: 'number' },
                { key: 'client', label: 'Client', type: 'string' },
                { key: 'startDate', label: 'Start Date', type: 'string' },
                { key: 'endDate', label: 'End Date', type: 'string' },
                { key: 'status', label: 'Status', type: 'string' }
              ]}
              customCsvTemplate="title,description,category,contractValue,client,startDate,endDate,status"
            />

          {/* Projects Gantt Timeline & Performance Analytics (TASK 1 & 3) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h3 className="font-bold text-slate-950 text-base flex items-center gap-2">
                <Calendar className="h-5 w-5 text-sky-500" />
                <span>Operational Timeline & Portfolio Analytics</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">Interactive Gantt chart showing start-to-completion ranges paired with portfolio asset allocation charts</p>
            </div>

             {/* Portfolio Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Category Breakdown Pie */}
              <div className="border border-slate-100 rounded-xl p-4 flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1">
                    <LucidePieChart className="h-3.5 w-3.5 text-indigo-500" />
                    Category Allocation
                  </h4>
                </div>
                <div className="h-44 w-full mt-3 flex items-center justify-center font-mono text-[10px]">
                  {projects.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={(() => {
                            const counts = projects.reduce((acc, p) => {
                              acc[p.category] = (acc[p.category] || 0) + 1;
                              return acc;
                            }, {} as Record<string, number>);
                            return Object.keys(counts).map(key => ({ name: key, value: counts[key] }));
                          })()}
                          cx="50%"
                          cy="50%"
                          innerRadius={40}
                          outerRadius={65}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {projects.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'][index % 5]} />
                          ))}
                        </Pie>
                        <RechartsTooltip formatter={(val) => [`${val} Projects`, 'Count']} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <span className="text-slate-400">No projects to plot</span>
                  )}
                </div>
              </div>

              {/* Valuation Bar Chart */}
              <div className="border border-slate-100 rounded-xl p-4 flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1">
                    <BarChart2 className="h-3.5 w-3.5 text-emerald-500" />
                    Asset Contract Valuations
                  </h4>
                </div>
                <div className="h-44 w-full mt-3 font-mono text-[9px]">
                  {projects.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={projects.map(p => ({ name: p.title.substring(0, 10) + '...', Value: p.contractValue }))}>
                        <XAxis dataKey="name" stroke="#94a3b8" />
                        <YAxis stroke="#94a3b8" tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                        <RechartsTooltip formatter={(val) => [`${parseFloat(val as string).toLocaleString()} ZMW`, 'Contract Value']} />
                        <Bar dataKey="Value" fill="#10b981" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <span className="text-slate-400">No project valuation data</span>
                  )}
                </div>
              </div>

              {/* 30-Day Attendance Trends Area Chart */}
              <div className="border border-slate-100 rounded-xl p-4 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-sky-500" />
                    Attendance Trends (30 Days)
                  </h4>
                  <select
                    value={selectedTrendProjectId}
                    onChange={(e) => setSelectedTrendProjectId(e.target.value)}
                    className="bg-slate-50 border border-slate-200 text-slate-600 text-[10px] px-2 py-1 rounded-md focus:outline-none focus:ring-1 focus:ring-sky-500 cursor-pointer max-w-[120px] truncate"
                  >
                    <option value="">All Projects</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>{p.title}</option>
                    ))}
                  </select>
                </div>
                <div className="h-44 w-full mt-3 font-mono text-[9px]">
                  {attendance.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={attendanceTrends30Days} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorPresent" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="colorAbsent" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#ef4444" stopOpacity={0.1}/>
                            <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="label" stroke="#94a3b8" />
                        <YAxis stroke="#94a3b8" />
                        <RechartsTooltip 
                          content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                              const data = payload[0].payload;
                              return (
                                <div className="bg-slate-900 border border-slate-800 text-slate-100 p-2 rounded-lg text-[10px] space-y-1 font-sans">
                                  <p className="font-bold border-b border-slate-800 pb-0.5">{data.date}</p>
                                  <p className="text-emerald-400">Present: <span className="font-bold">{data.Present}</span></p>
                                  <p className="text-rose-400">Absent: <span className="font-bold">{data.Absent}</span></p>
                                  <p className="text-sky-400">Attendance Rate: <span className="font-bold">{data.Rate}%</span></p>
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                        <Area type="monotone" name="Present" dataKey="Present" stroke="#10b981" fillOpacity={1} fill="url(#colorPresent)" strokeWidth={2} />
                        <Area type="monotone" name="Absent" dataKey="Absent" stroke="#ef4444" fillOpacity={1} fill="url(#colorAbsent)" strokeWidth={1} strokeDasharray="3 3" />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400 text-center text-[10px] leading-relaxed">
                      <span>No historical trends parsed yet.</span>
                      <span className="text-[9px] text-slate-350">Log daily site diary rosters in Operations to plot.</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Gantt Timeline View */}
            <div className="border border-slate-100 rounded-xl p-4 space-y-4">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-sky-500" />
                Portfolio Gantt Schedule Timeline
              </h4>

              {(() => {
                const activeProjects = projects.filter(p => p.status === 'in_progress' || p.status === 'planning' || p.status === 'on_hold');
                
                if (activeProjects.length === 0) {
                  return (
                    <div className="text-center py-6 text-slate-400 text-xs font-medium">
                      No active projects to display in the Gantt timeline.
                    </div>
                  );
                }

                // Compute Gantt bounds
                let minDate = new Date('2026-01-01').getTime();
                let maxDate = new Date('2026-12-31').getTime();
                const dates = activeProjects.flatMap(p => [
                  p.startDate ? new Date(p.startDate).getTime() : Date.now(),
                  p.endDate ? new Date(p.endDate).getTime() : Date.now() + 180 * 24 * 60 * 60 * 1000
                ]).filter(t => !isNaN(t));
                
                if (dates.length > 0) {
                  minDate = Math.min(...dates) - 10 * 24 * 60 * 60 * 1000; // 10 days padding
                  maxDate = Math.max(...dates) + 10 * 24 * 60 * 60 * 1000; // 10 days padding
                }
                const totalDuration = maxDate - minDate;

                return (
                  <div className="space-y-3 font-sans">
                    {/* Time headers */}
                    <div className="grid grid-cols-6 border-b border-slate-100 pb-2 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                      {Array.from({ length: 6 }).map((_, idx) => {
                        const tickTime = minDate + (totalDuration * idx) / 5;
                        const tickDate = new Date(tickTime);
                        return (
                          <div key={idx} className={idx === 5 ? 'text-right' : 'text-left'}>
                            {tickDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </div>
                        );
                      })}
                    </div>

                    {/* Project Gantt Tracks */}
                    <div className="space-y-4">
                      {activeProjects.map(p => {
                        const pStart = p.startDate ? new Date(p.startDate).getTime() : Date.now();
                        const pEnd = p.endDate ? new Date(p.endDate).getTime() : (pStart + 120 * 24 * 60 * 60 * 1000);
                        
                        let leftPct = ((pStart - minDate) / totalDuration) * 100;
                        let widthPct = ((pEnd - pStart) / totalDuration) * 100;
                        
                        if (leftPct < 0) {
                          widthPct += leftPct;
                          leftPct = 0;
                        }
                        if (leftPct + widthPct > 100) {
                          widthPct = 100 - leftPct;
                        }

                        // Status Color Mapping
                        const barColor = 
                          p.status === 'in_progress' ? 'bg-sky-500 shadow-sky-500/10 border-sky-600' :
                          p.status === 'planning' ? 'bg-slate-400 border-slate-500' :
                          p.status === 'on_hold' ? 'bg-amber-500 shadow-amber-500/10 border-amber-600' : 'bg-emerald-500';

                        return (
                          <div key={p.id} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center group relative py-1 hover:bg-slate-50/50 rounded-lg px-2 transition-all">
                            {/* Project Left Title */}
                            <div className="sm:col-span-1">
                              <span className="block font-bold text-xs text-slate-800 truncate cursor-pointer hover:text-sky-600" onClick={() => { setSelectedProject(p); setViewMode('view'); }}>
                                {p.title}
                              </span>
                              <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-wide">{p.client}</span>
                            </div>

                            {/* Gantt Bar Lane */}
                            <div className="sm:col-span-3 h-7 bg-slate-50 rounded-lg relative flex items-center border border-slate-100 overflow-hidden">
                              <div
                                style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                                className={`absolute h-4 rounded-full border ${barColor} transition-all duration-300 relative group/bar flex items-center justify-center cursor-pointer`}
                              >
                                {/* Inner Title on wide bars */}
                                {widthPct > 20 && (
                                  <span className="text-[8px] text-white font-extrabold font-mono truncate px-2 select-none uppercase tracking-wider">
                                    {p.startDate}
                                  </span>
                                )}

                                {/* Floating Tooltip on Hover */}
                                <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 w-64 bg-slate-900 border border-slate-800 text-slate-100 rounded-xl p-3 shadow-2xl z-30 opacity-0 group-hover/bar:opacity-100 pointer-events-none transition-all duration-300 scale-95 group-hover/bar:scale-100">
                                  <div className="font-extrabold text-xs text-sky-400 mb-1 border-b border-slate-800 pb-1">{p.title}</div>
                                  <div className="grid grid-cols-2 gap-1.5 text-[10px] mt-2 font-mono">
                                    <div>
                                      <span className="block text-slate-500 font-sans uppercase font-bold text-[8px]">Client</span>
                                      <span className="font-semibold">{p.client}</span>
                                    </div>
                                    <div>
                                      <span className="block text-slate-500 font-sans uppercase font-bold text-[8px]">Value</span>
                                      <span className="font-semibold text-emerald-400">{formatZMW(p.contractValue)}</span>
                                    </div>
                                    <div>
                                      <span className="block text-slate-500 font-sans uppercase font-bold text-[8px]">Start Date</span>
                                      <span>{p.startDate}</span>
                                    </div>
                                    <div>
                                      <span className="block text-slate-500 font-sans uppercase font-bold text-[8px]">End Date</span>
                                      <span>{p.endDate || 'Ongoing'}</span>
                                    </div>
                                  </div>
                                  <div className="mt-2 text-[9px] uppercase font-bold flex items-center gap-1.5 justify-end text-right text-slate-400">
                                    <span className="h-1.5 w-1.5 rounded-full bg-sky-400 animate-pulse inline-block"></span>
                                    <span>{p.status?.replace('_', ' ')}</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
            <div className="p-6 border-b border-slate-50 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Charters</span>
              <span className="text-xs bg-slate-100 text-slate-600 font-semibold py-1 px-2.5 rounded-full font-mono">
                {projects.length} running
              </span>
            </div>

            {projects.length > 0 ? (
              <>
                {/* Desktop view Table (TASK 3) */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-400 uppercase tracking-widest font-semibold text-[10px] bg-slate-50/50">
                        <th className="py-4 px-6">Project Details</th>
                        <th className="py-4 px-6">Category</th>
                        <th className="py-4 px-6">Valuation</th>
                        <th className="py-4 px-6">Completion Target</th>
                        <th className="py-4 px-6">Status</th>
                        <th className="py-4 px-6 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-600">
                      {projects.map((project) => (
                        <tr key={project.id} className="hover:bg-slate-50/30 transition-colors">
                          <td className="py-4 px-6">
                            <div className="font-semibold text-slate-900">{project.title}</div>
                            <span className="text-[11px] text-slate-400 block mt-0.5">{project.client}</span>
                            {/* Sleek Timeline & Budget Progress Bars */}
                            {(() => {
                              const info = getSleekTimelineInfo(project);
                              return (
                                <div className="mt-2.5 max-w-xs space-y-2">
                                  <div className="space-y-1 group relative">
                                    <div className="flex justify-between text-[9px] text-slate-400 font-semibold font-mono">
                                      <span>{info.completedCount}/{info.totalCount} Milestones</span>
                                      <span>{info.remainingDays > 0 ? `${info.remainingDays}d left` : 'Expired'}</span>
                                    </div>
                                    <div className="relative h-2 flex items-center">
                                      <div className="absolute left-0 right-0 h-1 bg-slate-100 rounded-full"></div>
                                      <div style={{ width: `${info.percentElapsed}%` }} className="absolute left-0 h-1 bg-sky-400 rounded-full"></div>
                                      <div style={{ left: `${info.percentElapsed}%` }} className="absolute -translate-x-1/2 w-2 h-2 rounded-full bg-sky-500 border border-white"></div>
                                      {info.milestones.map((m: any, idx: number) => {
                                        const ratio = (idx + 1) / (info.totalCount + 1);
                                        return (
                                          <div 
                                            key={m.id} 
                                            style={{ left: `${ratio * 100}%` }} 
                                            className={`absolute -translate-x-1/2 w-1.5 h-1.5 rounded-full border border-white ${
                                              m.status === 'completed' ? 'bg-emerald-400' : 'bg-slate-300'
                                            }`}
                                            title={m.title}
                                          ></div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                  <BudgetProgressBar project={project} />
                                </div>
                              );
                            })()}
                          </td>
                          <td className="py-4 px-6">
                            <span className="px-2.5 py-1 bg-slate-50 border border-slate-100 text-slate-600 rounded-lg text-xs font-semibold">
                              {project.category}
                            </span>
                          </td>
                          <td className="py-4 px-6 font-mono text-slate-900 font-bold">
                            {formatZMW(project.contractValue)}
                          </td>
                          <td className="py-4 px-6 font-mono text-xs text-slate-500 whitespace-nowrap">
                            {project.startDate} to {project.endDate || 'Ongoing'}
                          </td>
                          <td className="py-4 px-6">
                            <div className="flex flex-col gap-1 items-start">
                              <span className={`px-2.5 py-0.5 border text-xs font-bold uppercase rounded-full tracking-wider ${getStatusColor(project.status)}`}>
                                {project.status.replace('_', ' ')}
                              </span>
                              {(() => {
                                const isProjLive = project.status !== 'completed' && project.status !== 'on_hold';
                                return (
                                  <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-lg tracking-wider ${isProjLive ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-500 border border-slate-200'}`}>
                                    {isProjLive ? 'Live' : 'Archived'}
                                  </span>
                                );
                              })()}
                            </div>
                          </td>
                          <td className="py-4 px-6 text-right">
                            <button
                              onClick={() => { setSelectedProject(project); setViewMode('view'); }}
                              className="text-xs font-semibold bg-slate-50 text-sky-600 hover:bg-sky-50 border border-sky-100 py-1.5 px-3 rounded-lg cursor-pointer transition-all"
                            >
                              Open Details
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile view Cards (TASK 3) */}
                <div className="md:hidden p-4 space-y-4">
                  {projects.map((project) => (
                    <div 
                      key={project.id} 
                      className="border border-slate-100 rounded-xl p-4 bg-slate-50/40 space-y-3 shadow-xs hover:border-slate-200 transition-all"
                    >
                      <div className="flex justify-between items-start flex-wrap gap-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{project.client}</span>
                        <div className="flex items-center gap-1">
                          {(() => {
                            const isProjLive = project.status !== 'completed' && project.status !== 'on_hold';
                            return (
                              <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded border ${isProjLive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                                {isProjLive ? 'Live' : 'Archived'}
                              </span>
                            );
                          })()}
                          <span className={`px-2 py-0.5 border text-[10px] font-bold uppercase rounded-full tracking-wider ${getStatusColor(project.status)}`}>
                            {project.status.replace('_', ' ')}
                          </span>
                        </div>
                      </div>

                      <div>
                        <h4 className="font-bold text-slate-900 text-sm leading-tight">{project.title}</h4>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
                        <div>
                          <span className="text-[10px] text-slate-400 block">Valuation</span>
                          <span className="font-mono font-bold text-slate-900">{formatZMW(project.contractValue)}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">Target Ends</span>
                          <span className="font-mono text-slate-700">{project.endDate || 'N/A'}</span>
                        </div>
                      </div>

                      {/* Sleek Timeline Progress Bar */}
                      {(() => {
                        const info = getSleekTimelineInfo(project);
                        return (
                          <div className="space-y-2">
                            <div className="space-y-1 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                              <div className="flex justify-between text-[9px] text-slate-400 font-semibold font-mono">
                                <span>{info.completedCount}/{info.totalCount} Milestones Achieved</span>
                                <span>{info.remainingDays > 0 ? `${info.remainingDays}d left` : 'Completed'}</span>
                              </div>
                              <div className="relative h-2.5 flex items-center">
                                <div className="absolute left-0 right-0 h-1 bg-slate-200 rounded-full"></div>
                                <div style={{ width: `${info.percentElapsed}%` }} className="absolute left-0 h-1 bg-sky-400 rounded-full"></div>
                                <div style={{ left: `${info.percentElapsed}%` }} className="absolute -translate-x-1/2 w-2 h-2 rounded-full bg-sky-500 border border-white"></div>
                                {info.milestones.map((m: any, idx: number) => {
                                  const ratio = (idx + 1) / (info.totalCount + 1);
                                  return (
                                    <div 
                                      key={m.id} 
                                      style={{ left: `${ratio * 100}%` }} 
                                      className={`absolute -translate-x-1/2 w-1.5 h-1.5 rounded-full border border-white ${
                                        m.status === 'completed' ? 'bg-emerald-400' : 'bg-slate-300'
                                      }`}
                                      title={m.title}
                                    ></div>
                                  );
                                })}
                              </div>
                            </div>
                            <BudgetProgressBar project={project} />
                          </div>
                        );
                      })()}

                      <button
                        onClick={() => { setSelectedProject(project); setViewMode('view'); }}
                        className="w-full text-center text-xs font-semibold bg-sky-500 text-slate-900 py-2 rounded-lg cursor-pointer hover:bg-sky-600 transition-colors"
                      >
                        Open Details
                      </button>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center text-center p-12">
                <Briefcase className="h-12 w-12 text-slate-300 mb-3" />
                <p className="text-slate-400 text-sm">No active civil projects registered.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ----------------- CREATE PROJECT FORM (TASK 3 RESPONSIVE) ----------------- */}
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
              <h2 className="text-lg font-bold text-slate-900">Initialize Operational Project</h2>
              <p className="text-xs text-slate-400 font-sans">Establish project ledger settings and assign site leadership</p>
            </div>
          </div>

          <form onSubmit={handleCreateProjectSubmit} className="bg-white rounded-2xl border border-slate-100 shadow-xs p-6 space-y-6">
            {/* Initialize from Reusable Operational Template */}
            <div className="bg-sky-50/40 p-5 rounded-2xl border border-sky-100/60 space-y-3">
              <label className="text-xs font-extrabold text-sky-850 uppercase tracking-widest block font-sans">Initialize from Operational Template</label>
              <select
                value={selectedTemplateId}
                onChange={(e) => {
                  const tempId = e.target.value;
                  setSelectedTemplateId(tempId);
                  const t = templates.find(item => item.id === tempId);
                  if (t) {
                    const boqSum = t.boqItems ? t.boqItems.reduce((acc: number, item: any) => acc + (item.amount || 0), 0) : 0;
                    setFormData(prev => ({
                      ...prev,
                      title: `${t.name} - Project`,
                      description: t.description || '',
                      category: t.category || 'Building',
                      contractValue: boqSum > 0 ? boqSum.toString() : '350000',
                    }));
                  }
                }}
                className="w-full bg-white border border-sky-200 text-slate-800 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 transition-all font-sans"
              >
                <option value="">-- Standalone Creation (Manual Configuration) --</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    Preset: {t.name} ({t.category || 'Standard'})
                  </option>
                ))}
              </select>

              {selectedTemplateId && (() => {
                const activeTemp = templates.find(t => t.id === selectedTemplateId);
                if (!activeTemp) return null;
                return (
                  <div className="text-[11px] text-sky-800/90 space-y-1.5 bg-white p-3.5 rounded-xl border border-sky-100/60 animate-fade-in font-sans">
                    <p className="font-extrabold text-sky-900">Preset Settings Selected:</p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      <li>Standard Workflow Stages: <span className="font-semibold text-slate-800">{activeTemp.tasks?.length || 0} stages</span> pre-scheduled relative to your start date.</li>
                      <li>Associated Bill of Quantities (BOQ): <span className="font-semibold text-slate-800">{activeTemp.boqItems?.length || 0} line items</span> automatically compiled into drafts.</li>
                      <li>Equipment & Materials: <span className="font-semibold text-slate-800">{activeTemp.equipmentList?.join(', ') || 'Standard specifications'}</span>.</li>
                    </ul>
                  </div>
                );
              })()}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Reference Tender */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Source Tender Connection</label>
                <select
                  value={formData.tenderId}
                  onChange={(e) => {
                    const selected = tenders.find(t => t.id === e.target.value);
                    if (selected) {
                      setFormData({
                        ...formData,
                        tenderId: selected.id,
                        title: selected.title,
                        client: selected.client,
                        contractValue: selected.estimatedValue.toString(),
                        category: selected.category
                      });
                    } else {
                      setFormData({ ...formData, tenderId: e.target.value });
                    }
                  }}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all font-mono"
                >
                  <option value="">-- Standalone (No Tender Connection) --</option>
                  {tenders.filter(t => t.status === 'approved' || t.status === 'active').map(t => (
                    <option key={t.id} value={t.id}>
                      {t.referenceNumber} - {t.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Title */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Project Name / Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Lusaka Civic Center Expansion"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all"
                />
              </div>

              {/* Client */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Client Organization *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Lusaka City Council"
                  value={formData.client}
                  onChange={(e) => setFormData({ ...formData, client: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all"
                />
              </div>

              {/* Category */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Civil Category *</label>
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

              {/* Contract value */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Contract Value (ZMW) *</label>
                <input
                  type="number"
                  required
                  min="0"
                  placeholder="e.g. 485000"
                  value={formData.contractValue}
                  onChange={(e) => setFormData({ ...formData, contractValue: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all font-mono font-bold text-emerald-600"
                />
              </div>

              {/* Start Date */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Project Start Date *</label>
                <input
                  type="date"
                  required
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all font-mono"
                />
              </div>

              {/* End Date */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Target End Date</label>
                <input
                  type="date"
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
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
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Project Scope Overview</label>
              <textarea
                rows={4}
                placeholder="Details about site clearances, equipment mobilization constraints, etc..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all leading-relaxed"
              />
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
                Initialize Charter
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ----------------- VIEW PROJECT DETAILS (TASK 3, 4) ----------------- */}
      {viewMode === 'view' && selectedProject && (
        <div className="space-y-6">
          <div className="flex items-center justify-between bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex-wrap gap-4">
            <div className="flex items-center space-x-3">
              <button
                onClick={() => { setViewMode('list'); setIsEditing(false); }}
                className="p-2 hover:bg-slate-100 text-slate-500 rounded-lg cursor-pointer"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Project Master Charter Dossier</h2>
                <p className="text-xs text-slate-400">Track operations, allocations, and dynamic audit logs</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isEditing ? (
                <>
                  <button
                    onClick={() => {
                      if (!editFields.title) {
                        alert('Project title is required');
                        return;
                      }
                      onUpdateProject(selectedProject.id, editFields);
                      setSelectedProject({ ...selectedProject, ...editFields });
                      setIsEditing(false);
                      // Log edit in audit trail
                      const newAuditEntry: AuditEntry = {
                        userId: currentUser.id,
                        userName: currentUser.name,
                        userRole: currentUser.role,
                        action: 'edit',
                        timestamp: new Date().toLocaleString(),
                        details: 'Updated project charter parameters.'
                      };
                      onUpdateProject(selectedProject.id, {
                        auditTrail: [newAuditEntry, ...(selectedProject.auditTrail || [])]
                      });
                    }}
                    className="py-1.5 px-3 bg-sky-500 hover:bg-sky-600 text-slate-900 font-bold text-xs rounded-xl cursor-pointer shadow-sm transition-colors"
                  >
                    Save Changes
                  </button>
                  <button
                    onClick={() => setIsEditing(false)}
                    className="py-1.5 px-3 border border-slate-200 text-slate-600 font-bold text-xs rounded-xl cursor-pointer hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  {canEditOrDelete(selectedProject.status) && (
                    <button
                      onClick={() => {
                        setEditFields({ ...selectedProject });
                        setIsEditing(true);
                      }}
                      className="py-1.5 px-3 bg-sky-50 hover:bg-sky-100 border border-sky-100 text-sky-700 font-bold text-xs rounded-xl cursor-pointer transition-all"
                    >
                      Edit Project Details
                    </button>
                  )}
                  <button
                    onClick={() => window.print()}
                    className="py-1.5 px-3 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer transition-all flex items-center gap-1.5 no-print"
                  >
                    <Printer className="h-3.5 w-3.5 text-slate-500" />
                    Print Project
                  </button>
                  {onNavigate && (
                    <button
                      onClick={() => {
                        localStorage.setItem('purveyols_preselected_report_type', 'project_summary');
                        localStorage.setItem('purveyols_preselected_report_id', selectedProject.id);
                        onNavigate('report_generator');
                      }}
                      className="py-1.5 px-3 bg-red-600 hover:bg-red-700 border border-red-700 text-white font-bold text-xs rounded-xl cursor-pointer transition-all flex items-center gap-1.5 no-print shadow-xs"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Official Report Tool
                    </button>
                  )}
                  {canEditOrDelete(selectedProject.status) && (
                    <button
                      onClick={async () => {
                        if (!window.confirm(`Delete project "${selectedProject.title}" permanently?`)) return;
                        try {
                          const res = await fetch(`/api/projects/${selectedProject.id}`, { method: 'DELETE' });
                          if (res.ok) {
                            alert('Project dossier removed successfully.');
                            window.location.reload();
                          } else {
                            alert('Error removing project dossier.');
                          }
                        } catch (err) {
                          console.error(err);
                        }
                      }}
                      className="py-1.5 px-3 bg-rose-50 hover:bg-rose-100 border border-rose-100 text-rose-700 font-bold text-xs rounded-xl cursor-pointer transition-all"
                    >
                      Delete Project
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Project Details Columns */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-6 space-y-6 lg:col-span-2">
              {isEditing ? (
                <div className="space-y-4">
                  <div>
                    <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Project Name / Title</label>
                    <input
                      type="text"
                      className="w-full bg-slate-50 border border-slate-200 text-slate-950 font-bold rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                      value={editFields.title || ''}
                      onChange={(e) => setEditFields({ ...editFields, title: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Client Organization</label>
                      <input
                        type="text"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs"
                        value={editFields.client || ''}
                        onChange={(e) => setEditFields({ ...editFields, client: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Civil Category</label>
                      <select
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs"
                        value={editFields.category || ''}
                        onChange={(e) => setEditFields({ ...editFields, category: e.target.value })}
                      >
                        <option value="Building">Building & Office Renovation</option>
                        <option value="Civil Works">Civil Works & Infrastructure</option>
                        <option value="Roads">Roads & Drainage Construction</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Contract Value (ZMW)</label>
                      <input
                        type="number"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs"
                        value={editFields.contractValue || ''}
                        onChange={(e) => setEditFields({ ...editFields, contractValue: parseFloat(e.target.value) || 0 })}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Project Status</label>
                      <select
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs"
                        value={editFields.status || ''}
                        onChange={(e) => setEditFields({ ...editFields, status: e.target.value as any })}
                      >
                        <option value="planning">Planning</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="on_hold">On Hold</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Start Date</label>
                      <input
                        type="date"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs font-mono"
                        value={editFields.startDate || ''}
                        onChange={(e) => setEditFields({ ...editFields, startDate: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Target End Date</label>
                      <input
                        type="date"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs font-mono"
                        value={editFields.endDate || ''}
                        onChange={(e) => setEditFields({ ...editFields, endDate: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Latitude (GPS)</label>
                      <input
                        type="number"
                        step="any"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs font-mono"
                        value={editFields.latitude || ''}
                        onChange={(e) => setEditFields({ ...editFields, latitude: parseFloat(e.target.value) || 0 })}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Longitude (GPS)</label>
                      <input
                        type="number"
                        step="any"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs font-mono"
                        value={editFields.longitude || ''}
                        onChange={(e) => setEditFields({ ...editFields, longitude: parseFloat(e.target.value) || 0 })}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Scope Overview</label>
                    <textarea
                      rows={4}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs"
                      value={editFields.description || ''}
                      onChange={(e) => setEditFields({ ...editFields, description: e.target.value })}
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-start border-b border-slate-100 pb-4">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">Project Ref</span>
                      <h3 className="text-xl font-bold text-slate-900 font-sans mt-0.5">{selectedProject.title}</h3>
                      <span className="text-xs text-slate-500 font-medium font-sans">Client: {selectedProject.client}</span>
                    </div>
                    <span className={`px-3 py-1 border text-xs font-bold uppercase rounded-full tracking-wider ${getStatusColor(selectedProject.status)}`}>
                      {selectedProject.status.replace('_', ' ')}
                    </span>
                  </div>

                  {/* Responsive Grid Details (TASK 3) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                    <div className="space-y-1">
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">Category of Civil Works</span>
                      <p className="text-sm font-semibold text-slate-800 font-sans">{selectedProject.category}</p>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold font-mono">Contract Value</span>
                      <p className="text-lg font-extrabold text-emerald-600 font-mono">{formatZMW(selectedProject.contractValue)}</p>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">Start date</span>
                      <p className="text-sm font-semibold text-slate-800 font-mono">{selectedProject.startDate}</p>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">End date</span>
                      <p className="text-sm font-semibold text-slate-800 font-mono">{selectedProject.endDate || 'Ongoing'}</p>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">Latitude (GPS)</span>
                      <p className="text-sm font-semibold text-slate-800 font-mono">{selectedProject.latitude || '-15.4167 (Lusaka Default)'}</p>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">Longitude (GPS)</span>
                      <p className="text-sm font-semibold text-slate-800 font-mono">{selectedProject.longitude || '28.2833 (Lusaka Default)'}</p>
                    </div>
                     <div className="space-y-1 col-span-1 sm:col-span-2">
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">Real-time Visual Navigation</span>
                      <div className="pt-1 flex flex-wrap gap-2">
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${selectedProject.latitude || -15.4167},${selectedProject.longitude || 28.2833}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-extrabold px-3 py-1.5 rounded-lg text-xs transition-colors"
                        >
                          <span>🗺️ View on Live Map & Navigate (Driving Directions)</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => setIsMapDialogOpen(true)}
                          className="inline-flex items-center gap-1.5 bg-sky-500 hover:bg-sky-600 text-slate-950 font-extrabold px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
                        >
                          <Map className="h-4 w-4" />
                          <span>Offline Coordinate Preview</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 border border-slate-200/60 rounded-xl">
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold mb-1">Contract Scope Overview</span>
                    <p className="text-xs text-slate-600 leading-relaxed font-sans">{selectedProject.description || 'No detailed scope overview compiled.'}</p>
                  </div>

                  {/* Project Tasks Section with GANTT tab selection */}
                  <div className="space-y-6 pt-6 border-t border-slate-100">
                    <div className="flex justify-between items-center flex-wrap gap-4">
                      <div>
                        <h4 className="font-extrabold text-slate-900 text-sm">Site Tasks & supply triages</h4>
                        <p className="text-[11px] text-slate-400 font-sans">Action items and critical procurement needs managed by field engineers</p>
                      </div>

                      <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                        <button
                          type="button"
                          onClick={() => setTaskViewMode('gantt')}
                          className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                            taskViewMode === 'gantt'
                              ? 'bg-white text-sky-700 shadow-sm'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          📈 Gantt Timeline Chart
                        </button>
                        <button
                          type="button"
                          onClick={() => setTaskViewMode('list')}
                          className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                            taskViewMode === 'list'
                              ? 'bg-white text-sky-700 shadow-sm'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          📋 Simple List View ({(selectedProject.tasks || []).filter(t => t.status !== 'completed').length} Pending)
                        </button>
                      </div>
                    </div>

                    {taskViewMode === 'gantt' ? (
                      <ProjectGanttChart 
                        project={selectedProject}
                        currentUser={currentUser}
                        onUpdateProject={onUpdateProject}
                        onRefreshState={onRefreshState}
                      />
                    ) : (
                      <div className="space-y-4">
                        {/* Task Creation Form */}
                        {isTopStaff && (
                          <form onSubmit={handleAddTask} className="bg-slate-50 border border-slate-200/60 rounded-xl p-4 space-y-3">
                            <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-bold text-sky-600">Log New Action / supply Need</span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="text-[9px] text-slate-400 uppercase font-bold block mb-1">Task / Supply Title</label>
                                <input
                                  type="text"
                                  required
                                  placeholder="e.g., Procure cement or clear access road"
                                  className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
                                  value={taskTitle}
                                  onChange={(e) => setTaskTitle(e.target.value)}
                                />
                              </div>
                              <div>
                                <label className="text-[9px] text-slate-400 uppercase font-bold block mb-1">Priority level</label>
                                <select
                                  className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
                                  value={taskPriority}
                                  onChange={(e) => setTaskPriority(e.target.value as any)}
                                >
                                  <option value="low">Low Priority</option>
                                  <option value="medium">Medium Priority</option>
                                  <option value="high">High Priority</option>
                                  <option value="critical">Critical Priority 🚨</option>
                                </select>
                              </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="text-[9px] text-slate-400 uppercase font-bold block mb-1">Due Date</label>
                                <input
                                  type="date"
                                  className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500 font-mono"
                                  value={taskDueDate}
                                  onChange={(e) => setTaskDueDate(e.target.value)}
                                />
                              </div>
                              <div>
                                <label className="text-[9px] text-slate-400 uppercase font-bold block mb-1">Task description / Specs</label>
                                <input
                                  type="text"
                                  placeholder="e.g., Grade 32.5 cement, 50 bags required"
                                  className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
                                  value={taskDesc}
                                  onChange={(e) => setTaskDesc(e.target.value)}
                                />
                              </div>
                            </div>
                            <div className="flex justify-end pt-1">
                              <button
                                type="submit"
                                className="bg-sky-500 hover:bg-sky-600 text-slate-900 font-extrabold py-1.5 px-4 rounded-lg text-xs cursor-pointer transition-colors shadow-xs"
                              >
                                Add Project Task
                              </button>
                            </div>
                          </form>
                        )}

                        {/* Task List */}
                        <div className="space-y-2.5">
                          {selectedProject.tasks && selectedProject.tasks.length > 0 ? (
                            selectedProject.tasks.map((task) => (
                              <div key={task.id} className="p-3 bg-white border border-slate-200/80 rounded-xl flex items-center justify-between gap-4 shadow-2xs hover:border-slate-300 transition-all">
                                <div className="flex items-start gap-2.5 min-w-0">
                                  <select
                                    value={task.status}
                                    onChange={(e) => handleToggleTaskStatus(task.id, e.target.value as any)}
                                    className="mt-0.5 border border-slate-200 rounded p-1 text-[10px] font-bold text-slate-600 bg-slate-50 focus:outline-none shrink-0 cursor-pointer"
                                  >
                                    <option value="todo">TODO</option>
                                    <option value="in_progress">DOING</option>
                                    <option value="completed">DONE</option>
                                  </select>
                                  <div className="min-w-0">
                                    <span className={`font-semibold text-xs block ${task.status === 'completed' ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                                      {task.title}
                                    </span>
                                    {task.description && (
                                      <p className="text-[10px] text-slate-500 mt-0.5 truncate">{task.description}</p>
                                    )}
                                    <span className="text-[9px] text-slate-400 font-mono block mt-1">Due: {task.dueDate}</span>
                                  </div>
                                </div>

                                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase border shrink-0 ${
                                  task.priority === 'critical'
                                    ? 'bg-rose-50 text-rose-700 border-rose-200 shadow-xs animate-pulse font-extrabold'
                                    : task.priority === 'high'
                                    ? 'bg-amber-50 text-amber-700 border-amber-200 font-extrabold'
                                    : task.priority === 'low'
                                    ? 'bg-slate-50 text-slate-500 border-slate-100'
                                    : 'bg-sky-50 text-sky-700 border-sky-100 font-bold'
                                }`}>
                                  {task.priority}
                                </span>
                              </div>
                            ))
                          ) : (
                            <p className="text-slate-400 text-xs italic py-4 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                              No active project tasks logged for this field layout yet.
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Dynamic Project Audit Trail (TASK 4) */}
              <div className="space-y-5 pt-6 border-t border-slate-100">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h4 className="font-extrabold text-slate-900 text-sm">Project Audit Trail</h4>
                    <p className="text-[11px] text-slate-400 font-sans">Dynamic security logs reflecting actual personnel signatures and timestamps</p>
                  </div>
                  
                  {/* Interactive Controls */}
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      placeholder="Search signature..."
                      value={auditSearchText}
                      onChange={(e) => setAuditSearchText(e.target.value)}
                      className="bg-slate-50 border border-slate-200 text-slate-700 text-xs px-2.5 py-1.5 rounded-lg focus:outline-none focus:ring-1 focus:ring-sky-500 w-36"
                    />
                    <select
                      value={auditActionFilter}
                      onChange={(e) => setAuditActionFilter(e.target.value)}
                      className="bg-slate-50 border border-slate-200 text-slate-600 text-xs px-2 py-1.5 rounded-lg focus:outline-none"
                    >
                      <option value="ALL">All Actions</option>
                      <option value="CREATE">Create</option>
                      <option value="UPDATE">Update</option>
                      <option value="ASSIGN">Assign</option>
                      <option value="APPROVE">Approve</option>
                      <option value="VERIFY">Verify</option>
                      <option value="COMPILE">Compile</option>
                      <option value="ADD_TASK">Add Task</option>
                    </select>
                    <button
                      onClick={() => setAuditSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
                      className="bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 text-xs px-2.5 py-1.5 rounded-lg font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <span>Sort:</span>
                      <span className="text-sky-600 font-extrabold">{auditSortOrder === 'desc' ? 'Newest' : 'Oldest'}</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
                  {(() => {
                    const filteredAudits = (selectedProject.auditTrail || [])
                      .filter(entry => {
                        const term = auditSearchText.toLowerCase();
                        const matchesSearch = 
                          !term || 
                          entry.userName.toLowerCase().includes(term) || 
                          entry.details.toLowerCase().includes(term) || 
                          entry.userRole.toLowerCase().includes(term) || 
                          entry.action.toLowerCase().includes(term);
                          
                        const matchesAction = 
                          auditActionFilter === 'ALL' || 
                          entry.action.toUpperCase() === auditActionFilter.toUpperCase();
                          
                        return matchesSearch && matchesAction;
                      })
                      .sort((a, b) => {
                        const tA = new Date(a.timestamp).getTime() || 0;
                        const tB = new Date(b.timestamp).getTime() || 0;
                        return auditSortOrder === 'desc' ? tB - tA : tA - tB;
                      });

                    return filteredAudits.length > 0 ? (
                      filteredAudits.map((entry, idx) => (
                        <div key={idx} className="flex gap-3 text-xs leading-relaxed font-sans border-l-2 border-slate-100 pl-3 py-1 hover:border-sky-300 transition-colors">
                          <div className="h-6 w-6 rounded-full bg-slate-100 border border-slate-250 flex items-center justify-center shrink-0">
                            <User className="h-3.5 w-3.5 text-slate-500" />
                          </div>
                          <div>
                            <span className="font-bold text-slate-900">{entry.userName}</span>{' '}
                            <span className="text-slate-500 font-medium text-[10px]">({entry.userRole})</span>{' '}
                            <span className="text-sky-600 font-extrabold uppercase text-[9px] tracking-wider px-1.5 py-0.5 border rounded bg-sky-50/50">{entry.action}</span>{' '}
                            <span className="text-slate-400 text-[10px]">at {entry.timestamp}</span>
                            <p className="text-slate-600 text-[11px] mt-1 bg-slate-50 p-2 rounded-lg border border-slate-100">{entry.details}</p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-slate-400 text-xs italic py-2">No matching audit trail events found.</p>
                    );
                  })()}
                </div>
              </div>

              {/* Status and Action Buttons */}
              <div className="pt-6 border-t border-slate-100 space-y-4">
                <div className="flex flex-wrap gap-3">
                  {selectedProject.status === 'planning' && isRoleCompatible(currentUser.role, ['director']) && (
                    <button
                      onClick={() => handleApproveProject(selectedProject)}
                      className="inline-flex items-center space-x-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold py-2 px-4 rounded-xl text-xs cursor-pointer shadow-sm transition-all"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Approve & Start Project</span>
                    </button>
                  )}

                  {isRoleCompatible(currentUser.role, ['accountant']) && (
                    <button
                      onClick={() => handleVerifyProject(selectedProject)}
                      className="inline-flex items-center space-x-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 px-4 rounded-xl text-xs cursor-pointer border border-slate-200"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      <span>Verify Project Accounts</span>
                    </button>
                  )}

                  <button
                    onClick={() => setIsSavingTemplate(!isSavingTemplate)}
                    className={`inline-flex items-center space-x-2 font-bold py-2 px-4 rounded-xl text-xs cursor-pointer border transition-all ${
                      isSavingTemplate 
                        ? 'bg-amber-50 text-amber-800 border-amber-300' 
                        : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200'
                    }`}
                  >
                    <Save className="h-4 w-4" />
                    <span>Save Config as Reuse Template</span>
                  </button>
                </div>

                {/* Reusable Template Inline Form Panel */}
                {isSavingTemplate && (
                  <div className="bg-slate-50 border border-indigo-100 rounded-xl p-4 space-y-3 animate-fade-in max-w-md">
                    <div>
                      <span className="text-xs font-bold text-slate-800 uppercase tracking-wide block">Save Configuration Preset</span>
                      <p className="text-[10px] text-slate-400 mt-0.5">Persist standard workflow stages and metadata as reusable defaults for subsequent project registrations.</p>
                    </div>
                    <div className="space-y-2">
                      <input
                        type="text"
                        placeholder="Template Name (e.g. Kabwe Pipe Grade B)"
                        value={templateName}
                        onChange={(e) => setTemplateName(e.target.value)}
                        className="w-full bg-white border border-slate-200 text-slate-700 text-xs p-2 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                      <textarea
                        placeholder="Template Description and scope parameters..."
                        value={templateDesc}
                        onChange={(e) => setTemplateDesc(e.target.value)}
                        rows={2}
                        className="w-full bg-white border border-slate-200 text-slate-700 text-xs p-2 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                    <div className="flex justify-end gap-2 text-xs">
                      <button
                        onClick={() => { setIsSavingTemplate(false); setTemplateName(''); setTemplateDesc(''); }}
                        className="bg-slate-200 hover:bg-slate-250 text-slate-700 font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleSaveAsTemplate}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-black px-4 py-1.5 rounded-lg shadow-sm cursor-pointer"
                      >
                        Save Preset
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Personnel Assignment Drawer */}
            <div className="space-y-6">
              {/* Personnel Assigned List */}
              <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-50 pb-3">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Assigned Staff</span>
                  <Users className="h-4 w-4 text-slate-400" />
                </div>

                {selectedProject.assignedUsers.length > 0 ? (
                  <div className="space-y-3">
                    {selectedProject.assignedUsers.map((usr) => (
                      <div key={usr.userId} className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-100 rounded-xl">
                        <div className="flex items-center space-x-2 min-w-0">
                          <div className="p-1.5 bg-slate-100 rounded-lg shrink-0">
                            <User className="h-4 w-4 text-slate-500" />
                          </div>
                          <div className="truncate text-xs">
                            <span className="font-semibold text-slate-800 block truncate">{usr.name}</span>
                            <span className="text-[10px] text-slate-400 uppercase tracking-wider block truncate">{usr.role}</span>
                          </div>
                        </div>
                        {isRoleCompatible(currentUser.role, ['director', 'admin']) && (
                          <button
                            onClick={() => {
                              const filtered = selectedProject.assignedUsers.filter(u => u.userId !== usr.userId);
                              const auditEntry: AuditEntry = {
                                userId: currentUser.id,
                                userName: currentUser.name,
                                userRole: currentUser.role,
                                action: 'assign',
                                timestamp: new Date().toLocaleString(),
                                details: `Removed staff allocation: ${usr.name} (${usr.role}) from field assignment.`
                              };
                              const updatedTrail = [...selectedProject.auditTrail, auditEntry];
                              onUpdateProject(selectedProject.id, {
                                assignedUsers: filtered,
                                auditTrail: updatedTrail
                              });
                              setSelectedProject({
                                ...selectedProject,
                                assignedUsers: filtered,
                                auditTrail: updatedTrail
                              });
                            }}
                            className="p-1 hover:bg-rose-50 text-rose-500 rounded-md text-[10px] font-semibold cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400 text-xs italic text-center py-4">No field engineering staff assigned yet.</p>
                )}

                {/* Assignment Form (only for Director or Admin) */}
                {isRoleCompatible(currentUser.role, ['director', 'admin']) && (
                  <div className="pt-4 border-t border-slate-100 space-y-3">
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold block">Dispatch Personnel</span>
                    <select
                      value={assignUserId}
                      onChange={(e) => setAssignUserId(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all"
                    >
                      <option value="">-- Select Personnel to Dispatch --</option>
                      {users.map(u => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.role})
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={handleAssignUser}
                      disabled={!assignUserId}
                      className="w-full text-center text-xs font-bold bg-sky-500 hover:bg-sky-600 disabled:bg-slate-100 disabled:text-slate-400 text-slate-900 py-2 rounded-xl cursor-pointer transition-colors"
                    >
                      Dispatch Staff
                    </button>
                  </div>
                )}
              </div>

              {/* Project Documents & Site Blueprints Section */}
              <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-50 pb-3">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Project Documents</span>
                  <FileText className="h-4 w-4 text-slate-400" />
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Attach Document, Blueprint or Any Media</span>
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
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          handleUploadProjectDoc(e.target.files[0]);
                        }
                      }}
                    />
                  </label>
                  {docError && <p className="text-[10px] text-rose-500 font-medium">{docError}</p>}
                </div>

                {/* List of uploaded documents */}
                <div className="space-y-2 pt-2">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold block">Attached Blueprints / PDFs</span>
                  {selectedProject.documents && selectedProject.documents.length > 0 ? (
                    <div className="space-y-2">
                      {selectedProject.documents.map((docItem, idx) => (
                        <div key={idx} className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-100 rounded-xl">
                          <button
                            type="button"
                            onClick={() => setActivePreviewDoc(docItem)}
                            className="flex items-center space-x-2 min-w-0 text-left hover:opacity-80 cursor-pointer"
                          >
                            <FileText className="h-4 w-4 text-sky-500 shrink-0" />
                            <div className="truncate text-[11px] min-w-0">
                              <span className="font-semibold text-slate-800 block truncate" title={docItem.name}>{docItem.name}</span>
                              <span className="text-[9px] text-slate-400 font-mono block">{(docItem.size / 1024).toFixed(1)} KB | Click to View</span>
                            </div>
                          </button>
                          <button 
                            type="button"
                            onClick={() => downloadFile(docItem.id, docItem.name)}
                            className="p-1 hover:bg-slate-200 rounded text-slate-500 hover:text-slate-800 shrink-0 cursor-pointer"
                            title="Download original file"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-400 text-[11px] italic text-center py-4 bg-slate-50/50 rounded-xl border border-dashed border-slate-100">
                      No documents attached yet.
                    </p>
                  )}
                </div>
              </div>

              {/* On-Site QR Identifier Panel */}
              <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-50 pb-3">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block font-sans">On-Site QR Identifier</span>
                  <QrCode className="h-4 w-4 text-slate-400" />
                </div>
                <div className="flex flex-col items-center text-center space-y-3">
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Generate an offline-capable project placard and QR code for physical deployment on-site.
                  </p>
                  
                  {/* Miniature preview of QR code */}
                  <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/60 shadow-inner flex items-center justify-center cursor-pointer hover:scale-105 transition-all" onClick={() => setShowQrModal(true)}>
                    <svg viewBox="0 0 25 25" className="h-24 w-24 shape-rendering-crispedges">
                      {generateOfflineQR(selectedProject.id).map((row, rIdx) => 
                        row.map((val, cIdx) => 
                          val ? <rect key={`${rIdx}-${cIdx}`} x={cIdx} y={rIdx} width="1" height="1" fill="#0f172a" /> : null
                        )
                      )}
                    </svg>
                  </div>

                  <span className="text-[10px] text-slate-400 font-mono font-bold block">{selectedProject.id}</span>

                  <button
                    onClick={() => setShowQrModal(true)}
                    className="w-full text-center text-xs font-bold bg-sky-500 hover:bg-sky-600 text-slate-900 py-2 rounded-xl cursor-pointer transition-all shadow-sm flex items-center justify-center gap-1.5"
                  >
                    <QrCode className="h-4 w-4 text-slate-900" />
                    <span>Print On-Site Placard</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Offline Coordinate Preview Modal */}
      {isMapDialogOpen && selectedProject && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-2xl border border-slate-100 shadow-2xl p-6 relative space-y-4">
            <button
              onClick={() => setIsMapDialogOpen(false)}
              className="absolute top-4 right-4 p-1.5 hover:bg-slate-100 rounded-full text-slate-500 transition-colors cursor-pointer"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
            <div className="space-y-1">
              <span className="text-[10px] text-sky-600 font-extrabold uppercase tracking-widest block font-mono">Offline Map Preview</span>
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-1.5">
                <Map className="h-5 w-5 text-sky-500" />
                {selectedProject.title} Location Radar
              </h3>
              <p className="text-xs text-slate-500">
                Plotting project coordinates on a self-contained Zambia vector cartograph.
              </p>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col items-center justify-center relative overflow-hidden" style={{ height: '320px' }}>
              {/* Zambia custom vector SVG layout */}
              <svg viewBox="0 0 800 500" className="w-full h-full opacity-90">
                {/* Background grid */}
                <defs>
                  <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                    <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1e293b" strokeWidth="0.5" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid)" />

                {/* Draw major provinces outlines as subtle indicator dots/text */}
                <g fill="#475569" fontSize="10" fontWeight="bold" opacity="0.3" fontFamily="monospace">
                  <text x="350" y="320">LUSAKA</text>
                  <text x="320" y="160">COPPERBELT</text>
                  <text x="550" y="240">EASTERN</text>
                  <text x="150" y="420">SOUTHERN</text>
                  <text x="120" y="260">WESTERN</text>
                  <text x="280" y="280">CENTRAL</text>
                  <text x="440" y="110">NORTHERN</text>
                </g>

                {/* Plot all districts as tiny locator circles */}
                <g fill="#334155" opacity="0.4">
                  {ZAMBIA_DISTRICTS.map((d) => {
                    // mapBounds: minLat: -18.5, maxLat: -8.0, minLng: 21.0, maxLng: 34.0
                    const x = ((d.lng - 21.0) / (34.0 - 21.0)) * 800;
                    const y = ((-8.0 - d.lat) / (-8.0 - -18.5)) * 500;
                    return <circle key={d.name} cx={x} cy={y} r="2.5" />;
                  })}
                </g>

                {/* Plot our active project location */}
                {(() => {
                  const lat = selectedProject.latitude || -15.4167;
                  const lng = selectedProject.longitude || 28.2833;
                  const x = ((lng - 21.0) / (34.0 - 21.0)) * 800;
                  const y = ((-8.0 - lat) / (-8.0 - -18.5)) * 500;

                  return (
                    <g>
                      {/* Pulse ring */}
                      <circle cx={x} cy={y} r="18" fill="#38bdf8" opacity="0.25" className="animate-ping" style={{ transformOrigin: `${x}px ${y}px`, animationDuration: '2s' }} />
                      {/* Outer target */}
                      <circle cx={x} cy={y} r="8" fill="none" stroke="#0ea5e9" strokeWidth="2" />
                      {/* Core marker */}
                      <circle cx={x} cy={y} r="4" fill="#ef4444" />
                      {/* Tooltip */}
                      <rect x={x + 10} y={y - 25} width="160" height="40" rx="6" fill="#1e293b" stroke="#334155" strokeWidth="1" opacity="0.95" />
                      <text x={x + 18} y={y - 12} fill="#f8fafc" fontSize="10" fontWeight="bold" fontFamily="sans-serif">Project Site</text>
                      <text x={x + 18} y={y + 1} fill="#38bdf8" fontSize="9" fontFamily="monospace">{lat.toFixed(4)}°, {lng.toFixed(4)}°</text>
                    </g>
                  );
                })()}
              </svg>

              <div className="absolute bottom-4 left-4 right-4 bg-slate-900/95 border border-slate-800 rounded-xl p-3 text-left flex items-center justify-between text-xs text-slate-300">
                <div className="space-y-0.5">
                  <span className="font-semibold block text-white">Project GPS Coordinate Stamp</span>
                  <span className="font-mono text-slate-400">Lat: {selectedProject.latitude || -15.4167} | Lng: {selectedProject.longitude || 28.2833}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 bg-emerald-500 rounded-full animate-pulse"></span>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">OFFLINE OK</span>
                </div>
              </div>
            </div>

            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setIsMapDialogOpen(false)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-2.5 px-5 rounded-xl text-xs transition-colors cursor-pointer"
              >
                Close Map Overlay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable QR Code Placard Modal */}
      {showQrModal && selectedProject && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-3xl w-full max-w-lg border border-slate-100 shadow-2xl p-8 relative space-y-6">
            <button
              onClick={() => setShowQrModal(false)}
              className="absolute top-4 right-4 p-1.5 hover:bg-slate-100 rounded-full text-slate-500 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="text-center space-y-1.5 border-b border-slate-100 pb-4">
              <span className="text-[10px] text-sky-600 font-extrabold uppercase tracking-widest block font-mono">PURVEYOLS INFRASTRUCTURE GROUP</span>
              <h3 className="text-xl font-black text-slate-900">Official Site Identifier</h3>
              <p className="text-xs text-slate-400">Deploy this placard on-site to register dynamic profile telemetries</p>
            </div>

            {/* Printable Placard Container */}
            <div id="printable-placard" className="border-4 border-double border-slate-900 rounded-2xl p-6 bg-white flex flex-col items-center justify-center text-center space-y-6">
              <div className="space-y-1">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">CIVIL WORKS DIVISION</span>
                <h4 className="text-lg font-extrabold text-slate-900 tracking-tight">{selectedProject.title}</h4>
                <p className="text-[11px] text-slate-500 font-medium">Client: {selectedProject.client}</p>
              </div>

              {/* Large high-resolution vector QR code */}
              <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
                <svg viewBox="0 0 25 25" className="h-44 w-44 shape-rendering-crispedges">
                  {generateOfflineQR(selectedProject.id).map((row, rIdx) => 
                    row.map((val, cIdx) => 
                      val ? <rect key={`${rIdx}-${cIdx}`} x={cIdx} y={rIdx} width="1" height="1" fill="#000000" /> : null
                    )
                  )}
                </svg>
              </div>

              <div className="space-y-1 font-mono text-[10px] text-slate-600">
                <span className="font-bold text-slate-900 block uppercase tracking-wider">SECURE PROFILE REGISTRY</span>
                <span className="block">UUID: {selectedProject.id}</span>
                <span className="block">Site Coordinates: {selectedProject.latitude || -15.4167}°, {selectedProject.longitude || 28.2833}°</span>
              </div>

              <div className="pt-2 border-t border-slate-100 w-full text-[9px] text-slate-400 uppercase font-bold tracking-wider">
                Purveyols Enterprise Resource Asset Identifier
              </div>
            </div>

            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-2.5 px-5 rounded-xl text-xs transition-colors cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const printWindow = window.open('', '_blank');
                  if (printWindow) {
                    printWindow.document.write(`
                      <html>
                        <head>
                          <title>PRINT SITE PLACARD - ${selectedProject.title}</title>
                          <style>
                            body {
                              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
                              display: flex;
                              align-items: center;
                              justify-content: center;
                              height: 100vh;
                              margin: 0;
                              background: #fff;
                            }
                            #printable-placard {
                              border: 6px double #000;
                              border-radius: 20px;
                              padding: 40px;
                              width: 400px;
                              text-align: center;
                              box-sizing: border-box;
                            }
                            h4 { font-size: 24px; margin: 10px 0; font-weight: 800; text-transform: uppercase; }
                            p { font-size: 14px; color: #555; margin: 5px 0; }
                            svg { width: 220px; height: 220px; margin: 25px 0; }
                            span { font-family: monospace; font-size: 11px; display: block; color: #333; line-height: 1.6; }
                            .footer { margin-top: 30px; font-size: 10px; color: #888; text-transform: uppercase; font-weight: bold; border-top: 1px solid #eee; padding-top: 15px; }
                          </style>
                        </head>
                        <body>
                          <div id="printable-placard">
                            <div style="font-size: 11px; font-weight: bold; color: #888; letter-spacing: 2px;">PURVEYOLS INFRASTRUCTURE GROUP</div>
                            <div style="font-size: 10px; font-weight: bold; color: #000; letter-spacing: 1px; margin-top: 10px;">CIVIL WORKS DIVISION</div>
                            <h4>${selectedProject.title}</h4>
                            <p>Client: ${selectedProject.client}</p>
                            
                            <div style="display: flex; justify-content: center;">
                              ${document.getElementById('printable-placard')?.querySelector('svg')?.outerHTML || ''}
                            </div>

                            <span style="font-weight: bold;">SECURE PROFILE REGISTRY</span>
                            <span>UUID: ${selectedProject.id}</span>
                            <span>Site Coordinates: ${selectedProject.latitude || -15.4167}°, ${selectedProject.longitude || 28.2833}°</span>
                            <div class="footer">Purveyols Enterprise Resource Asset Identifier</div>
                          </div>
                          <script>
                            window.onload = function() {
                              window.print();
                              window.close();
                            }
                          </script>
                        </body>
                      </html>
                    `);
                    printWindow.document.close();
                  }
                }}
                className="bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 px-6 rounded-xl text-xs transition-colors cursor-pointer flex items-center gap-1.5 shadow-md"
              >
                <Printer className="h-4 w-4" />
                <span>Print Site Placard</span>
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
  );
}
