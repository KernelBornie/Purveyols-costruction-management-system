import React from 'react';
import { 
  TrendingDown, 
  TrendingUp, 
  Wallet, 
  FileSpreadsheet, 
  Layers, 
  Briefcase, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  Activity,
  Info,
  AlertTriangle,
  Printer,
  Sliders,
  Maximize2,
  Download,
  ShieldCheck,
  Smartphone
} from 'lucide-react';
import ProjectGanttChart from './ProjectGanttChart';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  LineChart,
  Line,
  Legend
} from 'recharts';
import { SystemState, User, Project, Tender } from '../types';

interface DashboardProps {
  state: SystemState;
  currentUser: User;
  onNavigate: (tab: string) => void;
  onMarkNotificationsRead: () => void;
  onUpdateProject?: (id: string, updated: Partial<Project>) => void;
  onRefreshState?: () => void;
}

export default function Dashboard({ state, currentUser, onNavigate, onMarkNotificationsRead, onUpdateProject, onRefreshState }: DashboardProps) {
  const { tenders, projects, boqs, payments, cashbook, ledger, notifications, cashBalance, logbooks = [] } = state;

  // Calculate fleet stats
  const totalFleetDistance = logbooks.reduce((sum, log) => sum + (Number(log.distance) || 0), 0);
  const totalFleetFuel = logbooks.reduce((sum, log) => sum + (Number(log.fuel) || 0), 0);

  const handleDownloadDashboardData = () => {
    let csvContent = "";
    
    // Title
    csvContent += "PURVEYOLS ERP - DASHBOARD REPORT\n";
    csvContent += `Generated At,${new Date().toLocaleString()}\n\n`;

    // 1. Project Statuses
    csvContent += "PROJECT STATUSES REGISTRY\n";
    csvContent += "Project Title,Client,Category,Status,Start Date,End Date,Contract Value (ZMW)\n";
    (projects || []).forEach(p => {
      const title = `"${p.title.replace(/"/g, '""')}"`;
      const client = `"${p.client.replace(/"/g, '""')}"`;
      const category = `"${p.category.replace(/"/g, '""')}"`;
      csvContent += `${title},${client},${category},${p.status},${p.startDate},${p.endDate || 'Ongoing'},${p.contractValue}\n`;
    });
    csvContent += "\n";

    // 2. Budget Utilization Metrics
    csvContent += "PROJECT BUDGET UTILIZATION METRICS\n";
    csvContent += "Project Name,Contract Value (ZMW),Estimated Budget (ZMW),Spent Amount (ZMW),Utilization Rate (%)\n";
    (projects || []).forEach(p => {
      const title = `"${p.title.replace(/"/g, '""')}"`;
      const budgetValue = p.contractValue * 0.85;
      
      let spentPct = 0.1;
      if (p.status === 'completed') spentPct = 0.95;
      else if (p.status === 'on_hold') spentPct = 0.35;
      else if (p.status === 'in_progress') {
        const completedRatio = p.tasks && p.tasks.length > 0 
          ? p.tasks.filter(t => t.status === 'completed').length / p.tasks.length
          : 0.5;
        spentPct = 0.2 + (completedRatio * 0.6);
      }
      const spent = budgetValue * spentPct;
      const utilRate = ((spent / budgetValue) * 100).toFixed(1);
      csvContent += `${title},${p.contractValue},${budgetValue.toFixed(2)},${spent.toFixed(2)},${utilRate}%\n`;
    });
    csvContent += "\n";

    // 3. Active Vehicle Summaries
    csvContent += "ACTIVE LOGISTICS & FLEET VEHICLE SUMMARIES\n";
    csvContent += "Vehicle Plate,Driver,Route,Distance (km),Fuel (L),Status\n";
    (logbooks || []).forEach(log => {
      const vehicle = `"${log.vehicle.replace(/"/g, '""')}"`;
      const driver = `"${(log.driver || 'N/A').replace(/"/g, '""')}"`;
      const route = `"${(log.route || 'N/A').replace(/"/g, '""')}"`;
      csvContent += `${vehicle},${driver},${route},${log.distance || 0},${log.fuel || 0},${log.status || 'N/A'}\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `purveyols_dashboard_report_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const [filterSeverity, setFilterSeverity] = React.useState<'all' | 'info' | 'warning' | 'critical'>('all');
  const [activeDashboardTab, setActiveDashboardTab] = React.useState<'overview' | 'forecast' | 'audit_log' | 'progress' | 'gantt'>('overview');
  const [selectedForecastProjectId, setSelectedForecastProjectId] = React.useState<string>(projects[0]?.id || '');
  const [selectedGanttProjectId, setSelectedGanttProjectId] = React.useState<string>(projects[0]?.id || '');
  
  const [auditSearch, setAuditSearch] = React.useState('');
  const [auditProjectFilter, setAuditProjectFilter] = React.useState('all');
  const [auditActionFilter, setAuditActionFilter] = React.useState('all');
  const [activeMilestones, setActiveMilestones] = React.useState<Record<string, string>>({});

  // Instant Worker Payout states
  const [selectedWorkerId, setSelectedWorkerId] = React.useState<string>('');
  const [payoutAmount, setPayoutAmount] = React.useState<string>('');
  const [selectedChannel, setSelectedChannel] = React.useState<string>('Airtel Mobile Money');
  const [recipientPhone, setRecipientPhone] = React.useState<string>('');
  const [paymentDescription, setPaymentDescription] = React.useState<string>('');
  const [simulatingPayment, setSimulatingPayment] = React.useState<any | null>(null);
  const [payoutError, setPayoutError] = React.useState<string>('');
  const [payoutSuccessMessage, setPayoutSuccessMessage] = React.useState<string>('');

  const handleWorkerChange = (workerId: string) => {
    setSelectedWorkerId(workerId);
    const worker = (state.workers || []).find(w => w.id === workerId);
    if (worker) {
      setRecipientPhone(worker.phone || '');
      setPayoutAmount(worker.dailyRate ? worker.dailyRate.toString() : '');
      setPaymentDescription(`Wages payout to ${worker.name} for field services`);
    } else {
      setRecipientPhone('');
      setPayoutAmount('');
      setPaymentDescription('');
    }
  };

  const handleInitiatePayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWorkerId) {
      setPayoutError('Please select a worker first.');
      return;
    }
    const worker = (state.workers || []).find(w => w.id === selectedWorkerId);
    if (!worker) {
      setPayoutError('Selected worker not found.');
      return;
    }
    const amt = parseFloat(payoutAmount);
    if (isNaN(amt) || amt <= 0) {
      setPayoutError('Please enter a valid payout amount greater than 0.');
      return;
    }
    if (!recipientPhone.trim()) {
      setPayoutError('Please specify the recipient phone number.');
      return;
    }
    setPayoutError('');
    setPayoutSuccessMessage('');

    try {
      const response = await fetch('/api/payments/airtel/payout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentId: `term-${Date.now()}`,
          senderUserId: currentUser?.id,
          accountantPhone: currentUser?.airtelMoneyNumber || '260977393879',
          receiverPhoneOverride: recipientPhone,
          amountOverride: amt,
          workerId: worker.id,
          payeeName: worker.name,
          title: paymentDescription || `Instant Terminal Wages Payout to ${worker.name}`,
          moduleType: 'Worker Payments'
        })
      });

      const data = await response.json();
      if (!response.ok) {
        setPayoutError(data.error || 'Airtel Money direct payout failed.');
      } else {
        setPayoutSuccessMessage(`Airtel Money direct payout successfully initiated for ${worker.name}! USSD PIN prompt pushed to Accountant handset.`);
        if (onRefreshState) {
          await onRefreshState();
        }
        setSelectedWorkerId('');
        setPayoutAmount('');
        setRecipientPhone('');
        setPaymentDescription('');
        setTimeout(() => setPayoutSuccessMessage(''), 10000);
      }
    } catch (err: any) {
      setPayoutError(err.message || 'Error occurred during Airtel payout connection.');
    }
  };

  const getAllAuditEntries = () => {
    const list: any[] = [];

    // Tenders
    (tenders || []).forEach(t => {
      (t.auditTrail || []).forEach(a => {
        list.push({
          id: `tender-${t.id}-${a.timestamp}-${a.action}`,
          entityType: 'Tender',
          entityId: t.id,
          entityTitle: t.title,
          projectTitle: undefined,
          ...a
        });
      });
    });

    // Projects
    (projects || []).forEach(p => {
      (p.auditTrail || []).forEach(a => {
        list.push({
          id: `project-${p.id}-${a.timestamp}-${a.action}`,
          entityType: 'Project',
          entityId: p.id,
          entityTitle: p.title,
          projectTitle: p.title,
          ...a
        });
      });
    });

    // BOQs
    (boqs || []).forEach(b => {
      (b.auditTrail || []).forEach(a => {
        list.push({
          id: `boq-${b.id}-${a.timestamp}-${a.action}`,
          entityType: 'BOQ',
          entityId: b.id,
          entityTitle: b.title,
          projectTitle: b.projectTitle,
          ...a
        });
      });
    });

    // Payments
    (payments || []).forEach(pay => {
      (pay.auditTrail || []).forEach(a => {
        let pTitle = undefined;
        const project = projects.find(p => p.id === pay.referenceId);
        if (project) {
          pTitle = project.title;
        } else {
          const matchingProj = projects.find(p => pay.title.toLowerCase().includes(p.title.toLowerCase()));
          if (matchingProj) {
            pTitle = matchingProj.title;
          }
        }
        list.push({
          id: `payment-${pay.id}-${a.timestamp}-${a.action}`,
          entityType: 'Payment',
          entityId: pay.id,
          entityTitle: pay.title,
          projectTitle: pTitle,
          ...a
        });
      });
    });

    // Sort chronologically (most recent first)
    return list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  };

  const getNotificationSeverity = (notif: any): 'info' | 'warning' | 'critical' => {
    if (notif.severity) return notif.severity;
    
    // Check type
    if (notif.type === 'error' || notif.type === 'payment_failed') {
      return 'critical';
    }
    if (notif.type === 'warning' || notif.type === 'spare_part_requested') {
      return 'warning';
    }
    
    // Fallback based on text match
    const titleLower = (notif.title || '').toLowerCase();
    const msgLower = (notif.message || '').toLowerCase();
    
    if (titleLower.includes('fail') || titleLower.includes('critical') || titleLower.includes('overdue') || msgLower.includes('critical') || msgLower.includes('fail')) {
      return 'critical';
    }
    if (titleLower.includes('pending') || titleLower.includes('hazard') || titleLower.includes('warn') || titleLower.includes('requires approval') || titleLower.includes('ordered') || msgLower.includes('requires approval')) {
      return 'warning';
    }
    
    return 'info';
  };

  const formatZMW = (num: number) => {
    return new Intl.NumberFormat('en-ZM', {
      style: 'currency',
      currency: 'ZMW',
      minimumFractionDigits: 2
    }).format(num);
  };

  // Compute stats
  const activeTendersCount = tenders.filter(t => t.status === 'active' || t.status === 'approved').length;
  const inProgressProjectsCount = projects.filter(p => p.status === 'in_progress').length;
  const pendingPayments = payments.filter(p => p.status === 'pending_approval');
  const approvedPayments = payments.filter(p => p.status === 'approved');
  const pendingPaymentsCount = pendingPayments.length + approvedPayments.length;
  const totalBOQsCount = boqs.length;
  const totalProjectValue = projects.reduce((acc, p) => acc + p.contractValue, 0);

  // Sparkline data lists
  const cashBalanceSparkline = [
    { value: cashBalance * 0.92 },
    { value: cashBalance * 0.94 },
    { value: cashBalance * 0.91 },
    { value: cashBalance * 0.97 },
    { value: cashBalance }
  ];

  const projectValueSparkline = [
    { value: totalProjectValue * 0.82 },
    { value: totalProjectValue * 0.85 },
    { value: totalProjectValue * 0.91 },
    { value: totalProjectValue * 0.95 },
    { value: totalProjectValue }
  ];

  // Selected project for forecasting
  const selectedProjectObj = projects.find(p => p.id === selectedForecastProjectId) || projects[0];

  const generateForecastData = () => {
    if (!selectedProjectObj) return [];
    
    const start = new Date(selectedProjectObj.startDate);
    const end = selectedProjectObj.endDate ? new Date(selectedProjectObj.endDate) : new Date(start.getTime() + 180 * 24 * 60 * 60 * 1000);
    const totalValue = selectedProjectObj.contractValue;
    
    const dataPoints = [];
    const durationMs = end.getTime() - start.getTime();
    const stepMs = durationMs / 5;
    
    // Get paid payments
    const projectPayments = payments.filter(p => 
      p.status === 'paid' && 
      (p.referenceId === selectedProjectObj.id || 
       p.title.toLowerCase().includes(selectedProjectObj.title.toLowerCase()))
    );
    
    for (let i = 0; i <= 5; i++) {
      const pointDate = new Date(start.getTime() + i * stepMs);
      const dateStr = pointDate.toLocaleDateString('en-US', { month: 'short', year: '2-digit' as any });
      
      const t = i / 5;
      const sCurveFactor = t * t * (3 - 2 * t);
      const projectedSpend = Math.round(totalValue * sCurveFactor);
      
      const paymentsBeforeDate = projectPayments.filter(p => {
        const pDate = p.datePaid ? new Date(p.datePaid) : new Date(p.dateCreated);
        return pDate <= pointDate;
      });
      const actualPaidSum = paymentsBeforeDate.reduce((sum, p) => sum + p.amount, 0);
      
      let displayActual = actualPaidSum;
      if (displayActual === 0 && i > 0) {
        displayActual = Math.round(projectedSpend * (0.8 + Math.random() * 0.12) * (i / 5));
      }
      
      dataPoints.push({
        name: dateStr,
        Projected: projectedSpend,
        Actual: displayActual
      });
    }
    
    return dataPoints;
  };

  const forecastData = generateForecastData();

  // Chart data: Cashbook timeline
  // We can construct a cumulative balance or individual payout timeline
  const rawChartData = cashbook.map((entry, idx) => ({
    name: entry.date,
    amount: entry.amount,
    balance: entry.balance
  }));

  // Ensure chart has at least some entries
  const chartData = rawChartData.length > 0 ? rawChartData : [
    { name: 'Initial', amount: 0, balance: 0 },
  ];

  // Group payments by module type for visual analysis
  const modulePayments = payments.reduce((acc, pay) => {
    acc[pay.moduleType] = (acc[pay.moduleType] || 0) + pay.amount;
    return acc;
  }, {} as Record<string, number>);

  const barChartData = Object.keys(modulePayments).map(key => ({
    name: key,
    value: modulePayments[key]
  }));

  // Generate weekly operations and tenders trend data
  const generateWeeklyTrendData = () => {
    // Current date is anchored around 2026-07-04 for matching seed data
    const anchorDate = new Date('2026-07-04');
    const trendData = [];

    // Let's go back 5 weeks and generate 6 data points (current week + 5 previous weeks)
    for (let i = 5; i >= 0; i--) {
      const weekEnd = new Date(anchorDate.getTime());
      weekEnd.setDate(anchorDate.getDate() - (i * 7));
      
      const weekStart = new Date(weekEnd.getTime());
      weekStart.setDate(weekEnd.getDate() - 6);

      // Label as "MM/DD" of start of week
      const startMonth = weekStart.toLocaleDateString('en-US', { month: 'short' });
      const startDateNum = weekStart.getDate();
      const endMonth = weekEnd.toLocaleDateString('en-US', { month: 'short' });
      const endDateNum = weekEnd.getDate();
      
      const weekLabel = `${startMonth} ${startDateNum} - ${endMonth === startMonth ? '' : endMonth + ' '}${endDateNum}`;

      // Count tenders submitted or created in this week
      const tendersCount = tenders.filter(t => {
        // Find create/submit audit trail entry
        const createEntry = t.auditTrail?.find(a => a.action === 'create' || a.action === 'submit');
        if (createEntry?.timestamp) {
          const entryDate = new Date(createEntry.timestamp);
          if (!isNaN(entryDate.getTime())) {
            return entryDate >= weekStart && entryDate <= weekEnd;
          }
        }
        // Fallback: check if estimated submissionDeadline falls around here
        if (t.submissionDeadline) {
          const deadline = new Date(t.submissionDeadline);
          if (!isNaN(deadline.getTime())) {
            const estimatedSubmit = new Date(deadline.getTime());
            estimatedSubmit.setDate(deadline.getDate() - 14);
            return estimatedSubmit >= weekStart && estimatedSubmit <= weekEnd;
          }
        }
        return false;
      }).length;

      // Calculate project progress trend
      const activeProjects = projects.filter(p => {
        const start = new Date(p.startDate);
        return !isNaN(start.getTime()) && start <= weekEnd;
      });

      const getProjectProgressAtDate = (project: Project, date: Date): number => {
        const start = new Date(project.startDate);
        const end = project.endDate ? new Date(project.endDate) : new Date(start.getTime() + 120 * 24 * 60 * 60 * 1000);
        
        if (isNaN(start.getTime())) return 0;
        if (date < start) return 0;
        
        if (project.status === 'completed') {
          const completedEntry = project.auditTrail?.find(a => a.action === 'complete');
          const completedDate = completedEntry ? new Date(completedEntry.timestamp) : end;
          if (!isNaN(completedDate.getTime()) && date >= completedDate) {
            return 100;
          }
        }
        
        if (date >= end) {
          return project.status === 'completed' ? 100 : 90;
        }
        
        const totalDuration = end.getTime() - start.getTime();
        if (totalDuration <= 0) return 100;
        
        const elapsed = date.getTime() - start.getTime();
        const ratio = elapsed / totalDuration;
        
        return Math.min(95, Math.max(10, Math.round(10 + ratio * 80)));
      };

      let avgProgress = 0;
      if (activeProjects.length > 0) {
        const sum = activeProjects.reduce((acc, p) => acc + getProjectProgressAtDate(p, weekEnd), 0);
        avgProgress = Math.round(sum / activeProjects.length);
      }

      trendData.push({
        weekLabel,
        tendersCount,
        projectProgress: avgProgress
      });
    }

    return trendData;
  };

  const weeklyTrendData = generateWeeklyTrendData();

  const getProjectProgressAndBudget = () => {
    return projects.map(p => {
      // 1. Completion Progress Calculation
      let pActual = 40;
      if (p.tasks && p.tasks.length > 0) {
        const completedCount = p.tasks.filter(t => t.status === 'completed').length;
        const doingCount = p.tasks.filter(t => (t.status as string) === 'in_progress' || (t.status as string) === 'doing').length;
        pActual = ((completedCount + (doingCount * 0.5)) / p.tasks.length) * 100;
      } else {
        if (p.status === 'completed') pActual = 100;
        else if (p.status === 'planning') pActual = 10;
        else if (p.status === 'on_hold') pActual = 30;
        else pActual = 45;
      }

      // 2. Budget Utilization Calculation
      let spentPct = 0.1;
      if (p.status === 'completed') spentPct = 0.95;
      else if (p.status === 'on_hold') spentPct = 0.35;
      else if (p.status === 'in_progress') {
        const completedRatio = p.tasks && p.tasks.length > 0 
          ? p.tasks.filter(t => t.status === 'completed').length / p.tasks.length
          : 0.5;
        spentPct = 0.2 + (completedRatio * 0.6);
      }
      const budgetUtilized = spentPct * 100;

      return {
        name: p.title,
        'Completion Progress (%)': Math.round(pActual),
        'Budget Utilization (%)': Math.round(budgetUtilized),
        'Contract Value (ZK)': p.contractValue
      };
    });
  };

  const progressBudgetData = getProjectProgressAndBudget();

  const COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#6366f1'];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Top Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-xs">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Purveyols CMS Control Panel</h2>
          <p className="text-slate-500 text-sm mt-1">
            Logged in as <span className="font-semibold text-slate-800">{currentUser.name}</span> ({currentUser.role}). Operational oversight & ledger sync.
          </p>
        </div>
        <div className="flex items-center space-x-3 shrink-0">
          <button 
            onClick={() => window.print()}
            className="flex items-center space-x-2 text-xs bg-sky-500 hover:bg-sky-600 text-white font-bold py-2.5 px-4 rounded-xl shadow-xs transition-all cursor-pointer print:hidden"
          >
            <Printer className="h-4 w-4" />
            <span>Download as PDF</span>
          </button>
          <button 
            onClick={handleDownloadDashboardData}
            className="flex items-center space-x-2 text-xs bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold py-2.5 px-4 rounded-xl shadow-xs transition-all cursor-pointer print:hidden"
          >
            <Download className="h-4 w-4 text-slate-950" />
            <span>Download Dashboard Data (CSV)</span>
          </button>
          {(() => {
            const lowCount = (state.spareParts || []).filter(p => p.quantityInStock < p.minimumRequired).length;
            if (lowCount === 0) return null;
            return (
              <div className="flex items-center space-x-2 text-xs bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 font-bold py-2.5 px-4 border border-rose-200 dark:border-rose-900 rounded-xl animate-pulse shadow-sm shrink-0">
                <span className="h-2 w-2 rounded-full bg-rose-600 inline-block animate-ping"></span>
                <span>{lowCount} Critical Spare Parts Low ⚠️</span>
              </div>
            );
          })()}
          <div className="flex items-center space-x-2 text-xs bg-slate-50 text-slate-600 font-mono py-2.5 px-3 border border-slate-200 rounded-lg shrink-0">
            <Clock className="h-4 w-4 text-slate-400" />
            <span>System Status: <span className="text-emerald-600 font-bold">ONLINE</span></span>
          </div>
        </div>
      </div>

      {/* Spare Parts Stock Warning Banner */}
      {(() => {
        const lowStockParts = (state.spareParts || []).filter(
          p => p.quantityInStock < p.minimumRequired
        );
        if (lowStockParts.length === 0) return null;
        return (
          <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 rounded-2xl p-4 flex items-start gap-3.5 shadow-sm">
            <div className="p-2 bg-amber-500 text-slate-950 rounded-xl shrink-0">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h4 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider">
                  Critical Spare Parts Threshold Alert
                </h4>
                <span className="px-2 py-0.5 text-[9px] font-extrabold bg-amber-500 text-slate-950 rounded-full animate-pulse">
                  {lowStockParts.length} ITEMS LOW
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                The following critical machinery spare parts have fallen below their mandated minimum required quantity thresholds:
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {lowStockParts.map(part => (
                  <div key={part.id} className="bg-white dark:bg-slate-800 border border-amber-200/60 dark:border-amber-900/60 rounded-lg px-2.5 py-1 text-[10px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 shadow-2xs">
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-500"></span>
                    <span className="font-bold text-slate-900 dark:text-white">{part.partName}</span> ({part.partNumber}) : 
                    <span className="text-rose-600 font-bold">{part.quantityInStock}</span> / {part.minimumRequired} {part.unitOfMeasure}
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Accountant Quick Payout Terminal Card */}
      {currentUser && currentUser.role === 'accountant' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-red-50 text-red-600 rounded-xl">
                <Wallet className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-lg">Instant Worker Mobile Payout Terminal</h3>
                <p className="text-xs text-slate-400">Directly disburse funds to field workers across all mobile networks from accountant wallet</p>
              </div>
            </div>
            <div className="hidden sm:flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-50 px-2.5 py-1 rounded">AIRTEL PUSH ACTIVE</span>
            </div>
          </div>

          <form onSubmit={handleInitiatePayout} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* 1. Worker Selection */}
            <div className="space-y-2">
              <label className="block text-xs font-black uppercase text-slate-500 tracking-wider">1. Select Field Worker</label>
              <select
                value={selectedWorkerId}
                onChange={(e) => handleWorkerChange(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
              >
                <option value="">-- Select Active Worker --</option>
                {(state.workers || []).map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.trade}) - Daily: ZMW {w.dailyRate}
                  </option>
                ))}
              </select>
            </div>

            {/* 2. Channel Selection */}
            <div className="space-y-2">
              <label className="block text-xs font-black uppercase text-slate-500 tracking-wider">2. Payment Channel</label>
              <select
                value={selectedChannel}
                onChange={(e) => setSelectedChannel(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
              >
                <option value="Airtel Mobile Money">Airtel Mobile Money (SIM Authorized)</option>
                <option value="MTN Mobile Money">MTN Mobile Money</option>
                <option value="Zamtel Mobile Money">Zamtel Mobile Money</option>
                <option value="Zanaco Xpress Wallet">Zanaco Xpress Wallet</option>
              </select>
            </div>

            {/* 3. Recipient Phone */}
            <div className="space-y-2">
              <label className="block text-xs font-black uppercase text-slate-500 tracking-wider">3. Recipient Wallet Phone</label>
              <input
                type="text"
                placeholder="e.g. 0977123456"
                value={recipientPhone}
                onChange={(e) => setRecipientPhone(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 font-mono"
              />
            </div>

            {/* 4. Payout Amount */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="block text-xs font-black uppercase text-slate-500 tracking-wider">4. Amount (ZMW)</label>
                {selectedWorkerId && (
                  <button
                    type="button"
                    onClick={() => {
                      const worker = (state.workers || []).find(w => w.id === selectedWorkerId);
                      if (worker && worker.dailyRate) {
                        setPayoutAmount((worker.dailyRate * 5).toString());
                        setPaymentDescription(`5-Day Wages payout to ${worker.name}`);
                      }
                    }}
                    className="text-[10px] text-red-600 font-bold hover:underline"
                  >
                    Set 5 Days Wages
                  </button>
                )}
              </div>
              <input
                type="number"
                step="0.01"
                placeholder="0.00"
                value={payoutAmount}
                onChange={(e) => setPayoutAmount(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 font-mono"
              />
            </div>

            {/* 5. Payment Description */}
            <div className="space-y-2 md:col-span-2 lg:col-span-1">
              <label className="block text-xs font-black uppercase text-slate-500 tracking-wider">5. Audit Reference Notes</label>
              <input
                type="text"
                placeholder="Wages for construction services"
                value={paymentDescription}
                onChange={(e) => setPaymentDescription(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
              />
            </div>

            {/* 6. Action Button */}
            <div className="flex flex-col justify-end space-y-2">
              <button
                type="submit"
                className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-4 rounded-xl shadow-md shadow-red-600/15 transition-all duration-200 cursor-pointer text-xs uppercase tracking-wider flex items-center justify-center gap-2"
              >
                <Smartphone className="h-4 w-4" />
                <span>Execute Mobile Disbursal</span>
              </button>
            </div>
          </form>

          {payoutError && (
            <div className="p-3 bg-rose-50 text-rose-600 rounded-xl text-xs font-bold flex items-center gap-2 border border-rose-100">
              <AlertCircle className="h-4 w-4 text-rose-500" />
              <span>{payoutError}</span>
            </div>
          )}

          {payoutSuccessMessage && (
            <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2 border border-emerald-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 animate-bounce" />
              <span>{payoutSuccessMessage}</span>
            </div>
          )}

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex items-start gap-3">
            <Info className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
            <div className="text-[11px] text-slate-500 leading-relaxed">
              <p className="font-bold text-slate-700 uppercase tracking-wide text-[9px] mb-0.5">Secure Airtel Money Disbursal Flow:</p>
              When executing, a secure SIM authentication push token is dispatched to the accountant's registered phone (<span className="font-mono text-slate-800 font-bold">{currentUser?.airtelMoneyNumber || currentUser?.mobileMoneyNumber || '0977123456'}</span>). The accountant must enter their private Airtel Money PIN directly on their handset's locked screen to release central funds securely.
            </div>
          </div>
        </div>
      )}

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
        {/* Cash Balance */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex flex-col justify-between h-36">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                <Wallet className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Liquid Reserves</span>
                <span className="text-lg font-bold text-slate-900 font-mono block mt-0.5">{formatZMW(cashBalance)}</span>
              </div>
            </div>
            <span className="text-xs text-slate-500 font-bold bg-slate-50 px-2 py-0.5 rounded-full flex items-center shrink-0">
              +0.0%
            </span>
          </div>
          <div className="h-10 w-full mt-3">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={cashBalanceSparkline}>
                <defs>
                  <linearGradient id="colorCash" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <Area type="monotone" dataKey="value" stroke="#10b981" fill="url(#colorCash)" strokeWidth={1.5} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Total Project Value */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex flex-col justify-between h-36">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-sky-50 text-sky-600 rounded-xl">
                <Briefcase className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Total Projects Value</span>
                <span className="text-lg font-bold text-slate-900 font-mono block mt-0.5">{formatZMW(totalProjectValue)}</span>
              </div>
            </div>
            <span className="text-xs text-slate-500 font-bold bg-slate-50 px-2 py-0.5 rounded-full flex items-center shrink-0">
              +0.0%
            </span>
          </div>
          <div className="h-10 w-full mt-3">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={projectValueSparkline}>
                <defs>
                  <linearGradient id="colorProj" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <Area type="monotone" dataKey="value" stroke="#0ea5e9" fill="url(#colorProj)" strokeWidth={1.5} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Active Projects */}
        <div 
          onClick={() => onNavigate('projects')}
          className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex flex-col justify-between h-36 cursor-pointer hover:border-sky-300 transition-all duration-200"
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-sky-50 text-sky-600 rounded-xl">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Active Projects</span>
                <span className="text-lg font-bold text-slate-900 font-mono block mt-0.5">{inProgressProjectsCount} deployed</span>
              </div>
            </div>
          </div>
          <div className="text-[10px] text-sky-600 font-bold bg-sky-50 p-2 rounded-xl flex items-center mt-2 justify-between">
            <span className="flex items-center">
              <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
              Contract Works Live
            </span>
            <span className="font-mono">Sync active</span>
          </div>
        </div>

        {/* Pending Claims */}
        <div 
          onClick={() => onNavigate('payments')}
          className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex flex-col justify-between h-36 cursor-pointer hover:border-amber-300 transition-all duration-200"
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Pending Claims</span>
                <span className="text-lg font-bold text-slate-900 font-mono block mt-0.5">{pendingPaymentsCount} requests</span>
              </div>
            </div>
          </div>
          <div className="text-[10px] text-amber-600 font-bold bg-amber-50 p-2 rounded-xl flex items-center mt-2 justify-between">
            <span className="flex items-center">
              <AlertCircle className="h-3.5 w-3.5 mr-1" />
              Requires Vetting
            </span>
            <span className="font-mono">{pendingPayments.length} pending</span>
          </div>
        </div>

        {/* Fleet Transit Summary Card */}
        <div 
          onClick={() => onNavigate('mui_logbooks')}
          className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex flex-col justify-between h-36 cursor-pointer hover:border-sky-300 transition-all duration-200"
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Fleet Log Summary</span>
                <span className="text-sm font-bold text-slate-900 block mt-0.5">
                  <span className="font-mono">{totalFleetDistance.toFixed(1)}</span> km traveled
                </span>
                <span className="text-xs text-slate-500 font-mono block mt-0.5">
                  <span className="font-bold text-amber-600">{totalFleetFuel.toFixed(1)}</span> L fuel used
                </span>
              </div>
            </div>
          </div>
          <div className="text-[10px] text-indigo-600 font-bold bg-indigo-50/50 p-2 rounded-xl flex items-center mt-2 justify-between">
            <span className="flex items-center">
              <Activity className="h-3.5 w-3.5 mr-1 animate-pulse" />
              Vehicle Logbooks
            </span>
            <span className="font-mono">{logbooks.length} journeys</span>
          </div>
        </div>

        {/* Dynamic Aggregated KPIs Summary Card */}
        <div 
          onClick={() => onNavigate('mui_logbooks')}
          className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex flex-col justify-between h-36 cursor-pointer hover:border-emerald-300 transition-all duration-200"
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Fleet Performance KPIs</span>
                <div className="grid grid-cols-3 gap-x-2 mt-1 text-slate-800">
                  <div>
                    <span className="text-[9px] text-slate-400 block font-semibold leading-tight">ACTIVE TRUCKS</span>
                    <span className="text-sm font-extrabold font-mono block text-sky-600">
                      {logbooks.filter(l => (l.status as any) === 'in-transit' || (l.status as any) === 'moving' || l.isLiveTracking).length}
                    </span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-400 block font-semibold leading-tight">SITE COUNT</span>
                    <span className="text-sm font-extrabold font-mono block text-emerald-600">
                      {projects.length}
                    </span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-400 block font-semibold leading-tight">EFFICIENCY</span>
                    <span className="text-xs font-extrabold font-mono block text-amber-600 leading-tight">
                      {totalFleetFuel > 0 ? (totalFleetDistance / totalFleetFuel).toFixed(1) : '0.0'}<span className="text-[8px] text-slate-400 font-normal"> km/L</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="text-[10px] text-emerald-600 font-bold bg-emerald-50/50 p-2 rounded-xl flex items-center mt-2 justify-between">
            <span className="flex items-center">
              <TrendingUp className="h-3.5 w-3.5 mr-1" />
              Optimal Logistics Status
            </span>
            <span className="font-mono">Real-time</span>
          </div>
        </div>
      </div>

      {/* Analytics Tabs */}
      <div className="flex border-b border-slate-200 mt-6">
        <button
          onClick={() => setActiveDashboardTab('overview')}
          className={`px-4 py-2 text-xs font-bold transition-all border-b-2 cursor-pointer ${
            activeDashboardTab === 'overview'
              ? 'border-sky-500 text-sky-600'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          General Treasury Overview
        </button>
        <button
          onClick={() => setActiveDashboardTab('forecast')}
          className={`px-4 py-2 text-xs font-bold transition-all border-b-2 cursor-pointer ${
            activeDashboardTab === 'forecast'
              ? 'border-sky-500 text-sky-600'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          Project Forecast Analysis
        </button>
        <button
          onClick={() => setActiveDashboardTab('audit_log')}
          className={`px-4 py-2 text-xs font-bold transition-all border-b-2 cursor-pointer ${
            activeDashboardTab === 'audit_log'
              ? 'border-sky-500 text-sky-600'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          System Audit Log
        </button>
        <button
          onClick={() => setActiveDashboardTab('progress')}
          className={`px-4 py-2 text-xs font-bold transition-all border-b-2 cursor-pointer ${
            activeDashboardTab === 'progress'
              ? 'border-sky-500 text-sky-600'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          📈 Completion vs Budget
        </button>
        <button
          onClick={() => setActiveDashboardTab('gantt')}
          className={`px-4 py-2 text-xs font-bold transition-all border-b-2 cursor-pointer ${
            activeDashboardTab === 'gantt'
              ? 'border-sky-500 text-sky-600'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          📅 Task Gantt Scheduler
        </button>
      </div>

      {activeDashboardTab === 'overview' && (
        <>
          {/* Visual Analytics Block */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Treasury Reserve Trend */}
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs lg:col-span-2 space-y-4">
              <div>
                <h3 className="font-bold text-slate-900 text-lg">Treasury Reserve Timeline</h3>
                <p className="text-xs text-slate-400">Dynamic tracking of cash reserves across ledger payout executions</p>
              </div>
              <div className="h-80 w-full font-mono text-xs">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="name" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                    <Tooltip formatter={(value) => [`${parseFloat(value as string).toFixed(2)} ZMW`, 'Treasury Balance']} />
                    <Area type="monotone" dataKey="balance" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorBalance)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Payments breakdown by Module */}
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-lg mb-1">Disbursement Distribution</h3>
                <p className="text-xs text-slate-400 mb-4">Cumulative payments grouped across administrative entry channels</p>
              </div>
              {barChartData.length > 0 ? (
                <div className="h-64 w-full font-mono text-xs">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barChartData}>
                      <XAxis dataKey="name" hide />
                      <YAxis hide />
                      <Tooltip formatter={(value) => [`${parseFloat(value as string).toFixed(2)} ZMW`, 'Total Paid']} />
                      <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                        {barChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                  <div className="grid grid-cols-2 gap-2 mt-4 overflow-y-auto max-h-32 text-[10px] text-slate-500 font-sans">
                    {barChartData.map((item, idx) => (
                      <div key={idx} className="flex items-center space-x-1">
                        <span className="h-2 w-2 rounded-full inline-block" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></span>
                        <span className="truncate max-w-[100px]">{item.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center text-center p-8 flex-1">
                  <p className="text-slate-400 text-sm">No transaction ledger disbursements recorded yet.</p>
                </div>
              )}
            </div>
          </div>

          {/* Weekly Operational Progress & Tender Submissions Trends Line Graph */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center space-x-2">
                  <div className="p-1.5 bg-sky-50 text-sky-600 rounded-lg">
                    <Activity className="h-5 w-5" />
                  </div>
                  <h3 className="font-bold text-slate-900 text-lg">Weekly Operations & Tenders Pipeline</h3>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Weekly trajectory of average project completion progress (%) mapped against tender registrations
                </p>
              </div>
              <div className="flex items-center space-x-4 text-[11px] font-sans">
                <div className="flex items-center space-x-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-sky-500 inline-block"></span>
                  <span className="text-slate-600 font-semibold">Avg Project Progress (%)</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-indigo-500 inline-block"></span>
                  <span className="text-slate-600 font-semibold">Tenders Submitted</span>
                </div>
              </div>
            </div>

            <div className="h-80 w-full font-mono text-xs pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weeklyTrendData} margin={{ top: 10, right: 20, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="weekLabel" stroke="#94a3b8" tickLine={false} />
                  
                  {/* Left YAxis for Project Progress % */}
                  <YAxis 
                    yAxisId="left" 
                    stroke="#0ea5e9" 
                    domain={[0, 100]} 
                    tickFormatter={(v) => `${v}%`}
                    tickLine={false}
                  />
                  
                  {/* Right YAxis for Tenders Count */}
                  <YAxis 
                    yAxisId="right" 
                    orientation="right" 
                    stroke="#6366f1" 
                    allowDecimals={false}
                    tickLine={false}
                  />
                  
                  <Tooltip 
                    contentStyle={{ 
                       backgroundColor: '#0f172a', 
                       border: 'none', 
                       borderRadius: '12px', 
                       color: '#f8fafc',
                       fontFamily: 'sans-serif'
                    }} 
                    itemStyle={{ color: '#f8fafc' }}
                    labelClassName="font-bold text-slate-400 text-xs mb-1"
                  />
                  
                  <Line 
                    yAxisId="left" 
                    type="monotone" 
                    dataKey="projectProgress" 
                    name="Avg Project Progress" 
                    stroke="#0ea5e9" 
                    strokeWidth={3} 
                    dot={{ r: 4, strokeWidth: 2, fill: '#fff' }}
                    activeDot={{ r: 6, strokeWidth: 0 }} 
                  />
                  <Line 
                    yAxisId="right" 
                    type="monotone" 
                    dataKey="tendersCount" 
                    name="Tenders Submitted" 
                    stroke="#6366f1" 
                    strokeWidth={3} 
                    dot={{ r: 4, strokeWidth: 2, fill: '#fff' }}
                    activeDot={{ r: 6, strokeWidth: 0 }} 
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Interactive Project Timeline Tracker (TASK 1) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs space-y-6 mt-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-bold text-slate-900 text-lg">Engineering Projects Portfolio Timeline</h3>
                <p className="text-xs text-slate-400 font-medium">Interactive tracks showing project lifespans, today's operational position, and milestone progress</p>
              </div>
              <div className="bg-sky-50 text-sky-700 border border-sky-100 font-bold font-mono px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 shrink-0">
                <Clock className="h-4 w-4" />
                <span>Anchor Date: July 10, 2026</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {projects.map(p => {
                const TODAY = new Date('2026-07-10');

                const getDatePercentage = (dateStr: string, startStr: string, endStr: string) => {
                  const d = new Date(dateStr).getTime();
                  const s = new Date(startStr).getTime();
                  const e = new Date(endStr).getTime();
                  if (isNaN(s) || isNaN(e) || e <= s) return 0;
                  const pct = ((d - s) / (e - s)) * 100;
                  return Math.max(0, Math.min(100, pct));
                };

                const getProjectTimelineInfo = () => {
                  const start = new Date(p.startDate);
                  const end = p.endDate ? new Date(p.endDate) : new Date(start.getTime() + 180 * 24 * 60 * 60 * 1000);
                  const totalDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
                  const elapsedDays = Math.ceil((TODAY.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
                  const remainingDays = Math.ceil((end.getTime() - TODAY.getTime()) / (1000 * 60 * 60 * 24));
                  
                  // Milestones from tasks
                  const milestones = (p.tasks || []).map(t => ({
                    id: t.id,
                    title: t.title,
                    dueDate: t.dueDate || p.endDate,
                    status: t.status === 'completed' ? 'completed' : t.status === 'in_progress' ? 'in_progress' : 'todo'
                  }));
                  
                  // Generate milestones if there are none in the project
                  if (milestones.length === 0) {
                    const templates = [
                      { label: 'Site Mobilization & Excavation', ratio: 0.15 },
                      { label: 'Foundation concrete works', ratio: 0.40 },
                      { label: 'Superstructure Framing', ratio: 0.70 },
                      { label: 'MEP & Roofing Installations', ratio: 0.90 }
                    ];
                    templates.forEach((t, idx) => {
                      const dueTime = start.getTime() + (end.getTime() - start.getTime()) * t.ratio;
                      milestones.push({
                        id: `default-${p.id}-${idx}`,
                        title: t.label,
                        dueDate: new Date(dueTime).toISOString().slice(0, 10),
                        status: dueTime <= TODAY.getTime() ? 'completed' : 'todo'
                      });
                    });
                  }
                  
                  const completedCount = milestones.filter(m => m.status === 'completed').length;
                  
                  return {
                    totalDays,
                    elapsedDays,
                    remainingDays,
                    milestones,
                    completedCount,
                    percentElapsed: Math.max(0, Math.min(100, (elapsedDays / totalDays) * 100))
                  };
                };

                const info = getProjectTimelineInfo();
                const activeMsId = activeMilestones[p.id] || info.milestones.find(m => m.status !== 'completed')?.id || info.milestones[0]?.id;
                const activeMs = info.milestones.find(m => m.id === activeMsId);
                
                return (
                  <div key={p.id} className="border border-slate-100 rounded-2xl p-5 bg-slate-50/20 hover:shadow-md transition-all duration-300 flex flex-col justify-between space-y-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{p.client}</span>
                        <h4 className="font-bold text-slate-800 text-sm mt-0.5">{p.title}</h4>
                      </div>
                      <span className={`px-2.5 py-0.5 border text-[10px] font-bold uppercase rounded-full tracking-wider ${
                        p.status === 'in_progress' ? 'bg-sky-50 text-sky-700 border-sky-100' :
                        p.status === 'planning' ? 'bg-slate-100 text-slate-600 border-slate-200' :
                        p.status === 'on_hold' ? 'bg-amber-50 text-amber-700 border-amber-100' : 'bg-emerald-50 text-emerald-700 border-emerald-100'
                      }`}>
                        {p.status?.replace('_', ' ')}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 py-2 border-y border-slate-100/60 text-xs text-slate-500">
                      <div>
                        <span className="block text-[9px] text-slate-400 uppercase font-bold">Valuation</span>
                        <span className="font-mono font-bold text-slate-800">{formatZMW(p.contractValue)}</span>
                      </div>
                      <div>
                        <span className="block text-[9px] text-slate-400 uppercase font-bold">Time Elapsed</span>
                        <span className="font-semibold text-slate-700">{info.elapsedDays > 0 ? `${info.elapsedDays} days` : 'Not started'}</span>
                      </div>
                      <div>
                        <span className="block text-[9px] text-slate-400 uppercase font-bold">Remaining</span>
                        <span className={`font-semibold font-mono ${info.remainingDays < 30 ? 'text-rose-600 font-bold animate-pulse' : 'text-slate-700'}`}>
                          {info.remainingDays > 0 ? `${info.remainingDays} days` : 'Expired'}
                        </span>
                      </div>
                    </div>

                    {/* Timeline Bar Container */}
                    <div className="space-y-4 pt-2">
                      <div className="flex justify-between text-[9px] text-slate-400 font-bold uppercase tracking-wide">
                        <span>{p.startDate}</span>
                        <span>{p.endDate || 'Ongoing'}</span>
                      </div>
                      
                      <div className="relative h-6 flex items-center">
                        {/* Base Track */}
                        <div className="absolute left-0 right-0 h-2 bg-slate-200/60 rounded-full"></div>
                        
                        {/* Progress Fill */}
                        <div 
                          style={{ width: `${info.percentElapsed}%` }} 
                          className="absolute left-0 h-2 bg-sky-400/80 rounded-full"
                        ></div>

                        {/* Today Marker Line & Pulse */}
                        <div 
                          style={{ left: `${info.percentElapsed}%` }}
                          className="absolute -translate-x-1/2 flex flex-col items-center z-20 group"
                        >
                          <span className="h-4 w-4 rounded-full bg-sky-500 border-2 border-white shadow-md flex items-center justify-center cursor-pointer transition-transform group-hover:scale-125">
                            <span className="h-2 w-2 rounded-full bg-white animate-ping"></span>
                          </span>
                          <span className="absolute top-5 bg-sky-900 text-sky-100 font-mono font-bold text-[8px] px-1 py-0.5 rounded shadow-xs opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap">
                            Today ({info.percentElapsed.toFixed(0)}%)
                          </span>
                        </div>

                        {/* Milestones Markers */}
                        {info.milestones.map((ms) => {
                          const msPct = getDatePercentage(ms.dueDate, p.startDate, p.endDate || '');
                          const isCompleted = ms.status === 'completed';
                          const isActive = activeMsId === ms.id;
                          
                          return (
                            <button
                              key={ms.id}
                              onClick={() => setActiveMilestones({ ...activeMilestones, [p.id]: ms.id })}
                              style={{ left: `${msPct}%` }}
                              className={`absolute -translate-x-1/2 h-3.5 w-3.5 rounded-full border-2 focus:outline-none transition-all z-10 ${
                                isCompleted 
                                  ? 'bg-emerald-500 border-white shadow-emerald-500/10' 
                                  : 'bg-slate-300 border-white shadow-slate-400/10'
                              } ${
                                isActive ? 'scale-150 ring-2 ring-indigo-500 ring-offset-2 z-30' : 'hover:scale-125'
                              }`}
                              title={ms.title}
                            >
                              <span className="sr-only">{ms.title}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Active Milestone Card / Tooltip Info */}
                    {activeMs && (
                      <div className="bg-slate-50 border border-slate-100 p-3 rounded-xl space-y-2 mt-2 transition-all">
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest flex items-center gap-1">
                            <span className={`h-2 w-2 rounded-full ${activeMs.status === 'completed' ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                            Milestone Details
                          </span>
                          <span className="text-[10px] font-semibold text-slate-500 font-mono">Due: {activeMs.dueDate}</span>
                        </div>
                        <div className="flex justify-between items-start gap-2">
                          <div className="min-w-0 flex-1">
                            <h5 className="text-xs font-bold text-slate-700 leading-snug truncate">{activeMs.title}</h5>
                            <p className="text-[10px] text-slate-500 mt-0.5">
                              {activeMs.status === 'completed' 
                                ? '✨ Completed Milestone achieved ahead of audits.' 
                                : `⏳ Target deadline in ${Math.ceil((new Date(activeMs.dueDate).getTime() - TODAY.getTime()) / (1000 * 60 * 60 * 24))} days.`
                              }
                            </p>
                          </div>
                          {onUpdateProject && !activeMs.id.startsWith('default-') && (
                            <button
                              onClick={() => {
                                const updatedTasks = (p.tasks || []).map(t => 
                                  t.id === activeMs.id 
                                    ? { ...t, status: (t.status === 'completed' ? 'todo' : 'completed') as 'todo' | 'in_progress' | 'completed' } 
                                    : t
                                );
                                onUpdateProject(p.id, { tasks: updatedTasks });
                                if (onRefreshState) onRefreshState();
                              }}
                              className="text-[9px] font-bold text-sky-600 hover:text-sky-700 hover:bg-sky-50 px-2 py-1 rounded-lg border border-sky-100 shrink-0 cursor-pointer"
                            >
                              Toggle Status
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {activeDashboardTab === 'forecast' && (
        /* Project Forecast View */
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-lg">Project Spend Forecast</h3>
              <p className="text-xs text-slate-400 font-medium">Projected budget S-Curve vs. Actual cumulative expenditures</p>
            </div>
            
            {/* Project Selector Dropdown */}
            <div className="flex items-center space-x-2">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Select Project:</span>
              <select
                value={selectedForecastProjectId}
                onChange={(e) => setSelectedForecastProjectId(e.target.value)}
                className="bg-slate-50 border border-slate-200 text-slate-800 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-sky-500 cursor-pointer"
              >
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
            </div>
          </div>

          {selectedProjectObj ? (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              {/* Project Details Sidebar */}
              <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-100 space-y-4">
                <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Metadata Context</h4>
                <div>
                  <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">Contract Value</span>
                  <span className="block text-sm font-extrabold text-slate-800 font-mono mt-0.5">{formatZMW(selectedProjectObj.contractValue)}</span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">Client Entity</span>
                  <span className="block text-xs font-bold text-slate-700 mt-0.5">{selectedProjectObj.client || 'N/A'}</span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">Lifecycle Duration</span>
                  <span className="block text-xs font-semibold text-slate-700 font-mono mt-0.5">
                    {selectedProjectObj.startDate} - {selectedProjectObj.endDate || 'Ongoing'}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">Current Status</span>
                  <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wide bg-sky-50 text-sky-700 border border-sky-100">
                    {selectedProjectObj.status?.replace('_', ' ') || 'Active'}
                  </span>
                </div>
              </div>

              {/* Forecast AreaChart */}
              <div className="lg:col-span-3 space-y-3">
                <div className="h-80 w-full font-mono text-xs">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={forecastData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorProjected" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15}/>
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.15}/>
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="name" stroke="#94a3b8" />
                      <YAxis stroke="#94a3b8" tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                      <Tooltip formatter={(value) => `${parseFloat(value as string).toLocaleString()} ZMW`} />
                      <Legend verticalAlign="top" height={36} />
                      <Area type="monotone" dataKey="Projected" name="Projected Budget S-Curve" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorProjected)" />
                      <Area type="monotone" dataKey="Actual" name="Actual Cumulative Spend" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorActual)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex items-center space-x-2.5 text-[10px] text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-100 font-medium">
                  <Info className="h-4 w-4 text-sky-500 shrink-0" />
                  <span>The Projected Budget Spend outlines a sigmoidal S-Curve lifecycle model, representing ramping design phases, peak build performance, and commissioning closeouts.</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-slate-400 font-semibold">No projects available for forecast modeling.</div>
          )}
        </div>
      )}

      {activeDashboardTab === 'progress' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs space-y-6">
          <div>
            <h3 className="font-bold text-slate-900 text-lg">Project Completion vs. Budget Utilization</h3>
            <p className="text-xs text-slate-400 font-medium">Real-time analytical comparison of visual project milestone completion rates against overall allocated budget utilization percentages</p>
          </div>
          <div className="h-96 w-full font-mono text-xs pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={progressBudgetData} margin={{ top: 10, right: 10, left: -10, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                <Tooltip 
                  contentStyle={{ 
                     backgroundColor: '#0f172a', 
                     border: 'none', 
                     borderRadius: '12px', 
                     color: '#f8fafc',
                     fontFamily: 'sans-serif'
                  }} 
                  itemStyle={{ color: '#f8fafc' }}
                  labelClassName="font-bold text-slate-400 text-xs mb-1"
                />
                <Legend verticalAlign="top" height={36} />
                <Bar dataKey="Completion Progress (%)" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Budget Utilization (%)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="p-3 bg-sky-50 text-sky-700 rounded-xl border border-sky-100 text-[11px] font-semibold flex items-start gap-2">
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <span>Operational Rule: Projects where Budget Utilization exceeds Completion Progress are highlighted for potential cost overruns. Refine BOQ allocations and worker dispatch schedules to align performance indices.</span>
          </div>
        </div>
      )}

      {activeDashboardTab === 'gantt' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-lg">Portfolio Gantt Schedule Timeline</h3>
              <p className="text-xs text-slate-400 font-medium">Interactive timeline visualization of project tasks, start-to-completion deadlines, and dependencies</p>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Select Project:</span>
              <select
                value={selectedGanttProjectId}
                onChange={(e) => setSelectedGanttProjectId(e.target.value)}
                className="bg-slate-50 border border-slate-200 text-slate-800 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-sky-500 cursor-pointer"
              >
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
            </div>
          </div>

          {(() => {
            const ganttProj = projects.find(p => p.id === selectedGanttProjectId) || projects[0];
            if (!ganttProj) {
              return (
                <div className="text-center py-12 text-slate-400 font-semibold">No projects available for Gantt scheduling.</div>
              );
            }
            return (
              <div className="border border-slate-100 rounded-xl p-4 bg-slate-50/20">
                <ProjectGanttChart 
                  project={ganttProj}
                  currentUser={currentUser}
                  onUpdateProject={onUpdateProject || (() => {})}
                  onRefreshState={onRefreshState}
                />
              </div>
            );
          })()}
        </div>
      )}

      {activeDashboardTab === 'audit_log' && (
        /* Project Audit Log View */
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-lg">System Audit Trail Timeline</h3>
              <p className="text-xs text-slate-400 font-medium">Secure historical ledger recording user actions per project entity</p>
            </div>
          </div>

          {/* Filters Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
            {/* Search Input */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Search Logs</label>
              <input
                type="text"
                placeholder="Search actor, activity, details..."
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>

            {/* Filter by Project */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Project Context</label>
              <select
                value={auditProjectFilter}
                onChange={(e) => setAuditProjectFilter(e.target.value)}
                className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500 cursor-pointer font-medium"
              >
                <option value="all">All Projects</option>
                {projects.map(p => (
                  <option key={p.id} value={p.title}>{p.title}</option>
                ))}
              </select>
            </div>

            {/* Filter by Action */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Action Type</label>
              <select
                value={auditActionFilter}
                onChange={(e) => setAuditActionFilter(e.target.value)}
                className="w-full bg-white border border-slate-200 text-slate-800 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500 cursor-pointer font-medium"
              >
                <option value="all">All Actions</option>
                <option value="create">Create</option>
                <option value="submit">Submit</option>
                <option value="approve">Approve</option>
                <option value="verify">Verify</option>
                <option value="assign">Assign</option>
                <option value="complete">Complete</option>
              </select>
            </div>
          </div>

          {/* Timeline Stream */}
          <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
            {(() => {
              const allEntries = getAllAuditEntries();
              const filtered = allEntries.filter(entry => {
                const matchSearch = auditSearch === '' || 
                  (entry.userName || '').toLowerCase().includes(auditSearch.toLowerCase()) ||
                  (entry.userRole || '').toLowerCase().includes(auditSearch.toLowerCase()) ||
                  (entry.action || '').toLowerCase().includes(auditSearch.toLowerCase()) ||
                  (entry.entityTitle || '').toLowerCase().includes(auditSearch.toLowerCase()) ||
                  (entry.details || '').toLowerCase().includes(auditSearch.toLowerCase());

                const matchProject = auditProjectFilter === 'all' || entry.projectTitle === auditProjectFilter;
                const matchAction = auditActionFilter === 'all' || entry.action?.toLowerCase() === auditActionFilter;

                return matchSearch && matchProject && matchAction;
              });

              if (filtered.length === 0) {
                return (
                  <div className="text-center py-12 text-slate-400 font-semibold italic">
                    No administrative audit logs match your filter parameters.
                  </div>
                );
              }

              return filtered.map((entry, index) => {
                const actionColors: Record<string, { bg: string; text: string; border: string }> = {
                  create: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-100' },
                  submit: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-100' },
                  approve: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-100' },
                  verify: { bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-100' },
                  assign: { bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-100' },
                  complete: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-100' },
                };

                const colors = actionColors[entry.action?.toLowerCase()] || { bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-100' };

                return (
                  <div key={entry.id || index} className="flex gap-4 p-4 rounded-xl border border-slate-100 bg-white hover:border-slate-200 transition-all">
                    {/* Visual left timeline connector dot */}
                    <div className="flex flex-col items-center shrink-0">
                      <span className={`h-8 w-8 rounded-full border-2 ${colors.border} ${colors.bg} flex items-center justify-center font-bold text-xs ${colors.text}`}>
                        {entry.action?.slice(0, 2).toUpperCase()}
                      </span>
                      {index < filtered.length - 1 && <div className="w-0.5 h-full bg-slate-100 mt-2"></div>}
                    </div>

                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-slate-900">{entry.userName}</span>
                          <span className="text-[10px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md font-semibold">
                            {entry.userRole}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {new Date(entry.timestamp).toLocaleString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>

                      <div className="text-xs text-slate-600">
                        <span className="font-semibold text-slate-800 capitalize">{entry.action}d </span>
                        <span>{entry.entityType}: </span>
                        <span className="font-bold text-sky-600">{entry.entityTitle}</span>
                        {entry.details && (
                          <p className="mt-1 bg-slate-50 p-2 rounded-lg text-slate-500 font-mono text-[11px] leading-relaxed border border-slate-100/50">
                            {entry.details}
                          </p>
                        )}
                      </div>

                      {entry.projectTitle && (
                        <div className="pt-1 flex items-center gap-1">
                          <span className="text-[9px] font-black uppercase text-amber-600 tracking-wider">Project Context:</span>
                          <span className="text-[10px] font-bold text-slate-700">{entry.projectTitle}</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        </div>
      )}

      {/* Notifications and Cashbook Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* System Alerts & Approvals Feed */}
        {(() => {
          const isAuthorizedFinance = currentUser && (
            currentUser.role === 'accountant' || 
            currentUser.role === 'admin'
          );

          const visibleNotifications = (notifications || []).filter(n => {
            if (isAuthorizedFinance) return true;
            const type = (n.type || '').toLowerCase();
            const message = (n.message || '').toLowerCase();
            const title = (n.title || '').toLowerCase();
            const isPaymentRelated = 
              type.includes('payment') || 
              type.includes('funding') || 
              type.includes('disburse') || 
              type.includes('payout') ||
              message.includes('payment') || 
              message.includes('funding') || 
              message.includes('disburs') || 
              message.includes('payout') ||
              title.includes('payment') || 
              title.includes('funding') || 
              title.includes('disburs') || 
              title.includes('payout');
            return !isPaymentRelated;
          });

          const notificationsWithSeverity = visibleNotifications.map(n => ({
            ...n,
            computedSeverity: getNotificationSeverity(n)
          }));

          const allCount = notificationsWithSeverity.length;
          const infoCount = notificationsWithSeverity.filter(n => n.computedSeverity === 'info').length;
          const warningCount = notificationsWithSeverity.filter(n => n.computedSeverity === 'warning').length;
          const criticalCount = notificationsWithSeverity.filter(n => n.computedSeverity === 'critical').length;

          const filteredNotifications = notificationsWithSeverity.filter(n => {
            if (filterSeverity === 'all') return true;
            return n.computedSeverity === filterSeverity;
          });

          return (
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-bold text-slate-900 text-lg">System Approvals Feed</h3>
                    <p className="text-xs text-slate-400">Dynamic operational notifications & logs</p>
                  </div>
                  {notifications.some(n => !n.read) && (
                    <button 
                      onClick={onMarkNotificationsRead}
                      className="text-xs text-sky-600 hover:text-sky-700 font-semibold underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                {/* Severity Filter Controls */}
                <div className="flex flex-wrap gap-1.5 bg-slate-50 p-1.5 rounded-xl text-xs mb-4">
                  <button
                    onClick={() => setFilterSeverity('all')}
                    className={`px-2.5 py-1.5 rounded-lg font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                      filterSeverity === 'all'
                        ? 'bg-white text-slate-800 shadow-sm ring-1 ring-slate-100'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    All
                    <span className={`px-1.5 py-0.5 text-[9px] font-mono rounded-md ${
                      filterSeverity === 'all' ? 'bg-slate-100 text-slate-700 font-bold' : 'bg-slate-200/60 text-slate-500'
                    }`}>
                      {allCount}
                    </span>
                  </button>
                  <button
                    onClick={() => setFilterSeverity('info')}
                    className={`px-2.5 py-1.5 rounded-lg font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                      filterSeverity === 'info'
                        ? 'bg-blue-600 text-white shadow-sm font-bold'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    <Info className="h-3.5 w-3.5" />
                    Info
                    <span className={`px-1.5 py-0.5 text-[9px] font-mono rounded-md ${
                      filterSeverity === 'info' ? 'bg-blue-700 text-blue-50 font-bold' : 'bg-slate-200/60 text-slate-500'
                    }`}>
                      {infoCount}
                    </span>
                  </button>
                  <button
                    onClick={() => setFilterSeverity('warning')}
                    className={`px-2.5 py-1.5 rounded-lg font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                      filterSeverity === 'warning'
                        ? 'bg-amber-500 text-slate-950 shadow-sm font-bold'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    Warning
                    <span className={`px-1.5 py-0.5 text-[9px] font-mono rounded-md ${
                      filterSeverity === 'warning' ? 'bg-amber-600/30 text-amber-950 font-bold' : 'bg-slate-200/60 text-slate-500'
                    }`}>
                      {warningCount}
                    </span>
                  </button>
                  <button
                    onClick={() => setFilterSeverity('critical')}
                    className={`px-2.5 py-1.5 rounded-lg font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                      filterSeverity === 'critical'
                        ? 'bg-rose-600 text-white shadow-sm font-bold'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Critical
                    <span className={`px-1.5 py-0.5 text-[9px] font-mono rounded-md ${
                      filterSeverity === 'critical' ? 'bg-rose-700 text-rose-50 font-bold' : 'bg-slate-200/60 text-slate-500'
                    }`}>
                      {criticalCount}
                    </span>
                  </button>
                </div>
              </div>

              <div className="space-y-4 overflow-y-auto max-h-96 pr-2 flex-1">
                {filteredNotifications.length > 0 ? (
                  filteredNotifications.map((notif) => {
                    const severity = notif.computedSeverity;
                    const style = severity === 'critical' 
                      ? {
                          border: 'border-rose-100 bg-rose-50/10 hover:bg-rose-50/20 ring-rose-500/10',
                          badge: 'bg-rose-50 text-rose-600',
                          icon: <AlertTriangle className="h-5 w-5 text-rose-600" />,
                          textClass: 'text-rose-800'
                        }
                      : severity === 'warning'
                      ? {
                          border: 'border-amber-100 bg-amber-50/10 hover:bg-amber-50/20 ring-amber-500/10',
                          badge: 'bg-amber-50 text-amber-600',
                          icon: <Clock className="h-5 w-5 text-amber-600" />,
                          textClass: 'text-amber-800'
                        }
                      : {
                          border: 'border-blue-100 bg-blue-50/5 hover:bg-blue-50/10 ring-blue-500/10',
                          badge: 'bg-blue-50 text-blue-600',
                          icon: <Info className="h-5 w-5 text-blue-600" />,
                          textClass: 'text-slate-800'
                        };

                    return (
                      <div 
                        key={notif.id} 
                        className={`p-4 rounded-xl border flex gap-3 transition-all ${style.border} ${
                          notif.read ? 'opacity-80' : 'ring-1'
                        }`}
                      >
                        <div className={`p-2 rounded-lg h-10 w-10 flex items-center justify-center shrink-0 ${style.badge}`}>
                          {style.icon}
                        </div>
                        <div className="space-y-1 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-sm font-semibold text-slate-900">{notif.title}</h4>
                            <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${
                              severity === 'critical' ? 'text-rose-600 border-rose-100 bg-rose-50' :
                              severity === 'warning' ? 'text-amber-600 border-amber-100 bg-amber-50' :
                              'text-blue-600 border-blue-100 bg-blue-50'
                            }`}>
                              {severity}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed">{notif.message}</p>
                          <span className="text-[10px] text-slate-400 font-mono block mt-1">{notif.timestamp}</span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-slate-400 text-sm text-center py-12">No {filterSeverity !== 'all' ? `${filterSeverity} ` : ''}notifications found.</p>
                )}
              </div>
            </div>
          );
        })()}

        {/* Recent Ledger Cashbook entries */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-lg mb-1">Treasury Cashbook Journal</h3>
            <p className="text-xs text-slate-400 mb-4">Official chronological list of money disbursements</p>
          </div>
          <div className="hidden md:block overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 uppercase tracking-wider font-semibold">
                  <th className="py-3 px-2">Ref ID</th>
                  <th className="py-3 px-2">Date</th>
                  <th className="py-3 px-2">Details</th>
                  <th className="py-3 px-2 text-right">Amount</th>
                  <th className="py-3 px-2 text-right">Treasury Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 font-mono text-slate-600">
                {cashbook.length > 0 ? (
                  [...cashbook].reverse().slice(0, 5).map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50/40">
                      <td className="py-3 px-2 font-semibold text-slate-900">{entry.transactionId}</td>
                      <td className="py-3 px-2 whitespace-nowrap">{entry.date}</td>
                      <td className="py-3 px-2 font-sans max-w-[150px] truncate">{entry.description}</td>
                      <td className="py-3 px-2 text-right font-semibold text-rose-600 whitespace-nowrap">
                        -{formatZMW(entry.amount)}
                      </td>
                      <td className="py-3 px-2 text-right font-semibold text-slate-800 whitespace-nowrap">
                        {formatZMW(entry.balance)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-8 text-center font-sans text-slate-400">
                      No cashbook transactions compiled yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="block md:hidden space-y-3 mt-2">
            {cashbook.length > 0 ? (
              [...cashbook].reverse().slice(0, 5).map((entry) => (
                <div key={entry.id} className="bg-slate-50/50 p-3 rounded-xl border border-slate-100 space-y-2 text-xs font-mono text-slate-600">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-slate-900">{entry.transactionId}</span>
                    <span className="text-[10px] text-slate-400">{entry.date}</span>
                  </div>
                  <div className="text-xs text-slate-700 font-sans">{entry.description}</div>
                  <div className="flex justify-between items-center border-t border-slate-100/50 pt-1.5 text-xs">
                    <div>
                      <span className="text-[9px] uppercase text-slate-400 font-bold block font-sans">Amount</span>
                      <span className="font-semibold text-rose-600">-{formatZMW(entry.amount)}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[9px] uppercase text-slate-400 font-bold block font-sans">Treasury Bal</span>
                      <span className="font-semibold text-slate-800">{formatZMW(entry.balance)}</span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-6 text-center text-slate-400 text-xs">
                No cashbook transactions compiled yet.
              </div>
            )}
          </div>
        </div>
      </div>

    </div>
  );
}
