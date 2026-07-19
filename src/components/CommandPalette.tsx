import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  Command, 
  X,
  Layers, 
  FileText, 
  Bell, 
  Building2, 
  Briefcase, 
  ClipboardList, 
  Settings, 
  Sparkles, 
  Mail 
} from 'lucide-react';
import { User } from '../types';
import { hasPermission } from '../lib/rbac';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  currentUser: User;
}

export default function CommandPalette({
  isOpen,
  onClose,
  currentTab,
  setCurrentTab,
  currentUser
}: CommandPaletteProps) {
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      setSearch('');
      setSelectedIndex(0);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const mapLabelToResource = (label: string): 'tenders' | 'projects' | 'boqs' | 'payments' | 'operations' | 'settings' => {
    switch (label) {
      case 'Tenders & RFQs':
        return 'tenders';
      case 'Projects':
        return 'projects';
      case 'BOQs':
        return 'boqs';
      case 'Payment Notifications':
        return 'payments';
      case 'Settings':
        return 'settings';
      default:
        return 'operations';
    }
  };

  const rawOptions = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      description: 'Overview of company balance sheets, project maps, and metrics.',
      shortcut: 'Ctrl+Shift+D',
      icon: Layers,
      category: 'Core & Strategy'
    },
    {
      id: 'ai_assistant',
      label: 'AI Assistant',
      description: 'Interact with the server-side Gemini intelligence engine.',
      shortcut: '',
      icon: Sparkles,
      category: 'Core & Strategy'
    },
    {
      id: 'projects',
      label: 'Projects',
      description: 'Review active contracts, coordinate timelines, and manage drawings.',
      shortcut: '',
      icon: Briefcase,
      category: 'Core & Strategy'
    },
    {
      id: 'tenders',
      label: 'Tenders & RFQs',
      description: 'File bid packages, submit estimates, and review announcements.',
      shortcut: 'Ctrl+Shift+T',
      icon: FileText,
      category: 'Core & Strategy'
    },
    {
      id: 'boqs',
      label: 'BOQs',
      description: 'Inspect quantity takeoff sheets and double-entry estimations.',
      shortcut: 'Ctrl+Shift+B',
      icon: Building2,
      category: 'Core & Strategy'
    },
    {
      id: 'payments',
      label: 'Payment Notifications',
      description: 'Authorise claim vouchers and execute double-entry payouts.',
      shortcut: 'Ctrl+Shift+P',
      icon: Bell,
      category: 'Finance & Admin',
      accountantOnly: true
    },
    {
      id: 'audit_trail',
      label: 'Compliance Audit Trail',
      description: 'Inspect certified immutable compliance logs and access histories.',
      shortcut: 'Ctrl+Shift+A',
      icon: ClipboardList,
      category: 'Finance & Admin'
    },
    {
      id: 'private_messages',
      label: 'Secure Mail',
      description: 'Send end-to-end encrypted direct mail to other team members.',
      shortcut: '',
      icon: Mail,
      category: 'Finance & Admin'
    },
    {
      id: 'settings',
      label: 'Settings',
      description: 'Configure layout fonts, theme accents, and security preferences.',
      shortcut: 'Ctrl+Shift+S',
      icon: Settings,
      category: 'Finance & Admin'
    }
  ];

  // Filter based on user roles / permissions
  const allowedOptions = rawOptions.filter(opt => {
    if (opt.accountantOnly && currentUser.role !== 'accountant') {
      return false;
    }
    if (opt.id === 'dashboard' || opt.id === 'ai_assistant' || opt.id === 'audit_trail') return true;
    
    const resource = mapLabelToResource(opt.label);
    return hasPermission(currentUser, 'view', resource);
  });

  // Filter based on search input
  const filteredOptions = allowedOptions.filter(opt => {
    const term = search.toLowerCase();
    return (
      opt.label.toLowerCase().includes(term) ||
      opt.description.toLowerCase().includes(term) ||
      opt.category.toLowerCase().includes(term)
    );
  });

  // Handle keyboard navigation inside list
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (filteredOptions.length > 0 ? (prev + 1) % filteredOptions.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (filteredOptions.length > 0 ? (prev - 1 + filteredOptions.length) % filteredOptions.length : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredOptions[selectedIndex]) {
        handleSelect(filteredOptions[selectedIndex].id);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  const handleSelect = (id: string) => {
    setCurrentTab(id);
    onClose();
  };

  return (
    <div 
      className="fixed inset-0 z-[99999] flex items-start justify-center pt-[15vh] px-4 overflow-y-auto"
      onKeyDown={handleKeyDown}
    >
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Palette Container */}
      <div 
        ref={containerRef}
        className="relative w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-fade-in"
      >
        {/* Search Header */}
        <div className="flex items-center space-x-3 px-4 py-3.5 border-b border-slate-150 dark:border-slate-800">
          <Search className="h-5 w-5 text-slate-400 dark:text-slate-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            className="flex-1 bg-transparent text-slate-800 dark:text-slate-100 text-sm placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none font-medium"
            placeholder="Type to search modules..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setSelectedIndex(0);
            }}
          />
          <div className="flex items-center space-x-1 shrink-0">
            <span className="text-[10px] font-bold text-slate-400 px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded-md border border-slate-200/50 dark:border-slate-700/50">ESC</span>
          </div>
          <button 
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-96 overflow-y-auto p-2 space-y-1">
          {filteredOptions.length > 0 ? (
            filteredOptions.map((opt, index) => {
              const IconComponent = opt.icon;
              const isSelected = index === selectedIndex;
              return (
                <button
                  key={opt.id}
                  onClick={() => handleSelect(opt.id)}
                  className={`w-full text-left flex items-center justify-between p-3.5 rounded-2xl transition-all cursor-pointer ${isSelected ? 'bg-rose-50 dark:bg-rose-950/20 text-rose-900 dark:text-rose-100 border border-rose-200/40 dark:border-rose-900/40' : 'bg-transparent text-slate-700 dark:text-slate-300 border border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/40'}`}
                >
                  <div className="flex items-center space-x-3.5 min-w-0">
                    <div className={`p-2.5 rounded-xl shrink-0 ${isSelected ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300' : 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400'}`}>
                      <IconComponent className="h-4.5 w-4.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center space-x-2">
                        <span className="font-extrabold text-xs tracking-tight">
                          {opt.label}
                        </span>
                        <span className="text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">
                          {opt.category}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 dark:text-slate-400 mt-0.5 leading-relaxed truncate max-w-sm sm:max-w-md">
                        {opt.description}
                      </p>
                    </div>
                  </div>
                  {opt.shortcut && (
                    <div className="flex items-center space-x-1 shrink-0 ml-4 font-mono">
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 px-1.5 py-0.5 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-md font-bold uppercase">
                        {opt.shortcut}
                      </span>
                    </div>
                  )}
                </button>
              );
            })
          ) : (
            <div className="flex flex-col items-center justify-center py-10 text-center text-slate-400 dark:text-slate-500">
              <Command className="h-8 w-8 text-slate-300 dark:text-slate-700 animate-pulse" />
              <p className="text-xs font-bold mt-3">No matching modules found</p>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">Try searching for BOQs, Tenders, or settings</p>
            </div>
          )}
        </div>

        {/* Footer info helper */}
        <div className="bg-slate-50 dark:bg-slate-800/20 px-4 py-2.5 border-t border-slate-150 dark:border-slate-800 flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-500 font-bold tracking-wide uppercase font-mono shrink-0">
          <div className="flex items-center space-x-3">
            <span>↑↓ to navigate</span>
            <span>•</span>
            <span>↵ to select</span>
          </div>
          <span>POWER-USER NAVIGATION</span>
        </div>
      </div>
    </div>
  );
}
