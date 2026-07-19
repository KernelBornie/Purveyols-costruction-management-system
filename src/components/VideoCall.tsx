import React, { useEffect, useState } from 'react';
import { X, Video, Users, Copy, Check, MessageSquare, Mic, MicOff, VideoOff, Share2, HelpCircle } from 'lucide-react';
import { User } from '../types';

interface VideoCallProps {
  currentUserId: string;
  currentUserName: string;
  onClose: () => void;
  initialInvitedIds?: string[];
}

interface ActiveMeetingObj {
  id: string;
  hostId: string;
  hostName: string;
  roomName: string;
  meetingUrl: string;
  title: string;
  createdAt: string;
}

export default function VideoCall({ currentUserId, currentUserName, onClose, initialInvitedIds }: VideoCallProps) {
  const [meeting, setMeeting] = useState<ActiveMeetingObj | null>(null);
  const [copied, setCopied] = useState(false);
  const [staff, setStaff] = useState<User[]>([]);
  const [invited, setInvited] = useState<Record<string, boolean>>({});

  useEffect(() => {
    // 1. Fetch available staff to invite
    const loadStaff = async () => {
      try {
        const res = await fetch('/api/state');
        if (res.ok) {
          const data = await res.json();
          if (data && data.users) {
            setStaff(data.users.filter((u: User) => u.id !== currentUserId));
          }
        }
      } catch (err) {
        console.error('Error fetching staff for meeting:', err);
      }
    };
    loadStaff();

    // 2. Register meeting in the backend
    const registerMeeting = async () => {
      try {
        const room = `PURVEYOLS-Room-${Math.floor(1000 + Math.random() * 9000)}`;
        const res = await fetch('/api/meetings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            hostId: currentUserId,
            hostName: currentUserName,
            roomName: room,
            meetingUrl: `https://meet.jit.si/${room}`,
            title: `Site Coordination Live Session - Host: ${currentUserName}`
          })
        });
        if (res.ok) {
          const data = await res.json();
          setMeeting(data);

          if (initialInvitedIds && initialInvitedIds.length > 0) {
            const initialInvitedMap: Record<string, boolean> = {};
            initialInvitedIds.forEach(id => {
              initialInvitedMap[id] = true;
            });
            setInvited(initialInvitedMap);

            try {
              const stateRes = await fetch('/api/state');
              if (stateRes.ok) {
                const dbState = await stateRes.json();
                dbState.notifications = dbState.notifications || [];
                
                initialInvitedIds.forEach((id, idx) => {
                  dbState.notifications.unshift({
                    id: `not-${Date.now()}-${idx}`,
                    title: 'Incoming Video Sync Invite',
                    message: `${currentUserName} has requested your immediate presence in the live site video room: "${room}".`,
                    type: 'warning',
                    timestamp: new Date().toLocaleString(),
                    read: false
                  });
                });

                await fetch('/api/reset', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(dbState)
                });
              }
            } catch (err) {
              console.error('Failed to trigger initial notifications:', err);
            }
          }
        }
      } catch (err) {
        console.error('Error registering meeting:', err);
      }
    };
    registerMeeting();

    return () => {
      // Unregister meeting on close
      if (meeting) {
        fetch(`/api/meetings/${meeting.id}`, { method: 'DELETE' }).catch(err => {
          console.error('Cleanup meeting error:', err);
        });
      }
    };
  }, []);

  const handleCopy = () => {
    if (!meeting) return;
    navigator.clipboard.writeText(meeting.meetingUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleInviteStaff = async (staffId: string, staffName: string) => {
    setInvited(prev => ({ ...prev, [staffId]: true }));
    // Trigger notification by writing to standard notifications in DB!
    try {
      const res = await fetch('/api/state');
      if (res.ok) {
        const dbState = await res.json();
        const notification = {
          id: `not-${Date.now()}`,
          title: 'Incoming Video Sync Invite',
          message: `${currentUserName} has requested your immediate presence in the live site video room: "${meeting?.roomName || 'General Sync'}".`,
          type: 'warning',
          timestamp: new Date().toLocaleString(),
          read: false
        };
        dbState.notifications = dbState.notifications || [];
        dbState.notifications.unshift(notification);
        
        // Write back
        await fetch('/api/reset', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(dbState)
        });
      }
    } catch (err) {
      console.error('Failed to trigger notification for staff:', err);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-slate-950 rounded-[32px] w-full max-w-5xl aspect-video border border-slate-800 overflow-hidden shadow-2xl flex flex-col md:flex-row ring-1 ring-white/5">
        
        {/* Conference Screen (Iframe Container) */}
        <div className="flex-1 bg-slate-900 relative flex flex-col">
          {meeting ? (
            <iframe
              src={`${meeting.meetingUrl}#userInfo.displayName="${currentUserName}"&config.startWithAudioMuted=true&config.startWithVideoMuted=false`}
              allow="camera; microphone; display-capture; autoplay; clipboard-write"
              className="w-full h-full border-0 rounded-t-[28px] md:rounded-l-[28px] md:rounded-tr-none bg-slate-950"
              title="Jitsi Meet Call Room"
            />
          ) : (
            <div className="flex-1 flex flex-col justify-center items-center text-center space-y-4">
              <div className="h-10 w-10 rounded-full border-4 border-slate-800 border-t-sky-500 animate-spin"></div>
              <p className="text-xs text-slate-400 font-mono">PROVISIONING JITSI MULTIPARTY TUNNEL...</p>
            </div>
          )}

          {/* Fallback info when iframe is rendered */}
          <div className="absolute bottom-4 left-4 right-4 bg-slate-900/80 backdrop-blur-xs py-2 px-3.5 rounded-2xl border border-white/5 flex items-center justify-between text-xs text-slate-300">
            <span className="font-mono text-[10px] text-sky-400">Secure Live Connection via meet.jit.si</span>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopy}
                className="py-1 px-3 bg-sky-500 hover:bg-sky-600 text-slate-950 font-bold rounded-lg text-[10px] cursor-pointer flex items-center gap-1 transition-colors"
              >
                {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copied ? 'Copied' : 'Copy Call Link'}
              </button>
            </div>
          </div>
        </div>

        {/* Meeting Workspace Sidebar */}
        <div className="w-full md:w-80 bg-slate-950 p-5 border-t md:border-t-0 md:border-l border-slate-800 flex flex-col justify-between">
          
          <div className="space-y-5 flex-1 overflow-y-auto">
            {/* Header */}
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-rose-500 font-mono text-[9px] uppercase tracking-wider font-bold">
                  <div className="h-1.5 w-1.5 bg-rose-500 rounded-full animate-ping"></div>
                  Call In Progress
                </div>
                <h3 className="font-bold text-sm text-slate-100">Video Sync Station</h3>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 hover:bg-slate-800 rounded-xl text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <p className="text-[10px] text-slate-400 leading-relaxed font-medium">
              You are broadcasting live. Staff members invited below will receive a high-alert notification instantly in their workspace console.
            </p>

            {/* Invite Staff Segment */}
            <div className="space-y-3">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-sky-400" />
                Invite Workspace Staff
              </span>

              <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1">
                {staff.map(usr => (
                  <div key={usr.id} className="flex justify-between items-center bg-slate-900 border border-slate-850 p-2.5 rounded-xl text-xs">
                    <div>
                      <p className="font-bold text-slate-200">{usr.name}</p>
                      <p className="text-[9px] text-slate-400 uppercase tracking-wider font-semibold">{usr.role}</p>
                    </div>
                    <button
                      onClick={() => handleInviteStaff(usr.id, usr.name)}
                      disabled={invited[usr.id]}
                      className={`px-2.5 py-1.5 rounded-lg text-[9px] font-bold cursor-pointer transition-all ${
                        invited[usr.id]
                          ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
                          : 'bg-sky-500 hover:bg-sky-600 text-slate-950 font-bold'
                      }`}
                    >
                      {invited[usr.id] ? 'Invited ✓' : 'Invite'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

          </div>

          <div className="border-t border-slate-850 pt-4 mt-4">
            <button
              onClick={onClose}
              className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-rose-600/10"
            >
              <VideoOff className="h-4 w-4" />
              Terminate Call Session
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}
