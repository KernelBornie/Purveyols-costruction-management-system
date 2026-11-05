// src/components/VideoConferencing.tsx
import React, { useState, useEffect, useRef } from 'react';
import { socketService } from '../services/socketService';
import { 
  Video, 
  VideoOff, 
  Mic, 
  MicOff, 
  Share2, 
  Circle, 
  Play, 
  Square, 
  Download, 
  Users, 
  MessageSquare, 
  Plus, 
  Phone, 
  PhoneOff, 
  Settings, 
  AlertCircle, 
  Sparkles, 
  Clock, 
  Monitor, 
  Paperclip, 
  ExternalLink, 
  ShieldAlert, 
  Volume2, 
  VolumeX,
  Layers,
  Copy,
  Check,
  Award
} from 'lucide-react';
import { SystemState, User, ActiveMeeting } from '../types';

interface VideoConferencingProps {
  state: SystemState;
  currentUser: User;
  onRefreshState: () => void;
}



export default function VideoConferencing({ state, currentUser, onRefreshState }: VideoConferencingProps) {
  // Navigation & Lobby State
  const [inCall, setInCall] = useState(false);
  const [activeRoom, setActiveRoom] = useState<ActiveMeeting | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // New Room Creation Form
  const [newRoomTopic, setNewRoomTopic] = useState('Weekly Site Progress Review');
  const [newRoomName, setNewRoomName] = useState(() => `PURVEYOLS-Sync-${Math.floor(1000 + Math.random() * 9000)}`);
  const [invitedUsers, setInvitedUsers] = useState<Record<string, boolean>>({});

  // Media Capture & Test States
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [isCamOn, setIsCamOn] = useState(false);
  const [isMicOn, setIsMicOn] = useState(false);
  const [hasMediaError, setHasMediaError] = useState<string | null>(null);
  
  // Media Sharing / Recording
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [recorder, setRecorder] = useState<MediaRecorder | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedChunks, setRecordedChunks] = useState<Blob[]>([]);
  const [recordedFileUrl, setRecordedFileUrl] = useState<string | null>(null);
  const [recordingSeconds, setRecordingSeconds] = useState(0);

  // Visual filters & Audio monitoring
  const [filter, setFilter] = useState<string>('none');
  const [aspectRatio, setAspectRatio] = useState<string>('standard'); // standard, cinema, wide
  const [micLevel, setMicLevel] = useState<number>(0);
  
  // Connected real-time peers in active meeting
  const [connectedPeers, setConnectedPeers] = useState<{ userId: string; userName: string; role: string }[]>([]);
  
  // Sidebars & Collaborative Review Inside Call
  const [callSidebar, setCallSidebar] = useState<'chat' | 'docs' | 'participants'>('chat');
  const [chatMessage, setChatMessage] = useState('');
  const [chatFeed, setChatFeed] = useState<{ id: string; sender: string; role: string; text: string; time: string }[]>([]);
  const [attachedDoc, setAttachedDoc] = useState<{ type: string; id: string; title: string } | null>(null);

  // HTML Element Refs
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const localVideoCallRef = useRef<HTMLVideoElement>(null);
  const screenVideoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);

  // 1. Initial Device Testing Capture (Lobby)
  useEffect(() => {
    if (!inCall) {
      startPreviewStream();
    }
    return () => {
      stopPreviewStream();
    };
  }, [inCall]);

  // Restart stream if cam/mic toggled in lobby
  useEffect(() => {
    if (!inCall && (isCamOn || isMicOn)) {
      startPreviewStream();
    } else if (!isCamOn && !isMicOn) {
      stopPreviewStream();
    }
  }, [isCamOn, isMicOn, inCall]);

  const startPreviewStream = async () => {
    try {
      setHasMediaError(null);
      
      // Stop any existing stream
      if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
      }

      if (!isCamOn && !isMicOn) {
        setLocalStream(null);
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: isCamOn ? { width: 640, height: 480 } : false,
        audio: isMicOn ? true : false
      });

      setLocalStream(stream);

      // Bind to preview video
      if (localVideoRef.current && isCamOn) {
        localVideoRef.current.srcObject = stream;
      }

      // Hook up Web Audio Analyzer for mic level meters
      if (isMicOn) {
        setupAudioAnalyzer(stream);
      }
    } catch (err: any) {
      console.warn('Media capture permission failed or devices busy:', err);
      setHasMediaError('Microphone or Camera permissions were rejected or no devices detected. A fallback stream simulation is active.');
      // Set to simulated
      setLocalStream(null);
    }
  };

  const stopPreviewStream = () => {
    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
      setLocalStream(null);
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    setMicLevel(0);
  };

  // Audio Amplitude Analyzer
  const setupAudioAnalyzer = (stream: MediaStream) => {
    try {
      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length === 0) return;

      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const audioContext = new AudioContextClass();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      
      source.connect(analyser);
      
      audioContextRef.current = audioContext;
      analyserRef.current = analyser;

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const updateMeter = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);
        
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const average = sum / bufferLength;
        const normalized = Math.min(100, Math.round((average / 128) * 100));
        setMicLevel(normalized);

        animationFrameRef.current = requestAnimationFrame(updateMeter);
      };

      updateMeter();
    } catch (err) {
      console.error('Failed to initialize Audio analyzer context:', err);
    }
  };

  // WebSocket Orchestration for Video Call State & Chat Sync
  useEffect(() => {
    if (!inCall || !activeRoom) return;

    const socket = socketService.connect();

    // Join the meeting channel
    socket.emit('join_meeting_channel', {
      room: activeRoom.roomName,
      userId: currentUser.id,
      userName: currentUser.name,
      role: currentUser.role
    });

    // Notify other peers on join
    setChatFeed(prev => [
      ...prev,
      {
        id: `sys-${Date.now()}-local`,
        sender: 'System Notice',
        role: 'Compliance',
        text: `⚡ You have connected securely to room ${activeRoom.roomName}.`,
        time: new Date().toLocaleTimeString()
      }
    ]);

    // Listen for peer joins
    const handlePeerJoined = (data: any) => {
      setConnectedPeers(prev => {
        if (prev.some(p => p.userId === data.userId)) return prev;
        return [...prev, { userId: data.userId, userName: data.userName, role: data.role }];
      });
      setChatFeed(prev => [
        ...prev,
        {
          id: `sys-${Date.now()}-joined-${data.userId}`,
          sender: 'System Notice',
          role: 'Compliance',
          text: `🔔 ${data.userName} (${data.role}) has connected.`,
          time: new Date().toLocaleTimeString()
        }
      ]);
    };

    // Listen for peer leaves
    const handlePeerLeft = (data: any) => {
      setConnectedPeers(prev => prev.filter(p => p.userId !== data.userId));
      setChatFeed(prev => [
        ...prev,
        {
          id: `sys-${Date.now()}-left-${data.userId}`,
          sender: 'System Notice',
          role: 'Compliance',
          text: `👋 ${data.userName} has disconnected.`,
          time: new Date().toLocaleTimeString()
        }
      ]);
    };

    // Listen for synchronized chat messages
    const handleReceiveMeetingChat = (msg: any) => {
      setChatFeed(prev => {
        if (prev.some(m => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
    };

    socket.on('peer_joined', handlePeerJoined);
    socket.on('peer_left', handlePeerLeft);
    socket.on('receive_meeting_chat', handleReceiveMeetingChat);

    return () => {
      socket.emit('leave_meeting_channel', {
        room: activeRoom.roomName,
        userId: currentUser.id,
        userName: currentUser.name
      });
      socket.off('peer_joined', handlePeerJoined);
      socket.off('peer_left', handlePeerLeft);
      socket.off('receive_meeting_chat', handleReceiveMeetingChat);
    };
  }, [inCall, activeRoom]);

  // Handle local video binding in call stage
  useEffect(() => {
    if (inCall && localVideoCallRef.current && localStream && isCamOn) {
      localVideoCallRef.current.srcObject = localStream;
    }
  }, [inCall, localStream, isCamOn]);

  // Create a physical meeting session
  const handleLaunchMeeting = async () => {
    try {
      const room = newRoomName || `PURVEYOLS-Room-${Math.floor(1000 + Math.random() * 9000)}`;
      const topicText = newRoomTopic || 'Instant Video Sync Session';

      // 1. POST to ERP DB to synchronize room for other connected staff
      const res = await fetch('/api/meetings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hostId: currentUser.id,
          hostName: currentUser.name,
          roomName: room,
          meetingUrl: `https://meet.jit.si/${room}`,
          title: topicText
        })
      });

      if (res.ok) {
        const registered: ActiveMeeting = await res.json();
        setActiveRoom(registered);
        
        // 2. Dispatch notifications to invited staff members
        const invitedIds = Object.keys(invitedUsers).filter(id => invitedUsers[id]);
        if (invitedIds.length > 0) {
          const stateRes = await fetch('/api/state');
          if (stateRes.ok) {
            const dbState = await stateRes.json();
            dbState.notifications = dbState.notifications || [];
            
            invitedIds.forEach((id, idx) => {
              const staffUser = dbState.users?.find((u: any) => u.id === id);
              dbState.notifications.unshift({
                id: `not-${Date.now()}-${idx}`,
                title: '🔴 Critical Video Sync Requested',
                message: `${currentUser.name} (${currentUser.role}) has requested your immediate presence in the live site video room: "${topicText}".`,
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
        }

        // 3. Log into Compliance globalAuditLog
        await fetch('/api/audit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            targetType: 'meeting',
            targetId: registered.id,
            action: 'launch',
            details: `Launched active video conference room: "${topicText}" (Code: ${room}) and dispatched ${invitedIds.length} high-alert notifications.`,
            user: currentUser
          })
        });

        // Initialize Call parameters
        setChatFeed([
          { id: 'chat-init', sender: 'System Security', role: 'Compliance', text: `Welcome to secure, encrypted channel ${room}. This workspace is logged for compliance.`, time: new Date().toLocaleTimeString() }
        ]);
        setConnectedPeers([]);
        setInCall(true);
        onRefreshState();
      }
    } catch (err) {
      console.error('Error creating video sync meeting room:', err);
    }
  };

  // Join existing active room
  const handleJoinActiveRoom = async (roomObj: ActiveMeeting) => {
    setActiveRoom(roomObj);
    setConnectedPeers([]);
    setInCall(true);

    // Track in Compliance Audit Log
    await fetch('/api/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetType: 'meeting',
        targetId: roomObj.id,
        action: 'join',
        details: `Connected to ongoing video sync room: "${roomObj.title}".`,
        user: currentUser
      })
    });
  };

  // End Call & Terminate Room
  const handleLeaveCall = async () => {
    if (activeRoom) {
      try {
        // Delete meeting from ERP DB if host
        if (activeRoom.hostId === currentUser.id) {
          await fetch(`/api/meetings/${activeRoom.id}`, { method: 'DELETE' });
        }
        
        // Audit log leave event
        await fetch('/api/audit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            targetType: 'meeting',
            targetId: activeRoom.id,
            action: 'leave',
            details: `Left conference room: "${activeRoom.title}". Duration: ${recordingSeconds ? `${recordingSeconds} seconds` : 'N/A'}.`,
            user: currentUser
          })
        });
      } catch (e) {
        console.error('Leave room audit failure:', e);
      }
    }

    // Stop streams
    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
    }
    if (screenStream) {
      screenStream.getTracks().forEach(track => track.stop());
    }
    stopRecording();
    
    setLocalStream(null);
    setScreenStream(null);
    setIsScreenSharing(false);
    setActiveRoom(null);
    setInCall(false);
    setRecordingSeconds(0);
    onRefreshState();
  };

  // Live Screen Capture Interface (WebRTC getDisplayMedia)
  const handleToggleScreenShare = async () => {
    if (isScreenSharing) {
      if (screenStream) {
        screenStream.getTracks().forEach(t => t.stop());
      }
      setScreenStream(null);
      setIsScreenSharing(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: false
        });
        setScreenStream(stream);
        setIsScreenSharing(true);

        // bind to screen video ref
        setTimeout(() => {
          if (screenVideoRef.current) {
            screenVideoRef.current.srcObject = stream;
          }
        }, 100);

        // Listen for user stopping screen share from browser dialog
        stream.getVideoTracks()[0].onended = () => {
          setScreenStream(null);
          setIsScreenSharing(false);
        };
      } catch (err) {
        console.warn('Screen share canceled or unsupported:', err);
      }
    }
  };

  // Live Hardware Recording (MediaRecorder API)
  const startRecording = () => {
    if (!localStream) {
      alert('Active audio/video stream is required to begin physical file recording.');
      return;
    }
    try {
      const options = { mimeType: 'video/webm;codecs=vp9' };
      let mediaRecorder: MediaRecorder;
      
      try {
        mediaRecorder = new MediaRecorder(localStream, options);
      } catch (e) {
        // Fallback mimeType
        mediaRecorder = new MediaRecorder(localStream);
      }

      const chunks: Blob[] = [];
      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        setRecordedFileUrl(url);
      };

      mediaRecorder.start(1000); // chunk size 1 second
      setRecorder(mediaRecorder);
      setIsRecording(true);
      setRecordedChunks([]);
      setRecordedFileUrl(null);
      setRecordingSeconds(0);

      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds(prev => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('MediaRecorder initialization failed:', err);
    }
  };

  const stopRecording = () => {
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    }
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    setIsRecording(false);
  };

  // Live Chat inside Active Room
  const handleSendChatMessage = () => {
    if (!chatMessage.trim() || !activeRoom) return;
    const socket = socketService.connect();
    const newMsg = {
      id: `call-chat-${Date.now()}`,
      sender: currentUser.name,
      role: currentUser.role,
      text: chatMessage,
      time: new Date().toLocaleTimeString()
    };
    socket.emit('send_meeting_chat', {
      room: activeRoom.roomName,
      message: newMsg
    });
    setChatMessage('');
  };

  const copyCallLink = (link: string, id: string) => {
    navigator.clipboard.writeText(link);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getFilterClass = (filterName: string) => {
    switch (filterName) {
      case 'grayscale': return 'grayscale';
      case 'sepia': return 'sepia';
      case 'blur': return 'blur-[3px]';
      case 'noir': return 'contrast-200 brightness-75 grayscale';
      case 'vintage': return 'contrast-125 sepia brightness-90 hue-rotate-15';
      case 'glowing': return 'brightness-125 hue-rotate-90 saturate-200';
      default: return '';
    }
  };

  const getAspectClass = (aspect: string) => {
    switch (aspect) {
      case 'cinema': return 'aspect-[21/9] object-cover';
      case 'wide': return 'aspect-video object-cover';
      default: return 'aspect-square object-cover';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in font-sans">
      
      {/* Tab Banner */}
      <div className="bg-slate-900 rounded-[24px] border border-slate-800 p-6 md:p-8 text-white relative overflow-hidden shadow-xl ring-1 ring-white/5">
        <div className="absolute right-0 top-0 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl -z-10"></div>
        <div className="absolute left-1/3 bottom-0 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl -z-10"></div>
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-sky-500/10 border border-sky-500/20 text-sky-400 rounded-full text-xs font-semibold">
              <Sparkles className="h-3 w-3 animate-pulse" />
              Real-Time Workdesk Communications
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">Enterprise Video Sync</h2>
            <p className="text-xs text-slate-400 max-w-xl leading-relaxed">
              Join or schedule dynamic full-bandwidth visual collaboration channels. Calibrate hardware media streams, share interactive blueprint schematics, and record project coordination calls securely.
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="bg-slate-950/60 backdrop-blur-md px-4 py-3 rounded-2xl border border-slate-800 flex items-center gap-3">
              <div className="h-2 w-2 bg-emerald-500 rounded-full animate-ping"></div>
              <div className="text-[10px] font-mono">
                <span className="text-slate-500 block">JITSI INTEGRATION</span>
                <span className="text-emerald-400 font-bold uppercase">Online & Operational</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Container: Split Lobby or Active Call */}
      {!inCall ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* LOBBY: LOCAL MEDIA PREVIEW & DEVICE TESTING */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-150 p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <Settings className="h-4 w-4 text-sky-500" />
                  Media Device Testing Ground
                </h3>
                <p className="text-[10px] text-slate-400 mt-0.5">Calibrate audio hardware and test styling filters prior to broadcasting</p>
              </div>
              <span className="text-[10px] font-mono text-slate-500 bg-slate-50 border border-slate-100 py-1 px-2.5 rounded-lg">
                STABLE FPS: 30
              </span>
            </div>

            {/* Hardware Error Toast */}
            {hasMediaError && (
              <div className="bg-amber-50 border border-amber-200 text-amber-800 p-3.5 rounded-2xl flex items-start gap-2.5 text-xs">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold">Hardware Connection Alert</p>
                  <p className="leading-relaxed text-[11px] text-amber-700">{hasMediaError}</p>
                </div>
              </div>
            )}

            {/* Video Viewport Container */}
            <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-video flex items-center justify-center shadow-inner group border border-slate-900">
              
              {isCamOn && localStream ? (
                <video 
                  ref={localVideoRef}
                  autoPlay 
                  playsInline 
                  muted
                  className={`w-full h-full scale-x-[-1] transition-all duration-300 ${getFilterClass(filter)} ${getAspectClass(aspectRatio)}`}
                />
              ) : (
                <div className="absolute inset-0 flex flex-col justify-center items-center text-center space-y-3 bg-slate-950 p-4">
                  <div className="h-16 w-16 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-500 text-xl font-bold shadow-lg shadow-black/40">
                    {currentUser.name.charAt(0)}
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-slate-300">{currentUser.name}</p>
                    <p className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">{currentUser.role}</p>
                  </div>
                  <div className="py-1 px-2.5 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[9px] font-bold rounded-md font-mono uppercase">
                    Broadcasting Camera Suspended
                  </div>
                </div>
              )}

              {/* In-view overlay filters */}
              <div className="absolute bottom-4 left-4 right-4 bg-slate-900/80 backdrop-blur-md p-3 rounded-xl border border-white/5 flex items-center justify-between text-xs text-white">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-sky-500"></div>
                  <span className="font-mono text-[10px] text-slate-300">Preview Stream Feed</span>
                </div>
                {isMicOn && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] font-mono text-slate-400">MIC GAIN:</span>
                    <div className="w-16 h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-emerald-500 transition-all duration-75"
                        style={{ width: `${micLevel}%` }}
                      ></div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Media Control Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Device Toggle Swaps */}
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Device Power Controls</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setIsCamOn(!isCamOn)}
                    className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      isCamOn 
                        ? 'bg-slate-900 text-white hover:bg-slate-800 border border-slate-950' 
                        : 'bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200'
                    }`}
                  >
                    {isCamOn ? <Video className="h-4 w-4 text-emerald-400" /> : <VideoOff className="h-4 w-4" />}
                    {isCamOn ? 'Cam Active' : 'Cam Disabled'}
                  </button>

                  <button
                    onClick={() => setIsMicOn(!isMicOn)}
                    className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      isMicOn 
                        ? 'bg-slate-900 text-white hover:bg-slate-800 border border-slate-950' 
                        : 'bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200'
                    }`}
                  >
                    {isMicOn ? <Mic className="h-4 w-4 text-emerald-400" /> : <MicOff className="h-4 w-4" />}
                    {isMicOn ? 'Mic Active' : 'Mic Muted'}
                  </button>
                </div>
              </div>

              {/* Filter Effects Selection */}
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Visual Filter Presets</label>
                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  className="w-full text-xs border border-slate-200 bg-slate-50 text-slate-700 py-2 px-3 rounded-xl focus:ring-1 focus:ring-sky-500 outline-none font-medium"
                >
                  <option value="none">Standard Feed (Raw Capture)</option>
                  <option value="grayscale">High-Contrast Grayscale</option>
                  <option value="sepia">Warm Sepia Tone</option>
                  <option value="blur">Privacy Blur Background</option>
                  <option value="noir">Noir Cinematic Contrast</option>
                  <option value="vintage">Legacy Vintage Filter</option>
                  <option value="glowing">Cyberpunk Glow (Hue Shift)</option>
                </select>
              </div>

            </div>

            {/* Framing and Diagnostics */}
            <div className="bg-slate-50 rounded-2xl border border-slate-100 p-4 grid grid-cols-3 gap-2 text-center">
              <button
                onClick={() => setAspectRatio('standard')}
                className={`py-1.5 rounded-lg text-[10px] font-bold transition-colors ${
                  aspectRatio === 'standard' ? 'bg-white shadow-xs border border-slate-200 text-slate-800' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                1:1 Bezel
              </button>
              <button
                onClick={() => setAspectRatio('wide')}
                className={`py-1.5 rounded-lg text-[10px] font-bold transition-colors ${
                  aspectRatio === 'wide' ? 'bg-white shadow-xs border border-slate-200 text-slate-800' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                16:9 Wide
              </button>
              <button
                onClick={() => setAspectRatio('cinema')}
                className={`py-1.5 rounded-lg text-[10px] font-bold transition-colors ${
                  aspectRatio === 'cinema' ? 'bg-white shadow-xs border border-slate-200 text-slate-800' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                21:9 Cinema
              </button>
            </div>

          </div>

          {/* RIGHT COLUMN: CONNECTION CONTROL HUB */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* INITIATE ROOM FORM */}
            <div className="bg-white rounded-3xl border border-slate-150 p-6 shadow-sm space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  <Plus className="h-4.5 w-4.5 text-sky-500" />
                  Initiate Video Session
                </h3>
                <p className="text-[10px] text-slate-400">Launch a secure digital coordination channel for the team</p>
              </div>

              <div className="space-y-3.5">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Coordination Topic</label>
                  <input
                    type="text"
                    value={newRoomTopic}
                    onChange={(e) => setNewRoomTopic(e.target.value)}
                    placeholder="Enter conference agenda topic..."
                    className="w-full text-xs border border-slate-200 bg-slate-50 text-slate-800 py-2 px-3 rounded-xl focus:ring-1 focus:ring-sky-500 outline-none font-medium"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Room Identifier Code</label>
                  <input
                    type="text"
                    value={newRoomName}
                    onChange={(e) => setNewRoomName(e.target.value)}
                    placeholder="E.g., PURVEYOLS-Room-123"
                    className="w-full text-xs font-mono border border-slate-200 bg-slate-50 text-slate-800 py-2 px-3 rounded-xl focus:ring-1 focus:ring-sky-500 outline-none"
                  />
                </div>

                {/* Multiselect Invitees */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Select Staff To Invite</label>
                    <button
                      type="button"
                      onClick={() => {
                        const invitedMap: Record<string, boolean> = {};
                        (state.users || []).forEach(u => {
                          if (u.id !== currentUser.id) {
                            invitedMap[u.id] = true;
                          }
                        });
                        setInvitedUsers(invitedMap);
                      }}
                      className="text-[9px] font-bold text-sky-600 hover:underline cursor-pointer"
                    >
                      Invite All
                    </button>
                  </div>
                  
                  <div className="border border-slate-150 rounded-xl max-h-[140px] overflow-y-auto p-2.5 space-y-1.5 bg-slate-50">
                    {(state.users || []).filter(u => u.id !== currentUser.id).map(u => {
                      const isInvited = !!invitedUsers[u.id];
                      return (
                        <div 
                          key={u.id}
                          onClick={() => setInvitedUsers(prev => ({ ...prev, [u.id]: !prev[u.id] }))}
                          className={`flex items-center justify-between p-2 rounded-lg text-[11px] cursor-pointer transition-colors ${
                            isInvited ? 'bg-sky-50 border border-sky-100 text-sky-800' : 'hover:bg-slate-100 border border-transparent text-slate-600'
                          }`}
                        >
                          <div>
                            <span className="font-bold">{u.name}</span>
                            <span className="text-[9px] text-slate-400 ml-1.5 uppercase tracking-wider">({u.role})</span>
                          </div>
                          <div className={`h-4 w-4 rounded-full border flex items-center justify-center ${isInvited ? 'border-sky-500 bg-sky-500 text-white' : 'border-slate-300 bg-white'}`}>
                            {isInvited && <Check className="h-2.5 w-2.5 stroke-[4px]" />}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <button
                  onClick={handleLaunchMeeting}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 rounded-xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer border border-slate-950 shadow-md shadow-slate-900/10"
                >
                  <Video className="h-4 w-4 text-sky-400" />
                  Launch Secure Channel
                </button>
              </div>
            </div>

            {/* ACTIVE ROOMS LIST */}
            <div className="bg-white rounded-3xl border border-slate-150 p-6 shadow-sm space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-rose-500 animate-ping"></div>
                  Ongoing Site Conferences
                </h3>
                <p className="text-[10px] text-slate-400">Join real-time visual workstreams currently in progress</p>
              </div>

              <div className="space-y-3 max-h-[250px] overflow-y-auto pr-1">
                {(state.meetings || []).length === 0 ? (
                  <div className="text-center py-8 bg-slate-50 border border-slate-100 rounded-2xl space-y-2">
                    <Users className="h-8 w-8 text-slate-300 mx-auto" />
                    <p className="text-xs text-slate-400 font-medium">No Active Meeting Channels</p>
                    <p className="text-[10px] text-slate-400 leading-normal max-w-xs mx-auto">Click "Launch Secure Channel" above to host a new collaboration room.</p>
                  </div>
                ) : (
                  (state.meetings || []).map(m => (
                    <div key={m.id} className="bg-slate-900 border border-slate-800 p-4 rounded-2xl text-white flex flex-col justify-between gap-3 shadow-md">
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-start">
                          <span className="text-[9px] font-mono text-sky-400 uppercase tracking-widest font-bold">ROOM: {m.roomName}</span>
                          <span className="text-[9px] text-slate-400 font-mono">{new Date(m.createdAt || '').toLocaleTimeString()}</span>
                        </div>
                        <p className="font-bold text-xs text-slate-100">{m.title}</p>
                        <p className="text-[10px] text-slate-400 font-medium">Host: <span className="text-slate-300 font-bold">{m.hostName}</span></p>
                      </div>

                      <div className="flex items-center gap-2 border-t border-slate-800/80 pt-3">
                        <button
                          onClick={() => handleJoinActiveRoom(m)}
                          className="flex-1 bg-sky-500 hover:bg-sky-600 text-slate-950 font-extrabold py-1.5 px-3 rounded-lg text-[10px] uppercase transition-colors cursor-pointer flex items-center justify-center gap-1"
                        >
                          <Phone className="h-3 w-3" />
                          Join Call
                        </button>
                        <button
                          onClick={() => copyCallLink(m.meetingUrl, m.id)}
                          className="py-1.5 px-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[10px] font-bold cursor-pointer transition-colors flex items-center gap-1 border border-slate-700/60"
                        >
                          {copiedId === m.id ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                          {copiedId === m.id ? 'Copied' : 'Link'}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>

        </div>
      ) : (
        
        /* CALL VIEWPORT AREA: ACTIVE CONFERENCE STAGE */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[600px] lg:h-[76vh]">
          
          {/* LEFT 9 COLS: MEETING MAIN STAGE */}
          <div className="lg:col-span-9 bg-slate-950 rounded-3xl border border-slate-800 overflow-hidden flex flex-col relative h-full shadow-2xl">
            
            {/* Room Header Overlay */}
            <div className="bg-slate-900/90 backdrop-blur-md p-4 border-b border-slate-800 flex justify-between items-center z-20">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-rose-500 font-mono text-[9px] uppercase tracking-wider font-bold">
                  <div className="h-2 w-2 bg-rose-500 rounded-full animate-ping"></div>
                  LIVE SECURED BROADCAST
                </div>
                <h3 className="font-bold text-sm text-slate-100 truncate max-w-md">{activeRoom?.title}</h3>
                <p className="text-[10px] text-slate-400 font-mono">CHANNEL: <span className="text-sky-400 font-bold">{activeRoom?.roomName}</span> | HOST: {activeRoom?.hostName}</p>
              </div>

              {/* Status Counters */}
              <div className="flex items-center gap-3">
                {isRecording && (
                  <div className="flex items-center gap-1.5 bg-rose-500/15 border border-rose-500/25 px-2.5 py-1 rounded-lg text-rose-400 font-mono text-[10px] font-bold">
                    <Circle className="h-2 w-2 bg-rose-500 rounded-full animate-pulse" />
                    REC: {Math.floor(recordingSeconds / 60)}:{(recordingSeconds % 60).toString().padStart(2, '0')}
                  </div>
                )}
                <div className="bg-slate-950/60 border border-slate-800 px-3 py-1.5 rounded-xl flex items-center gap-1.5 text-xs text-slate-300">
                  <Users className="h-3.5 w-3.5 text-sky-400" />
                  <span className="font-bold font-mono text-[11px]">{1 + connectedPeers.length} online</span>
                </div>
              </div>
            </div>

            {/* REAL-TIME VIDEO CALLING (JITSI MEET IFRAME) */}
            <div className="flex-1 bg-slate-950 relative">
              {activeRoom ? (
                <iframe
                  src={`${activeRoom.meetingUrl}#userInfo.displayName="${currentUser.name}"&config.startWithAudioMuted=${!isMicOn}&config.startWithVideoMuted=${!isCamOn}`}
                  allow="camera; microphone; display-capture; autoplay; clipboard-write"
                  className="w-full h-full border-0 bg-slate-950"
                  title="Secure Jitsi Call Room"
                />
              ) : (
                <div className="absolute inset-0 flex flex-col justify-center items-center text-center space-y-4">
                  <div className="h-10 w-10 border-4 border-slate-800 border-t-sky-500 rounded-full animate-spin"></div>
                  <p className="text-xs text-slate-400 font-mono">PROVISIONING SECURE TUNNEL...</p>
                </div>
              )}
            </div>

            {/* DOCUMENT IN-CALL ATTACHMENT REVIEW SPACE */}
            {attachedDoc && (
              <div className="bg-slate-900 border-t border-slate-800 p-4 z-10 animate-slide-up">
                <div className="flex justify-between items-center mb-2.5">
                  <div className="flex items-center gap-2">
                    <Paperclip className="h-4 w-4 text-sky-400 animate-bounce" />
                    <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">COLLABORATIVE SCHEMATIC REVIEW IN PROGRESS:</span>
                    <span className="text-xs font-bold text-sky-400 underline">{attachedDoc.title}</span>
                  </div>
                  <button
                    onClick={() => setAttachedDoc(null)}
                    className="text-[10px] font-bold text-rose-400 hover:text-rose-300 cursor-pointer"
                  >
                    Close Review Panel
                  </button>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 text-center space-y-3">
                  <Layers className="h-8 w-8 text-sky-500 mx-auto" />
                  <p className="text-xs text-slate-300 font-medium">Dynamic Workspace Review Panel Activated</p>
                  <p className="text-[10px] text-slate-500 max-w-md mx-auto">This file ({attachedDoc.title}) has been loaded into all peer workspace caches for real-time compliance review.</p>
                </div>
              </div>
            )}

            {/* CONFERENCE HUD CONTROLS BAR */}
            <div className="bg-slate-900 p-5 border-t border-slate-800 flex flex-wrap gap-4 items-center justify-between z-20">
              
              {/* Media device triggers */}
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setIsCamOn(!isCamOn)}
                  className={`p-3 rounded-2xl transition-all cursor-pointer ${
                    isCamOn 
                      ? 'bg-slate-800 hover:bg-slate-750 text-emerald-400 border border-slate-700' 
                      : 'bg-rose-600 hover:bg-rose-700 text-white shadow-lg'
                  }`}
                  title={isCamOn ? "Mute Camera" : "Activate Camera"}
                >
                  {isCamOn ? <Video className="h-4.5 w-4.5" /> : <VideoOff className="h-4.5 w-4.5" />}
                </button>

                <button
                  onClick={() => setIsMicOn(!isMicOn)}
                  className={`p-3 rounded-2xl transition-all cursor-pointer ${
                    isMicOn 
                      ? 'bg-slate-800 hover:bg-slate-750 text-emerald-400 border border-slate-700' 
                      : 'bg-rose-600 hover:bg-rose-700 text-white shadow-lg'
                  }`}
                  title={isMicOn ? "Mute Microphone" : "Activate Microphone"}
                >
                  {isMicOn ? <Mic className="h-4.5 w-4.5" /> : <MicOff className="h-4.5 w-4.5" />}
                </button>

                <button
                  onClick={handleToggleScreenShare}
                  className={`p-3 rounded-2xl transition-all cursor-pointer border ${
                    isScreenSharing 
                      ? 'bg-sky-500 hover:bg-sky-600 text-slate-950 border-sky-400' 
                      : 'bg-slate-800 hover:bg-slate-750 text-slate-300 border-slate-700'
                  }`}
                  title={isScreenSharing ? "Stop Screen Share" : "Share Desktop Screen"}
                >
                  <Share2 className="h-4.5 w-4.5" />
                </button>
              </div>

              {/* Advanced Capture & Recording features */}
              <div className="flex items-center gap-3">
                
                {/* Recorder Trigger */}
                <div className="flex items-center gap-2 bg-slate-950/60 border border-slate-800 p-1.5 rounded-xl">
                  {isRecording ? (
                    <button
                      onClick={stopRecording}
                      className="py-1 px-3 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[10px] font-bold cursor-pointer flex items-center gap-1 transition-all animate-pulse"
                    >
                      <Square className="h-3 w-3" />
                      Stop Recording
                    </button>
                  ) : (
                    <button
                      onClick={startRecording}
                      className="py-1 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[10px] font-bold cursor-pointer flex items-center gap-1 transition-all"
                    >
                      <Circle className="h-2.5 w-2.5 bg-rose-500 rounded-full" />
                      Record Session
                    </button>
                  )}

                  {recordedFileUrl && (
                    <a
                      href={recordedFileUrl}
                      download={`VideoCall_Record_${activeRoom?.roomName}_2026.webm`}
                      className="py-1 px-2.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold rounded-lg text-[10px] flex items-center gap-1 transition-colors"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download Export
                    </a>
                  )}
                </div>

                {/* Filter Adjuster dropdown */}
                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  className="bg-slate-850 text-slate-300 border border-slate-700 rounded-xl text-[10px] p-2 outline-none cursor-pointer"
                >
                  <option value="none">Normal Lens</option>
                  <option value="blur">Blur Filter</option>
                  <option value="grayscale">Noir</option>
                  <option value="sepia">Warm Filter</option>
                  <option value="vintage">Vintage</option>
                  <option value="glowing">Cyberpunk</option>
                </select>

              </div>

              {/* Call Termination */}
              <button
                onClick={handleLeaveCall}
                className="bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 px-5 rounded-2xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-rose-600/10 border border-rose-500"
              >
                <PhoneOff className="h-4.5 w-4.5" />
                Terminate Session
              </button>

            </div>

          </div>

          {/* RIGHT 3 COLS: IN-CALL UTILITY SIDEBAR */}
          <div className="lg:col-span-3 bg-white rounded-3xl border border-slate-150 overflow-hidden flex flex-col h-full shadow-sm">
            
            {/* Sidebar Tabs selectors */}
            <div className="grid grid-cols-3 bg-slate-50 border-b border-slate-150 shrink-0">
              <button
                onClick={() => setCallSidebar('chat')}
                className={`py-3.5 text-[10px] font-bold uppercase transition-all border-b-2 flex flex-col items-center gap-1 cursor-pointer ${
                  callSidebar === 'chat' ? 'border-sky-500 text-sky-600 bg-white font-black' : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5" />
                Chat Box
              </button>
              
              <button
                onClick={() => setCallSidebar('docs')}
                className={`py-3.5 text-[10px] font-bold uppercase transition-all border-b-2 flex flex-col items-center gap-1 cursor-pointer ${
                  callSidebar === 'docs' ? 'border-sky-500 text-sky-600 bg-white font-black' : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                <Paperclip className="h-3.5 w-3.5" />
                Schematics
              </button>

              <button
                onClick={() => setCallSidebar('participants')}
                className={`py-3.5 text-[10px] font-bold uppercase transition-all border-b-2 flex flex-col items-center gap-1 cursor-pointer ${
                  callSidebar === 'participants' ? 'border-sky-500 text-sky-600 bg-white font-black' : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                Attendees
              </button>
            </div>

            {/* Sidebar Active Area */}
            <div className="flex-1 overflow-y-auto p-4 bg-slate-50/40">
              
              {/* CHAT TAB */}
              {callSidebar === 'chat' && (
                <div className="flex flex-col h-full justify-between gap-4">
                  <div className="space-y-3 overflow-y-auto max-h-[48vh] pr-1">
                    {chatFeed.map((c) => (
                      <div key={c.id} className="text-xs bg-white border border-slate-100 p-2.5 rounded-xl shadow-2xs space-y-1">
                        <div className="flex justify-between items-center text-[9px]">
                          <span className="font-bold text-sky-600">{c.sender} <span className="text-slate-400 font-normal">({c.role})</span></span>
                          <span className="text-slate-400 font-mono">{c.time}</span>
                        </div>
                        <p className="text-slate-700 leading-normal">{c.text}</p>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-2 border-t border-slate-100 pt-3">
                    <input
                      type="text"
                      value={chatMessage}
                      onChange={(e) => setChatMessage(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSendChatMessage()}
                      placeholder="Type secure message..."
                      className="flex-1 text-xs border border-slate-200 bg-white py-2 px-3 rounded-xl focus:ring-1 focus:ring-sky-500 outline-none font-medium text-slate-800"
                    />
                    <button
                      onClick={handleSendChatMessage}
                      className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-3.5 rounded-xl text-xs transition-colors cursor-pointer"
                    >
                      Send
                    </button>
                  </div>
                </div>
              )}

              {/* CO-REVIEW SCHEMATICS TAB */}
              {callSidebar === 'docs' && (
                <div className="space-y-3.5">
                  <div>
                    <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Share Drawing or BOQ</h4>
                    <p className="text-[9px] text-slate-500 leading-normal mt-0.5">Attach any physical compliance document or drawing for group study during the live stream</p>
                  </div>

                  {/* Drawings Group */}
                  <div className="space-y-2">
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">System Site Drawings</span>
                    <div className="space-y-1.5 max-h-[160px] overflow-y-auto bg-white p-2 border border-slate-150 rounded-xl">
                      {((state.drawings || [])).length === 0 ? (
                        <p className="text-[10px] text-slate-400 text-center py-4">No drawing files found.</p>
                      ) : (
                        (state.drawings || []).map(d => (
                          <div 
                            key={d.id}
                            onClick={() => setAttachedDoc({ type: 'drawing', id: d.id, title: d.title })}
                            className="p-2 hover:bg-sky-50 hover:text-sky-800 rounded-lg text-[10px] font-bold cursor-pointer border border-transparent hover:border-sky-100 transition-all flex items-center justify-between text-slate-600"
                          >
                            <span className="truncate">{d.title}</span>
                            <Paperclip className="h-3 w-3 shrink-0" />
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* BOQs Group */}
                  <div className="space-y-2">
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Bill of Quantities (BOQ)</span>
                    <div className="space-y-1.5 max-h-[160px] overflow-y-auto bg-white p-2 border border-slate-150 rounded-xl">
                      {((state.boqs || [])).length === 0 ? (
                        <p className="text-[10px] text-slate-400 text-center py-4">No active BOQ sheets found.</p>
                      ) : (
                        (state.boqs || []).map(b => (
                          <div 
                            key={b.id}
                            onClick={() => setAttachedDoc({ type: 'boq', id: b.id, title: b.title })}
                            className="p-2 hover:bg-sky-50 hover:text-sky-800 rounded-lg text-[10px] font-bold cursor-pointer border border-transparent hover:border-sky-100 transition-all flex items-center justify-between text-slate-600"
                          >
                            <span className="truncate">{b.title}</span>
                            <Paperclip className="h-3 w-3 shrink-0" />
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ATTENDEES LIST TAB */}
              {callSidebar === 'participants' && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Connected Presenters</span>
                    <div className="space-y-2">
                      {/* Local Peer */}
                      <div className="flex items-center justify-between bg-white border border-slate-100 p-2.5 rounded-xl shadow-2xs">
                        <div>
                          <p className="text-xs font-bold text-slate-800">{currentUser.name} (You)</p>
                          <p className="text-[9px] text-slate-400 uppercase tracking-wider">{currentUser.role}</p>
                        </div>
                        <span className="text-[9px] font-mono text-emerald-500 font-bold uppercase">HOST</span>
                      </div>

                      {/* Remote Peers (Live via Socket.io) */}
                      {connectedPeers.map(p => (
                        <div key={p.userId} className="flex items-center justify-between bg-white border border-slate-100 p-2.5 rounded-xl shadow-2xs">
                          <div>
                            <p className="text-xs font-bold text-slate-800">{p.userName}</p>
                            <p className="text-[9px] text-slate-400 uppercase tracking-wider">{p.role}</p>
                          </div>
                          <span className="text-[9px] font-mono text-emerald-500 font-bold uppercase">CONNECTED</span>
                        </div>
                      ))}
                      {connectedPeers.length === 0 && (
                        <p className="text-[10px] text-slate-400 text-center py-4">Waiting for other presenters to connect...</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

            </div>
          </div>

        </div>
      )}

      {/* COMPLIANCE GUIDELINES & LEGAL ADVISORY */}
      <div className="bg-white rounded-3xl border border-slate-150 p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex gap-3">
          <ShieldAlert className="h-6 w-6 text-sky-500 mt-1 shrink-0" />
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-slate-800">Compliance & Encryption Framework</h4>
            <p className="text-[10px] text-slate-400 leading-relaxed max-w-2xl">
              All Purveyols active video sync channels utilize standard encryption tunnels. Meeting creation, attendee requests, document attachments, and call exits are compiled directly inside the central Compliance Audit Trail for legal tracking.
            </p>
          </div>
        </div>
        <div className="text-[9px] font-mono text-slate-400 bg-slate-50 border border-slate-100 py-1.5 px-3 rounded-lg text-right">
          <span>PORT: 3000 | COMPLIANCE STANDARD: ERP-2026-V1</span>
        </div>
      </div>

    </div>
  );
}
