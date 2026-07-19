import React, { useState, useEffect } from 'react';
import { Mail, Send, Inbox, Shield, Lock, Unlock, Trash2, Key, RefreshCw, Eye, EyeOff, UserCheck, MessageSquare } from 'lucide-react';
import { User } from '../types';

interface PrivateMessagesProps {
  currentUserId: string;
  currentUserName: string;
}

interface Message {
  _id: string;
  from: { _id: string; name: string };
  to: { _id: string; name: string };
  subject: string;
  content: string;
  encrypted: boolean;
  read: boolean;
  createdAt: string;
}

// ==================== WEB CRYPTO E2E HELPER UTILITIES ====================

// Derives a PBKDF2 key from a passphrase and encrypts plaintext using AES-GCM 256
async function encryptMessageGCM(plaintext: string, passphrase: string): Promise<string> {
  try {
    const enc = new TextEncoder();
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const iv = window.crypto.getRandomValues(new Uint8Array(12));

    const keyMaterial = await window.crypto.subtle.importKey(
      "raw",
      enc.encode(passphrase),
      { name: "PBKDF2" },
      false,
      ["deriveKey"]
    );

    const key = await window.crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt,
        iterations: 100000,
        hash: "SHA-256"
      },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt"]
    );

    const ciphertext = await window.crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      enc.encode(plaintext)
    );

    // Combine Salt, IV, and Ciphertext into a single Base64 encoded payload
    const saltHex = Array.from(salt).map(b => b.toString(16).padStart(2, '0')).join('');
    const ivHex = Array.from(iv).map(b => b.toString(16).padStart(2, '0')).join('');
    const ciphertextBase64 = btoa(String.fromCharCode(...new Uint8Array(ciphertext)));

    return JSON.stringify({ salt: saltHex, iv: ivHex, ciphertext: ciphertextBase64 });
  } catch (e) {
    console.error('Encryption failure:', e);
    throw new Error('E2E Cryptographic setup failed.');
  }
}

// Decrypts ciphertext derived from the above format
async function decryptMessageGCM(encryptedPayloadJson: string, passphrase: string): Promise<string> {
  try {
    const payload = JSON.parse(encryptedPayloadJson);
    if (!payload.salt || !payload.iv || !payload.ciphertext) {
      throw new Error("Invalid payload format");
    }

    const enc = new TextEncoder();
    const dec = new TextDecoder();

    // Reconstruct salt and IV Uint8Arrays
    const salt = new Uint8Array((payload.salt.match(/.{1,2}/g) || []).map((byte: string) => parseInt(byte, 16)));
    const iv = new Uint8Array((payload.iv.match(/.{1,2}/g) || []).map((byte: string) => parseInt(byte, 16)));

    // Reconstruct ciphertext buffer
    const rawCiphertext = Uint8Array.from(atob(payload.ciphertext), c => c.charCodeAt(0));

    const keyMaterial = await window.crypto.subtle.importKey(
      "raw",
      enc.encode(passphrase),
      { name: "PBKDF2" },
      false,
      ["deriveKey"]
    );

    const key = await window.crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt,
        iterations: 100000,
        hash: "SHA-256"
      },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"]
    );

    const decryptedBuffer = await window.crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      key,
      rawCiphertext
    );

    return dec.decode(decryptedBuffer);
  } catch (e) {
    console.error('Decryption failure:', e);
    throw new Error('Decryption Failed. Verify passphrase.');
  }
}

export default function PrivateMessages({ currentUserId, currentUserName }: PrivateMessagesProps) {
  const [tab, setTab] = useState<'inbox' | 'sent' | 'compose'>('inbox');
  const [messages, setMessages] = useState<Message[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // Form Fields
  const [recipientId, setRecipientId] = useState('');
  const [subject, setSubject] = useState('');
  const [content, setContent] = useState('');
  const [encryptEnabled, setEncryptEnabled] = useState(true);
  const [passphrase, setPassphrase] = useState('Purveyols-E2E-Secure-Key'); // Default secure key

  // Decryption States
  const [decryptPassphrase, setDecryptPassphrase] = useState('Purveyols-E2E-Secure-Key');
  const [decryptedContents, setDecryptedContents] = useState<Record<string, string>>({});
  const [decryptionErrors, setDecryptionErrors] = useState<Record<string, string>>({});
  const [showPassKey, setShowPassKey] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/state');
      if (res.ok) {
        const dbState = await res.json();
        setUsers((dbState.users || []).filter((u: User) => u.id !== currentUserId));
      }

      // Load inbox/sent based on active tab
      const messagesPath = tab === 'sent' ? `/api/private-messages/sent?userId=${currentUserId}` : `/api/private-messages?userId=${currentUserId}`;
      const messagesRes = await fetch(messagesPath);
      if (messagesRes.ok) {
        setMessages(await messagesRes.json());
      }
    } catch (err) {
      console.error('Error loading private messages:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tab !== 'compose') {
      loadData();
    }
  }, [tab]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientId || !content) return;

    setLoading(true);
    try {
      let finalContent = content;
      if (encryptEnabled) {
        finalContent = await encryptMessageGCM(content, passphrase);
      }

      const res = await fetch('/api/private-messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: recipientId,
          from: currentUserId,
          subject,
          content: finalContent,
          encrypted: encryptEnabled
        })
      });

      if (res.ok) {
        // Clear fields and go to sent tab
        setRecipientId('');
        setSubject('');
        setContent('');
        setTab('sent');
      }
    } catch (err) {
      console.error('Error sending private message:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (msgId: string) => {
    try {
      await fetch(`/api/private-messages/${msgId}/read`, { method: 'PUT' });
      setMessages(prev => prev.map(m => m._id === msgId ? { ...m, read: true } : m));
    } catch (err) {
      console.error('Failed to mark read:', err);
    }
  };

  const handleDeleteMessage = async (msgId: string) => {
    if (!confirm('Are you sure you want to delete this secure transmission?')) return;
    try {
      const res = await fetch(`/api/private-messages/${msgId}`, { method: 'DELETE' });
      if (res.ok) {
        setMessages(prev => prev.filter(m => m._id !== msgId));
      }
    } catch (err) {
      console.error('Failed to delete transmission:', err);
    }
  };

  const handleDecryptMessage = async (msgId: string, encryptedData: string) => {
    try {
      setDecryptionErrors(prev => ({ ...prev, [msgId]: '' }));
      const plaintext = await decryptMessageGCM(encryptedData, decryptPassphrase);
      setDecryptedContents(prev => ({ ...prev, [msgId]: plaintext }));
      handleMarkAsRead(msgId);
    } catch (err: any) {
      setDecryptionErrors(prev => ({ ...prev, [msgId]: 'Incorrect encryption passphrase.' }));
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
      
      {/* Inbox Sub-Navigation Menu */}
      <div className="lg:col-span-1 bg-white border border-slate-150 rounded-2xl p-4.5 space-y-4 shadow-xs h-fit">
        <div className="flex items-center gap-1.5 border-b border-slate-100 pb-3">
          <Shield className="h-4.5 w-4.5 text-sky-600 animate-pulse" />
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">E2E Secure Mailroom</span>
        </div>

        <div className="flex flex-col gap-1.5 text-xs font-medium">
          <button
            onClick={() => setTab('inbox')}
            className={`w-full text-left p-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-between ${
              tab === 'inbox' ? 'bg-sky-50 text-sky-700 font-bold border border-sky-100' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <span className="flex items-center gap-2">
              <Inbox className="h-4 w-4" />
              Secure Inbox
            </span>
          </button>

          <button
            onClick={() => setTab('sent')}
            className={`w-full text-left p-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-between ${
              tab === 'sent' ? 'bg-sky-50 text-sky-700 font-bold border border-sky-100' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <span className="flex items-center gap-2">
              <Send className="h-4 w-4" />
              Sent Ledger
            </span>
          </button>

          <button
            onClick={() => setTab('compose')}
            className={`w-full text-left p-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-between ${
              tab === 'compose' ? 'bg-sky-50 text-sky-700 font-bold border border-sky-100' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <span className="flex items-center gap-2">
              <Mail className="h-4 w-4" />
              Compose Secure Mail
            </span>
          </button>
        </div>

        {/* Global Encryption Passkey configuration */}
        <div className="border-t border-slate-100 pt-4 space-y-3">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <Key className="h-3.5 w-3.5" />
            E2E Passphrase
          </span>
          <div className="flex gap-1.5">
            <input
              type={showPassKey ? "text" : "password"}
              value={decryptPassphrase}
              onChange={(e) => {
                setDecryptPassphrase(e.target.value);
                setPassphrase(e.target.value);
              }}
              className="flex-1 bg-slate-50 border border-slate-200 text-slate-800 rounded-lg px-2.5 py-1.5 text-[10px] font-mono focus:outline-none"
              placeholder="Private symmetric key..."
            />
            <button
              onClick={() => setShowPassKey(!showPassKey)}
              className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg transition-colors cursor-pointer"
            >
              {showPassKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          </div>
          <p className="text-[9px] text-slate-400 leading-normal font-medium">
            PBKDF2 Derived AES-256-GCM symmetric decryption occurs entirely in-browser. Passphrases are never sent to our servers.
          </p>
        </div>
      </div>

      {/* Primary Mail Content Panel */}
      <div className="lg:col-span-3">
        {loading ? (
          <div className="bg-white border border-slate-150 rounded-2xl p-12 text-center flex flex-col justify-center items-center shadow-xs">
            <RefreshCw className="h-6 w-6 text-sky-500 animate-spin" />
            <p className="text-[10px] text-slate-400 font-mono mt-3">SYNCHRONIZING ENCRYPTED TUNNEL...</p>
          </div>
        ) : tab === 'compose' ? (
          <form onSubmit={handleSendMessage} className="bg-white border border-slate-150 rounded-2xl p-5 space-y-4 shadow-xs">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-3 flex items-center gap-1.5">
              <Lock className="h-4 w-4 text-sky-600" />
              Compose End-To-End Encrypted Message
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Secure Recipient</label>
                <select
                  required
                  value={recipientId}
                  onChange={(e) => setRecipientId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2.5 text-xs focus:outline-none"
                >
                  <option value="">-- Choose recipient staff --</option>
                  {users.map(usr => (
                    <option key={usr.id} value={usr.id}>{usr.name} ({usr.role.toUpperCase()})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Cryptographic Subject</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Subject of transmission"
                  className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-2.5 text-xs focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Secret Message Contents</label>
              <textarea
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Type your sensitive coordination message here. It will be encrypted immediately prior to transmit..."
                className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-lg p-3 text-xs h-36 focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>

            <div className="flex justify-between items-center bg-slate-50 p-4 rounded-xl border border-slate-150">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="encryptToggle"
                  checked={encryptEnabled}
                  onChange={(e) => setEncryptEnabled(e.target.checked)}
                  className="rounded-md border-slate-300 text-sky-500 focus:ring-sky-500 cursor-pointer h-4 w-4"
                />
                <label htmlFor="encryptToggle" className="text-[11px] font-bold text-slate-700 uppercase tracking-wider cursor-pointer">
                  Encrypt transmission with symmetric AES-256
                </label>
              </div>
              <button
                type="submit"
                className="bg-sky-500 hover:bg-sky-600 text-slate-950 font-bold px-5 py-2.5 rounded-xl text-xs flex items-center gap-2 cursor-pointer shadow-md shadow-sky-500/10 transition-colors"
              >
                <Send className="h-3.5 w-3.5" />
                Transmit Encrypted Message
              </button>
            </div>
          </form>
        ) : (
          <div className="bg-white border border-slate-150 rounded-2xl overflow-hidden shadow-xs">
            <div className="p-4 bg-slate-50 border-b border-slate-150 flex justify-between items-center">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                {tab === 'inbox' ? 'Private Inbox Ledger' : 'Outbox Ledger'}
              </span>
              <span className="text-[10px] bg-slate-200 text-slate-700 px-2.5 py-0.5 rounded-full font-mono">
                {messages.length} Secure Transmissions
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {messages.length === 0 ? (
                <div className="p-12 text-center text-slate-400 text-xs">No secure transmissions available in this ledger.</div>
              ) : (
                messages.map(msg => {
                  const isEncrypted = msg.encrypted;
                  const isDecrypted = !!decryptedContents[msg._id];
                  const shownContent = isDecrypted ? decryptedContents[msg._id] : msg.content;
                  const decError = decryptionErrors[msg._id];

                  return (
                    <div key={msg._id} className={`p-5 transition-colors ${!msg.read && tab === 'inbox' ? 'bg-sky-50/25' : 'hover:bg-slate-50/50'}`}>
                      <div className="flex justify-between items-start">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-800 text-xs">{msg.subject}</span>
                            {isEncrypted && (
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[8px] font-bold border ${
                                isDecrypted
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                                  : 'bg-amber-50 text-amber-700 border-amber-100 animate-pulse'
                              }`}>
                                {isDecrypted ? <Unlock className="h-2 w-2" /> : <Lock className="h-2 w-2" />}
                                {isDecrypted ? 'DECRYPTED' : 'ENCRYPTED'}
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-500 font-mono">
                            {tab === 'inbox' ? `Sender: ${msg.from.name}` : `Recipient: ${msg.to.name}`} | Date: {new Date(msg.createdAt).toLocaleString()}
                          </p>
                        </div>

                        <button
                          onClick={() => handleDeleteMessage(msg._id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      {/* Content Section */}
                      <div className="mt-3">
                        {isEncrypted && !isDecrypted ? (
                          <div className="bg-slate-950 p-4 rounded-xl border border-slate-900 flex flex-col items-center justify-center text-center space-y-3">
                            <Lock className="h-6 w-6 text-amber-500" />
                            <div>
                              <p className="text-[10px] text-amber-400 font-mono">CIPHERTEXT SYMMETRICALLY PROTECTED</p>
                              <p className="text-[9px] text-slate-500 font-mono truncate max-w-[280px] md:max-w-[480px] mt-1">{msg.content}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDecryptMessage(msg._id, msg.content)}
                              className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg text-[10px] cursor-pointer flex items-center gap-1.5 transition-colors"
                            >
                              <Unlock className="h-3 w-3" />
                              Decrypt in Browser
                            </button>
                            {decError && <p className="text-[9px] text-rose-400 font-bold">{decError}</p>}
                          </div>
                        ) : (
                          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 text-slate-700 text-xs leading-relaxed font-sans font-medium whitespace-pre-wrap select-text">
                            {shownContent}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
