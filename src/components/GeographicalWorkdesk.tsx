import React, { useState, useEffect, useRef } from 'react';
import { 
  APIProvider, 
  Map, 
  AdvancedMarker, 
  InfoWindow, 
  useAdvancedMarkerRef,
  useMap
} from '@vis.gl/react-google-maps';
import { io, Socket } from 'socket.io-client';
import { 
  MapPin, 
  Truck, 
  Navigation, 
  Sun, 
  CloudRain, 
  Wind, 
  CloudLightning, 
  ShieldAlert, 
  Layers, 
  Wifi, 
  Compass, 
  Clock, 
  Settings, 
  Activity, 
  X, 
  ChevronRight,
  Eye,
  AlertTriangle,
  Play,
  Square,
  Fuel,
  Building,
  Maximize2
} from 'lucide-react';
import { SystemState, User, Project, LogbookEntry, SystemNotification } from '../types';

// Retrieve Google Maps Platform API key
const API_KEY =
  process.env.GOOGLE_MAPS_PLATFORM_KEY ||
  (import.meta as any).env?.VITE_GOOGLE_MAPS_PLATFORM_KEY ||
  (globalThis as any).GOOGLE_MAPS_PLATFORM_KEY ||
  '';

const hasValidKey = Boolean(API_KEY) && API_KEY !== 'YOUR_API_KEY';

const mapBounds = { minLat: -18.5, maxLat: -12.0, minLng: 25.0, maxLng: 29.5 };

function latLngToXY(lat: number, lng: number, w = 800, h = 500) {
  const x = ((lng - mapBounds.minLng) / (mapBounds.maxLng - mapBounds.minLng)) * w;
  const y = ((mapBounds.maxLat - lat) / (mapBounds.maxLat - mapBounds.minLat)) * h;
  return { x: Math.max(20, Math.min(w - 20, x)), y: Math.max(20, Math.min(h - 20, y)) };
}

const CITIES_COORDS: Record<string, { lat: number; lng: number }> = {
  'Lusaka': { lat: -15.4167, lng: 28.2833 },
  'Kitwe': { lat: -12.8167, lng: 28.2000 },
  'Ndola': { lat: -12.9667, lng: 28.6333 },
  'Livingstone': { lat: -17.8500, lng: 25.8500 },
  'Choma': { lat: -16.8167, lng: 26.9833 },
  'Kabwe': { lat: -14.4500, lng: 28.4500 },
};

const ROUTE_PATHS_COORDS: Record<string, string[]> = {
  'Lusaka-Kitwe': ['Lusaka', 'Kabwe', 'Ndola', 'Kitwe'],
  'Kitwe-Lusaka': ['Kitwe', 'Ndola', 'Kabwe', 'Lusaka'],
  'Lusaka-Livingstone': ['Lusaka', 'Choma', 'Livingstone'],
  'Livingstone-Lusaka': ['Livingstone', 'Choma', 'Lusaka'],
  'Livingstone-Kitwe': ['Livingstone', 'Choma', 'Lusaka', 'Kabwe', 'Ndola', 'Kitwe'],
  'Kitwe-Livingstone': ['Kitwe', 'Ndola', 'Kabwe', 'Lusaka', 'Choma', 'Livingstone'],
  'Lusaka-Ndola': ['Lusaka', 'Kabwe', 'Ndola'],
  'Ndola-Lusaka': ['Ndola', 'Kabwe', 'Lusaka'],
  'Kitwe-Ndola': ['Kitwe', 'Ndola'],
  'Ndola-Kitwe': ['Ndola', 'Kitwe'],
  'Choma-Lusaka': ['Choma', 'Lusaka'],
  'Lusaka-Choma': ['Lusaka', 'Choma'],
  'Kabwe-Lusaka': ['Kabwe', 'Lusaka'],
  'Lusaka-Kabwe': ['Lusaka', 'Kabwe'],
};

const getLatLngPathForTrip = (startCity?: string, endCity?: string): { lat: number; lng: number }[] => {
  const start = startCity || 'Lusaka';
  const end = endCity || 'Kitwe';
  const pathNodes = ROUTE_PATHS_COORDS[`${start}-${end}`] || ROUTE_PATHS_COORDS[`${end}-${start}`] || [start, end];
  return pathNodes.map(nodeName => {
    const city = CITIES_COORDS[nodeName];
    return city ? { lat: city.lat, lng: city.lng } : { lat: -15.4167, lng: 28.2833 };
  });
};

export const REGIONAL_LOGISTICS_HUBS: any[] = [];

function MapController({ 
  projects, 
  activeVehicles, 
  showHubsLayer,
  onZoomToAllRef 
}: { 
  projects: any[]; 
  activeVehicles: any[]; 
  showHubsLayer: boolean;
  onZoomToAllRef: React.MutableRefObject<(() => void) | null>;
}) {
  const map = useMap();
  
  useEffect(() => {
    onZoomToAllRef.current = () => {
      if (!map) return;
      const bounds = new google.maps.LatLngBounds();
      let hasPoints = false;

      // Add all project locations
      projects.forEach(p => {
        if (p.latitude && p.longitude) {
          bounds.extend({ lat: Number(p.latitude), lng: Number(p.longitude) });
          hasPoints = true;
        }
      });

      // Add all active vehicles
      activeVehicles.forEach(v => {
        if (v.latitude && v.longitude) {
          bounds.extend({ lat: Number(v.latitude), lng: Number(v.longitude) });
          hasPoints = true;
        }
      });

      // Add all hubs
      if (showHubsLayer) {
        REGIONAL_LOGISTICS_HUBS.forEach(h => {
          bounds.extend({ lat: Number(h.lat), lng: Number(h.lng) });
          hasPoints = true;
        });
      }

      if (hasPoints) {
        map.fitBounds(bounds, { top: 60, bottom: 60, left: 60, right: 60 });
      }
    };
  }, [map, projects, activeVehicles, showHubsLayer]);

  return null;
}

interface GeographicalWorkdeskProps {
  state: SystemState;
  currentUser: User;
  onRefreshState: () => Promise<void>;
  preselectedVehicleId?: string;
  onClearPreselectedVehicle?: () => void;
}

// 1. Google Maps Traffic Layer Helper Component
function TrafficLayerDisplay({ enabled }: { enabled: boolean }) {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    const trafficLayer = new google.maps.TrafficLayer();
    if (enabled) {
      trafficLayer.setMap(map);
    } else {
      trafficLayer.setMap(null);
    }
    return () => {
      trafficLayer.setMap(null);
    };
  }, [map, enabled]);
  return null;
}

// 2. Google Maps Radar Circle Helper Component
function RadarCircle({ center, radius, color }: { center: google.maps.LatLngLiteral; radius: number; color: string }) {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    const circle = new google.maps.Circle({
      strokeColor: color,
      strokeOpacity: 0.4,
      strokeWeight: 1.5,
      fillColor: color,
      fillOpacity: 0.15,
      map,
      center,
      radius
    });
    return () => {
      circle.setMap(null);
    };
  }, [map, center, radius, color]);
  return null;
}

// 3. Custom Google Maps Polyline Component
interface CustomPolylineProps {
  path: google.maps.LatLngLiteral[];
  strokeColor?: string;
  strokeOpacity?: number;
  strokeWeight?: number;
}

function CustomPolyline({ path, strokeColor = '#f59e0b', strokeOpacity = 0.85, strokeWeight = 4 }: CustomPolylineProps) {
  const map = useMap();
  useEffect(() => {
    if (!map || path.length === 0) return;
    const polyline = new google.maps.Polyline({
      path,
      geodesic: true,
      strokeColor,
      strokeOpacity,
      strokeWeight,
      map
    });
    return () => {
      polyline.setMap(null);
    };
  }, [map, path, strokeColor, strokeOpacity, strokeWeight]);
  return null;
}

// 4. Smoothly animated Vehicle Marker Component
interface AnimatedVehicleMarkerProps {
  vehicle: LogbookEntry;
  onClick: () => void;
}

function AnimatedVehicleMarker({ vehicle, onClick }: AnimatedVehicleMarkerProps) {
  const [currentPos, setCurrentPos] = useState<google.maps.LatLngLiteral>({ 
    lat: Number(vehicle.latitude) || -15.4167, 
    lng: Number(vehicle.longitude) || 28.2833 
  });
  
  const targetPosRef = useRef<google.maps.LatLngLiteral>({ 
    lat: Number(vehicle.latitude) || -15.4167, 
    lng: Number(vehicle.longitude) || 28.2833 
  });
  
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    const newLat = Number(vehicle.latitude) || -15.4167;
    const newLng = Number(vehicle.longitude) || 28.2833;
    
    // Set new target
    targetPosRef.current = { lat: newLat, lng: newLng };
    
    const animate = () => {
      setCurrentPos(prev => {
        const target = targetPosRef.current;
        const dLat = target.lat - prev.lat;
        const dLng = target.lng - prev.lng;
        
        // Linear interpolation/easing (smooth move ~5% of remaining distance per frame)
        const ease = 0.05;
        const nextLat = prev.lat + dLat * ease;
        const nextLng = prev.lng + dLng * ease;
        
        // Close approximation check to stop loop
        if (Math.abs(dLat) < 0.00005 && Math.abs(dLng) < 0.00005) {
          if (animationRef.current) {
            cancelAnimationFrame(animationRef.current);
            animationRef.current = null;
          }
          return target;
        }
        
        animationRef.current = requestAnimationFrame(animate);
        return { lat: nextLat, lng: nextLng };
      });
    };
    
    if (animationRef.current === null) {
      animationRef.current = requestAnimationFrame(animate);
    }
    
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
    };
  }, [vehicle.latitude, vehicle.longitude]);

  const isLowFuel = vehicle.fuel !== undefined && vehicle.fuel < 15;

  return (
    <AdvancedMarker 
      position={currentPos}
      onClick={onClick}
    >
      <div className="cursor-pointer group flex flex-col items-center relative">
        {/* Hover tooltip card */}
        <div className="hidden group-hover:flex flex-col gap-1.5 absolute bottom-full mb-2.5 bg-slate-950 text-white font-sans text-[10px] p-3 rounded-2xl shadow-xl border border-slate-800 pointer-events-none transition-all z-[999] w-52 whitespace-normal leading-relaxed">
          <div className="font-extrabold text-[11px] text-amber-400 border-b border-slate-800 pb-1 flex justify-between items-center gap-2">
            <span className="truncate">{vehicle.vehicle}</span>
            <span className={`text-[8px] px-1.5 py-0.5 rounded font-extrabold uppercase shrink-0 ${isLowFuel ? 'bg-rose-500 text-white animate-pulse' : 'bg-slate-800 text-slate-300'}`}>
              {isLowFuel ? 'LOW FUEL ⚠️' : (vehicle.status || 'Active')}
            </span>
          </div>
          <p className="text-slate-300"><span className="text-slate-500 font-extrabold">Driver:</span> {vehicle.driver}</p>
          <p className="text-slate-300">
            <span className="text-slate-500 font-extrabold">Fuel Capacity:</span>{' '}
            <span className={isLowFuel ? 'text-rose-400 font-black animate-pulse' : 'text-emerald-400 font-bold'}>
              {vehicle.fuel !== undefined ? `${Math.round(vehicle.fuel)}%` : 'N/A'}
            </span>
          </p>
          <p className="text-slate-300"><span className="text-slate-500 font-extrabold">Speed:</span> {vehicle.speed || 0} km/h</p>
          <p className="text-[9px] text-slate-400 mt-1 flex items-center gap-1 font-mono border-t border-slate-800/50 pt-1 leading-none">
            <Clock className="h-3 w-3 inline text-slate-500" /> GPS Updated: {vehicle.date || 'Recent'}
          </p>
        </div>
        {/* Compass Vehicle Icon */}
        <div className={`flex items-center justify-center h-9 w-9 rounded-full text-white shadow-lg border-2 border-white dark:border-slate-800 transition-all scale-100 hover:scale-110 ${isLowFuel ? 'bg-rose-600 animate-pulse' : 'bg-amber-500'}`}>
          <Truck className="h-5 w-5" style={{ transform: `rotate(${(vehicle.heading || 0) - 45}deg)`, transition: 'transform 0.5s ease-out' }} />
        </div>
      </div>
    </AdvancedMarker>
  );
}

export default function GeographicalWorkdesk({ 
  state: initialState, 
  currentUser, 
  onRefreshState,
  preselectedVehicleId,
  onClearPreselectedVehicle
}: GeographicalWorkdeskProps) {
  // Map View Mode: 'google' or 'vector'
  const [mapMode, setMapMode] = useState<'vector' | 'google'>(hasValidKey ? 'google' : 'vector');

  // Localized geospatial state synced via Sockets
  const [projects, setProjects] = useState<Project[]>(initialState.projects || []);
  const [logbooks, setLogbooks] = useState<LogbookEntry[]>(initialState.logbooks || []);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [socketConnected, setSocketConnected] = useState<boolean>(false);
  
  // Layer Toggles
  const [showTraffic, setShowTraffic] = useState<boolean>(false);
  const [showRadar, setShowRadar] = useState<boolean>(true);
  const [activeOnly, setActiveOnly] = useState<boolean>(false);
  const [showProjectsLayer, setShowProjectsLayer] = useState<boolean>(true);
  const [showVehiclesLayer, setShowVehiclesLayer] = useState<boolean>(true);
  const [showHubsLayer, setShowHubsLayer] = useState<boolean>(true);

  const zoomToAllRef = useRef<(() => void) | null>(null);

  // Pulsing weather alert projects list
  const [pulsingProjects, setPulsingProjects] = useState<string[]>([]);
  
  // Selected Entity InfoWindows
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<LogbookEntry | null>(null);
  const [mapCenter, setMapCenter] = useState<google.maps.LatLngLiteral>({ lat: -14.5, lng: 28.5 });
  const [mapZoom, setMapZoom] = useState<number>(7);

  // Monitor preselectedVehicleId for automatic centering and focusing
  useEffect(() => {
    if (preselectedVehicleId && logbooks.length > 0) {
      const found = logbooks.find(
        l => l.id === preselectedVehicleId || l.vehicle.toLowerCase() === preselectedVehicleId.toLowerCase()
      );
      if (found) {
        setSelectedVehicle(found);
        
        // Use active lat/lng, fallback to starting city coordinate mapping, or default to Lusaka latLng
        const lat = Number(found.latitude) || (found.startCity ? CITIES_COORDS[found.startCity]?.lat : null) || -15.4167;
        const lng = Number(found.longitude) || (found.startCity ? CITIES_COORDS[found.startCity]?.lng : null) || 28.2833;
        
        setMapCenter({ lat, lng });
        setMapZoom(12);

        if (onClearPreselectedVehicle) {
          onClearPreselectedVehicle();
        }
      }
    }
  }, [preselectedVehicleId, logbooks, onClearPreselectedVehicle]);
  
  const socketRef = useRef<Socket | null>(null);

  // Initialize Socket.io connection to sync operational changes
  useEffect(() => {
    const socketUrl = window.location.origin;
    const socket = io(socketUrl, {
      transports: ['websocket', 'polling']
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setSocketConnected(true);
      console.log('[Geospatial Workspace] Socket.io operational bus linked.');
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
    });

    socket.on('initial_geospatial_state', (data: { projects: Project[]; logbooks: LogbookEntry[] }) => {
      if (data.projects) setProjects(data.projects);
      if (data.logbooks) setLogbooks(data.logbooks);
    });

    socket.on('projects_weather_update', (updatedProjects: Project[]) => {
      setProjects(updatedProjects);
    });

    socket.on('vehicle_update', (updatedLog: LogbookEntry) => {
      setLogbooks(prev => prev.map(l => l.id === updatedLog.id ? updatedLog : l));
      if (selectedVehicle && selectedVehicle.id === updatedLog.id) {
        setSelectedVehicle(updatedLog);
      }
    });

    socket.on('vehicle_tracking_started', (updatedLog: LogbookEntry) => {
      setLogbooks(prev => prev.map(l => l.id === updatedLog.id ? updatedLog : l));
      const textAlert = {
        id: `alert-${Date.now()}`,
        title: `Vehicle Track Active`,
        message: `Vehicle ${updatedLog.vehicle} has departed. GPS tracking loop initialized.`,
        type: 'info',
        timestamp: new Date().toLocaleTimeString()
      };
      setAlerts(prev => [textAlert, ...prev].slice(0, 20));
    });

    socket.on('vehicle_tracking_stopped', (updatedLog: LogbookEntry) => {
      setLogbooks(prev => prev.map(l => l.id === updatedLog.id ? updatedLog : l));
      if (selectedVehicle && selectedVehicle.id === updatedLog.id) {
        setSelectedVehicle(updatedLog);
      }
    });

    socket.on('weather_alert', (data: { projectId: string; projectTitle: string; alert: SystemNotification }) => {
      const weatherNotif = {
        id: data.alert.id,
        title: `Precipitation Alarm`,
        message: `${data.projectTitle}: High storm indices detected. Standby protocols activated.`,
        type: 'warning',
        timestamp: new Date().toLocaleTimeString()
      };
      setAlerts(prev => [weatherNotif, ...prev].slice(0, 20));
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // Monitor incoming weather alerts and flag relevant projects for pulsing markers
  useEffect(() => {
    // Collect projects that have severe weather conditions
    const stormyProjects = projects
      .filter(p => p.weatherStatus === 'Stormy' || (p.weatherRain && p.weatherRain > 75))
      .map(p => p.id);
    
    const projectAlertIds = new Set<string>(stormyProjects);
    
    // Also parse incoming system alerts & notifications for matches
    alerts.forEach(alert => {
      const msg = (alert.message || '').toLowerCase();
      const title = (alert.title || '').toLowerCase();
      
      if (title.includes('precipitation') || msg.includes('storm') || msg.includes('weather') || title.includes('weather')) {
        projects.forEach(p => {
          if (msg.includes(p.title.toLowerCase()) || p.title.toLowerCase().includes(msg)) {
            projectAlertIds.add(p.id);
          }
        });
      }
    });

    setPulsingProjects(Array.from(projectAlertIds));
  }, [projects, alerts]);

  // Dispatch / Start Active Tracking
  const handleStartTracking = async (logId: string) => {
    try {
      const res = await fetch(`/api/logbooks/${logId}/start-tracking`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setLogbooks(prev => prev.map(l => l.id === logId ? data.log : l));
        onRefreshState();
      }
    } catch (err) {
      console.error('Error starting live tracking:', err);
    }
  };

  // Stop Active Tracking
  const handleStopTracking = async (logId: string) => {
    try {
      const res = await fetch(`/api/logbooks/${logId}/stop-tracking`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setLogbooks(prev => prev.map(l => l.id === logId ? data.log : l));
        onRefreshState();
      }
    } catch (err) {
      console.error('Error stopping live tracking:', err);
    }
  };

  // Filtered lists
  const visibleProjects = activeOnly 
    ? projects.filter(p => p.status === 'in_progress') 
    : projects;

  const activeVehicles = logbooks.filter(l => l.isLiveTracking);

  // Focus Map on marker
  const focusOnCoordinates = (lat: number, lng: number, zoomLevel = 10) => {
    setMapCenter({ lat, lng });
    setMapZoom(zoomLevel);
  };

  const renderVectorMap = () => {
    return (
      <div className="w-full h-full bg-slate-950 relative flex flex-col items-center justify-center overflow-hidden">
        {/* Status Indicator overlays */}
        <div className="absolute top-4 left-4 bg-slate-900/90 border border-slate-800 text-[10px] font-mono p-2.5 rounded-xl text-slate-400 uppercase space-y-1 z-10">
          <span className="font-extrabold text-white block">Offline Map Key</span>
          <span className="flex items-center gap-1.5">🟢 Active Transits (Blue markers)</span>
          <span className="flex items-center gap-1.5">🏗️ Construction Sites (Green pins)</span>
          <span className="flex items-center gap-1.5">🟣 Logistics Hubs (Violet pins)</span>
        </div>

        <svg viewBox="0 0 800 500" className="w-full h-full opacity-90">
          <defs>
            <pattern id="workdesk-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#111827" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#workdesk-grid)" />

          {/* Major Highways / Corridors */}
          <g stroke="#1e293b" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.6">
            <line x1="400" y1="350" x2="395" y2="270" />
            <line x1="395" y1="270" x2="440" y2="170" />
            <line x1="440" y1="170" x2="380" y2="150" />
            <line x1="400" y1="350" x2="280" y2="480" />
            <line x1="280" y1="480" x2="200" y2="550" />
          </g>

          {/* Draw Province labels */}
          <g fill="#475569" fontSize="9" fontWeight="bold" opacity="0.25" fontFamily="monospace">
            <text x="440" y="380">LUSAKA PROVINCE</text>
            <text x="310" y="120">COPPERBELT PROVINCE</text>
            <text x="240" y="440">SOUTHERN PROVINCE</text>
            <text x="320" y="240">CENTRAL PROVINCE</text>
          </g>

          {/* Render Route Trails for all active transits */}
          {showVehiclesLayer && activeVehicles.map((vehicle, idx) => {
            const trail = getLatLngPathForTrip(vehicle.startCity, vehicle.endCity);
            if (trail.length === 0) return null;
            const pointsString = trail.map(pt => {
              const xy = latLngToXY(pt.lat, pt.lng);
              return `${xy.x},${xy.y}`;
            }).join(' ');
            const colors = ['#f59e0b', '#0ea5e9', '#a855f7', '#ec4899', '#10b981'];
            const color = colors[idx % colors.length];

            return (
              <polyline 
                key={`svg-trail-${vehicle.id}`}
                points={pointsString}
                fill="none"
                stroke={color}
                strokeWidth="2.5"
                strokeOpacity="0.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}

          {/* Render Selected Vehicle Polyline Path (reads routeHistory or breadcrumbTrail) */}
          {selectedVehicle && (() => {
            const path = getLatLngPathForTrip(selectedVehicle.startCity, selectedVehicle.endCity);
            if (path.length === 0) return null;
            const pointsString = path.map(pt => {
              const xy = latLngToXY(pt.lat, pt.lng);
              return `${xy.x},${xy.y}`;
            }).join(' ');
            return (
              <polyline 
                points={pointsString}
                fill="none"
                stroke="#0ea5e9"
                strokeWidth="4"
                strokeOpacity="0.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="6 4"
              />
            );
          })()}

          {/* Render Construction Sites Layer */}
          {showProjectsLayer && visibleProjects.map(project => {
            if (!project.latitude || !project.longitude) return null;
            const xy = latLngToXY(project.latitude, project.longitude);
            const isPulsing = pulsingProjects.includes(project.id);
            return (
              <g 
                key={`svg-proj-${project.id}`} 
                className="cursor-pointer"
                onClick={() => {
                  setSelectedProject(project);
                  setSelectedVehicle(null);
                }}
              >
                {isPulsing && (
                  <circle cx={xy.x} cy={xy.y} r="15" fill="#ef4444" opacity="0.3" className="animate-ping" style={{ transformOrigin: `${xy.x}px ${xy.y}px` }} />
                )}
                <circle cx={xy.x} cy={xy.y} r="5.5" fill="#10b981" stroke="#ffffff" strokeWidth="1.5" />
                <circle cx={xy.x} cy={xy.y} r="2" fill="#065f46" />
                <text x={xy.x + 8} y={xy.y - 6} fill="#10b981" fontSize="8" fontWeight="extrabold" fontFamily="monospace">
                  🏗️ {project.title}
                </text>
              </g>
            );
          })}

          {/* Render Regional Logistics Hubs Layer */}
          {showHubsLayer && REGIONAL_LOGISTICS_HUBS.map(hub => {
            const xy = latLngToXY(hub.lat, hub.lng);
            return (
              <g 
                key={`svg-hub-${hub.id}`} 
                className="cursor-pointer"
                onClick={() => {
                  setSelectedProject(null);
                  setSelectedVehicle(null);
                }}
              >
                <circle cx={xy.x} cy={xy.y} r="5.5" fill="#7c3aed" stroke="#ffffff" strokeWidth="1.5" />
                <circle cx={xy.x} cy={xy.y} r="2" fill="#4c1d95" />
                <text x={xy.x + 8} y={xy.y + 10} fill="#a78bfa" fontSize="8" fontWeight="extrabold" fontFamily="monospace">
                  🏢 {hub.name}
                </text>
              </g>
            );
          })}

          {/* Render Active Vehicles Fleet */}
          {showVehiclesLayer && activeVehicles.map(vehicle => {
            const lat = vehicle.latitude || -15.4167;
            const lng = vehicle.longitude || 28.2833;
            const xy = latLngToXY(lat, lng);
            return (
              <g 
                key={`svg-veh-${vehicle.id}`} 
                className="cursor-pointer"
                onClick={() => {
                  setSelectedVehicle(vehicle);
                  setSelectedProject(null);
                }}
              >
                <circle cx={xy.x} cy={xy.y} r="12" fill="#0ea5e9" opacity="0.2" className="animate-pulse" style={{ transformOrigin: `${xy.x}px ${xy.y}px` }} />
                <circle cx={xy.x} cy={xy.y} r="6" fill="#0284c7" stroke="#ffffff" strokeWidth="1.5" />
                <circle cx={xy.x} cy={xy.y} r="2" fill="#10b981" />
                <text x={xy.x + 10} y={xy.y - 6} fill="#e0f2fe" fontSize="8.5" fontWeight="black" fontFamily="monospace">
                  🚛 {vehicle.vehicle}
                </text>
              </g>
            );
          })}

          {/* Render Selected Vehicle specifically if not already in activeVehicles list */}
          {selectedVehicle && !activeVehicles.some(v => v.id === selectedVehicle.id) && (() => {
            const lat = selectedVehicle.latitude || -15.4167;
            const lng = selectedVehicle.longitude || 28.2833;
            const xy = latLngToXY(lat, lng);
            return (
              <g key={`svg-sel-veh-${selectedVehicle.id}`} className="cursor-pointer">
                <circle cx={xy.x} cy={xy.y} r="12" fill="#0ea5e9" opacity="0.3" className="animate-ping" style={{ transformOrigin: `${xy.x}px ${xy.y}px` }} />
                <circle cx={xy.x} cy={xy.y} r="6.5" fill="#0284c7" stroke="#ffffff" strokeWidth="2" />
                <circle cx={xy.x} cy={xy.y} r="2.5" fill="#f59e0b" />
                <text x={xy.x + 10} y={xy.y - 6} fill="#ffffff" fontSize="9" fontWeight="black" fontFamily="monospace" className="drop-shadow-lg">
                  🚛 {selectedVehicle.vehicle} (FOCUS)
                </text>
              </g>
            );
          })()}
        </svg>

        {/* Selected Entity Details Overlay Card inside vector view */}
        {selectedProject && (
          <div className="absolute bottom-4 left-4 bg-slate-900/95 border border-slate-800 p-4 rounded-2xl text-xs text-white max-w-xs space-y-2 z-10 shadow-2xl animate-fade-in">
            <div className="flex justify-between items-start">
              <div>
                <h4 className="font-extrabold text-sm text-white">{selectedProject.title}</h4>
                <span className="text-[10px] text-slate-400">Client: {selectedProject.client}</span>
              </div>
              <button onClick={() => setSelectedProject(null)} className="text-slate-400 hover:text-white p-0.5"><X className="h-4 w-4" /></button>
            </div>
            <div className="p-2 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between">
              <span className="font-mono text-[9px] text-slate-500 uppercase">Live Weather</span>
              <span className="font-bold text-sky-400">{selectedProject.weatherTemp || 22}°C / {selectedProject.weatherStatus || 'Normal'}</span>
            </div>
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400">Contract Value:</span>
              <span className="font-black text-white">ZK {selectedProject.contractValue?.toLocaleString()}</span>
            </div>
          </div>
        )}

        {selectedVehicle && (
          <div className="absolute bottom-4 left-4 bg-slate-900/95 border border-slate-800 p-4 rounded-2xl text-xs text-white max-w-xs space-y-2.5 z-10 shadow-2xl animate-fade-in">
            <div className="flex justify-between items-start">
              <div>
                <h4 className="font-extrabold text-sm text-white">{selectedVehicle.vehicle}</h4>
                <span className="text-[10px] text-slate-400">Driver: {selectedVehicle.driver}</span>
              </div>
              <button onClick={() => setSelectedVehicle(null)} className="text-slate-400 hover:text-white p-0.5"><X className="h-4 w-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-center text-[10px]">
              <div className="p-2 bg-slate-950 rounded-xl border border-slate-850">
                <span className="block text-slate-500 font-extrabold">SPEED</span>
                <span className="font-mono font-bold text-sky-400">{selectedVehicle.speed || 0} km/h</span>
              </div>
              <div className="p-2 bg-slate-950 rounded-xl border border-slate-850">
                <span className="block text-slate-500 font-extrabold">DIESEL</span>
                <span className={`font-mono font-bold ${Number(selectedVehicle.fuel) < 20 ? 'text-rose-400 animate-pulse' : 'text-emerald-400'}`}>
                  {selectedVehicle.fuel !== undefined ? `${Math.round(selectedVehicle.fuel)}%` : 'N/A'}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col lg:flex-row min-h-[650px] lg:h-[calc(100vh-140px)] gap-4 sm:gap-6 animate-fade-in print:hidden w-full max-w-full">
      
      {/* 1. Left Operator Telemetry Sidebar Panel */}
      <div className="w-full lg:w-96 flex flex-col gap-4 sm:gap-6 shrink-0 lg:h-full lg:overflow-y-auto">
        
        {/* Layer Controls & Sockets Indicators */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-150 dark:border-slate-700 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center space-x-2">
              <Layers className="h-4 w-4 text-sky-500" />
              <span>Map Layer Controls</span>
            </h3>
            <span className={`flex items-center space-x-1.5 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${socketConnected ? 'bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-900' : 'bg-amber-50 text-amber-700 border border-amber-100'}`}>
              <Wifi className={`h-3 w-3 ${socketConnected ? 'animate-pulse' : ''}`} />
              <span>{socketConnected ? 'LIVE SYNC' : 'STANDBY'}</span>
            </span>
          </div>

          {/* Map View Toggle Switches */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-0.5 rounded-xl border border-slate-200/40 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setMapMode('vector')}
              className={`flex-1 text-center py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                mapMode === 'vector'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-white'
              }`}
            >
              Vector Map
            </button>
            <button
              type="button"
              onClick={() => setMapMode('google')}
              className={`flex-1 text-center py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                mapMode === 'google'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-white'
              }`}
            >
              Google Map
            </button>
          </div>

          <div className="space-y-2.5">
            <button 
              onClick={() => setShowTraffic(!showTraffic)}
              className={`w-full flex items-center justify-between text-xs py-2 px-3 border rounded-xl transition-all cursor-pointer font-medium ${showTraffic ? 'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800' : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'}`}
            >
              <span>Show Real-Time Traffic Layer</span>
              <span className={`h-2.5 w-2.5 rounded-full ${showTraffic ? 'bg-sky-500' : 'bg-slate-300 dark:bg-slate-700'}`}></span>
            </button>

            <button 
              onClick={() => setShowRadar(!showRadar)}
              className={`w-full flex items-center justify-between text-xs py-2 px-3 border rounded-xl transition-all cursor-pointer font-medium ${showRadar ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800' : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'}`}
            >
              <span>Simulated Storm Radar Overlays</span>
              <span className={`h-2.5 w-2.5 rounded-full ${showRadar ? 'bg-emerald-500 animate-ping' : 'bg-slate-300 dark:bg-slate-700'}`}></span>
            </button>

            <button 
              onClick={() => setActiveOnly(!activeOnly)}
              className={`w-full flex items-center justify-between text-xs py-2 px-3 border rounded-xl transition-all cursor-pointer font-medium ${activeOnly ? 'bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800' : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'}`}
            >
              <span>Filter: Active Construction Sites</span>
              <span className={`h-2.5 w-2.5 rounded-full ${activeOnly ? 'bg-violet-500' : 'bg-slate-300 dark:bg-slate-700'}`}></span>
            </button>
          </div>
        </div>

        {/* Live Operational Alerts */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-150 dark:border-slate-700 shadow-xs flex-1 flex flex-col min-h-[180px]">
          <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center space-x-2 border-b border-slate-100 dark:border-slate-700 pb-3 shrink-0">
            <ShieldAlert className="h-4 w-4 text-rose-500" />
            <span>Operational Alert Feed</span>
          </h3>
          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 pt-3 text-xs">
            {alerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-400 dark:text-slate-500 space-y-2 py-6">
                <Activity className="h-8 w-8 text-slate-300 dark:text-slate-700 animate-pulse" />
                <span>All operational metrics nominal.</span>
              </div>
            ) : (
              alerts.map(alert => (
                <div key={alert.id} className={`p-3 rounded-xl border flex items-start space-x-2.5 ${alert.type === 'warning' ? 'bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-300 border-rose-100 dark:border-rose-900' : 'bg-sky-50 dark:bg-sky-950/30 text-sky-800 dark:text-sky-300 border-sky-100 dark:border-sky-900'}`}>
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-bold tracking-tight text-[11px] uppercase">{alert.title}</p>
                    <p className="text-[11px] leading-normal opacity-90">{alert.message}</p>
                    <span className="text-[9px] font-mono opacity-60 block">{alert.timestamp}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Vehicle Dispatch Panel */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-150 dark:border-slate-700 shadow-xs space-y-3 shrink-0">
          <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center space-x-2 border-b border-slate-100 dark:border-slate-700 pb-3">
            <Truck className="h-4 w-4 text-amber-500" />
            <span>Driver Tracking Dispatch</span>
          </h3>
          
          <div className="space-y-2 max-h-[220px] overflow-y-auto">
            {logbooks.slice(0, 5).map(log => {
              const isLive = log.isLiveTracking;
              return (
                <div key={log.id} className="p-3 bg-slate-50 dark:bg-slate-900/40 rounded-xl border border-slate-150 dark:border-slate-750 flex items-center justify-between text-xs">
                  <div className="space-y-0.5 max-w-[170px]">
                    <p className="font-bold text-slate-800 dark:text-slate-200 truncate">{log.vehicle}</p>
                    <p className="text-[10px] text-slate-400 truncate">Driver: {log.driver}</p>
                    {isLive && (
                      <span className="inline-flex items-center space-x-1 font-mono text-[9px] font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.5 rounded">
                        <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-ping"></span>
                        <span>{log.speed || 0} KM/H</span>
                      </span>
                    )}
                  </div>
                  
                  {isLive ? (
                    <button
                      onClick={() => handleStopTracking(log.id)}
                      className="p-2 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-400 rounded-lg cursor-pointer transition-colors"
                      title="Stop tracking & simulator"
                    >
                      <Square className="h-3.5 w-3.5 fill-current" />
                    </button>
                  ) : (
                    <button
                      onClick={() => handleStartTracking(log.id)}
                      className="p-2 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/60 text-emerald-600 dark:text-emerald-400 rounded-lg cursor-pointer transition-colors"
                      title="Start live GPS simulator"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* 2. Right Interactive Map Panel */}
      <div className="flex-1 min-h-[420px] lg:min-h-0 lg:h-full bg-slate-100 dark:bg-slate-900 rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-150 dark:border-slate-800 shadow-sm relative animate-fade-in">
        {mapMode === 'google' ? (
          !hasValidKey ? (
            <div className="w-full h-full bg-slate-950 p-8 flex flex-col items-center justify-center text-center space-y-4">
              <div className="h-12 w-12 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center border border-amber-500/20">
                <AlertTriangle className="h-6 w-6 animate-pulse" />
              </div>
              <h3 className="font-bold text-slate-100 text-sm uppercase tracking-wider">Google Maps API Key Required</h3>
              <p className="text-xs text-slate-400 max-w-md leading-relaxed">
                The satellite maps and real-time path traces require a valid <code className="font-mono text-sky-400 bg-sky-950/40 px-1 py-0.5 rounded">GOOGLE_MAPS_PLATFORM_KEY</code> environment secret in AI Studio to load maps.
              </p>
              <button 
                onClick={() => setMapMode('vector')}
                className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md"
              >
                Switch to Offline Vector Map
              </button>
            </div>
          ) : (
            <APIProvider apiKey={API_KEY} version="weekly">
              <Map
            center={mapCenter}
            zoom={mapZoom}
            onCenterChanged={ev => setMapCenter(ev.detail.center)}
            onZoomChanged={ev => setMapZoom(ev.detail.zoom)}
            mapId="DEMO_MAP_ID"
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            style={{ width: '100%', height: '100%' }}
          >
            {/* Real-time Traffic Overlay */}
            <TrafficLayerDisplay enabled={showTraffic} />

            {/* Simulated Radar Circular Precipitation Zones */}
            {showRadar && visibleProjects.map(project => {
              if (project.weatherRain && project.weatherRain > 40 && project.latitude && project.longitude) {
                // Adjust radar color based on precipitation severity
                const radarColor = project.weatherRain > 75 ? '#ef4444' : '#0ea5e9';
                // Adjust precipitation sweep radius
                const radiusMeters = 35000 + (project.weatherRain * 250);
                return (
                  <RadarCircle 
                    key={`radar-${project.id}`} 
                    center={{ lat: project.latitude, lng: project.longitude }} 
                    radius={radiusMeters} 
                    color={radarColor} 
                  />
                );
              }
              return null;
            })}

            {/* Render Project Sites Pins */}
            {showProjectsLayer && visibleProjects.map(project => {
              if (!project.latitude || !project.longitude) return null;
              
              // Determine status indicator color
              let pinBg = '#0ea5e9'; // Planning
              if (project.status === 'in_progress') pinBg = '#f59e0b'; // Active
              if (project.status === 'completed') pinBg = '#10b981'; // Completed
              if (project.weatherStatus === 'Stormy') pinBg = '#ef4444'; // Storm alert

              const isPulsing = pulsingProjects.includes(project.id);

              return (
                <AdvancedMarker 
                  key={project.id} 
                  position={{ lat: project.latitude, lng: project.longitude }}
                  onClick={() => {
                    setSelectedProject(project);
                    setSelectedVehicle(null);
                  }}
                >
                  <div className="cursor-pointer group flex flex-col items-center relative">
                    {/* Pulsing weather warning marker on top of the project pin */}
                    {isPulsing && (
                      <div className="absolute -top-3.5 -right-3.5 h-6 w-6 bg-rose-600 rounded-full border-2 border-white flex items-center justify-center animate-pulse z-50 shadow-lg shadow-rose-500/50">
                        <span className="absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75 animate-ping"></span>
                        <CloudLightning className="h-3.5 w-3.5 text-white relative z-10" />
                      </div>
                    )}

                    {/* Compact Title Bubble */}
                    <div className="hidden group-hover:flex absolute bottom-full mb-1 bg-slate-900/90 text-white font-sans text-[10px] font-bold py-1 px-2 rounded-lg whitespace-nowrap shadow-md pointer-events-none transition-all">
                      {project.title} {isPulsing ? '⚠️ STORM ALERT' : ''}
                    </div>
                    {/* Styled Map Pin Wrapper */}
                    <div className={`flex items-center justify-center h-9 w-9 rounded-full text-white shadow-md border-2 border-white dark:border-slate-800 transition-all scale-100 hover:scale-110 ${isPulsing ? 'animate-bounce' : ''}`} style={{ backgroundColor: pinBg }}>
                      <MapPin className="h-5 w-5 fill-white/10" />
                    </div>
                  </div>
                </AdvancedMarker>
              );
            })}

            {/* Map Controller for Zoom to All functionality */}
            <MapController 
              projects={visibleProjects}
              activeVehicles={activeVehicles}
              showHubsLayer={showHubsLayer}
              onZoomToAllRef={zoomToAllRef}
            />

            {/* Render Regional Logistics Hubs pins */}
            {showHubsLayer && REGIONAL_LOGISTICS_HUBS.map(hub => {
              return (
                <AdvancedMarker 
                  key={hub.id} 
                  position={{ lat: hub.lat, lng: hub.lng }}
                  onClick={() => {
                    focusOnCoordinates(hub.lat, hub.lng, 11);
                  }}
                >
                  <div className="cursor-pointer group flex flex-col items-center relative">
                    {/* Hover tooltip */}
                    <div className="hidden group-hover:flex flex-col gap-1 absolute bottom-full mb-1 bg-slate-950/95 text-white font-sans text-[10px] p-2.5 rounded-xl whitespace-nowrap shadow-xl border border-slate-800 pointer-events-none transition-all w-44 z-[999]">
                      <p className="font-extrabold text-violet-400">{hub.name}</p>
                      <p className="text-slate-300 font-medium">Status: <span className="text-emerald-400 font-bold">{hub.status}</span></p>
                      <p className="text-slate-300 font-medium">Storage Occupancy: <span className="font-bold text-white">{hub.capacity}</span></p>
                    </div>
                    {/* Styled Logistics Pin */}
                    <div className="flex items-center justify-center h-9 w-9 bg-violet-600 rounded-full text-white shadow-md border-2 border-white dark:border-slate-800 transition-all scale-100 hover:scale-110">
                      <Layers className="h-5 w-5" />
                    </div>
                  </div>
                </AdvancedMarker>
              );
            })}

            {/* Render Selected Vehicle Polyline Path (reads routeHistory or breadcrumbTrail) */}
            {selectedVehicle && (
              <CustomPolyline 
                path={(selectedVehicle.routeHistory || selectedVehicle.breadcrumbTrail || []).map((point: any) => ({
                  lat: Number(point.lat || point.latitude),
                  lng: Number(point.lng || point.longitude)
                })).filter(point => !isNaN(point.lat) && !isNaN(point.lng))}
              />
            )}

            {/* Render Shift Route Trails for all active vehicles simultaneously */}
            {showVehiclesLayer && activeVehicles.map((vehicle, idx) => {
              const trail = vehicle.routeHistory || vehicle.breadcrumbTrail || [];
              if (trail.length === 0) return null;
              // Distinct visual path colors for each active vehicle
              const trailColors = ['#f59e0b', '#0ea5e9', '#a855f7', '#ec4899', '#10b981'];
              const color = trailColors[idx % trailColors.length];
              return (
                <CustomPolyline 
                  key={`trail-${vehicle.id}`}
                  path={trail.map((point: any) => ({
                    lat: Number(point.lat || point.latitude),
                    lng: Number(point.lng || point.longitude)
                  })).filter(point => !isNaN(point.lat) && !isNaN(point.lng))}
                  strokeColor={color}
                  strokeOpacity={0.65}
                  strokeWeight={3.5}
                />
              );
            })}

            {/* Render Live Vehicle Fleet with smooth live transitions */}
            {showVehiclesLayer && activeVehicles.map(vehicle => {
              if (!vehicle.latitude || !vehicle.longitude) return null;

              return (
                <AnimatedVehicleMarker 
                  key={vehicle.id} 
                  vehicle={vehicle}
                  onClick={() => {
                    setSelectedVehicle(vehicle);
                    setSelectedProject(null);
                  }}
                />
              );
            })}

            {/* Project Site InfoWindow Details */}
            {selectedProject && (
              <InfoWindow 
                position={{ lat: selectedProject.latitude!, lng: selectedProject.longitude! }}
                onCloseClick={() => setSelectedProject(null)}
              >
                <div className="p-3 max-w-xs space-y-3 text-xs font-sans text-slate-800">
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900 tracking-tight leading-tight">{selectedProject.title}</h4>
                    <span className="text-[10px] font-semibold text-slate-400 mt-1 block">Client: {selectedProject.client}</span>
                  </div>

                  {/* Weather Telemetry Dashboard Card */}
                  <div className="p-2.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800 space-y-2">
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Live Weather telemetry</span>
                      {selectedProject.weatherStatus === 'Stormy' || pulsingProjects.includes(selectedProject.id) ? (
                        <span className="flex items-center text-[9px] font-bold text-rose-500 animate-pulse bg-rose-50 px-1.5 py-0.5 rounded">
                          <CloudLightning className="h-3 w-3 mr-1" /> STORM ALERT
                        </span>
                      ) : (
                        <span className="text-[9px] font-mono text-slate-500">{selectedProject.weatherStatus || 'Normal'}</span>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
                      <div className="space-y-0.5">
                        <Sun className="h-4 w-4 mx-auto text-amber-500" />
                        <p className="font-bold">{selectedProject.weatherTemp || 22}°C</p>
                      </div>
                      <div className="space-y-0.5">
                        <CloudRain className="h-4 w-4 mx-auto text-sky-500" />
                        <p className="font-bold">{selectedProject.weatherRain || 0}% Rain</p>
                      </div>
                      <div className="space-y-0.5">
                        <Wind className="h-4 w-4 mx-auto text-teal-500" />
                        <p className="font-bold">{selectedProject.weatherWind || 0} km/h</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] pt-1">
                    <span className="font-semibold text-slate-500">Contract Value:</span>
                    <span className="font-black text-slate-950">ZK {selectedProject.contractValue?.toLocaleString()}</span>
                  </div>
                  
                  <button
                    onClick={() => focusOnCoordinates(selectedProject.latitude!, selectedProject.longitude!, 12)}
                    className="w-full text-center bg-sky-500 hover:bg-sky-600 text-white font-bold py-1.5 px-3 rounded-lg text-[10px] transition-all cursor-pointer"
                  >
                    Focus Site Details
                  </button>
                </div>
              </InfoWindow>
            )}

            {/* Vehicle InfoWindow Details */}
            {selectedVehicle && (
              <InfoWindow 
                position={{ lat: selectedVehicle.latitude!, lng: selectedVehicle.longitude! }}
                onCloseClick={() => setSelectedVehicle(null)}
              >
                <div className="p-3 max-w-xs space-y-3 text-xs font-sans text-slate-800">
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900 tracking-tight leading-tight">{selectedVehicle.vehicle}</h4>
                    <span className="text-[10px] font-semibold text-slate-400 mt-1 block">Active Driver: {selectedVehicle.driver}</span>
                  </div>

                  <div className="p-2.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800 space-y-2">
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Trip Telemetry</span>
                      <span className="text-[9px] font-mono text-emerald-600 font-bold">LIVE STREAMING</span>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2 text-center text-[10px]">
                      <div className="space-y-0.5">
                        <Activity className="h-4 w-4 mx-auto text-emerald-500 animate-pulse" />
                        <p className="text-[9px] text-slate-400">Speed</p>
                        <p className="font-black text-slate-800">{selectedVehicle.speed || 0} km/h</p>
                      </div>
                      <div className="space-y-0.5">
                        <Compass className="h-4 w-4 mx-auto text-amber-500 animate-spin-slow" />
                        <p className="text-[9px] text-slate-400">Heading</p>
                        <p className="font-black text-slate-800">{selectedVehicle.heading || 0}°</p>
                      </div>
                    </div>
                  </div>

                  <div className="text-[10px] leading-relaxed text-slate-500 border-t border-slate-100 dark:border-slate-800 pt-2 space-y-1">
                    <p><strong>Assigned Route:</strong> {selectedVehicle.route || 'Local dispatch'}</p>
                    <p><strong>Logged distance:</strong> {selectedVehicle.distance || 0} km</p>
                  </div>
                  
                  <div className="flex space-x-2 pt-1">
                    <button
                      onClick={() => handleStopTracking(selectedVehicle.id)}
                      className="flex-1 text-center bg-rose-500 hover:bg-rose-600 text-white font-bold py-1.5 px-3 rounded-lg text-[10px] transition-all cursor-pointer"
                    >
                      Halt Trip
                    </button>
                    <button
                      onClick={() => focusOnCoordinates(selectedVehicle.latitude!, selectedVehicle.longitude!, 11)}
                      className="flex-1 text-center bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-1.5 px-3 rounded-lg text-[10px] transition-all cursor-pointer border border-slate-200"
                    >
                      Follow
                    </button>
                  </div>
                </div>
              </InfoWindow>
            )}

          </Map>
        </APIProvider>
        )) : (
          renderVectorMap()
        )}

          {/* Floating Left Fleet Telemetry Panel */}
          <div className="absolute top-4 left-4 z-10 w-72 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-4 rounded-2xl border border-slate-150 dark:border-slate-800 shadow-xl pointer-events-auto flex flex-col gap-3 max-h-[calc(100%-8rem)] overflow-y-auto font-sans">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
              <div className="flex items-center space-x-2">
                <Activity className="h-4 w-4 text-emerald-500 animate-pulse" />
                <span className="font-extrabold text-xs text-slate-800 dark:text-slate-100 uppercase tracking-wider font-mono">Live Fleet Telemetry</span>
              </div>
              <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded-full font-bold">
                {activeVehicles.length} Active
              </span>
            </div>

            {/* Zoom to All Trigger Button */}
            <button
              onClick={() => zoomToAllRef.current?.()}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-indigo-500/20 transition-all active:scale-95 cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              Zoom to All (Fleet & Sites)
            </button>

            <div className="space-y-2 overflow-y-auto max-h-48 pr-1 custom-scrollbar">
              {activeVehicles.length === 0 ? (
                <div className="text-center py-4 text-slate-400 text-[11px] font-medium leading-relaxed">
                  No active vehicles tracking.
                </div>
              ) : (
                activeVehicles.map(vehicle => {
                  const isLowFuel = vehicle.fuel !== undefined && vehicle.fuel < 15;
                  return (
                    <div 
                      key={vehicle.id} 
                      onClick={() => {
                        setSelectedVehicle(vehicle);
                        setSelectedProject(null);
                        focusOnCoordinates(vehicle.latitude!, vehicle.longitude!, 12);
                      }}
                      className={`p-2 rounded-xl border text-[11px] transition-all cursor-pointer group flex flex-col gap-1.5 hover:shadow-md ${selectedVehicle?.id === vehicle.id ? 'bg-indigo-50/60 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-900 shadow-sm' : isLowFuel ? 'bg-rose-50/55 dark:bg-rose-950/20 border-rose-150 dark:border-rose-900/60' : 'bg-slate-50/50 dark:bg-slate-900/40 border-slate-150/70 dark:border-slate-850 hover:bg-slate-50 dark:hover:bg-slate-900'}`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="font-extrabold text-slate-800 dark:text-slate-200 truncate">{vehicle.vehicle}</div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedVehicle(vehicle);
                            setSelectedProject(null);
                            focusOnCoordinates(vehicle.latitude!, vehicle.longitude!, 12);
                          }}
                          className="text-[9px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 shrink-0 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 rounded cursor-pointer transition-all active:scale-95"
                        >
                          <Navigation className="h-2.5 w-2.5 rotate-45" /> Locate
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 text-slate-500 dark:text-slate-400 text-[10px]">
                        <div>
                          <span className="font-bold text-slate-400">Driver:</span> <span className="font-medium text-slate-700 dark:text-slate-300">{vehicle.driver}</span>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-slate-400">Speed:</span> <span className="font-extrabold text-slate-900 dark:text-slate-100">{vehicle.speed || 0} km/h</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Active Project Sites Section */}
            <div className="border-t border-slate-100 dark:border-slate-800 pt-3 mt-1">
              <div className="flex items-center justify-between pb-2">
                <div className="flex items-center space-x-1.5">
                  <MapPin className="h-3.5 w-3.5 text-emerald-500" />
                  <span className="font-extrabold text-[11px] text-slate-800 dark:text-slate-100 uppercase tracking-wider font-mono">Project Sites Map</span>
                </div>
                <span className="text-[10px] bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.2 rounded-full font-bold font-mono">
                  {visibleProjects.filter(p => p.latitude && p.longitude).length} active
                </span>
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
                {visibleProjects.filter(p => p.latitude && p.longitude).length === 0 ? (
                  <div className="text-center py-4 text-slate-400 text-[10px] italic">
                    No projects found with active coordinates.
                  </div>
                ) : (
                  visibleProjects.filter(p => p.latitude && p.longitude).map(project => {
                    const isSelected = selectedProject?.id === project.id;
                    return (
                      <div
                        key={project.id}
                        onClick={() => {
                          setSelectedProject(project);
                          setSelectedVehicle(null);
                          focusOnCoordinates(project.latitude!, project.longitude!, 12);
                        }}
                        className={`p-2 rounded-xl border text-[10px] transition-all cursor-pointer flex flex-col gap-1 hover:shadow-xs ${isSelected ? 'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 shadow-xs' : 'bg-slate-50/50 dark:bg-slate-900/40 border-slate-150/70 dark:border-slate-850 hover:bg-slate-50 dark:hover:bg-slate-900'}`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <div className="font-extrabold text-slate-800 dark:text-slate-200 truncate">{project.title}</div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedProject(project);
                              setSelectedVehicle(null);
                              focusOnCoordinates(project.latitude!, project.longitude!, 12);
                            }}
                            className="text-[8px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-0.5 shrink-0 bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 rounded cursor-pointer"
                          >
                            <Navigation className="h-2 w-2 rotate-45" /> Map
                          </button>
                        </div>
                        <div className="flex justify-between text-slate-500 dark:text-slate-400 text-[9px]">
                          <div>Val: ZK {project.contractValue?.toLocaleString()}</div>
                          <div className="text-right text-emerald-600 font-bold">{project.status === 'in_progress' ? 'Active' : project.status}</div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Floating Layers Visibility Control Panel (Top-Right of Map) */}
          <div className="absolute top-4 right-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-4 rounded-2xl border border-slate-150 dark:border-slate-800 shadow-xl space-y-3 z-10 pointer-events-auto w-52 transition-all animate-fade-in">
            <div className="flex items-center space-x-1.5 border-b border-slate-100 dark:border-slate-750 pb-2">
              <Layers className="h-4 w-4 text-sky-500" />
              <span className="font-extrabold text-xs text-slate-800 dark:text-slate-100 uppercase tracking-wider font-mono">Map Filter Layers</span>
            </div>
            
            <div className="space-y-2">
              {/* Projects (Construction Sites) Toggle */}
              <button 
                onClick={() => setShowProjectsLayer(!showProjectsLayer)}
                className={`w-full flex items-center justify-between text-xs py-1.5 px-2.5 rounded-xl border transition-all cursor-pointer font-medium ${showProjectsLayer ? 'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800' : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-750 text-slate-500'}`}
              >
                <div className="flex items-center space-x-2">
                  <MapPin className="h-3.5 w-3.5 text-sky-500" />
                  <span>Construction Sites</span>
                </div>
                <span className={`h-2.5 w-2.5 rounded-full ${showProjectsLayer ? 'bg-sky-500' : 'bg-slate-300'}`}></span>
              </button>

              {/* Vehicle Traffic Toggle */}
              <button 
                onClick={() => {
                  setShowVehiclesLayer(!showVehiclesLayer);
                  setShowTraffic(!showTraffic);
                }}
                className={`w-full flex items-center justify-between text-xs py-1.5 px-2.5 rounded-xl border transition-all cursor-pointer font-medium ${(showVehiclesLayer || showTraffic) ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800' : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-750 text-slate-500'}`}
              >
                <div className="flex items-center space-x-2">
                  <Truck className="h-3.5 w-3.5 text-amber-500" />
                  <span>Vehicle Traffic</span>
                </div>
                <span className={`h-2.5 w-2.5 rounded-full ${(showVehiclesLayer || showTraffic) ? 'bg-amber-500' : 'bg-slate-300'}`}></span>
              </button>

              {/* Regional Logistics Hubs Toggle */}
              <button 
                onClick={() => setShowHubsLayer(!showHubsLayer)}
                className={`w-full flex items-center justify-between text-xs py-1.5 px-2.5 rounded-xl border transition-all cursor-pointer font-medium ${showHubsLayer ? 'bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800' : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-750 text-slate-500'}`}
              >
                <div className="flex items-center space-x-2">
                  <Building className="h-3.5 w-3.5 text-violet-500" />
                  <span>Regional Logistics Hubs</span>
                </div>
                <span className={`h-2.5 w-2.5 rounded-full ${showHubsLayer ? 'bg-violet-500' : 'bg-slate-300'}`}></span>
              </button>
            </div>
          </div>

        {/* Legend overlays */}
        <div className="absolute bottom-5 left-5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs p-4 rounded-2xl border border-slate-150 dark:border-slate-800 shadow-lg text-xs font-sans space-y-2 pointer-events-auto">
          <h5 className="font-bold text-[11px] text-slate-900 dark:text-white uppercase tracking-wider font-mono">Operations Legend</h5>
          <div className="space-y-1.5 text-[11px]">
            <div className="flex items-center space-x-2">
              <span className="h-3 w-3 rounded-full bg-emerald-500 inline-block border border-white"></span>
              <span className="text-slate-600 dark:text-slate-400">Project Completed</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="h-3 w-3 rounded-full bg-amber-500 inline-block border border-white"></span>
              <span className="text-slate-600 dark:text-slate-400">Active Construction / Vehicle</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="h-3 w-3 rounded-full bg-rose-500 inline-block border border-white"></span>
              <span className="text-slate-600 dark:text-slate-400">Storm Warning / Alarm</span>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
