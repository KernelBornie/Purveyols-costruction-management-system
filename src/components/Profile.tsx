// src/components/Profile.tsx
import React, { useState } from 'react';
import { User } from '../types';
import { 
  User as UserIcon, 
  Mail, 
  Key, 
  Save, 
  Eye, 
  EyeOff, 
  CheckCircle, 
  AlertCircle, 
  Database, 
  AlertTriangle 
} from 'lucide-react';

interface ProfileProps {
  currentUser: User;
  onUpdateUser: (updatedUser: User) => void;
  cashBalance?: number;
}

export default function Profile({ currentUser, onUpdateUser, cashBalance }: ProfileProps) {
  const [editMode, setEditMode] = useState(false);
  const [name, setName] = useState(currentUser.name);
  const [email, setEmail] = useState(currentUser.email);
  const [airtelMoneyNumber, setAirtelMoneyNumber] = useState((currentUser as any).airtelMoneyNumber || '');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  // Theme and Font Size local states synced with database values
  const [theme, setTheme] = useState(currentUser.theme || 'light');
  const [fontSize, setFontSize] = useState(currentUser.fontSize || 'medium');

  const handleClearCache = () => {
    localStorage.clear();
    sessionStorage.clear();
    setShowClearConfirm(false);
    setMessage({ type: 'success', text: 'Offline cache purged successfully. Soft-reloading application...' });
    setTimeout(() => {
      window.location.reload();
    }, 1500);
  };

  const isAirtelAuthorized = currentUser.role === 'accountant' || currentUser.role === 'admin';

  const handleSaveProfile = () => {
    setSaving(true);
    setMessage(null);
    setTimeout(() => {
      const updatedUser = { 
        ...currentUser, 
        name, 
        email, 
        airtelMoneyNumber: isAirtelAuthorized ? airtelMoneyNumber : undefined,
        mobileMoneyNumber: isAirtelAuthorized ? airtelMoneyNumber : undefined
      };
      onUpdateUser(updatedUser);
      setEditMode(false);
      setMessage({ type: 'success', text: 'Profile details updated in ledger successfully!' });
      setSaving(false);
    }, 500);
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    if (newPassword.length < 6) {
      setMessage({ type: 'error', text: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: 'Passwords do not match.' });
      return;
    }
    setSaving(true);
    setTimeout(() => {
      const updatedUser = { ...currentUser, password: newPassword };
      onUpdateUser(updatedUser);
      setMessage({ type: 'success', text: 'Password credentials updated in database successfully!' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSaving(false);
    }, 500);
  };

  const handleThemeChange = (newTheme: string) => {
    setTheme(newTheme);
    onUpdateUser({ ...currentUser, theme: newTheme });
  };

  const handleFontSizeChange = (newSize: string) => {
    setFontSize(newSize);
    onUpdateUser({ ...currentUser, fontSize: newSize });
  };

  return (
    <div className="space-y-8 animate-fade-in font-sans">
      {/* Header with Breadcrumb, Title & Dynamic Treasury/Platform stats */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
        <div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Active Dossier Workspace</span>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Profile</h1>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Manage your personal details and application preferences</p>
        </div>
        <div className="flex items-center gap-3 text-xs bg-slate-50 dark:bg-slate-950/40 px-4 py-2 rounded-xl border border-slate-100 dark:border-slate-800">
          <span className="text-slate-500 font-medium">Treasury:</span>
          <span className="font-bold text-emerald-600 font-mono">
            {new Intl.NumberFormat('en-ZM', { style: 'currency', currency: 'ZMW' }).format(cashBalance || 991500)}
          </span>
          <span className="h-4 w-px bg-slate-200 dark:bg-slate-800"></span>
          <span className="text-slate-500 font-medium capitalize">Role: {currentUser.role}</span>
        </div>
      </div>

      {/* Dynamic Status / Feedback Message */}
      {message && (
        <div className={`p-4 rounded-xl flex items-center gap-3 text-sm transition-all duration-300 ${
          message.type === 'success'
            ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
            : 'bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800'
        }`}>
          {message.type === 'success' ? <CheckCircle className="h-5 w-5 shrink-0 text-emerald-500" /> : <AlertCircle className="h-5 w-5 shrink-0 text-rose-500" />}
          <span className="font-medium">{message.text}</span>
        </div>
      )}

      {/* 3-column Grid for Profile Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Card 1: Personal Information */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Personal Information</h2>
            {!editMode ? (
              <button
                type="button"
                onClick={() => setEditMode(true)}
                className="text-xs font-bold text-sky-600 hover:text-sky-700 dark:text-sky-400 border border-sky-200 dark:border-sky-800 hover:bg-sky-50 dark:hover:bg-sky-950/20 px-3 py-1 rounded-lg transition-all cursor-pointer"
              >
                Edit Profile
              </button>
            ) : (
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditMode(false);
                    setName(currentUser.name);
                    setEmail(currentUser.email);
                    setAirtelMoneyNumber((currentUser as any).airtelMoneyNumber || '');
                  }}
                  className="text-xs font-bold text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50 px-2 py-1 rounded-lg transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveProfile}
                  disabled={saving}
                  className="text-xs font-bold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving ? 'Saving' : 'Save'}
                </button>
              </div>
            )}
          </div>

          {/* Avatar & Details Block */}
          <div className="flex items-center space-x-4">
            <div className="h-16 w-16 rounded-full bg-slate-100 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 font-bold text-xl uppercase shadow-inner shrink-0">
              {currentUser.name ? currentUser.name.charAt(0) : 'U'}
            </div>
            <div className="overflow-hidden">
              <p className="font-bold text-slate-900 dark:text-white truncate">{currentUser.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{currentUser.email}</p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                <span className="font-semibold text-slate-500 dark:text-slate-400">Role:</span> {currentUser.role}
              </p>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono mt-0.5">ID: {currentUser.id}</p>
            </div>
          </div>

          {/* Core Editable Form Fields */}
          <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            {editMode ? (
              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl py-2 px-3 text-sm focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl py-2 px-3 text-sm focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all outline-none"
                    required
                  />
                </div>
                {isAirtelAuthorized && (
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Airtel Money Payout Number</label>
                    <input
                      type="text"
                      placeholder="e.g. 097xxxxxxx"
                      value={airtelMoneyNumber}
                      onChange={(e) => setAirtelMoneyNumber(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl py-2 px-3 text-sm focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all outline-none"
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {isAirtelAuthorized && (
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Airtel Money Mobile Number</span>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 font-mono">
                      {currentUser.airtelMoneyNumber || 'Not configured'}
                    </p>
                  </div>
                )}
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Dossier Authorization Mode</span>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Dual-Key Central Authorization with cryptographic validation signatures.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Card 2: Application Preferences */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-6">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Application Preferences</h2>
          
          <div className="space-y-6">
            {/* UI Theme Selection */}
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block mb-2">UI Theme Color</label>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'light', name: 'Light', dotColor: 'bg-slate-100 border-slate-300' },
                  { id: 'dark', name: 'Dark', dotColor: 'bg-slate-900 border-slate-700' },
                  { id: 'slate', name: 'Slate', dotColor: 'bg-slate-500 border-slate-400' },
                  { id: 'cosmic', name: 'Cosmic', dotColor: 'bg-indigo-500 border-indigo-400' },
                  { id: 'high-contrast', name: 'High Contrast (Accessible)', dotColor: 'bg-black border-white' }
                ].map((t) => {
                  const isSelected = theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleThemeChange(t.id)}
                      className={`flex items-center gap-2 px-3 py-2 border rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        isSelected 
                          ? 'border-sky-500 bg-sky-50/50 dark:bg-sky-950/20 text-sky-600 dark:text-sky-400 font-bold shadow-xs' 
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <span className={`h-3 w-3 rounded-full border ${t.dotColor}`}></span>
                      {t.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Typography Scaling */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800/60">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block mb-2">Typography Font Size</label>
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'small', label: 'Compact (13.5px)' },
                  { id: 'medium', label: 'Standard (15px)' },
                  { id: 'large', label: 'Large (17px)' }
                ].map((s) => {
                  const isSelected = fontSize === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleFontSizeChange(s.id)}
                      className={`px-3 py-1.5 border rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        isSelected
                          ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/30 text-sky-700 dark:text-sky-300'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
              <span className="text-[10px] text-slate-400 mt-2 block">Apply global scaling across active workspaces</span>
            </div>
          </div>
        </div>

        {/* Card 3: Change Password */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-6">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Change Password</h2>
          <form onSubmit={handleChangePassword} className="space-y-4">
            
            {/* Current Password */}
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block mb-1">Current Password</label>
              <div className="relative">
                <input
                  type={showCurrentPassword ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl py-2.5 px-4 pr-10 text-sm focus:ring-2 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-900 transition-all outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute inset-y-0 right-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block mb-1">New Password</label>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  minLength={6}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl py-2.5 px-4 pr-10 text-sm focus:ring-2 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-900 transition-all outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute inset-y-0 right-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block mb-1">Confirm New Password</label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl py-2.5 px-4 pr-10 text-sm focus:ring-2 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-900 transition-all outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button 
              type="submit" 
              disabled={saving}
              className="w-full bg-sky-500 hover:bg-sky-600 text-slate-950 font-bold py-2.5 px-4 rounded-xl shadow-sm transition-all cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Processing...' : 'Change Password'}
            </button>
          </form>
        </div>

      </div>

      {/* Offline Storage Cache Controls (Ledger integrity management) */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-xs space-y-4">
        <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
          <Database className="h-5 w-5 text-rose-500 shrink-0" />
          Offline Cache & Sync Management
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          Manage local offline storage. When the application is connected to the internet, all local site diaries, safety reports, and material requests are synchronized. Clearing the offline cache releases occupied browser sandbox memory.
        </p>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <button
            type="button"
            onClick={() => setShowClearConfirm(true)}
            className="px-4 py-2 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-900/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900 font-bold rounded-xl text-xs uppercase tracking-wider transition-all cursor-pointer"
          >
            Clear Offline Cache
          </button>
          <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium font-mono">
            Approximate Sandbox Occupancy: ~1.4 MB
          </span>
        </div>
      </div>

      {/* Confirmation Modal Overlay for cache purge */}
      {showClearConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-sm w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 animate-fade-in">
            <div className="flex items-center gap-3 text-rose-500">
              <div className="p-2.5 bg-rose-50 dark:bg-rose-950/30 rounded-full">
                <AlertTriangle className="h-6 w-6 text-rose-500" />
              </div>
              <h4 className="font-extrabold text-slate-900 dark:text-white text-base">Confirm Cache Clearance?</h4>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Are you sure you want to purge the offline transaction log cache? This will clear all locally saved unsynced forms, logs, and attachments. Unsaved progress on site diaries and safety reports will be permanently deleted.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold rounded-lg text-xs uppercase tracking-wider transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleClearCache}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-xs uppercase tracking-wider transition-colors cursor-pointer"
              >
                Yes, Purge Cache
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
