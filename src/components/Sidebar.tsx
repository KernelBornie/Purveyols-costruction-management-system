// src/components/Sidebar.tsx
import React from 'react';
import { 
  Building2, 
  FileText, 
  Briefcase, 
  Coins, 
  Layers, 
  Bell, 
  ShieldAlert,
  UserCheck,
  ClipboardList,
  Users,
  BookOpen,
  Hammer,
  FileSpreadsheet,
  MessageSquare,
  Sparkles,
  UserPlus,
  Truck,
  Map,
  User as UserIcon,
  Settings,
  Mail,
  Calculator,
  LogOut,
  Activity,
  Radio,
  Video,
  Printer,
  X, // for close button
  Command
} from 'lucide-react';
import { User, UserRole } from '../types';
import { hasPermission, getRoleLabel } from '../lib/rbac';
import { PWAInstallButton } from './PWAInstallButton';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  currentUser: User;
  onLogout: () => void;
  notificationsCount: number;
  onReset: () => void; // kept for compatibility
  isOpen?: boolean;      // controls sidebar visibility on mobile
  onClose?: () => void;  // to close sidebar on mobile
  onShowShortcuts?: () => void;
}

export default function Sidebar({
  currentTab,
  setCurrentTab,
  currentUser,
  onLogout,
  notificationsCount,
  onReset,
  isOpen = true,      // default open on desktop
  onClose,
  onShowShortcuts
}: SidebarProps) {
  const role = currentUser.role.toLowerCase();

  // Determine if the user should see payment notification badges
  const showPaymentBadge = currentUser.role === 'accountant';

  const sections = [
    {
      title: 'Core & Strategy',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: Layers },
        { id: 'video_conferencing', label: 'Video Sync Station', icon: Video },
        { id: 'ai_assistant', label: 'AI Assistant', icon: Sparkles },
        { id: 'live_monitoring', label: 'Live Monitoring', icon: Radio },
        { id: 'analytics', label: 'Analytics & Insights', icon: Activity },
        { id: 'projects', label: 'Projects', icon: Briefcase },
        { id: 'tenders', label: 'Tenders & RFQs', icon: FileText },
        { id: 'boqs', label: 'BOQs', icon: Building2 },
      ]
    },
    {
      title: 'Operations & Labor',
      items: [
        { id: 'workers', label: 'Workers', icon: Users },
        { id: 'visitors', label: 'Visitors', icon: UserPlus },
        { id: 'subcontracts', label: 'Subcontracts', icon: Hammer },
        { id: 'spare_parts', label: 'Spare Parts', icon: Hammer },
        { id: 'procurement', label: 'Procurement', icon: FileSpreadsheet },
        { id: 'advertised_projects', label: 'Advertised Projects', icon: ClipboardList },
        { id: 'delivery', label: 'Delivery Notes', icon: Truck },
      ]
    },
    {
      title: 'Site & Drawings',
      items: [
        { id: 'site_plans', label: 'Site Plans', icon: Map },
        { id: 'drawings', label: 'Drawings', icon: FileText },
        { id: 'conversion_tool', label: 'CAD Calculator', icon: Calculator },
        { id: 'surveys', label: 'Surveys', icon: Map },
        { id: 'safety_reports', label: 'Safety Reports', icon: ShieldAlert },
        { id: 'messaging', label: 'Messages', icon: MessageSquare },
      ]
    },
    {
      title: 'Finance & Admin',
      items: [
        { id: 'funding', label: 'Funding Requests', icon: Coins },
        { id: 'payments', label: 'Payment Notifications', icon: Bell },
        { id: 'report_generator', label: 'Report Generator', icon: Printer },
        { id: 'audit_trail', label: 'Compliance Audit Trail', icon: ClipboardList },
        { id: 'private_messages', label: 'Secure Mail', icon: Mail },
        { id: 'profile', label: 'Profile', icon: UserIcon },
        { id: 'settings', label: 'Settings', icon: Settings },
      ]
    },
    {
      title: 'MUI Portals & Logs',
      items: [
        { id: 'mui_notifications', label: 'MUI Notifications', icon: Bell },
        { id: 'mui_drawings', label: 'MUI Drawings List', icon: FileText },
        { id: 'mui_logbooks', label: 'MUI Vehicle Logbook', icon: ClipboardList },
        { id: 'mui_advertised_projects', label: 'MUI Portal Tenders', icon: ClipboardList },
        { id: 'mui_bidded_projects', label: 'MUI Bids Ledger', icon: Briefcase },
      ]
    }
  ];

  // Map navigation labels to permission resource categories
  const mapLabelToResource = (label: string): 'tenders' | 'projects' | 'boqs' | 'payments' | 'operations' | 'settings' => {
    switch (label) {
      case 'Tenders & RFQs':
      case 'MUI Portal Tenders':
        return 'tenders';
      case 'Projects':
      case 'MUI Bids Ledger':
        return 'projects';
      case 'BOQs':
        return 'boqs';
      case 'Payment Notifications':
      case 'Funding Requests':
        return 'payments';
      case 'Settings':
        return 'settings';
      default:
        return 'operations';
    }
  };

  // Filters items dynamically based on the active role context and permissions
  const getVisibleItems = (items: { id: string; label: string; icon: any }[]) => {
    return items.filter(item => {
      // Payment Notifications tab should only be visible to the accountant
      if (item.id === 'payments' && currentUser.role !== 'accountant') {
        return false;
      }
      // Dashboard is always visible to everyone
      if (item.label === 'Dashboard' || item.label === 'AI Assistant' || item.label === 'Profile' || item.label === 'Analytics & Insights' || item.label === 'Live Monitoring' || item.label === 'Compliance Audit Trail' || item.id === 'video_conferencing' || item.id === 'report_generator') return true;
      
      const resource = mapLabelToResource(item.label);
      return hasPermission(currentUser, 'view', resource);
    });
  };

  const getRoleBadgeColor = (role: UserRole) => {
    const norm = role.toLowerCase();
    switch (norm) {
      case 'director':
      case 'manager':
        return 'bg-rose-500/10 text-rose-500 border-rose-500/20';
      case 'accountant':
      case 'finance officer':
        return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
      case 'civil-engineer':
      case 'procurement officer':
        return 'bg-sky-500/10 text-sky-500 border-sky-500/20';
      case 'foreman':
        return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
      case 'receptionist':
      case 'view-only user':
        return 'bg-fuchsia-500/10 text-fuchsia-400 border-fuchsia-500/20';
      case 'safety':
        return 'bg-orange-500/10 text-orange-400 border-orange-500/20';
      case 'driver':
        return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
      case 'admin':
      case 'administrator':
        return 'bg-violet-500/10 text-violet-400 border-violet-500/20';
      default:
        return 'bg-slate-500/10 text-slate-500 border-slate-500/20';
    }
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-950/70 z-40 md:hidden backdrop-blur-xs transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed md:static inset-y-0 left-0 z-50
        w-72 sm:w-80 max-w-[85vw] md:w-64 lg:w-72 xl:w-80 bg-slate-900 text-slate-100 flex flex-col border-r border-slate-800 
        h-screen overflow-y-auto shrink-0 transition-transform duration-300 shadow-2xl md:shadow-none
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        md:translate-x-0
      `}>
        {/* Close button on mobile */}
        <div className="md:hidden flex justify-end p-3">
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors" aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Brand Header */}
        <div className="p-6 border-b border-slate-800 flex items-center space-x-3 shrink-0">
          <div className="p-2.5 bg-sky-500 rounded-lg text-slate-900 shadow-md">
            <Building2 className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-wider text-slate-100">PURVEYOLS</h1>
            <p className="text-xs text-slate-400 font-medium">Enterprise CMS</p>
          </div>
        </div>

        {/* Active Secure Session Indicator */}
        <div className="p-5 border-b border-slate-800 bg-slate-950/40 shrink-0">
          <div className="flex items-center space-x-2 mb-3 text-xs text-slate-400 uppercase tracking-widest font-semibold">
            <UserCheck className="h-3.5 w-3.5 text-sky-400" />
            <span>Active Session Context</span>
          </div>
          
          <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-3 space-y-2.5 shadow-inner">
            <div className="flex justify-between items-center">
              <span className={`text-[10px] font-extrabold uppercase tracking-widest px-2 py-0.5 border rounded ${getRoleBadgeColor(currentUser.role)}`}>
                {getRoleLabel(currentUser.role)}
              </span>
              <span className="text-[10px] text-slate-500 font-mono font-bold">
                ID: {currentUser.id}
              </span>
            </div>
            
            <div className="text-xs">
              <span className="block font-bold text-slate-200">{currentUser.name}</span>
              <span className="block text-[10px] text-slate-500 font-mono mt-0.5 truncate">{currentUser.email}</span>
            </div>

            <button
              onClick={() => {
                onLogout();
                if (onClose) onClose();
              }}
              className="w-full bg-slate-950 hover:bg-rose-950/40 border border-slate-800 hover:border-rose-900/60 text-slate-400 hover:text-rose-400 font-bold py-1.5 px-3 rounded-lg text-[11px] uppercase tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer"
            >
              <LogOut className="h-3 w-3" />
              <span>Lock & Sign Out</span>
            </button>
          </div>
        </div>

        {/* Navigation menu */}
        <nav className="flex-1 p-4 space-y-6">
          {sections.map((section) => {
            const visibleItems = getVisibleItems(section.items);
            if (visibleItems.length === 0) return null;

            return (
              <div key={section.title} className="space-y-1.5">
                <div className="px-3 mb-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  {section.title}
                </div>
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentTab === item.id;
                  // Show notification badge only if user is admin or accountant AND item is 'payments'
                  const showBadge = showPaymentBadge && item.id === 'payments' && notificationsCount > 0;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setCurrentTab(item.id);
                        // Close sidebar on mobile after navigation
                        if (onClose) onClose();
                      }}
                      className={`w-full flex items-center justify-between px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 group ${
                        isActive
                          ? 'bg-sky-500/10 text-sky-500 font-semibold'
                          : 'text-slate-300 hover:bg-slate-800/60 hover:text-slate-100'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <Icon className={`h-4 w-4 ${isActive ? 'text-sky-500' : 'text-slate-400 group-hover:text-slate-100'}`} />
                        <span>{item.label}</span>
                      </div>
                      {showBadge && (
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isActive ? 'bg-slate-950 text-sky-400' : 'bg-rose-500 text-white'}`}>
                          {notificationsCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Footer controls & branding */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/20 text-xs text-slate-500 shrink-0">
          <div className="mb-3">
            <PWAInstallButton variant="sidebar" />
          </div>
          {onShowShortcuts && (
            <button
              onClick={() => {
                onShowShortcuts();
                if (onClose) onClose();
              }}
              id="btn-sidebar-shortcuts"
              className="w-full mb-3.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white font-bold py-2 px-3 rounded-xl text-[10px] uppercase tracking-wider flex items-center justify-between transition-all cursor-pointer shadow-sm group"
            >
              <div className="flex items-center space-x-2">
                <Command className="h-3.5 w-3.5 text-sky-400 group-hover:scale-110 transition-transform" />
                <span>Keyboard Shortcuts</span>
              </div>
              <span className="text-[9px] font-mono font-bold text-slate-500 px-1.5 py-0.5 border border-slate-850 rounded bg-slate-950">Ctrl+K</span>
            </button>
          )}
          <div className="flex items-center justify-between mb-2">
            <span>System Environment</span>
            <span className="text-emerald-500 font-bold flex items-center">
              <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-pulse mr-1"></span>
              LIVE
            </span>
          </div>
          <div className="mt-4 text-center font-mono text-[10px]">
            &copy; 2026 PURVEYOLS Contractors
          </div>
        </div>
      </aside>
    </>
  );
}