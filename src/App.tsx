import React, { useState, useEffect } from 'react';
import { 
  Bell, 
  User, 
  Clock, 
  Layers, 
  Building2,
  RefreshCw,
  AlertTriangle,
  FileCheck2,
  WifiOff,
  Wifi,
  Menu,
  Sun,
  Moon,
  Download,
  Printer,
  Database,
  Search,
  Command,
  FileText,
  Coins,
  Settings,
  X
} from 'lucide-react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Login from './components/Login';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import TenderModule from './components/TenderModule';
import ProjectModule from './components/ProjectModule';
import BOQModule from './components/BOQModule';
import PaymentModule from './components/PaymentModule';
import OperationsModule from './components/OperationsModule';
import AIAssistant from './components/AIAssistant';
import PrivateMessages from './components/PrivateMessages';
import ConversionTool from './components/ConversionTool';
import AnalyticsInsights from './components/AnalyticsInsights';
import Profile from './components/Profile';
import GeographicalWorkdesk from './components/GeographicalWorkdesk';
import LiveMonitoring from './components/LiveMonitoring';
import PrintFooter from './components/PrintFooter';
import AuditTrailDashboard from './components/AuditTrailDashboard';
import VideoConferencing from './components/VideoConferencing';
import ReportGenerator from './components/ReportGenerator';
import CommandPalette from './components/CommandPalette';
import { PWAInstallButton } from './components/PWAInstallButton';

// MUI Views
import MuiNotifications from './views/notifications/Notifications';
import MuiDrawings from './views/drawings/DrawingList';
import MuiLogbooks from './views/logbooks/LogbookList';
import MuiAdvertisedProjects from './views/advertised-projects/AdvertisedProjects';
import MuiBiddedProjects from './views/bids/BiddedProjects';
import { 
  SystemState, 
  User as UserType, 
  Tender, 
  Project, 
  BOQ, 
  Payment,
  SystemNotification
} from './types';

const CompanyHeader = ({ company }: { company: any }) => {
  if (!company) return null;
  return (
    <div id="global-company-header" className="w-full text-red-600 border-b-2 border-red-600 pb-4 mb-6 print-header flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="flex items-center gap-3 sm:gap-4 min-w-0">
        {company.logo && (
          <img 
            src={company.logo} 
            alt="Company Logo" 
            className="h-12 w-12 sm:h-16 sm:w-16 object-contain rounded-lg border border-red-200 p-1 bg-white shrink-0"
            onError={(e: any) => { e.target.style.display = 'none'; }}
          />
        )}
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-wider uppercase leading-tight text-red-600 truncate">
            {company.name}
          </h1>
          <p className="text-[10px] sm:text-xs font-bold tracking-widest uppercase mt-0.5 sm:mt-1 text-red-500 truncate">
            Building and Civil Contractors
          </p>
        </div>
      </div>
      <div className="text-left sm:text-right text-xs space-y-0.5 w-full sm:w-auto max-w-full sm:max-w-sm flex flex-col items-start sm:items-end shrink-0">
        <p className="font-semibold text-red-600">{company.address}</p>
        <p className="text-red-500"><strong>Tel:</strong> {company.phone}</p>
        <p className="text-red-500"><strong>Email:</strong> {company.email}</p>
        {company.website && <p className="text-red-500"><strong>Web:</strong> {company.website}</p>}
        <button
          onClick={() => window.print()}
          className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 font-bold text-xs rounded-lg cursor-pointer transition-all no-print shadow-xs"
          title="Print this page"
        >
          <Printer className="h-3.5 w-3.5 text-red-500" />
          Print Page
        </button>
      </div>
    </div>
  );
};

export default function App() {
  const [state, setState] = useState<SystemState | null>(null);
  const [currentUser, setCurrentUser] = useState<UserType | null>(null);
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [showSyncSuccess, setShowSyncSuccess] = useState<boolean>(false);
  const [showBackupPrompt, setShowBackupPrompt] = useState<boolean>(false);
  const [preselectedDrawing, setPreselectedDrawing] = useState<any | null>(null);
  const [preselectedVehicleId, setPreselectedVehicleId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [showNotificationsDropdown, setShowNotificationsDropdown] = useState<boolean>(false);
  const [showCommandPalette, setShowCommandPalette] = useState<boolean>(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState<boolean>(false);

  // Theme support state and persistence
  const [theme, setTheme] = useState<string>(() => {
    const cachedUser = localStorage.getItem('purveyols_user');
    if (cachedUser) {
      try {
        const parsed = JSON.parse(cachedUser);
        if (parsed.theme) return parsed.theme;
      } catch (e) {}
    }
    return localStorage.getItem('purveyols_theme') || 'light';
  });
  const [fontSize, setFontSize] = useState<string>(() => {
    const cachedUser = localStorage.getItem('purveyols_user');
    if (cachedUser) {
      try {
        const parsed = JSON.parse(cachedUser);
        if (parsed.fontSize) return parsed.fontSize;
      } catch (e) {}
    }
    return localStorage.getItem('purveyols_fontsize') || 'medium';
  });

  // Session activity timer state
  const [lastActivity, setLastActivity] = useState<number>(Date.now());
  const [showSessionWarning, setShowSessionWarning] = useState<boolean>(false);
  const [countdown, setCountdown] = useState<number>(60);

  const location = useLocation();
  const navigate = useNavigate();

  // Apply theme to document elements
  useEffect(() => {
    const themeClasses = ['dark', 'slate', 'cosmic', 'high-contrast'];
    themeClasses.forEach(cls => {
      document.documentElement.classList.remove(cls);
      document.body.classList.remove(cls);
    });

    if (theme === 'dark' || theme === 'slate' || theme === 'cosmic' || theme === 'high-contrast') {
      document.documentElement.classList.add(theme);
      document.body.classList.add(theme);
    }
    localStorage.setItem('purveyols_theme', theme);

    // Sync PWA theme-color meta tag with active theme color
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
      let color = '#0ea5e9'; // light sky default
      if (theme === 'dark') color = '#0f172a';
      else if (theme === 'slate') color = '#1e293b';
      else if (theme === 'cosmic') color = '#0f172a';
      else if (theme === 'high-contrast') color = '#000000';
      metaThemeColor.setAttribute('content', color);
    }
  }, [theme]);

  // Apply font size globally
  useEffect(() => {
    let pxSize = '15px';
    if (fontSize === 'small') {
      pxSize = '13.5px';
    } else if (fontSize === 'large') {
      pxSize = '17px';
    } else if (fontSize === 'extra-large' || fontSize === 'xl') {
      pxSize = '18.5px';
    }
    document.documentElement.style.setProperty('font-size', pxSize, 'important');
    localStorage.setItem('purveyols_fontsize', fontSize);
  }, [fontSize]);

  // Global Keyboard Shortcuts (Ctrl+K for Command Palette, Ctrl+Shift+Hotkey for direct switching, ? for shortcuts modal)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Toggle Command Palette
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowCommandPalette(prev => !prev);
      }
      
      // Toggle Shortcuts Guide Modal with '?' (safe check for active inputs)
      if (e.key === '?' && !(document.activeElement instanceof HTMLInputElement) && !(document.activeElement instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        setShowShortcutsModal(prev => !prev);
      }
      
      // Close active modals on Escape key
      if (e.key === 'Escape') {
        setShowCommandPalette(false);
        setShowShortcutsModal(false);
      }
      
      // Direct Navigation Shortcuts
      if ((e.ctrlKey || e.metaKey) && e.shiftKey) {
        const key = e.key.toLowerCase();
        if (key === 'd') {
          e.preventDefault();
          setCurrentTab('dashboard');
        } else if (key === 't') {
          e.preventDefault();
          setCurrentTab('tenders');
        } else if (key === 'p') {
          if (currentUser && currentUser.role === 'accountant') {
            e.preventDefault();
            setCurrentTab('payments');
          }
        } else if (key === 'b') {
          e.preventDefault();
          setCurrentTab('boqs');
        } else if (key === 'a') {
          e.preventDefault();
          setCurrentTab('audit_trail');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentUser]);

  // Sync theme and font size with currentUser preferences
  useEffect(() => {
    if (currentUser) {
      if (currentUser.theme && currentUser.theme !== theme) {
        setTheme(currentUser.theme);
      }
      if (currentUser.fontSize && currentUser.fontSize !== fontSize) {
        setFontSize(currentUser.fontSize);
      }
    }
  }, [currentUser]);

  // Automated Budget Alert system (TASK 2)
  useEffect(() => {
    if (!state || !state.projects) return;

    let stateModified = false;
    const updatedNotifications = [...(state.notifications || [])];

    state.projects.forEach(project => {
      // Get all paid payments for this project
      const projectPayments = (state.payments || []).filter(p => 
        p.status === 'paid' && 
        (p.referenceId === project.id || 
         p.title.toLowerCase().includes(project.title.toLowerCase()))
      );
      const totalSpent = projectPayments.reduce((sum, p) => sum + p.amount, 0);
      const limit = project.contractValue * 0.9;

      if (totalSpent > limit) {
        const notifTitle = `⚠️ Project Budget Warning: ${project.title}`;
        const alreadyNotified = updatedNotifications.some(n => n.title === notifTitle);

        if (!alreadyNotified) {
          const percentSpent = (totalSpent / project.contractValue) * 100;
          const newNotif = {
            id: `not-budget-${project.id}-${Date.now()}`,
            title: notifTitle,
            message: `Actual expenditure has reached ZMW ${totalSpent.toLocaleString('en-US', { minimumFractionDigits: 2 })} (${percentSpent.toFixed(1)}% of total contract value ZMW ${project.contractValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}). Threshold of 90% exceeded.`,
            type: 'warning' as const,
            timestamp: new Date().toLocaleString(),
            read: false
          };
          updatedNotifications.unshift(newNotif);
          stateModified = true;
        }
      }
    });

    if (stateModified) {
      const updatedState = { ...state, notifications: updatedNotifications };
      setState(updatedState);
      localStorage.setItem('purveyols_cached_state', JSON.stringify(updatedState));
    }
  }, [state?.projects, state?.payments]);

  // Track user activity to update session timer
  useEffect(() => {
    if (!currentUser) return;

    const handleUserActivity = () => {
      setLastActivity(Date.now());
    };

    const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
    events.forEach(event => {
      window.addEventListener(event, handleUserActivity);
    });

    return () => {
      events.forEach(event => {
        window.removeEventListener(event, handleUserActivity);
      });
    };
  }, [currentUser]);

  // Handle session timer ticking and expiration
  useEffect(() => {
    if (!currentUser) {
      setShowSessionWarning(false);
      return;
    }

    const interval = setInterval(() => {
      const elapsedSeconds = (Date.now() - lastActivity) / 1000;
      const limit = 30 * 60; // 30 minutes in seconds
      const warningLimit = limit - 60; // 29 minutes

      if (elapsedSeconds >= limit) {
        setShowSessionWarning(false);
        handleLogout();
        alert('Your session has expired due to inactivity for security.');
      } else if (elapsedSeconds >= warningLimit) {
        setShowSessionWarning(true);
        setCountdown(Math.ceil(limit - elapsedSeconds));
      } else {
        setShowSessionWarning(false);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [lastActivity, currentUser]);

  const routeToTabMap: Record<string, string> = {
    '/': 'dashboard',
    '/dashboard': 'dashboard',
    '/ai-assistant': 'ai_assistant',
    '/ai_assistant': 'ai_assistant',
    '/analytics': 'analytics',
    '/analytics_insights': 'analytics',
    '/projects': 'projects',
    '/tenders': 'tenders',
    '/boqs': 'boqs',
    '/workers': 'workers',
    '/visitors': 'visitors',
    '/subcontracts': 'subcontracts',
    '/spare-parts': 'spare_parts',
    '/spare_parts': 'spare_parts',
    '/procurement': 'procurement',
    '/advertised-projects': 'advertised_projects',
    '/advertised_projects': 'advertised_projects',
    '/delivery': 'delivery',
    '/site-plans': 'site_plans',
    '/site_plans': 'site_plans',
    '/drawings': 'drawings',
    '/conversion-tool': 'conversion_tool',
    '/conversion_tool': 'conversion_tool',
    '/surveys': 'surveys',
    '/safety-reports': 'safety_reports',
    '/safety_reports': 'safety_reports',
    '/messaging': 'messaging',
    '/funding': 'funding',
    '/payments': 'payments',
    '/private-messages': 'private_messages',
    '/private_messages': 'private_messages',
    '/profile': 'profile',
    '/settings': 'settings',
    '/mui-notifications': 'mui_notifications',
    '/mui_notifications': 'mui_notifications',
    '/mui-drawings': 'mui_drawings',
    '/mui_drawings': 'mui_drawings',
    '/mui-logbooks': 'mui_logbooks',
    '/mui_logbooks': 'mui_logbooks',
    '/mui-advertised-projects': 'mui_advertised_projects',
    '/mui_advertised_projects': 'mui_advertised_projects',
    '/mui-bidded-projects': 'mui_bidded_projects',
    '/mui_bidded_projects': 'mui_bidded_projects',
  };

  useEffect(() => {
    const path = location.pathname;
    const tab = routeToTabMap[path];
    if (tab && tab !== currentTab) {
      setCurrentTab(tab);
    }
  }, [location.pathname]);

  useEffect(() => {
    const matchedPath = Object.keys(routeToTabMap).find(key => routeToTabMap[key] === currentTab);
    if (matchedPath && location.pathname !== matchedPath) {
      navigate(matchedPath);
    }
  }, [currentTab]);

  const fetchState = async (retries = 2) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const savedUserJson = localStorage.getItem('purveyols_user');
      let roleQuery = '';
      if (savedUserJson) {
        try {
          const u = JSON.parse(savedUserJson);
          if (u && u.role) {
            roleQuery = `?role=${encodeURIComponent(u.role)}`;
          }
        } catch (e) {}
      }
      const res = await fetch(`/api/state${roleQuery}`);
      if (!res.ok) throw new Error('Failed to synchronize with central ERP engine.');
      const data: SystemState = await res.json();
      setState(data);
      
      if (isOffline) {
        setShowSyncSuccess(true);
        setTimeout(() => setShowSyncSuccess(false), 5000);
      }
      setIsOffline(false);
      localStorage.setItem('purveyols_cached_state', JSON.stringify(data));
      
      if (savedUserJson) {
        try {
          const savedUser = JSON.parse(savedUserJson);
          const matched = data.users.find((u: UserType) => u.id === savedUser.id);
          if (matched) {
            setCurrentUser(matched);
          }
        } catch (e) {
          console.error('Error recovering session:', e);
        }
      }
    } catch (err: any) {
      if (retries > 0) {
        // Immediate quick retry in case dev server was warming up or reconnecting
        await new Promise(resolve => setTimeout(resolve, 800));
        return fetchState(retries - 1);
      }
      console.warn('Central ERP Engine connection lost. Checking local standalone cache...', err);
      const cached = localStorage.getItem('purveyols_cached_state');
      if (cached) {
        try {
          const data = JSON.parse(cached);
          setState(data);
          setIsOffline(true);
          
          const savedUserJson = localStorage.getItem('purveyols_user');
          if (savedUserJson) {
            const savedUser = JSON.parse(savedUserJson);
            const matched = data.users.find((u: UserType) => u.id === savedUser.id);
            if (matched) {
              setCurrentUser(matched);
            }
          } else if (data.users && data.users.length > 0) {
            setCurrentUser(data.users[0]);
          }
        } catch (e) {
          setErrorMsg('ERP connection refused and local standalone cache is corrupt. Please reconnect.');
        }
      } else {
        console.warn('ERP connection refused and no cache found. Initializing seed state offline...');
        const defaultState: SystemState = {
          company: {
            name: 'PURVEYOLS',
            address: 'Plot No. 8, Buchi Road - Northmead, P.O. Box NH 87 Lusaka, Zambia',
            phone: '+260 211 235354 | Mobile: +260 977 393879 / +260 965 393879',
            email: 'purveyols@gmail.com',
            website: 'www.purveyols.com',
            logo: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23b91c1c"/><text x="50" y="55" font-family="sans-serif" font-size="20" font-weight="bold" fill="white" text-anchor="middle">PVL</text></svg>',
            taxId: ''
          },
          users: [
            { id: 'usr-1', name: 'Director', role: 'director', email: 'director@purveyols.com' },
            { id: 'usr-2', name: 'Engineer 1', role: 'civil-engineer', email: 'engineer1@purveyols.com' },
            { id: 'usr-3', name: 'Engineer 4', role: 'civil-engineer', email: 'engineer4@purveyols.com' },
            { id: 'usr-4', name: 'Foreman 1', role: 'foreman', email: 'foreman1@purveyols.com' },
            { id: 'usr-5', name: 'Accountant', role: 'accountant', email: 'accountant@purveyols.com' },
            { id: 'usr-6', name: 'Admin User', role: 'admin', email: 'admin@purveyols.com' },
            { id: 'usr-7', name: 'Receptionist User', role: 'receptionist', email: 'receptionist@purveyols.com' },
            { id: 'usr-8', name: 'Safety Officer', role: 'safety', email: 'safety@purveyols.com' },
            { id: 'usr-9', name: 'Site Driver', role: 'driver', email: 'driver@purveyols.com' },
            { id: 'usr-10', name: 'Enterprise Admin', role: 'Administrator', email: 'admin.enterprise@purveyols.com' },
            { id: 'usr-11', name: 'General Manager', role: 'Manager', email: 'manager.general@purveyols.com' },
            { id: 'usr-12', name: 'Procurement Officer', role: 'Procurement Officer', email: 'procurement.officer@purveyols.com' },
            { id: 'usr-13', name: 'Finance Officer', role: 'Finance Officer', email: 'finance.officer@purveyols.com' },
            { id: 'usr-14', name: 'Auditor View-Only', role: 'View-Only User', email: 'view.only@purveyols.com' }
          ],
          tenders: [],
          projects: [],
          boqs: [],
          payments: [],
          cashbook: [],
          ledger: [
            {
              name: 'Bank Cash Account',
              code: '1000',
              type: 'asset',
              balance: 0,
              transactions: []
            },
            {
              name: 'Project Expense Ledger',
              code: '5000',
              type: 'expense',
              balance: 0,
              transactions: []
            }
          ],
          notifications: [
            {
              id: 'not-1',
              title: 'Offline Sync System Active',
              message: 'Seeded offline ERP database loaded. Standalone offline mode ready.',
              type: 'info',
              timestamp: new Date().toLocaleString(),
              read: false
            }
          ],
          cashBalance: 0,
          workers: [],
          attendance: [],
          visitors: [],
          subcontracts: [],
          spareParts: [],
          siteDiary: [],
          safetyReports: [],
          materialRequests: [],
          drawings: [],
          advertisedProjects: [],
          bids: [],
          logbooks: [],
          messages: [],
          privateMessages: [],
          meetings: []
        };
        setState(defaultState);
        setIsOffline(true);
        localStorage.setItem('purveyols_cached_state', JSON.stringify(defaultState));
        
        const savedUserJson = localStorage.getItem('purveyols_user');
        if (savedUserJson) {
          try {
            const savedUser = JSON.parse(savedUserJson);
            setCurrentUser(savedUser);
          } catch (e) {
            setCurrentUser(defaultState.users[0]);
          }
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchIPAddress = async () => {
    try {
      const res = await fetch('/api/get-ip');
      if (res.ok) {
        const data = await res.json();
        if (data && data.ip) {
          localStorage.setItem('pvl_client_ip', data.ip);
        }
      }
    } catch (e) {
      console.warn('Unable to retrieve client IP:', e);
    }
  };

  useEffect(() => {
    if (!state) return;
    const lastBackupStr = localStorage.getItem('pvl_last_backup_date');
    if (!lastBackupStr) {
      localStorage.setItem('pvl_last_backup_date', new Date().toISOString());
      return;
    }
    
    const lastBackup = new Date(lastBackupStr);
    const diffTime = Math.abs(Date.now() - lastBackup.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays >= 7) {
      setShowBackupPrompt(true);
    }
  }, [state]);

  const handleTriggerBackupExport = () => {
    try {
      const backupData = {
        timestamp: new Date().toISOString(),
        backupType: 'client_offline_cache',
        state: state,
        localStorageKeys: {
          purveyols_user: localStorage.getItem('purveyols_user'),
          purveyols_theme: localStorage.getItem('purveyols_theme'),
          purveyols_fontsize: localStorage.getItem('purveyols_fontsize'),
          pvl_failed_attempts: localStorage.getItem('pvl_failed_attempts'),
          pvl_device_fingerprint: localStorage.getItem('pvl_device_fingerprint'),
          pvl_client_ip: localStorage.getItem('pvl_client_ip')
        }
      };
      
      const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
        JSON.stringify(backupData, null, 2)
      )}`;
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', jsonString);
      downloadAnchor.setAttribute('download', `PVL-Enterprise-Backup-${new Date().toISOString().split('T')[0]}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      localStorage.setItem('pvl_last_backup_date', new Date().toISOString());
      setShowBackupPrompt(false);

      if (currentUser) {
        fetch('/api/audit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            targetType: 'security',
            targetId: 'sec_backup_export',
            action: 'backup_export',
            details: `Success: Automated weekly client-side offline cache backup exported successfully.`,
            user: currentUser
          })
        }).catch(() => {});
      }
    } catch (e: any) {
      console.error('Backup export failed:', e);
      alert('Error exporting backup file: ' + e.message);
    }
  };

  const handleDismissBackup = () => {
    // Postpone for 24 hours (set last backup date to 6 days ago instead of >=7 days ago)
    const sixDaysAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
    localStorage.setItem('pvl_last_backup_date', sixDaysAgo.toISOString());
    setShowBackupPrompt(false);
  };

  useEffect(() => {
    fetchState();
    fetchIPAddress();
  }, []);

  // Background auto-reconnect when offline
  useEffect(() => {
    if (!isOffline) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch('/api/state?ping=true');
        if (res.ok) {
          console.log('[Auto-Reconnect] Central ERP Server is back online! Synchronizing...');
          fetchState();
        }
      } catch (err) {
        // Still offline
      }
    }, 10000); // Check every 10 seconds
    return () => clearInterval(interval);
  }, [isOffline]);

  useEffect(() => {
    if (isOffline && state) {
      const originalFetch = window.fetch;
      
      window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
        const urlStr = input.toString();
        if (urlStr.startsWith('/api/') || urlStr.includes('/api/')) {
          console.warn('[OFFLINE SYSTEM INTERCEPTOR]', urlStr, init);
          let responseData: any = { status: 'ok' };
          const method = init?.method?.toUpperCase() || 'GET';
          const body = init?.body ? JSON.parse(init.body as string) : null;
          const updatedState = JSON.parse(JSON.stringify(state));
          
          if (urlStr.includes('/api/state')) {
            const savedUserJson = localStorage.getItem('purveyols_user');
            let userRole = '';
            if (savedUserJson) {
              try {
                const u = JSON.parse(savedUserJson);
                userRole = u.role || '';
              } catch(e) {}
            }
            const isAuthorized = userRole === 'accountant' || userRole === 'admin';
            const stateCopy = JSON.parse(JSON.stringify(state));
            if (stateCopy.notifications) {
              stateCopy.notifications = stateCopy.notifications.filter((n: any) => {
                if (isAuthorized) return true;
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
            }
            responseData = stateCopy;
          } 
          else if (urlStr.includes('/api/tenders') && method === 'POST') {
            const newTender = { id: `ten-${Date.now()}`, ...body };
            if (!updatedState.tenders) updatedState.tenders = [];
            updatedState.tenders = [newTender, ...updatedState.tenders];
            const newNotif = {
              id: `not-${Date.now()}`,
              message: `Tender created locally (Offline): ${newTender.title}`,
              timestamp: new Date().toLocaleString(),
              read: false
            };
            if (!updatedState.notifications) updatedState.notifications = [];
            updatedState.notifications = [newNotif, ...updatedState.notifications];
            responseData = newTender;
          }
          else if (urlStr.includes('/api/tenders/') && method === 'PUT') {
            const id = urlStr.split('/api/tenders/')[1].split('/')[0];
            if (updatedState.tenders) {
              updatedState.tenders = updatedState.tenders.map((t: any) => t.id === id ? { ...t, ...body } : t);
            }
            responseData = { status: 'ok' };
          }
          else if (urlStr.includes('/api/projects') && method === 'POST') {
            const newProject = { id: `prj-${Date.now()}`, ...body };
            if (!updatedState.projects) updatedState.projects = [];
            updatedState.projects = [newProject, ...updatedState.projects];
            const newNotif = {
              id: `not-${Date.now()}`,
              message: `Project registered locally (Offline): ${newProject.title}`,
              timestamp: new Date().toLocaleString(),
              read: false
            };
            if (!updatedState.notifications) updatedState.notifications = [];
            updatedState.notifications = [newNotif, ...updatedState.notifications];
            responseData = newProject;
          }
          else if (urlStr.includes('/api/projects/') && method === 'PUT') {
            const id = urlStr.split('/api/projects/')[1].split('/')[0];
            if (updatedState.projects) {
              updatedState.projects = updatedState.projects.map((p: any) => p.id === id ? { ...p, ...body } : p);
            }
            responseData = { status: 'ok' };
          }
          else if (urlStr.includes('/api/boqs') && method === 'POST') {
            const newBOQ = { id: `boq-${Date.now()}`, ...body };
            if (!updatedState.boqs) updatedState.boqs = [];
            updatedState.boqs = [newBOQ, ...updatedState.boqs];
            responseData = newBOQ;
          }
          else if (urlStr.includes('/api/boqs/') && method === 'PUT') {
            const id = urlStr.split('/api/boqs/')[1].split('/')[0];
            if (updatedState.boqs) {
              updatedState.boqs = updatedState.boqs.map((b: any) => b.id === id ? { ...b, ...body } : b);
            }
            responseData = { status: 'ok' };
          }
          else if (urlStr.includes('/api/payments') && method === 'POST') {
            if (urlStr.includes('/approve')) {
              const id = urlStr.split('/api/payments/')[1].split('/')[0];
              if (updatedState.payments) {
                updatedState.payments = updatedState.payments.map((p: any) => {
                  if (p.id === id) {
                    const nextStatus = p.status === 'draft' ? 'approved' : 'draft';
                    return {
                      ...p,
                      status: nextStatus,
                      auditTrail: [
                        ...p.auditTrail,
                        {
                          id: `aud-${Date.now()}`,
                          userId: currentUser?.id || 'offline',
                          userName: currentUser?.name || 'Offline User',
                          userRole: currentUser?.role || 'foreman',
                          action: 'approve',
                          timestamp: new Date().toLocaleString(),
                          details: 'Authorized offline payment claim voucher.'
                        }
                      ]
                    };
                  }
                  return p;
                });
              }
              responseData = { status: 'ok' };
            } else if (urlStr.includes('/pay')) {
              const id = urlStr.split('/api/payments/')[1].split('/')[0];
              let amountPaid = 0;
              if (updatedState.payments) {
                updatedState.payments = updatedState.payments.map((p: any) => {
                  if (p.id === id) {
                    amountPaid = p.amount;
                    return {
                      ...p,
                      status: 'paid',
                      auditTrail: [
                        ...p.auditTrail,
                        {
                          id: `aud-${Date.now()}`,
                          userId: currentUser?.id || 'offline',
                          userName: currentUser?.name || 'Offline User',
                          userRole: currentUser?.role || 'accountant',
                          action: 'pay',
                          timestamp: new Date().toLocaleString(),
                          details: 'Disbursed cash resources and synchronized treasury.'
                        }
                      ]
                    };
                  }
                  return p;
                });
              }
              updatedState.cashBalance = updatedState.cashBalance - amountPaid;
              responseData = { status: 'ok' };
            } else {
              const newPayment = {
                id: `pay-${Date.now()}`,
                projectId: body.projectId,
                claimant: body.claimant || currentUser?.name || 'Local claimant',
                amount: body.amount,
                description: body.description,
                type: body.type || 'payment',
                status: 'draft',
                dateSubmitted: new Date().toISOString().slice(0, 10),
                signatures: [],
                auditTrail: [{
                  id: `aud-${Date.now()}`,
                  userId: currentUser?.id || 'offline',
                  userName: currentUser?.name || 'Offline User',
                  userRole: currentUser?.role || 'foreman',
                  action: 'create',
                  timestamp: new Date().toLocaleString(),
                  details: 'Filed local payment claim'
                }]
              };
              if (!updatedState.payments) updatedState.payments = [];
              updatedState.payments = [newPayment, ...updatedState.payments];
              const newNotif = {
                id: `not-${Date.now()}`,
                message: `New offline voucher claims lodged: ZMW ${newPayment.amount}`,
                timestamp: new Date().toLocaleString(),
                read: false
              };
              if (!updatedState.notifications) updatedState.notifications = [];
              updatedState.notifications = [newNotif, ...updatedState.notifications];
              responseData = newPayment;
            }
          }
          else if (urlStr.includes('/api/notifications/read') && method === 'POST') {
            if (updatedState.notifications) {
              updatedState.notifications = updatedState.notifications.map((n: any) => ({ ...n, read: true }));
            }
            responseData = { notifications: updatedState.notifications };
          }
          else if (urlStr.includes('/api/notifications') && method === 'POST') {
            const newNotif = {
              id: `not-${Date.now()}`,
              title: body.title || 'System Notification',
              message: body.message || '',
              type: body.type || 'info',
              timestamp: new Date().toLocaleString(),
              read: false
            };
            if (!updatedState.notifications) updatedState.notifications = [];
            updatedState.notifications = [newNotif, ...updatedState.notifications];
            responseData = newNotif;
          }
          else if (urlStr.includes('/api/users/') && method === 'PUT') {
            const userId = urlStr.split('/api/users/')[1];
            const updatedUser = { ...body, id: userId };
            updatedState.users = (updatedState.users || []).map((u: any) => u.id === userId ? updatedUser : u);
            responseData = updatedUser;
          }
          else if (urlStr.includes('/api/workers') && method === 'POST') {
            const newWorker = {
              id: `wrk-${Date.now()}`,
              name: body.name,
              trade: body.trade,
              phone: body.phone,
              status: body.status || 'active',
              dailyRate: body.dailyRate || 120
            };
            if (!updatedState.workers) updatedState.workers = [];
            updatedState.workers = [newWorker, ...updatedState.workers];
            responseData = newWorker;
          }
          else if (urlStr.includes('/api/attendance') && method === 'POST') {
            const newRecord = {
              id: `att-${Date.now()}`,
              workerId: body.workerId,
              status: body.status,
              date: body.date,
              projectId: body.projectId
            };
            if (!updatedState.attendanceRecords) updatedState.attendanceRecords = [];
            updatedState.attendanceRecords = [newRecord, ...updatedState.attendanceRecords];
            responseData = newRecord;
          }
          else if (urlStr.includes('/api/sitediary') && method === 'POST') {
            const newDiary = {
              id: `dia-${Date.now()}`,
              date: body.date,
              weather: body.weather,
              siteConditions: body.siteConditions,
              progressSummary: body.progressSummary,
              challenges: body.challenges,
              foremanId: body.foremanId,
              projectId: body.projectId,
              signatures: []
            };
            if (!updatedState.siteDiaries) updatedState.siteDiaries = [];
            updatedState.siteDiaries = [newDiary, ...updatedState.siteDiaries];
            responseData = newDiary;
          }
          else if (urlStr.includes('/api/visitors') && method === 'POST') {
            const newVisitor = {
              id: `vis-${Date.now()}`,
              name: body.name,
              company: body.company,
              purpose: body.purpose,
              date: body.date,
              contactPerson: body.contactPerson,
              timeIn: body.timeIn,
              timeOut: body.timeOut,
              projectId: body.projectId
            };
            if (!updatedState.visitorLogs) updatedState.visitorLogs = [];
            updatedState.visitorLogs = [newVisitor, ...updatedState.visitorLogs];
            responseData = newVisitor;
          }
          else if (urlStr.includes('/api/safety') && method === 'POST') {
            const newSafety = {
              id: `saf-${Date.now()}`,
              date: body.date,
              inspectorName: body.inspectorName,
              hazardsIdentified: body.hazardsIdentified,
              incidentsReported: body.incidentsReported,
              resolutionPlan: body.resolutionPlan,
              severity: body.severity,
              status: body.status,
              projectId: body.projectId,
              signatures: []
            };
            if (!updatedState.safetyReports) updatedState.safetyReports = [];
            updatedState.safetyReports = [newSafety, ...updatedState.safetyReports];
            responseData = newSafety;
          }
          else if (urlStr.includes('/api/subcontracts') && method === 'POST') {
            const newSub = {
              id: `sub-${Date.now()}`,
              subcontractorName: body.subcontractorName,
              contactPerson: body.contactPerson,
              trade: body.trade,
              contractValue: body.contractValue,
              paidAmount: body.paidAmount || 0,
              status: body.status,
              projectId: body.projectId
            };
            if (!updatedState.subcontracts) updatedState.subcontracts = [];
            updatedState.subcontracts = [newSub, ...updatedState.subcontracts];
            responseData = newSub;
          }
          else if (urlStr.includes('/api/spare-parts') && method === 'POST') {
            const newPart = {
              id: `prt-${Date.now()}`,
              name: body.name,
              associatedMachine: body.associatedMachine,
              partNumber: body.partNumber,
              currentQuantity: body.currentQuantity,
              minRequiredQuantity: body.minRequiredQuantity,
              uom: body.uom
            };
            if (!updatedState.spareParts) updatedState.spareParts = [];
            updatedState.spareParts = [newPart, ...updatedState.spareParts];
            responseData = newPart;
          }
          else if (urlStr.includes('/api/material-requests') && method === 'POST') {
            const newReq = {
              id: `req-${Date.now()}`,
              materialName: body.materialName,
              quantity: body.quantity,
              unit: body.unit,
              estimatedCost: body.estimatedCost,
              status: 'pending',
              projectId: body.projectId,
              signatures: []
            };
            if (!updatedState.materialRequests) updatedState.materialRequests = [];
            updatedState.materialRequests = [newReq, ...updatedState.materialRequests];
            responseData = newReq;
          }
          else if (urlStr.includes('/api/drawings') && method === 'POST') {
            const newDrawing = {
              id: `drw-${Date.now()}`,
              title: body.title,
              drawingNumber: body.drawingNumber,
              revision: body.revision,
              category: body.category,
              canvasData: '{}',
              projectId: body.projectId
            };
            if (!updatedState.drawings) updatedState.drawings = [];
            updatedState.drawings = [newDrawing, ...updatedState.drawings];
            responseData = newDrawing;
          }
          else if (urlStr.includes('/api/bids') && method === 'POST') {
            const newBid = {
              id: `bid-${Date.now()}`,
              advertisedProjectId: body.advertisedProjectId,
              amount: body.amount,
              bidderName: body.bidderName || currentUser?.name || 'Local Bidder',
              status: 'pending',
              details: body.details
            };
            if (!updatedState.projectBids) updatedState.projectBids = [];
            updatedState.projectBids = [newBid, ...updatedState.projectBids];
            responseData = newBid;
          }
          else if (urlStr.includes('/api/audit') && method === 'POST') {
            const entry = {
              id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
              userId: body.user?.id || 'system',
              userName: body.user?.name || 'System',
              userRole: body.user?.role || 'admin',
              action: body.action,
              timestamp: new Date().toLocaleString(),
              details: body.details || ''
            };
            const targetType = body.targetType;
            const targetId = body.targetId;

            if (targetType === 'boq' && updatedState.boqs) {
              const item = updatedState.boqs.find((b: any) => b.id === targetId);
              if (item) {
                item.auditTrail = item.auditTrail || [];
                item.auditTrail.push(entry);
              }
            } else if (targetType === 'tender' && updatedState.tenders) {
              const item = updatedState.tenders.find((t: any) => t.id === targetId);
              if (item) {
                item.auditTrail = item.auditTrail || [];
                item.auditTrail.push(entry);
              }
            } else if (targetType === 'project' && updatedState.projects) {
              const item = updatedState.projects.find((p: any) => p.id === targetId);
              if (item) {
                item.auditTrail = item.auditTrail || [];
                item.auditTrail.push(entry);
              }
            } else if (targetType === 'document') {
              if (updatedState.tenders) {
                updatedState.tenders.forEach((t: any) => {
                  if (t.documents) {
                    const doc = t.documents.find((d: any) => d.id === targetId);
                    if (doc) {
                      doc.auditTrail = doc.auditTrail || [];
                      doc.auditTrail.push(entry);
                    }
                  }
                });
              }
              if (updatedState.projects) {
                updatedState.projects.forEach((p: any) => {
                  if (p.documents) {
                    const doc = p.documents.find((d: any) => d.id === targetId);
                    if (doc) {
                      doc.auditTrail = doc.auditTrail || [];
                      doc.auditTrail.push(entry);
                    }
                  }
                });
              }
              if (updatedState.boqs) {
                updatedState.boqs.forEach((b: any) => {
                  if (b.documents) {
                    const doc = b.documents.find((d: any) => d.id === targetId);
                    if (doc) {
                      doc.auditTrail = doc.auditTrail || [];
                      doc.auditTrail.push(entry);
                    }
                  }
                });
              }
              if (updatedState.deliveryNotes) {
                updatedState.deliveryNotes.forEach((dn: any) => {
                  if (dn.documents) {
                    const doc = dn.documents.find((d: any) => d.id === targetId);
                    if (doc) {
                      doc.auditTrail = doc.auditTrail || [];
                      doc.auditTrail.push(entry);
                    }
                  }
                });
              }
            }

            if (!updatedState.globalAuditLog) updatedState.globalAuditLog = [];
            updatedState.globalAuditLog.unshift({
              ...entry,
              targetType,
              targetId,
              details: body.details || `Performed ${body.action} on ${targetType}`
            });
            if (updatedState.globalAuditLog.length > 500) {
              updatedState.globalAuditLog = updatedState.globalAuditLog.slice(0, 500);
            }
            responseData = { success: true, entry };
          }
          else if (urlStr.includes('/signature') && method === 'PUT') {
            const sig = body.signature;
            if (urlStr.includes('/safety-reports/')) {
              const id = urlStr.split('/safety-reports/')[1].split('/')[0];
              updatedState.safetyReports = updatedState.safetyReports.map((r: any) => r.id === id ? { ...r, signatures: [...(r.signatures || []), sig] } : r);
            } else if (urlStr.includes('/material-requests/')) {
              const id = urlStr.split('/material-requests/')[1].split('/')[0];
              updatedState.materialRequests = updatedState.materialRequests.map((r: any) => r.id === id ? { ...r, signatures: [...(r.signatures || []), sig] } : r);
            } else if (urlStr.includes('/site-diaries/')) {
              const id = urlStr.split('/site-diaries/')[1].split('/')[0];
              updatedState.siteDiaries = updatedState.siteDiaries.map((r: any) => r.id === id ? { ...r, signatures: [...(r.signatures || []), sig] } : r);
            }
          }
          else if (urlStr.includes('/canvas') && method === 'PUT') {
            const id = urlStr.split('/drawings/')[1].split('/')[0];
            updatedState.drawings = updatedState.drawings.map((d: any) => d.id === id ? { ...d, canvasData: body.canvasData } : d);
          }
          else if (urlStr.includes('/api/private-messages')) {
            responseData = [];
          }
          else if (method === 'DELETE') {
            if (urlStr.includes('/api/delivery_notes/')) {
              const id = urlStr.split('/api/delivery_notes/')[1].split('/')[0];
              if (updatedState.deliveryNotes) {
                updatedState.deliveryNotes = updatedState.deliveryNotes.filter((d: any) => d.id !== id);
              }
            } else if (urlStr.includes('/api/workers/')) {
              const id = urlStr.split('/api/workers/')[1].split('/')[0];
              if (updatedState.workers) {
                updatedState.workers = updatedState.workers.filter((w: any) => w.id !== id);
              }
            } else if (urlStr.includes('/api/site-diaries/')) {
              const id = urlStr.split('/api/site-diaries/')[1].split('/')[0];
              if (updatedState.siteDiaries) {
                updatedState.siteDiaries = updatedState.siteDiaries.filter((s: any) => s.id !== id);
              }
            } else if (urlStr.includes('/api/sitediary/')) {
              const id = urlStr.split('/api/sitediary/')[1].split('/')[0];
              if (updatedState.siteDiary) {
                updatedState.siteDiary = updatedState.siteDiary.filter((s: any) => s.id !== id);
              }
            } else if (urlStr.includes('/api/safetyreports/')) {
              const id = urlStr.split('/api/safetyreports/')[1].split('/')[0];
              if (updatedState.safetyReports) {
                updatedState.safetyReports = updatedState.safetyReports.filter((s: any) => s.id !== id);
              }
            } else if (urlStr.includes('/api/visitors/')) {
              const id = urlStr.split('/api/visitors/')[1].split('/')[0];
              if (updatedState.visitors) {
                updatedState.visitors = updatedState.visitors.filter((v: any) => v.id !== id);
              }
            } else if (urlStr.includes('/api/subcontracts/')) {
              const id = urlStr.split('/api/subcontracts/')[1].split('/')[0];
              if (updatedState.subcontracts) {
                updatedState.subcontracts = updatedState.subcontracts.filter((s: any) => s.id !== id);
              }
            } else if (urlStr.includes('/api/spareparts/')) {
              const id = urlStr.split('/api/spareparts/')[1].split('/')[0];
              if (updatedState.spareParts) {
                updatedState.spareParts = updatedState.spareParts.filter((s: any) => s.id !== id);
              }
            } else if (urlStr.includes('/api/materialrequests/')) {
              const id = urlStr.split('/api/materialrequests/')[1].split('/')[0];
              if (updatedState.materialRequests) {
                updatedState.materialRequests = updatedState.materialRequests.filter((m: any) => m.id !== id);
              }
            } else if (urlStr.includes('/api/tenders/')) {
              const id = urlStr.split('/api/tenders/')[1].split('/')[0];
              if (updatedState.tenders) {
                updatedState.tenders = updatedState.tenders.filter((t: any) => t.id !== id);
              }
            } else if (urlStr.includes('/api/boqs/')) {
              const id = urlStr.split('/api/boqs/')[1].split('/')[0];
              if (updatedState.boqs) {
                updatedState.boqs = updatedState.boqs.filter((b: any) => b.id !== id);
              }
            } else if (urlStr.includes('/api/payments/')) {
              const id = urlStr.split('/api/payments/')[1].split('/')[0];
              if (updatedState.payments) {
                updatedState.payments = updatedState.payments.filter((p: any) => p.id !== id);
              }
            } else if (urlStr.includes('/api/drawings/')) {
              const id = urlStr.split('/api/drawings/')[1].split('/')[0];
              if (updatedState.drawings) {
                updatedState.drawings = updatedState.drawings.filter((d: any) => d.id !== id);
              }
            } else if (urlStr.includes('/api/bids/')) {
              const id = urlStr.split('/api/bids/')[1].split('/')[0];
              if (updatedState.projectBids) {
                updatedState.projectBids = updatedState.projectBids.filter((b: any) => b.id !== id);
              }
            }
            responseData = { success: true };
          }
          else if (urlStr.includes('/api/upload') && method === 'POST') {
            responseData = {
              id: `doc-${Date.now()}`,
              name: body.name,
              mimeType: body.mimeType,
              extension: body.extension,
              size: body.base64 ? Math.round(body.base64.length * 0.75) : 1024,
              uploadDate: new Date().toLocaleDateString()
            };
          }
          
          setState(updatedState);
          localStorage.setItem('purveyols_cached_state', JSON.stringify(updatedState));
          
          return new Response(JSON.stringify(responseData), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        return originalFetch(input, init);
      };
      return () => {
        window.fetch = originalFetch;
      };
    }
  }, [isOffline, state]);

  const handleExportOfflineBackup = () => {
    const cached = localStorage.getItem('purveyols_cached_state');
    if (!cached) {
      alert('No offline cached state found to backup.');
      return;
    }
    try {
      const parsed = JSON.parse(cached);
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(parsed, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `purveyols_offline_backup_${new Date().toISOString().split('T')[0]}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    } catch (e) {
      console.error('Error exporting backup:', e);
      alert('Failed to generate local backup file.');
    }
  };

  const handleLogin = (user: UserType) => {
    setCurrentUser(user);
    localStorage.setItem('purveyols_user', JSON.stringify(user));
    if (user.theme) {
      setTheme(user.theme);
      localStorage.setItem('purveyols_theme', user.theme);
    }
    if (user.fontSize) {
      setFontSize(user.fontSize);
      localStorage.setItem('purveyols_fontsize', user.fontSize);
    }
    if (state && !state.users.some(u => u.email.toLowerCase() === user.email.toLowerCase())) {
      const updatedState = {
        ...state,
        users: [...state.users, user]
      };
      setState(updatedState);
      localStorage.setItem('purveyols_cached_state', JSON.stringify(updatedState));
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('purveyols_user');
  };

  const handleUpdateUser = async (updatedUser: UserType) => {
    setCurrentUser(updatedUser);
    localStorage.setItem('purveyols_user', JSON.stringify(updatedUser));
    if (state) {
      const updatedState = {
        ...state,
        users: state.users.map(u => u.id === updatedUser.id ? updatedUser : u)
      };
      setState(updatedState);
      localStorage.setItem('purveyols_cached_state', JSON.stringify(updatedState));
    }
    try {
      const res = await fetch(`/api/users/${updatedUser.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedUser)
      });
      if (!res.ok) {
        console.error('Failed to sync updated user with backend database');
      } else {
        const persistedUser = await res.json();
        setCurrentUser(persistedUser);
        localStorage.setItem('purveyols_user', JSON.stringify(persistedUser));
      }
    } catch (err) {
      console.error('Error persisting updated user settings to database:', err);
    }
  };

  const handleResetDb = async () => {
    if (!window.confirm('Warning: This will clear all uploaded document binaries and revert all transaction ledgers back to fresh initial seed parameters. Proceed?')) {
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/reset', { method: 'POST' });
      if (!res.ok) throw new Error('Reset failed.');
      const data = await res.json();
      setState(data.state);
      if (currentUser) {
        const stillExists = data.state.users.find((u: UserType) => u.id === currentUser.id);
        if (stillExists) {
          setCurrentUser(stillExists);
        } else {
          handleLogout();
        }
      }
      alert('ERP database & file uploads cleared and reset successfully.');
    } catch (err: any) {
      alert(`Database reset failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleAddTender = async (payload: Partial<Tender>) => {
    try {
      const res = await fetch('/api/tenders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!res.ok) throw new Error('Failed to register tender.');
      await fetchState();
    } catch (err: any) {
      alert(`Tender initialization failed: ${err.message}`);
    }
  };

  const handleUpdateTender = async (id: string, updated: Partial<Tender>) => {
    try {
      const res = await fetch(`/api/tenders/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updated) });
      if (!res.ok) throw new Error('Failed to update tender.');
      await fetchState();
    } catch (err: any) {
      alert(`Tender update failed: ${err.message}`);
    }
  };

  const handleAddProject = async (payload: Partial<Project>) => {
    try {
      const res = await fetch('/api/projects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!res.ok) throw new Error('Failed to initialize project charter.');
      await fetchState();
    } catch (err: any) {
      alert(`Project initialization failed: ${err.message}`);
    }
  };

  const handleUpdateProject = async (id: string, updated: Partial<Project>) => {
    try {
      const res = await fetch(`/api/projects/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updated) });
      if (!res.ok) throw new Error('Failed to update project.');
      await fetchState();
    } catch (err: any) {
      alert(`Project update failed: ${err.message}`);
    }
  };

  const handleAddBOQ = async (payload: Partial<BOQ>) => {
    try {
      const res = await fetch('/api/boqs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!res.ok) throw new Error('Failed to compile quantity sheet.');
      await fetchState();
    } catch (err: any) {
      alert(`BOQ compilation failed: ${err.message}`);
    }
  };

  const handleUpdateBOQ = async (id: string, updated: Partial<BOQ>) => {
    try {
      const res = await fetch(`/api/boqs/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updated) });
      if (!res.ok) throw new Error('Failed to update quantities sheet.');
      await fetchState();
    } catch (err: any) {
      alert(`BOQ updates failed: ${err.message}`);
    }
  };

  const handleCreatePayment = async (payload: any) => {
    const res = await fetch('/api/payments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    if (!res.ok) {
      const errData = await res.json();
      throw new Error(errData.error || 'Failed to file centralized claim.');
    }
    await fetchState();
  };

  const handleApprovePayment = async (id: string) => {
    const res = await fetch(`/api/payments/${id}/approve`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user: currentUser }) });
    if (!res.ok) {
      const errData = await res.json();
      throw new Error(errData.error || 'Voucher approval denied.');
    }
    await fetchState();
  };

  const handlePayPayment = async (id: string) => {
    const res = await fetch(`/api/payments/${id}/pay`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user: currentUser }) });
    if (!res.ok) {
      const errData = await res.json();
      throw new Error(errData.error || 'Ledger payout execution blocked.');
    }
    await fetchState();
  };

  const handleMarkNotificationsRead = async () => {
    try {
      const res = await fetch('/api/notifications/read', { method: 'POST' });
      if (!res.ok) throw new Error('Failed.');
      const data = await res.json();
      setState(prev => prev ? { ...prev, notifications: data.notifications } : null);
    } catch (err) {
      console.error(err);
    }
  };

  const notificationsCount = state?.notifications.filter(n => !n.read).length || 0;

  if (loading && !state) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-slate-950 text-slate-100 font-sans space-y-4">
        <RefreshCw className="h-10 w-10 text-sky-500 animate-spin" />
        <h3 className="font-bold text-base tracking-wider uppercase">Loading Purveyols ERP Core...</h3>
        <p className="text-xs text-slate-500 font-mono">Synchronizing state & double-entry bank cashbooks</p>
      </div>
    );
  }

  if (errorMsg && !state) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-slate-950 text-slate-100 font-sans p-6 space-y-4 text-center max-w-md mx-auto">
        <AlertTriangle className="h-12 w-12 text-rose-500" />
        <h3 className="font-bold text-lg">ERP Connection Refused</h3>
        <p className="text-xs text-slate-400 font-mono leading-relaxed">{errorMsg}</p>
        <button onClick={() => fetchState()} className="bg-sky-500 hover:bg-sky-600 text-slate-900 font-bold py-2.5 px-6 rounded-xl text-xs uppercase cursor-pointer">Retry Connection</button>
      </div>
    );
  }

  if (!state) return null;

  return (
    <Routes>
      <Route path="/login" element={currentUser ? <Navigate to="/" replace /> : <Login users={state.users} onLogin={handleLogin} />} />
      <Route path="/*" element={currentUser ? (
        <div className="flex h-screen w-screen max-w-full bg-slate-50 font-sans overflow-hidden">
          <Sidebar
            currentTab={currentTab}
            setCurrentTab={setCurrentTab}
            currentUser={currentUser}
            onLogout={handleLogout}
            notificationsCount={notificationsCount}
            onReset={handleResetDb}
            isOpen={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
            onShowShortcuts={() => setShowShortcutsModal(true)}
          />
          <div className="flex-1 flex flex-col h-screen min-w-0 max-w-full overflow-hidden">
            {isOffline && (
              <div className="bg-amber-600 text-white text-xs px-4 sm:px-8 py-2.5 flex items-center justify-between font-sans font-medium shrink-0 shadow-md z-50">
                <div className="flex items-center space-x-2.5">
                  <WifiOff className="h-4 w-4 animate-bounce shrink-0" />
                  <span className="line-clamp-1 sm:line-clamp-none"><strong>STANDALONE OFFLINE MODE Active</strong> — Central ERP Server is unreachable. Your records are saved in local encrypted cache.</span>
                </div>
                <button onClick={() => fetchState()} className="bg-white hover:bg-slate-100 text-amber-900 font-bold py-1 px-3 rounded text-[10px] uppercase transition-all shadow-sm shrink-0 ml-2">Reconnect ERP</button>
              </div>
            )}
            {showSyncSuccess && (
              <div className="bg-emerald-600 text-white text-xs px-4 sm:px-8 py-2.5 flex items-center justify-between font-sans font-medium shrink-0 shadow-md z-50">
                <div className="flex items-center space-x-2.5">
                  <Wifi className="h-4 w-4 animate-pulse shrink-0" />
                  <span><strong>ERP CONNECTION RESTORED</strong> — Standalone local states have successfully synchronized with the central server ledger.</span>
                </div>
              </div>
            )}

            {showBackupPrompt && (
              <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-4 sm:p-5 z-[9999] animate-bounce-short">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-sky-50 dark:bg-sky-950/50 rounded-lg text-sky-500 shrink-0">
                    <Database className="h-5 w-5" />
                  </div>
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">Weekly Security Backup</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed font-sans">
                      It has been more than 7 days since your last compliance state export. Please download a fresh backup of your current offline cache.
                    </p>
                    <div className="flex items-center gap-2 pt-2">
                      <button
                        onClick={handleTriggerBackupExport}
                        className="px-3 py-1.5 bg-sky-500 hover:bg-sky-600 text-slate-900 font-bold text-[10px] rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="h-3 w-3" />
                        Download Backup
                      </button>
                      <button
                        onClick={handleDismissBackup}
                        className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 font-semibold text-[10px] rounded-lg transition-colors cursor-pointer"
                      >
                        Dismiss for 24h
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
            <header className="bg-white border-b border-slate-150 py-2.5 sm:py-3.5 px-3 sm:px-4 md:px-6 lg:px-8 flex justify-between items-center shrink-0 w-full min-w-0 gap-2">
              <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
                <button className="md:hidden p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors shrink-0" onClick={() => setSidebarOpen(true)} aria-label="Toggle sidebar">
                  <Menu className="h-5 w-5" />
                </button>
                <div className="flex items-center space-x-1.5 sm:space-x-2 min-w-0">
                  <span className="hidden lg:inline text-xs font-bold text-slate-400 uppercase tracking-widest font-sans truncate">Active Dossier Workspace</span>
                  <span className="text-[10px] bg-slate-100 border border-slate-200 text-slate-700 font-bold font-mono px-2 py-0.5 rounded-md truncate max-w-[130px] sm:max-w-none">{currentTab.toUpperCase().replace(/_/g, ' ')}</span>
                </div>
              </div>
              <div className="flex items-center space-x-1 sm:space-x-2 md:space-x-3 shrink-0">
                <div className="hidden xl:flex items-center space-x-2 bg-emerald-50 text-emerald-800 border border-emerald-100 px-3 py-1.5 rounded-xl text-xs font-mono font-bold">
                  <span className="h-2 w-2 bg-emerald-500 rounded-full"></span>
                  <span>Treasury: {new Intl.NumberFormat('en-ZM', { style: 'currency', currency: 'ZMW' }).format(state.cashBalance)}</span>
                </div>
                <div className="relative">
                  <button 
                    onClick={() => setShowNotificationsDropdown(!showNotificationsDropdown)}
                    className="relative cursor-pointer p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-all focus:outline-none flex items-center justify-center"
                    aria-label="System Notifications Hub"
                  >
                    <Bell className="h-5 w-5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors" />
                    {notificationsCount > 0 && (
                      <span className="absolute top-1 right-1 bg-rose-500 text-white font-black text-[9px] rounded-full h-4 w-4 flex items-center justify-center animate-bounce">
                        {notificationsCount}
                      </span>
                    )}
                  </button>

                  {showNotificationsDropdown && (
                    <>
                      {/* Backdrop to close click away */}
                      <div className="fixed inset-0 z-40" onClick={() => setShowNotificationsDropdown(false)} />
                      
                      {/* Dropdown Card */}
                      <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-xl py-3.5 z-50 animate-scale-up-right">
                        <div className="px-4 pb-2.5 mb-2 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                          <span className="text-xs font-extrabold uppercase tracking-widest text-slate-800 dark:text-slate-200">Alerts Hub</span>
                          {notificationsCount > 0 && (
                            <button
                              onClick={() => {
                                handleMarkNotificationsRead();
                                setShowNotificationsDropdown(false);
                              }}
                              className="text-[10px] text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 font-black uppercase tracking-wider transition-all"
                            >
                              Clear All ({notificationsCount})
                            </button>
                          )}
                        </div>

                        <div className="max-h-64 overflow-y-auto divide-y divide-slate-100/60 dark:divide-slate-800/60">
                          {state.notifications && state.notifications.length > 0 ? (
                            state.notifications.slice(0, 5).map((notif, index) => (
                              <div 
                                key={notif.id || index} 
                                className={`px-4 py-2.5 transition-all flex gap-3 text-xs ${notif.read ? 'opacity-60 hover:opacity-100' : 'bg-rose-50/10 dark:bg-rose-950/5 font-medium'}`}
                              >
                                <div className={`h-2 w-2 rounded-full mt-1.5 shrink-0 ${notif.read ? 'bg-slate-300 dark:bg-slate-700' : 'bg-red-500 animate-pulse'}`} />
                                <div className="flex-1 min-w-0">
                                  <div className="flex justify-between items-start">
                                    <p className="font-bold text-slate-800 dark:text-slate-100 truncate">{notif.title}</p>
                                    <span className="text-[8px] font-mono text-slate-400 dark:text-slate-500 shrink-0 ml-1.5">{notif.timestamp ? notif.timestamp.split(' ')[1] : 'Now'}</span>
                                  </div>
                                  <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5 line-clamp-2 leading-relaxed">{notif.message}</p>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="py-6 text-center text-slate-400 dark:text-slate-500 text-[11px]">
                              Zero active alerts cataloged in archives.
                            </div>
                          )}
                        </div>

                        <div className="px-4 pt-2.5 mt-2 border-t border-slate-100 dark:border-slate-800/80">
                          <button
                            onClick={() => {
                              setCurrentTab('dashboard');
                              setShowNotificationsDropdown(false);
                            }}
                            className="w-full text-center py-1 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold text-[10px] uppercase tracking-wider rounded-lg transition-all"
                          >
                            View All Feed
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
                {/* PWA / App Store Install Button */}
                <PWAInstallButton variant="header" />

                {/* Offline Cache Export Backup Button */}
                <button
                  onClick={handleExportOfflineBackup}
                  className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 transition-colors rounded-xl font-bold text-[10px] uppercase tracking-wider cursor-pointer"
                  title="Export Offline Cache Backup"
                >
                  <Download className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="hidden lg:inline">Export Cache</span>
                </button>
                {/* Theme Toggle Button */}
                <button
                  onClick={() => {
                    const nextTheme = theme === 'light' ? 'dark' : 'light';
                    setTheme(nextTheme);
                    if (currentUser) {
                      handleUpdateUser({ ...currentUser, theme: nextTheme });
                    }
                  }}
                  className="p-1.5 sm:p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
                >
                  {theme === 'light' ? <Moon className="h-4 w-4 sm:h-5 sm:w-5" /> : <Sun className="h-4 w-4 sm:h-5 sm:w-5 text-amber-500" />}
                </button>
                <div className="flex items-center space-x-1.5 sm:space-x-2">
                  <div className="p-1.5 bg-sky-50 text-sky-700 rounded-xl shrink-0"><User className="h-4 w-4" /></div>
                  <div className="hidden sm:block text-left leading-none max-w-[90px] md:max-w-[130px]">
                    <span className="font-bold text-slate-800 text-xs block truncate">{currentUser.name}</span>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block mt-0.5 truncate">{currentUser.role}</span>
                  </div>
                </div>
              </div>
            </header>
            <main className="flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-5 md:p-6 lg:p-8 min-w-0 w-full max-w-full bg-slate-50/50 print:bg-white print:p-0 print:overflow-visible">
              <CompanyHeader company={state.company} />
              {currentTab === 'dashboard' && <Dashboard state={state} currentUser={currentUser} onNavigate={setCurrentTab} onMarkNotificationsRead={handleMarkNotificationsRead} onUpdateProject={handleUpdateProject} onRefreshState={fetchState} />}
              {currentTab === 'video_conferencing' && <VideoConferencing state={state} currentUser={currentUser} onRefreshState={fetchState} />}
              {currentTab === 'live_monitoring' && (
                <LiveMonitoring 
                  state={state} 
                  onRefreshState={fetchState} 
                  preselectedVehicleId={preselectedVehicleId || undefined}
                  onClearPreselectedVehicle={() => setPreselectedVehicleId(null)}
                />
              )}
              {currentTab === 'ai_assistant' && <AIAssistant />}
              {currentTab === 'analytics' && <AnalyticsInsights state={state} currentUser={currentUser} onNavigate={setCurrentTab} onRefreshState={fetchState} />}
              {currentTab === 'private_messages' && <PrivateMessages currentUserId={currentUser.id} currentUserName={currentUser.name} />}
              {currentTab === 'conversion_tool' && <ConversionTool />}
              {currentTab === 'tenders' && <TenderModule tenders={state.tenders} currentUser={currentUser} onAddTender={handleAddTender} onUpdateTender={handleUpdateTender} onRefreshState={fetchState} />}
              {currentTab === 'projects' && <ProjectModule projects={state.projects} tenders={state.tenders} currentUser={currentUser} users={state.users} onAddProject={handleAddProject} onUpdateProject={handleUpdateProject} onRefreshState={fetchState} workers={state.workers} attendance={state.attendance} onNavigate={setCurrentTab} />}
              {currentTab === 'boqs' && <BOQModule boqs={state.boqs} projects={state.projects} currentUser={currentUser} onAddBOQ={handleAddBOQ} onUpdateBOQ={handleUpdateBOQ} onRefreshState={fetchState} />}
              {currentTab === 'payments' && <PaymentModule state={state} currentUser={currentUser} onCreatePayment={handleCreatePayment} onApprovePayment={handleApprovePayment} onPayPayment={handlePayPayment} onRefreshState={fetchState} onNavigate={setCurrentTab} />}
              {currentTab === 'report_generator' && <ReportGenerator state={state} currentUser={currentUser} onRefreshState={fetchState} />}
              {currentTab === 'funding' && <PaymentModule state={state} currentUser={currentUser} onCreatePayment={handleCreatePayment} onApprovePayment={handleApprovePayment} onPayPayment={handlePayPayment} preselectedModuleType="Funding Requests" onRefreshState={fetchState} onNavigate={setCurrentTab} />}
              {currentTab === 'site_plans' && (
                <GeographicalWorkdesk 
                  state={state} 
                  currentUser={currentUser} 
                  onRefreshState={fetchState} 
                  preselectedVehicleId={preselectedVehicleId || undefined}
                  onClearPreselectedVehicle={() => setPreselectedVehicleId(null)}
                />
              )}
              {['workers', 'visitors', 'subcontracts', 'spare_parts', 'procurement', 'advertised_projects', 'delivery', 'drawings', 'surveys', 'safety_reports', 'messaging', 'site_logs', 'subcontracts_spares', 'bids'].includes(currentTab) && (
                <OperationsModule
                  state={state}
                  currentUser={currentUser}
                  onRefreshState={fetchState}
                  activeSubTab={
                    currentTab === 'visitors' || currentTab === 'safety_reports' || currentTab === 'site_logs' ? 'site_logs' :
                    currentTab === 'subcontracts' || currentTab === 'spare_parts' || currentTab === 'subcontracts_spares' ? 'subcontracts_spares' :
                    currentTab === 'delivery' ? 'delivery' :
                    currentTab === 'surveys' || currentTab === 'drawings' ? 'drawings' :
                    currentTab === 'advertised_projects' || currentTab === 'bids' ? 'bids' :
                    currentTab as any
                  }
                  onSubTabChange={(tab) => setCurrentTab(tab)}
                  preselectedDrawing={preselectedDrawing}
                  onClearPreselectedDrawing={() => setPreselectedDrawing(null)}
                />
              )}
              {currentTab === 'mui_notifications' && <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 animate-fade-in"><MuiNotifications /></div>}
              {currentTab === 'mui_drawings' && <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 animate-fade-in"><MuiDrawings onSelectDrawing={(drawing: any) => { setPreselectedDrawing(drawing); setCurrentTab('drawings'); }} /></div>}
              {currentTab === 'mui_logbooks' && (
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 animate-fade-in">
                  <MuiLogbooks 
                    onNavigate={(tab, vehicleId) => {
                      if (vehicleId) {
                        setPreselectedVehicleId(vehicleId);
                      }
                      setCurrentTab(tab);
                    }} 
                  />
                </div>
              )}
              {currentTab === 'mui_advertised_projects' && <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 animate-fade-in"><MuiAdvertisedProjects /></div>}
              {currentTab === 'mui_bidded_projects' && <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 animate-fade-in"><MuiBiddedProjects /></div>}
              {currentTab === 'profile' && <Profile currentUser={currentUser} onUpdateUser={handleUpdateUser} cashBalance={state.cashBalance} />}
              {currentTab === 'settings' && <Profile currentUser={currentUser} onUpdateUser={handleUpdateUser} cashBalance={state.cashBalance} />}
              {currentTab === 'audit_trail' && <AuditTrailDashboard state={state} currentUser={currentUser} />}
              <PrintFooter />
            </main>
          </div>
          {/* Session Expiry Warning Modal */}
          {showSessionWarning && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-[9999] p-4">
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xl p-6 max-w-sm w-full space-y-4">
                <div className="flex items-center space-x-3 text-amber-600">
                  <Clock className="h-6 w-6 animate-pulse" />
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">Session Security Alert</h3>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  For your security, you will be logged out automatically in <span className="font-bold font-mono text-amber-600">{countdown}</span> seconds due to inactivity.
                </p>
                <div className="flex items-center space-x-3 pt-2">
                  <button
                    onClick={() => {
                      setLastActivity(Date.now());
                      setShowSessionWarning(false);
                    }}
                    className="flex-1 bg-sky-500 hover:bg-sky-600 text-white font-bold py-2 px-4 rounded-xl text-xs cursor-pointer transition-all"
                  >
                    Stay Logged In
                  </button>
                  <button
                    onClick={() => {
                      setShowSessionWarning(false);
                      handleLogout();
                    }}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 font-bold py-2 px-4 rounded-xl text-xs cursor-pointer transition-all"
                  >
                    Logout
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Keyboard Shortcuts Guide Modal */}
          {showShortcutsModal && (
            <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4">
              {/* Backdrop */}
              <div 
                className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity"
                onClick={() => setShowShortcutsModal(false)}
              />
              
              {/* Content Panel */}
              <div className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-fade-in p-6">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center space-x-2.5">
                    <div className="p-2 bg-sky-500/10 text-sky-500 rounded-lg">
                      <Command className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Keyboard Shortcuts Guide</h3>
                      <p className="text-[10px] text-slate-400 font-medium">Boost your productivity with quick actions</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setShowShortcutsModal(false)}
                    className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-all cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-5 space-y-5">
                  <div>
                    <h4 className="text-[10px] font-black uppercase text-sky-500 tracking-wider mb-2.5">Global Commands</h4>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-slate-500 dark:text-slate-400">Toggle Command Search Palette</span>
                        <div className="flex items-center space-x-1.5 font-mono">
                          <kbd className="px-2 py-0.5 text-[10px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md font-bold text-slate-500 dark:text-slate-400">Ctrl</kbd>
                          <span className="text-slate-300 dark:text-slate-600 font-sans">+</span>
                          <kbd className="px-2 py-0.5 text-[10px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md font-bold text-slate-500 dark:text-slate-400">K</kbd>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-slate-500 dark:text-slate-400">Toggle Shortcuts Cheat-Sheet</span>
                        <div className="flex items-center space-x-1.5 font-mono">
                          <kbd className="px-2 py-0.5 text-[10px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md font-bold text-slate-500 dark:text-slate-400">?</kbd>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-[10px] font-black uppercase text-sky-500 tracking-wider mb-2.5">Direct Module Switchers</h4>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-slate-500 dark:text-slate-400">Open Executive Dashboard</span>
                        <div className="flex items-center space-x-1.5 font-mono">
                          <kbd className="px-2 py-0.5 text-[10px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md font-bold text-slate-500 dark:text-slate-400">Ctrl</kbd>
                          <span className="text-slate-300 dark:text-slate-600 font-sans">+</span>
                          <kbd className="px-2 py-0.5 text-[10px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md font-bold text-slate-500 dark:text-slate-400">Shift</kbd>
                          <span className="text-slate-300 dark:text-slate-600 font-sans">+</span>
                          <kbd className="px-2 py-0.5 text-[10px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md font-bold text-slate-500 dark:text-slate-400">D</kbd>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-slate-500 dark:text-slate-400">Open Tenders & RFQs</span>
                        <div className="flex items-center space-x-1.5 font-mono">
                          <kbd className="px-2 py-0.5 text-[10px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md font-bold text-slate-500 dark:text-slate-400">Ctrl</kbd>
                          <span className="text-slate-300 dark:text-slate-600 font-sans">+</span>
                          <kbd className="px-2 py-0.5 text-[10px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md font-bold text-slate-500 dark:text-slate-400">Shift</kbd>
                          <span className="text-slate-300 dark:text-slate-600 font-sans">+</span>
                          <kbd className="px-2 py-0.5 text-[10px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md font-bold text-slate-500 dark:text-slate-400">T</kbd>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-slate-500 dark:text-slate-400">Open BOQs & Takeoffs</span>
                        <div className="flex items-center space-x-1.5 font-mono">
                          <kbd className="px-2 py-0.5 text-[10px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md font-bold text-slate-500 dark:text-slate-400">Ctrl</kbd>
                          <span className="text-slate-300 dark:text-slate-600 font-sans">+</span>
                          <kbd className="px-2 py-0.5 text-[10px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md font-bold text-slate-500 dark:text-slate-400">Shift</kbd>
                          <span className="text-slate-300 dark:text-slate-600 font-sans">+</span>
                          <kbd className="px-2 py-0.5 text-[10px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md font-bold text-slate-500 dark:text-slate-400">B</kbd>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-slate-500 dark:text-slate-400">Open Payments (Accountant only)</span>
                        <div className="flex items-center space-x-1.5 font-mono">
                          <kbd className="px-2 py-0.5 text-[10px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md font-bold text-slate-500 dark:text-slate-400">Ctrl</kbd>
                          <span className="text-slate-300 dark:text-slate-600 font-sans">+</span>
                          <kbd className="px-2 py-0.5 text-[10px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md font-bold text-slate-500 dark:text-slate-400">Shift</kbd>
                          <span className="text-slate-300 dark:text-slate-600 font-sans">+</span>
                          <kbd className="px-2 py-0.5 text-[10px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md font-bold text-slate-500 dark:text-slate-400">P</kbd>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-slate-500 dark:text-slate-400">Open Compliance Audit Trail</span>
                        <div className="flex items-center space-x-1.5 font-mono">
                          <kbd className="px-2 py-0.5 text-[10px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md font-bold text-slate-500 dark:text-slate-400">Ctrl</kbd>
                          <span className="text-slate-300 dark:text-slate-600 font-sans">+</span>
                          <kbd className="px-2 py-0.5 text-[10px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md font-bold text-slate-500 dark:text-slate-400">Shift</kbd>
                          <span className="text-slate-300 dark:text-slate-600 font-sans">+</span>
                          <kbd className="px-2 py-0.5 text-[10px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md font-bold text-slate-500 dark:text-slate-400">A</kbd>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-3.5 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-400 dark:text-slate-500 font-bold tracking-wide uppercase font-mono text-center">
                  Press <kbd className="px-1.5 py-0.5 border rounded bg-slate-50 dark:bg-slate-950 font-mono text-[9px]">Esc</kbd> or click backdrop to close
                </div>
              </div>
            </div>
          )}
          
          {/* Command Palette */}
          <CommandPalette
            isOpen={showCommandPalette}
            onClose={() => setShowCommandPalette(false)}
            currentTab={currentTab}
            setCurrentTab={setCurrentTab}
            currentUser={currentUser}
          />
        </div>
      ) : <Navigate to="/login" replace />} />
    </Routes>
  );
}