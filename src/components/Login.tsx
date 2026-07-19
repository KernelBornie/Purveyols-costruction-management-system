// src/components/Login.tsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Building2, ArrowRight, AlertCircle, Fingerprint, Eye, EyeOff } from 'lucide-react';
import { User } from '../types';

interface LoginProps {
  users: User[];
  onLogin: (user: User) => void;
}

export default function Login({ users, onLogin }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isBiometric, setIsBiometric] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanSuccess, setScanSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const navigate = useNavigate();

  const handleFailedAttempt = (emailAttempted: string) => {
    const attemptsKey = 'pvl_failed_attempts';
    const currentAttempts = parseInt(localStorage.getItem(attemptsKey) || '0', 10) + 1;
    localStorage.setItem(attemptsKey, currentAttempts.toString());

    const userAgent = navigator.userAgent;
    const ip = localStorage.getItem('pvl_client_ip') || '127.0.0.1';
    const fingerprint = `${userAgent} | Screen: ${window.screen.width}x${window.screen.height} | TZ: ${Intl.DateTimeFormat().resolvedOptions().timeZone}`;

    // Log the failed authentication event
    fetch('/api/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetType: 'security',
        targetId: 'sec_brute_force',
        action: 'unauthorized_attempt',
        details: `🚨 failed login attempt #${currentAttempts} for profile/email: "${emailAttempted}". Fingerprint: ${fingerprint} | IP: ${ip}`,
        user: { id: 'auth-fail', name: emailAttempted, role: 'view-only user' }
      })
    }).catch(() => {});

    if (currentAttempts >= 3) {
      // Trigger a 'Security Alert' notification in the system
      fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: '🚨 Security Alert: Repeated Failed Logins',
          message: `Repeated failed authentication attempts detected for login email "${emailAttempted}". Threat signature recorded in Compliance Audit Trail.`,
          type: 'error'
        })
      }).catch(() => {});
    }
  };

  const handleSignIn = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);

    // Honeypot Field Check
    if (honeypot.trim()) {
      const userAgent = navigator.userAgent;
      const ip = localStorage.getItem('pvl_client_ip') || '127.0.0.1';
      const details = `🚨 DEFLECTED: Automated bot honeypot submission detected in Login Form. User Agent: ${userAgent}`;
      
      // Log bot interaction to Compliance Audit Trail
      fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetType: 'security',
          targetId: 'sec_api_probe',
          action: 'honeypot_block',
          details,
          user: { id: 'bot-detected', name: 'Scammer Bot', role: 'system-security' }
        })
      }).catch(() => {});

      // Trigger a 'Security Alert' notification in the system
      fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: '🚨 Security Alert: Honeypot Tripped',
          message: 'Automated bot crawler honeypot submission was intercepted on the login page. Origin IP range quarantined.',
          type: 'error'
        })
      }).catch(() => {});

      setError('System security validation failed. Connection terminated.');
      return;
    }

    const emailToAuth = email.trim();
    const passToAuth = password.trim();

    if (!emailToAuth) {
      setError('Please enter a valid email address.');
      return;
    }

    // Find user by email
    const matchedUser = users.find(
      (u) => u.email.toLowerCase() === emailToAuth.toLowerCase()
    );

    if (!matchedUser) {
      handleFailedAttempt(emailToAuth);
      setError('No account found with this email address.');
      return;
    }

    // Validate password
    if (!passToAuth) {
      setError('Please enter your password.');
      return;
    }

    if (matchedUser.password && matchedUser.password !== passToAuth) {
      handleFailedAttempt(emailToAuth);
      setError('Incorrect password. Please try again.');
      return;
    }

    // Determine role (from user object)
    const userRole = matchedUser.role;

    // Biometric flow (only for director/finance officer)
    if (isBiometric) {
      const isAuthorizedRole = 
        userRole && 
        (['director', 'finance officer', 'Finance Officer', 'director_role'].some(role => 
          userRole.toString().toLowerCase().includes(role.toLowerCase())
        ));
      if (!isAuthorizedRole) {
        setError('Biometric Access Denied: Fingerprint authentication is restricted to Director and Finance Officer roles.');
        return;
      }
      setIsScanning(true);
      setError(null);
      setTimeout(() => {
        setIsScanning(false);
        setScanSuccess(true);
        setTimeout(() => {
          completeLogin(matchedUser);
        }, 800);
      }, 2000);
    } else {
      completeLogin(matchedUser);
    }
  };

  const completeLogin = (user: User) => {
    localStorage.removeItem('pvl_failed_attempts');
    // Remove password from user object before storing in state
    const { password, ...safeUser } = user;
    onLogin(safeUser as User);
    navigate('/');
  };

  const handleForgotPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) {
      setError('Please enter your email address.');
      return;
    }
    setResetSent(true);
    setTimeout(() => {
      setShowForgotPassword(false);
      setResetEmail('');
      setResetSent(false);
      alert(`Password reset link sent to ${resetEmail} (simulated).`);
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-between relative overflow-hidden font-sans">
      <div className="absolute top-0 left-0 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl translate-x-1/2 translate-y-1/2 pointer-events-none" />

      <header className="p-6 flex items-center justify-between z-10 shrink-0 border-b border-slate-900/50 bg-slate-950/80 backdrop-blur-md">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-gradient-to-tr from-sky-500 to-sky-400 rounded-lg text-slate-950 shadow-md shadow-sky-500/10">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <span className="font-extrabold text-base tracking-wider text-slate-100 block">PURVEYOLS</span>
            <span className="text-[10px] text-slate-400 font-mono tracking-widest block uppercase">Contractors ERP</span>
          </div>
        </div>
        <div className="flex items-center space-x-2 text-[10px] font-mono font-bold text-emerald-400 bg-emerald-950/40 border border-emerald-900/50 px-3 py-1 rounded-full shadow-xs">
          <span className="h-1.5 w-1.5 bg-emerald-400 rounded-full animate-pulse"></span>
          <span>SECURE TERMINAL</span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6 z-10">
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md bg-slate-900/90 border border-slate-800 rounded-2xl shadow-2xl p-6 sm:p-8 backdrop-blur-md space-y-6"
        >
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="flex flex-col items-center space-y-1">
              <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-slate-950 to-slate-900 border border-slate-800 flex items-center justify-center shadow-inner group relative">
                <div className="absolute inset-0 border border-dashed border-sky-500/20 rounded-2xl animate-spin" style={{ animationDuration: '20s' }} />
                <div className="text-sky-400 font-extrabold text-xl font-mono tracking-tight flex items-center gap-0.5">
                  <span>P</span>
                  <span className="text-emerald-400">L</span>
                </div>
              </div>
              <span className="text-[10px] font-bold text-slate-500 tracking-wider uppercase font-mono">Purveyols Logo</span>
            </div>
            <div className="space-y-1.5">
              <h1 className="text-2xl font-bold text-slate-100 tracking-tight">Welcome Back</h1>
              <p className="text-xs text-slate-400 font-medium">Sign in to your account</p>
            </div>
          </div>

          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl flex items-start space-x-2.5 text-xs">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          <div className="flex items-center justify-between p-3 bg-slate-950/40 border border-slate-800 rounded-xl">
            <div className="flex items-center space-x-2.5">
              <Fingerprint className={`h-4 w-4 ${isBiometric ? 'text-sky-400' : 'text-slate-500'}`} />
              <div>
                <span className="block font-bold text-[10px] text-slate-300">Fingerprint Log In</span>
                <span className="block text-[8px] text-slate-500 uppercase font-mono font-bold">Simulated Biometrics</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsBiometric(!isBiometric);
                setError(null);
              }}
              className={`w-10 h-6 flex items-center rounded-full p-0.5 cursor-pointer transition-colors ${
                isBiometric ? 'bg-sky-500' : 'bg-slate-800'
              }`}
            >
              <div
                className={`bg-slate-950 w-5 h-5 rounded-full shadow-md transform duration-200 ease-in-out ${
                  isBiometric ? 'translate-x-4 bg-white' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <form onSubmit={handleSignIn} className="space-y-4">
            {/* Honeypot field - invisible to human users but filled by automated scripts/bots */}
            <div style={{ position: 'absolute', opacity: 0, left: '-9999px', top: '-9999px', height: 0, width: 0, overflow: 'hidden', zIndex: -1 }}>
              <label htmlFor="user_confirm_middle">Do not fill this field if you are human</label>
              <input 
                id="user_confirm_middle" 
                type="text" 
                name="user_confirm_middle" 
                value={honeypot} 
                onChange={(e) => setHoneypot(e.target.value)} 
                autoComplete="off"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Email Address</label>
              <div className="relative">
                <input
                  type="email"
                  placeholder="your@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl py-3 px-4 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500 font-mono placeholder-slate-600 font-medium transition-all"
                />
              </div>
            </div>

            {!isBiometric ? (
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Password</label>
                  <button
                    type="button"
                    onClick={() => setShowForgotPassword(true)}
                    className="text-[10px] text-sky-400 hover:text-sky-300 font-medium transition-colors"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl py-3 px-4 pr-12 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500 font-mono placeholder-slate-600 font-medium transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-3 flex items-center text-slate-400 hover:text-slate-200 transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Biometric Verification Pad</label>
                <div 
                  onClick={() => !isScanning && !scanSuccess && handleSignIn()}
                  className={`relative h-32 bg-slate-950 border border-slate-800 rounded-xl flex flex-col items-center justify-center cursor-pointer overflow-hidden transition-all group ${
                    isScanning ? 'border-sky-500/40' : scanSuccess ? 'border-emerald-500/40 bg-emerald-950/10' : 'hover:border-slate-700'
                  }`}
                >
                  {isScanning && (
                    <motion.div 
                      initial={{ top: '10%' }}
                      animate={{ top: '85%' }}
                      transition={{ repeat: Infinity, repeatType: 'reverse', duration: 1.2, ease: 'easeInOut' }}
                      className="absolute left-0 right-0 h-0.5 bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.8)] z-10"
                    />
                  )}
                  <div className="relative z-0 flex flex-col items-center text-center p-4">
                    <Fingerprint className={`h-12 w-12 transition-colors duration-300 ${
                      isScanning ? 'text-sky-400 animate-pulse' : scanSuccess ? 'text-emerald-400 scale-105' : 'text-slate-600 group-hover:text-slate-400'
                    }`} />
                    <span className={`block font-bold text-[9px] mt-2 font-mono uppercase tracking-widest ${
                      isScanning ? 'text-sky-400' : scanSuccess ? 'text-emerald-400' : 'text-slate-500'
                    }`}>
                      {isScanning ? 'Scanning Biometrics...' : scanSuccess ? 'Verification Passed' : 'Tap Pad to Scan'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isScanning}
              className={`w-full text-slate-950 font-extrabold py-3 px-5 rounded-xl text-xs uppercase tracking-widest flex items-center justify-center space-x-2 shadow-lg transition-all cursor-pointer ${
                isScanning ? 'bg-sky-500/20 text-sky-400/40 cursor-not-allowed' : 'bg-sky-500 hover:bg-sky-600 shadow-sky-500/5 hover:scale-[1.01] active:scale-[0.99]'
              }`}
            >
              <span>{isBiometric ? (isScanning ? 'Verifying...' : 'Authenticate Biometric') : 'Sign In'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </motion.div>
      </main>

      <footer className="p-6 border-t border-slate-900 bg-slate-950 text-[10px] text-slate-500 text-center shrink-0 font-mono">
        © 2026 PURVEYOLS Contractors Ltd.
      </footer>

      {/* Forgot Password Modal */}
      {showForgotPassword && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold text-slate-100">Reset Password</h3>
              <button
                type="button"
                onClick={() => { setShowForgotPassword(false); setResetEmail(''); setResetSent(false); }}
                className="text-slate-400 hover:text-slate-200 transition-colors"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-slate-400">Enter your email address and we'll send you a password reset link.</p>
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl py-2.5 px-4 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500 font-mono"
                />
              </div>
              <button
                type="submit"
                disabled={resetSent}
                className="w-full bg-sky-500 hover:bg-sky-600 text-slate-950 font-bold py-2.5 rounded-xl text-xs uppercase tracking-wider transition-colors disabled:opacity-50"
              >
                {resetSent ? 'Sending...' : 'Send Reset Link'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}