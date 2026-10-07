import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Activity, 
  CloudSun, 
  RefreshCw, 
  AlertTriangle, 
  TrendingUp, 
  Compass, 
  ShieldCheck, 
  Droplets, 
  Wind, 
  Play, 
  Square, 
  Users, 
  Radio, 
  Search,
  MapPin, 
  Clock, 
  Truck,
  ShieldAlert,
  Thermometer,
  CloudRain,
  Sun,
  FileText,
  Calendar,
  Gauge,
  Bell,
  QrCode
} from 'lucide-react';
import { io, Socket } from 'socket.io-client';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip as RechartsTooltip, 
  CartesianGrid,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Legend,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar
} from 'recharts';
import api from '../api/axios';
import { socketService } from '../services/socketService';
import { SystemState, Project, LogbookEntry, SystemNotification } from '../types';
import { 
  APIProvider, 
  Map, 
  AdvancedMarker, 
  Pin,
  InfoWindow, 
  useAdvancedMarkerRef,
  useMap
} from '@vis.gl/react-google-maps';

// Retrieve Google Maps Platform API key
const API_KEY =
  process.env.GOOGLE_MAPS_PLATFORM_KEY ||
  (process.env as any).MAPS_API_KEY ||
  (import.meta as any).env?.VITE_GOOGLE_MAPS_PLATFORM_KEY ||
  (import.meta as any).env?.VITE_MAPS_API_KEY ||
  (globalThis as any).GOOGLE_MAPS_PLATFORM_KEY ||
  '';

const hasValidKey = Boolean(API_KEY) && API_KEY !== 'YOUR_API_KEY';

interface CityCoord {
  name: string;
  lat: number;
  lng: number;
}

const CITIES_COORDS: Record<string, CityCoord> = {
  'Lusaka': { name: 'Lusaka', lat: -15.4167, lng: 28.2833 },
  'Kitwe': { name: 'Kitwe', lat: -12.8167, lng: 28.2000 },
  'Ndola': { name: 'Ndola', lat: -12.9667, lng: 28.6333 },
  'Livingstone': { name: 'Livingstone', lat: -17.8500, lng: 25.8500 },
  'Choma': { name: 'Choma', lat: -16.8167, lng: 26.9833 },
  'Kabwe': { name: 'Kabwe', lat: -14.4500, lng: 28.4500 },
};

const RESTRICTED_ZONES: any[] = [];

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

function CustomPolyline({ path, strokeColor = '#0ea5e9', strokeOpacity = 0.85, strokeWeight = 4 }: {
  path: { lat: number; lng: number }[];
  strokeColor?: string;
  strokeOpacity?: number;
  strokeWeight?: number;
}) {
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

interface LiveMonitoringProps {
  state: SystemState | null;
  onRefreshState: () => Promise<void>;
  preselectedVehicleId?: string;
  onClearPreselectedVehicle?: () => void;
}

interface WeatherData {
  city: string;
  temp: number;
  humidity: number;
  wind: number;
  description: string;
  status: string;
  rain: number;
  timestamp: string;
  simulated: boolean;
}

const mapBounds = { minLat: -18.5, maxLat: -12.0, minLng: 25.0, maxLng: 29.5 };

function latLngToXY(lat: number, lng: number, w = 600, h = 400) {
  const x = ((lng - mapBounds.minLng) / (mapBounds.maxLng - mapBounds.minLng)) * w;
  const y = ((mapBounds.maxLat - lat) / (mapBounds.maxLat - mapBounds.minLat)) * h;
  return { x: Math.max(20, Math.min(w - 20, x)), y: Math.max(20, Math.min(h - 20, y)) };
}

function latLngToXYVector(lat: number, lng: number) {
  const cities = [
    { name: 'Lusaka', lat: -15.4167, lng: 28.2833, x: 400, y: 350 },
    { name: 'Kitwe', lat: -12.8167, lng: 28.2000, x: 380, y: 150 },
    { name: 'Ndola', lat: -12.9667, lng: 28.6333, x: 440, y: 170 },
    { name: 'Livingstone', lat: -17.8500, lng: 25.8500, x: 200, y: 550 },
    { name: 'Choma', lat: -16.8167, lng: 26.9833, x: 280, y: 480 },
    { name: 'Kabwe', lat: -14.4500, lng: 28.4500, x: 395, y: 270 }
  ];

  for (const c of cities) {
    const dist = Math.sqrt((c.lat - lat) ** 2 + (c.lng - lng) ** 2);
    if (dist < 0.1) {
      return { x: c.x, y: c.y };
    }
  }

  const x = ((lng - 25.0) / 4.5) * 600 + 100;
  const y = ((-12.0 - lat) / 6.5) * 400 + 50;
  return { x: Math.max(20, Math.min(780, x)), y: Math.max(20, Math.min(480, y)) };
}

function TrafficLayerComponent({ enabled }: { enabled: boolean }) {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    try {
      const g = (window as any).google;
      if (g && g.maps && g.maps.TrafficLayer) {
        const trafficLayer = new g.maps.TrafficLayer();
        if (enabled) {
          trafficLayer.setMap(map);
        } else {
          trafficLayer.setMap(null);
        }
        return () => {
          trafficLayer.setMap(null);
        };
      }
    } catch (e) {
      console.error("TrafficLayer error:", e);
    }
  }, [map, enabled]);
  return null;
}

export default function LiveMonitoring({ 
  state, 
  onRefreshState, 
  preselectedVehicleId, 
  onClearPreselectedVehicle 
}: LiveMonitoringProps) {
  const [socketConnected, setSocketConnected] = useState<boolean>(false);
  const [weatherMap, setWeatherMap] = useState<Record<string, WeatherData>>({});
  const [loadingWeather, setLoadingWeather] = useState<boolean>(false);
  const [selectedCity, setSelectedCity] = useState<string>('Lusaka');
  const [terminalLogs, setTerminalLogs] = useState<string[]>([]);
  const [activeTransits, setActiveTransits] = useState<LogbookEntry[]>([]);
  const [weatherAlerts, setWeatherAlerts] = useState<SystemNotification[]>([]);
  const [activeMonitorTab, setActiveMonitorTab] = useState<'sensory' | 'drivers' | 'map' | 'geofencing' | 'telemetry' | 'alerts'>('sensory');

  const socketRef = useRef<Socket | null>(null);
  const [activeCities, setActiveCities] = useState<string[]>(['Lusaka', 'Kitwe', 'Ndola', 'Livingstone', 'Kabwe', 'Kafue']);
  const [searchSearchTerm, setSearchSearchTerm] = useState<string>('');
  const [isSearchingWeather, setIsSearchingWeather] = useState<boolean>(false);

  const handleWeatherSearch = async () => {
    if (!searchSearchTerm.trim()) return;
    const formattedCity = searchSearchTerm.trim().split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ');
    setIsSearchingWeather(true);
    logToTerminal(`Initiating meteorological check for district: ${formattedCity}...`);
    try {
      const res = await api.get(`/api/weather/live?city=${encodeURIComponent(formattedCity)}`);
      if (res.data) {
        setWeatherMap(prev => ({
          ...prev,
          [formattedCity]: res.data
        }));
        if (!activeCities.includes(formattedCity)) {
          setActiveCities(prev => [...prev, formattedCity]);
        }
        setSelectedCity(formattedCity);
        logToTerminal(`Successfully fetched live weather telemetry for ${formattedCity}.`);
        setSearchSearchTerm('');
      }
    } catch (err: any) {
      logToTerminal(`⚠️ Failed to retrieve weather for ${formattedCity}. Check name or try again.`);
      console.error(err);
    } finally {
      setIsSearchingWeather(false);
    }
  };

  // --- Geofencing State ---
  const [geofences, setGeofences] = useState<any[]>(() => {
    const cached = localStorage.getItem('purveyols_geofences');
    return cached ? JSON.parse(cached) : [
      { id: 'g1', projectId: 'p1', projectTitle: 'Lusaka Civic Center Expansion', radius: 3.5, centerLat: -15.4167, centerLng: 28.2833 }
    ];
  });
  const [selectedGeoProject, setSelectedGeoProject] = useState<string>('');
  const [geoRadius, setGeoRadius] = useState<number>(3);
  const [geofenceAlerts, setGeofenceAlerts] = useState<string[]>([]);

  // --- Historical Telemetry State ---
  const [selectedTelemetryVehicle, setSelectedTelemetryVehicle] = useState<string>(state.logbooks?.[0]?.vehicle || '');
  const [telemetryMode, setTelemetryMode] = useState<'realtime' | 'historical'>('realtime');
  const [realTimePoints, setRealTimePoints] = useState<any[]>([]);
  const [scrubberHour, setScrubberHour] = useState<number>(12);
  const [isPlayingScrubber, setIsPlayingScrubber] = useState<boolean>(false);

  useEffect(() => {
    let timer: any = null;
    if (isPlayingScrubber) {
      timer = setInterval(() => {
        setScrubberHour(prev => (prev >= 24 ? 1 : prev + 1));
      }, 1500);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isPlayingScrubber]);

  // --- Map Layer Toggle States ---
  const [showProjectSites, setShowProjectSites] = useState<boolean>(true);
  const [showActiveRoutes, setShowActiveRoutes] = useState<boolean>(true);
  const [showFuelStations, setShowFuelStations] = useState<boolean>(true);
  const [mapType, setMapType] = useState<'vector' | 'google'>(hasValidKey ? 'google' : 'vector');
  const [isLiveSyncEnabled, setIsLiveSyncEnabled] = useState<boolean>(true);
  const [showStormRadar, setShowStormRadar] = useState<boolean>(true);
  const [showTraffic, setShowTraffic] = useState<boolean>(true);
  const [simulationTick, setSimulationTick] = useState<number>(0);
  const [selectedMapVehiclePlate, setSelectedMapVehiclePlate] = useState<string | null>(null);
  const [isLinkingBrowserGPSToVehicle, setIsLinkingBrowserGPSToVehicle] = useState<boolean>(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setSimulationTick(prev => (prev + 1) % 3600);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (preselectedVehicleId) {
      setActiveMonitorTab('map');
      setSelectedMapVehiclePlate(preselectedVehicleId);
      onClearPreselectedVehicle?.();
    }
  }, [preselectedVehicleId]);

  // --- Notification Alert Threshold States ---
  const [alertThresholds, setAlertThresholds] = useState(() => {
    const cached = localStorage.getItem('purveyols_alert_thresholds');
    const defaults = { 
      highSpeed: 90, 
      fuelDrop: 15, 
      unauthorizedHours: 8,
      geofenceRadius: 150, // default sensitivity radius in meters
      geofenceNotifyBanner: true,
      geofenceNotifyPush: true,
      geofenceNotifySound: true
    };
    return cached ? { ...defaults, ...JSON.parse(cached) } : defaults;
  });

  // --- GPS Geofencing & Safety Center States ---
  const [workerLat, setWorkerLat] = useState<number>(-15.4180); // Lusaka Area Default
  const [workerLng, setWorkerLng] = useState<number>(28.2850);
  const [isTrackingWorker, setIsTrackingWorker] = useState<boolean>(false);
  const [checkedInZones, setCheckedInZones] = useState<string[]>([]);
  const [isScanningQR, setIsScanningQR] = useState<boolean>(false);
  const [selectedScanZone, setSelectedScanZone] = useState<string>('rz1');
  const [localSafetyAlerts, setLocalSafetyAlerts] = useState<any[]>(() => {
    const saved = localStorage.getItem('purveyols_site_safety_alerts');
    return saved ? JSON.parse(saved) : [];
  });

  const reportedBreachesRef = useRef<Set<string>>(new Set());

  // --- Driver Summary Dashboard Date Filters ---
  const [driverFilterStart, setDriverFilterStart] = useState<string>(() => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().slice(0, 10);
  });
  const [driverFilterEnd, setDriverFilterEnd] = useState<string>(() => new Date().toISOString().slice(0, 10));

  // Add text to the live activity terminal
  const logToTerminal = (message: string) => {
    const timeString = new Date().toLocaleTimeString('en-GB', {
      timeZone: 'Africa/Lusaka',
      hour12: true,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    setTerminalLogs(prev => {
      if (prev.length > 0) {
        const lastMsg = prev[0].replace(/^\[.*?\]\s*/, '');
        if (lastMsg === message) {
          return prev;
        }
      }
      return [`[${timeString}] ${message}`, ...prev.slice(0, 19)];
    });
  };

  const triggerSafetyAlert = (zoneName: string, workerName: string, type: string, severity: 'medium' | 'high' | 'critical') => {
    const timeString = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const newAlert = {
      id: 'alert_' + Date.now(),
      date: timeString,
      workerName,
      zone: zoneName,
      type,
      severity
    };

    // Update state and localStorage
    setLocalSafetyAlerts(prev => {
      const updated = [newAlert, ...prev];
      localStorage.setItem('purveyols_site_safety_alerts', JSON.stringify(updated));
      return updated;
    });

    // Show alert banner
    setGeofenceAlerts(prev => [`${newAlert.type.toUpperCase()}: ${newAlert.workerName} at ${newAlert.zone} (${newAlert.severity.toUpperCase()})`, ...prev]);

    // Log to terminal
    logToTerminal(`🚨 SITE SAFETY ALERT [${newAlert.severity.toUpperCase()}]: ${newAlert.workerName} breached perimeter at ${newAlert.zone}! Type: ${newAlert.type}.`);

    // 1. Browser Native Push Notification (if supported & permitted)
    if (alertThresholds.geofenceNotifyPush && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification(`🚨 Site Safety Alert: ${severity.toUpperCase()}`, {
          body: `${workerName} - ${type} at ${zoneName}`
        });
      } else if (Notification.permission !== 'denied') {
        Notification.requestPermission().then(permission => {
          if (permission === 'granted') {
            new Notification(`🚨 Site Safety Alert: ${severity.toUpperCase()}`, {
              body: `${workerName} - ${type} at ${zoneName}`
            });
          }
        });
      }
    }

    // 2. Play Sound buzzer simulation
    if (alertThresholds.geofenceNotifySound) {
      try {
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        oscillator.type = 'sawtooth';
        oscillator.frequency.value = 880;
        gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.35);
      } catch (e) {
        console.warn('Audio synthesis failed:', e);
      }
    }

    // 3. Trigger Haptic Vibration
    if (navigator.vibrate) {
      navigator.vibrate([200, 100, 200]);
    }
  };

  const evaluateSafety = (lat: number, lng: number, currentCheckins: string[]) => {
    RESTRICTED_ZONES.forEach(zone => {
      const dist = calculateDistanceInKm(lat, lng, zone.lat, zone.lng) * 1000;
      // Is within perimeter
      const inside = dist <= (zone.radius + (alertThresholds.geofenceRadius - 150));
      if (inside) {
        // Is it extremely restricted? (Zone Beta is Critical)
        const isCriticalZone = zone.id === 'rz2';
        const hasCheckin = currentCheckins.includes(zone.id);

        if (isCriticalZone) {
          // Trigger Restricted Zone Entry warning alert
          const type = 'Restricted Zone Entry';
          const now = Date.now();
          const isDuplicate = localSafetyAlerts.some(a => 
            a.zone === zone.name && 
            a.type === type && 
            Math.abs(now - new Date(a.date).getTime()) < 12000
          );
          if (!isDuplicate) {
            triggerSafetyAlert(zone.name, 'Mwansa Kabwe', type, 'critical');
          }
        } else if (!hasCheckin) {
          // Trigger Skipped Check-in alert
          const type = 'Skipped Check-in';
          const now = Date.now();
          const isDuplicate = localSafetyAlerts.some(a => 
            a.zone === zone.name && 
            a.type === type && 
            Math.abs(now - new Date(a.date).getTime()) < 12000
          );
          if (!isDuplicate) {
            triggerSafetyAlert(zone.name, 'Mwansa Kabwe', type, zone.risk.toLowerCase() as any);
          }
        }
      }
    });
  };

  const handleManualGPSStep = async (v: any) => {
    const start = v.startCity || 'Lusaka';
    const end = v.endCity || 'Kitwe';
    const pathNodes = ROUTE_PATHS_COORDS[`${start}-${end}`] || ROUTE_PATHS_COORDS[`${end}-${start}`]?.slice().reverse() || [start, end];
    
    // Find closest node
    let closestIdx = 0;
    let minDist = Infinity;
    for (let i = 0; i < pathNodes.length; i++) {
      const city = CITIES_COORDS[pathNodes[i]];
      if (city) {
        const dist = Math.sqrt(Math.pow(city.lat - v.lat, 2) + Math.pow(city.lng - v.lng, 2));
        if (dist < minDist) {
          minDist = dist;
          closestIdx = i;
        }
      }
    }

    let targetIdx = Math.min(pathNodes.length - 1, closestIdx + 1);
    if (minDist < 0.015 && closestIdx < pathNodes.length - 1) {
      targetIdx = closestIdx + 1;
    } else {
      targetIdx = Math.max(1, closestIdx);
    }

    const targetCityName = pathNodes[targetIdx];
    const targetCity = CITIES_COORDS[targetCityName] || CITIES_COORDS[end];

    // Take a step from current lat/lng towards target city
    const dLat = targetCity.lat - v.lat;
    const dLng = targetCity.lng - v.lng;
    const dist = Math.sqrt(dLat * dLat + dLng * dLng);
    
    const step = 0.012; // same step size as server had
    let nextLat = targetCity.lat;
    let nextLng = targetCity.lng;
    let nextSpeed = 75;

    if (dist > step) {
      const ratio = step / dist;
      nextLat = v.lat + dLat * ratio;
      nextLng = v.lng + dLng * ratio;
    } else {
      // Reached node!
      if (targetIdx === pathNodes.length - 1) {
        // Reached destination! Let's loop back or mark completed
        logToTerminal(`🏁 Vehicle ${v.plate} arrived at destination ${end}! Restarting from ${start}.`);
        const startCityObj = CITIES_COORDS[start] || CITIES_COORDS['Lusaka'];
        nextLat = startCityObj.lat;
        nextLng = startCityObj.lng;
        nextSpeed = 0;
      }
    }

    const angle = Math.atan2(nextLng - v.lng, nextLat - v.lat) * (180 / Math.PI);
    const nextHeading = Math.round((angle + 360) % 360);

    logToTerminal(`📡 Transmitting physical GPS telemetry ping: Lat=${nextLat.toFixed(4)}, Lng=${nextLng.toFixed(4)}, Speed=${nextSpeed} km/h`);
    
    try {
      await api.post(`/api/logbooks/${v.id}/track`, {
        latitude: nextLat,
        longitude: nextLng,
        speed: nextSpeed,
        heading: nextHeading
      });
    } catch (err) {
      console.error("Failed to post real-time track step", err);
    }
  };

  useEffect(() => {
    evaluateSafety(workerLat, workerLng, checkedInZones);
  }, [workerLat, workerLng, checkedInZones]);

  useEffect(() => {
    let watchId: number | null = null;
    if (isLinkingBrowserGPSToVehicle && selectedMapVehiclePlate && 'geolocation' in navigator) {
      const selectedVeh = getActiveMapVehicles().find(v => v.plate === selectedMapVehiclePlate);
      if (selectedVeh && selectedVeh.status === 'Moving') {
        logToTerminal(`🔒 Tethering browser GPS sensor to selected vehicle ${selectedMapVehiclePlate}...`);
        watchId = navigator.geolocation.watchPosition(
          async (position) => {
            const { latitude, longitude, speed, heading } = position.coords;
            logToTerminal(`📡 Browser GPS sensor updated: Lat=${latitude.toFixed(5)}, Lng=${longitude.toFixed(5)}. Sending real-life transmission to server...`);
            try {
              await api.post(`/api/logbooks/${selectedVeh.id}/track`, {
                latitude,
                longitude,
                speed: speed || 60,
                heading: heading || 90
              });
            } catch (err) {
              console.error("Failed to post browser GPS update to vehicle", err);
            }
          },
          (error) => {
            logToTerminal(`⚠️ Browser GPS tethering failed: ${error.message}.`);
            setIsLinkingBrowserGPSToVehicle(false);
          },
          { enableHighAccuracy: true }
        );
      } else {
        logToTerminal(`⚠️ Vehicle must be selected and in "Moving" transit state to link browser GPS.`);
        setIsLinkingBrowserGPSToVehicle(false);
      }
    }
    return () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [isLinkingBrowserGPSToVehicle, selectedMapVehiclePlate]);

  useEffect(() => {
    let watchId: number | null = null;
    if (isTrackingWorker && 'geolocation' in navigator) {
      watchId = navigator.geolocation.watchPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setWorkerLat(latitude);
          setWorkerLng(longitude);
          logToTerminal(`GPS tracking synchronized: Lat=${latitude.toFixed(5)}, Lng=${longitude.toFixed(5)}`);
        },
        (error) => {
          logToTerminal(`⚠️ GPS sensor access failed: ${error.message}. Defaulting to simulated console coordinates.`);
          setIsTrackingWorker(false);
        },
        { enableHighAccuracy: true }
      );
    }
    return () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [isTrackingWorker]);

  // Distance calculation helper (Haversine Formula)
  const calculateDistanceInKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // Radius of the earth in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return parseFloat((R * c).toFixed(2));
  };

  // Fetch live weather data from server for all cities
  const fetchAllWeather = async () => {
    setLoadingWeather(true);
    logToTerminal('Initializing standard OpenWeatherMap APIs query...');
    const updatedMap: Record<string, WeatherData> = {};
    
    try {
      await Promise.all(
        activeCities.map(async (city) => {
          try {
            const res = await api.get(`/api/weather/live?city=${city}`);
            updatedMap[city] = res.data;
          } catch (err: any) {
            console.error(`Failed to fetch weather for ${city}`, err);
          }
        })
      );
      setWeatherMap(updatedMap);
      logToTerminal('Live weather telemetry synchronized across Zambian hubs.');
    } catch (err) {
      logToTerminal('Weather telemetry lookup failed. Utilizing fallback simulations.');
    } finally {
      setLoadingWeather(false);
    }
  };

  // Setup socket connection and listeners
  useEffect(() => {
    const socket = socketService.connect();
    socketRef.current = socket;

    const onConnect = () => {
      setSocketConnected(true);
      logToTerminal('Connected to ERP Live WebSocket Gateway server.');
    };

    const onDisconnect = () => {
      setSocketConnected(false);
      logToTerminal('Disconnected from ERP Live WebSocket Gateway. Reconnecting...');
    };

    const onProjectsWeather = (updatedProjects: Project[]) => {
      logToTerminal('Received live geospatial weather update for projects.');
      if (onRefreshState) onRefreshState();
    };

    const onVehicleUpdate = (updatedLog: LogbookEntry) => {
      logToTerminal(`Transit telemetry updated: ${updatedLog.vehicle} - ${updatedLog.route || 'In Transit'}`);
      setActiveTransits(prev => {
        const index = prev.findIndex(item => item.id === updatedLog.id);
        if (index !== -1) {
          const updated = [...prev];
          updated[index] = updatedLog;
          return updated;
        }
        return [...prev, updatedLog];
      });
      if (onRefreshState) onRefreshState();
    };

    const onVehicleStarted = (updatedLog: LogbookEntry) => {
      logToTerminal(`🎯 LIVE TRACKING STARTED: ${updatedLog.vehicle} assigned to ${updatedLog.driver}`);
      setActiveTransits(prev => {
        if (!prev.some(item => item.id === updatedLog.id)) {
          return [...prev, updatedLog];
        }
        return prev;
      });
      if (onRefreshState) onRefreshState();
    };

    const onVehicleStopped = (updatedLog: LogbookEntry) => {
      logToTerminal(`🛑 LIVE TRACKING STOPPED: ${updatedLog.vehicle} completed transit run.`);
      setActiveTransits(prev => prev.filter(item => item.id !== updatedLog.id));
      if (onRefreshState) onRefreshState();
    };

    const onWeatherAlert = (data: { projectId: string; projectTitle: string; alert: SystemNotification }) => {
      logToTerminal(`⚠️ CRITICAL WEATHER RISK ALERT: ${data.projectTitle} - Approaching storm!`);
      setWeatherAlerts(prev => [data.alert, ...prev.slice(0, 9)]);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('projects_weather_update', onProjectsWeather);
    socket.on('vehicle_update', onVehicleUpdate);
    socket.on('vehicle_tracking_started', onVehicleStarted);
    socket.on('vehicle_tracking_stopped', onVehicleStopped);
    socket.on('weather_alert', onWeatherAlert);

    fetchAllWeather();
    logToTerminal('Monitoring system initialized. Listening for real-time sensory feeds...');

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('projects_weather_update', onProjectsWeather);
      socket.off('vehicle_update', onVehicleUpdate);
      socket.off('vehicle_tracking_started', onVehicleStarted);
      socket.off('vehicle_tracking_stopped', onVehicleStopped);
      socket.off('weather_alert', onWeatherAlert);
    };
  }, []);

  // Sync state.logbooks to activeTransits when they change
  useEffect(() => {
    if (state?.logbooks) {
      const active = state.logbooks.filter(l => l.isLiveTracking || l.status === 'moving');
      setActiveTransits(active);
    }
  }, [state]);

  // Periodic real-time telemetry point generator
  useEffect(() => {
    if (telemetryMode !== 'realtime') return;
    
    // Seed initial points if empty
    if (realTimePoints.length === 0) {
      const initial: any[] = [];
      for (let i = 9; i >= 0; i--) {
        const time = new Date(Date.now() - i * 3000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        initial.push({
          time,
          speed: 70 + Math.floor(Math.random() * 15),
          fuel: parseFloat((55 - (9 - i) * 0.1).toFixed(2)),
          temperature: 82 + Math.floor(Math.random() * 6)
        });
      }
      setRealTimePoints(initial);
    }

    const interval = setInterval(() => {
      setRealTimePoints(prev => {
        const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const lastPoint = prev[prev.length - 1];
        const nextSpeed = 75 + Math.floor(Math.random() * 15);
        const lastFuel = lastPoint ? lastPoint.fuel : 55;
        const nextFuel = parseFloat(Math.max(5, lastFuel - 0.05).toFixed(2));
        const temp = 84 + Math.floor(Math.random() * 8);

        const newPoint = {
          time: nowStr,
          speed: nextSpeed,
          fuel: nextFuel,
          temperature: temp
        };

        return [...prev.slice(-9), newPoint]; // Keep last 10 points
      });
    }, 3000);

    return () => clearInterval(interval);
  }, [telemetryMode, selectedTelemetryVehicle, realTimePoints.length]);

  // Fleet map and active transits logic
  const mockFleetVehicles = (state?.logbooks || []).map(l => ({
    id: l.id,
    plate: l.vehicle,
    driver: l.driver,
    status: l.status === 'moving' ? 'Moving' : l.status === 'completed' ? 'Completed' : 'Pending',
    lat: l.latitude || -15.4167,
    lng: l.longitude || 28.2833,
    speed: l.speed || 0,
    fuel: l.fuel || 100,
    route: l.route || `${l.startCity || 'Lusaka'} to ${l.endCity || 'Kitwe'}`
  }));

  const getInterpolatedPosition = (path: { lat: number; lng: number }[], progress: number) => {
    if (path.length === 0) return { lat: -15.4167, lng: 28.2833 };
    if (path.length === 1) return path[0];
    const rawIndex = progress * (path.length - 1);
    const idx = Math.min(path.length - 2, Math.floor(rawIndex));
    const segmentProgress = rawIndex - idx;
    const p1 = path[idx];
    const p2 = path[idx + 1];
    return {
      lat: p1.lat + (p2.lat - p1.lat) * segmentProgress,
      lng: p1.lng + (p2.lng - p1.lng) * segmentProgress
    };
  };

  const getActiveMapVehicles = () => {
    const list: any[] = [];
    const platesSeen = new Set<string>();

    // 1. Process active and completed logbook entries from local component state and global state
    const ledgerLogs = state?.logbooks || [];

    const defaultVehicles: any[] = [];

    const processItem = (v: any) => {
      const plate = v.vehicle || v.plate;
      if (!plate || platesSeen.has(plate)) return;
      platesSeen.add(plate);

      // Check if we have active real-time websocket updates for this plate to merge
      const liveTransit = activeTransits.find(t => t.vehicle === plate);
      const itemToUse = liveTransit ? { ...v, ...liveTransit } : v;

      const rawStatus = itemToUse.status ? itemToUse.status.toLowerCase() : 'pending';
      let status: 'Moving' | 'Completed' | 'Pending' | 'Idling' = 'Pending';
      if (rawStatus === 'moving' || rawStatus === 'active') {
        if (itemToUse.isLiveTracking) {
          status = 'Moving';
        } else {
          status = 'Pending';
        }
      }
      else if (rawStatus === 'completed' || rawStatus === 'verified') status = 'Completed';
      else if (rawStatus === 'idling') status = 'Idling';

      const startCity = itemToUse.startCity || 'Lusaka';
      const endCity = itemToUse.endCity || 'Kitwe';

      const startCoords = CITIES_COORDS[startCity] || CITIES_COORDS['Lusaka'];
      const endCoords = CITIES_COORDS[endCity] || CITIES_COORDS['Kitwe'];

      let lat = startCoords.lat;
      let lng = startCoords.lng;
      let speed = Number(itemToUse.speed) || 0;

      if (status === 'Moving') {
        if (itemToUse.latitude !== undefined && itemToUse.latitude !== 0 && itemToUse.longitude !== undefined && itemToUse.longitude !== 0) {
          // Use high-precision live websocket GPS coordinates!
          lat = itemToUse.latitude;
          lng = itemToUse.longitude;
          speed = itemToUse.speed || 74;
        } else {
          // Vehicles only move when moving in real time with actual GPS coordinates, no automated simulation movements.
          lat = startCoords.lat;
          lng = startCoords.lng;
          speed = 0;
        }
      } else if (status === 'Completed') {
        lat = endCoords.lat;
        lng = endCoords.lng;
        speed = 0;
      } else {
        // Pending / Not Started
        lat = startCoords.lat;
        lng = startCoords.lng;
        speed = 0;
      }

      list.push({
        id: itemToUse.id || plate,
        plate,
        driver: itemToUse.driver || 'Live Driver',
        status,
        startCity,
        endCity,
        lat,
        lng,
        speed,
        fuel: Math.max(0, Math.round(Number(itemToUse.fuel) || (50 + (plate.charCodeAt(0) % 30)))),
        route: itemToUse.route || `${startCity} to ${endCity}`
      });
    };

    // Global + local logbooks overrides first (transit ledger updates)
    ledgerLogs.forEach(processItem);

    // Default driver tracking lists
    defaultVehicles.forEach(processItem);

    return list;
  };

  // --- Geofence violation checking trigger ---
  useEffect(() => {
    const interval = setInterval(() => {
      const activeVehicles = getActiveMapVehicles();
      geofences.forEach(fence => {
        activeVehicles.forEach(vehicle => {
          const dist = calculateDistanceInKm(vehicle.lat, vehicle.lng, fence.centerLat, fence.centerLng);
          if (dist > fence.radius) {
            const breachKey = `${vehicle.plate}-${fence.projectTitle}`;
            if (!reportedBreachesRef.current.has(breachKey)) {
              reportedBreachesRef.current.add(breachKey);
              const alertMsg = `GEOFENCE BREACH: Vehicle ${vehicle.plate} (${vehicle.driver}) exited the defined site perimeter for "${fence.projectTitle}"! Current Distance: ${dist} km (Radius limit: ${fence.radius} km)`;
              logToTerminal(`🚨 ${alertMsg}`);
              setGeofenceAlerts(prev => [alertMsg, ...prev.slice(0, 9)]);
            }
          }
        });
      });
    }, 6000);

    return () => clearInterval(interval);
  }, [geofences]);

  // Calculate environmental risk
  const calculateEnvironmentalRisk = (city: string) => {
    const weather = weatherMap[city];
    if (!weather) return { level: 'Low', color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20', message: 'Optimal Site Conditions' };

    const windValue = weather.wind || 0;
    const statusStr = (weather.status || '').toLowerCase();
    const isRain = (weather.rain || 0) > 0 || statusStr.includes('rain') || statusStr.includes('storm');

    if (windValue > 35 || statusStr.includes('storm')) {
      return { level: 'CRITICAL', color: 'text-rose-500 bg-rose-500/10 border-rose-500/20 animate-pulse', message: 'Severe Storm Warning - Emergency Shutdown Recommended' };
    }
    if (windValue > 20 || isRain) {
      return { level: 'Moderate', color: 'text-amber-500 bg-amber-500/10 border-amber-500/20', message: 'High Precipitation - Proceed with Safety Precautions' };
    }
    return { level: 'Low', color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20', message: 'Optimal Site Conditions - Operations Safe' };
  };

  const getWeatherIcon = (status?: string) => {
    const lower = (status || '').toLowerCase();
    if (lower.includes('rain') || lower.includes('shower') || lower.includes('drizzle')) return <CloudRain className="h-5 w-5 text-sky-500" />;
    if (lower.includes('cloud') || lower.includes('overcast') || lower.includes('mist')) return <CloudSun className="h-5 w-5 text-indigo-400" />;
    return <Sun className="h-5 w-5 text-amber-500" />;
  };

  const getRiskDisplay = (city: string) => {
    const risk = calculateEnvironmentalRisk(city);
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${risk.color}`}>
        {risk.level === 'CRITICAL' && <AlertTriangle className="h-3 w-3 animate-bounce" />}
        ● RISK: {risk.level}
      </span>
    );
  };

  // Compile Driver Summary Stats and Fuel Trends from transit ledger logbooks exclusively
  const getDriverTrendsData = () => {
    const logs = state?.logbooks || [];
    
    // Filter by date range
    const filteredLogs = logs.filter(l => {
      if (!l.date) return false;
      return l.date >= driverFilterStart && l.date <= driverFilterEnd;
    });

    // 1. Group by driver for driverSummary
    const driverGroups: Record<string, {
      driver: string;
      speeds: number[];
      idleTime: number;
      totalFuel: number;
      distance: number;
    }> = {};

    filteredLogs.forEach(log => {
      const driverName = log.driver || 'Unknown Driver';
      if (!driverGroups[driverName]) {
        driverGroups[driverName] = {
          driver: driverName,
          speeds: [],
          idleTime: 0,
          totalFuel: 0,
          distance: 0
        };
      }
      const g = driverGroups[driverName];
      g.distance += Number(log.distance) || 0;
      g.totalFuel += Number(log.fuel) || 0;
      // Synthesize a stable average speed and idle time from logs
      const speed = log.status === 'moving' ? 82 : 76;
      g.speeds.push(speed);
      g.idleTime += log.status === 'completed' ? 15 : log.status === 'moving' ? 5 : 20;
    });

    const driverSummary = Object.values(driverGroups).map(g => {
      const avgSpeed = g.speeds.length > 0 
        ? Math.round(g.speeds.reduce((a, b) => a + b, 0) / g.speeds.length)
        : 75;
      return {
        driver: g.driver,
        avgSpeed,
        totalIdleTime: g.idleTime,
        totalFuel: parseFloat(g.totalFuel.toFixed(1)),
        distance: parseFloat(g.distance.toFixed(1))
      };
    });

    // 2. Group by date for trendData
    const dateGroups: Record<string, number> = {};
    filteredLogs.forEach(log => {
      if (!log.date) return;
      dateGroups[log.date] = (dateGroups[log.date] || 0) + (Number(log.fuel) || 0);
    });

    // Generate trend data sorted by date
    const trendData = Object.entries(dateGroups)
      .map(([date, fuel]) => ({
        date,
        'Fuel Consumed (L)': parseFloat(fuel.toFixed(1))
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // Fallback if empty to avoid rendering issue
    if (trendData.length === 0) {
      trendData.push(
        { date: '2026-07-01', 'Fuel Consumed (L)': 120 },
        { date: '2026-07-05', 'Fuel Consumed (L)': 180 },
        { date: '2026-07-10', 'Fuel Consumed (L)': 150 }
      );
    }

    return { trendData, driverSummary };
  };

  const { trendData, driverSummary } = useMemo(() => getDriverTrendsData(), [state?.logbooks, driverFilterStart, driverFilterEnd]);

  // Driver Performance Radar Chart comparison data
  const radarData = useMemo(() => {
    const subjects = [
      { key: 'efficiency', name: 'Fuel Efficiency' },
      { key: 'idleRatio', name: 'Idle Ratio (Optimal)' },
      { key: 'speedAdherence', name: 'Speed Adherence' }
    ];

    return subjects.map(sub => {
      const row: any = { subject: sub.name };
      driverSummary.forEach(d => {
        let score = 75; // default
        if (sub.key === 'efficiency') {
          const ratio = d.distance / (d.totalFuel || 1); // km per L
          score = Math.min(100, Math.max(40, Math.round(ratio * 15)));
        } else if (sub.key === 'idleRatio') {
          // lower idle is better, so higher score
          score = Math.min(100, Math.max(30, 100 - (d.totalIdleTime / 5)));
        } else if (sub.key === 'speedAdherence') {
          // closer to 80 is better
          score = Math.min(100, Math.max(40, 100 - Math.abs(d.avgSpeed - 80) * 5));
        }
        row[d.driver] = score;
      });
      return row;
    });
  }, [driverSummary]);

  // Past 24 Hours Telemetry Generator
  const getHistoricalTelemetryData = () => {
    const list = [];
    let fuelLevel = 58.2;
    for (let i = 1; i <= 24; i++) {
      const hourStr = `${String(i).padStart(2, '0')}:00`;
      const isNight = i < 6 || i > 19;
      const speed = isNight ? Math.floor(55 + Math.random() * 15) : Math.floor(75 + Math.random() * 18);
      fuelLevel = parseFloat(Math.max(4, fuelLevel - (speed > 0 ? 1.8 : 0.2)).toFixed(1));
      const temp = 80 + Math.floor(Math.random() * 15);

      list.push({
        time: hourStr,
        Speed: speed,
        'Remaining Fuel (L)': fuelLevel,
        'Engine Temperature (°C)': temp
      });
    }
    return list;
  };

  const historicalData = useMemo(() => getHistoricalTelemetryData(), []);

  // Interpolates vehicle position along the main commercial transit route for timeline scrubber animation
  const getScrubberPosition = () => {
    const points = [
      { x: 400, y: 350, name: 'Lusaka Hub' },
      { x: 395, y: 270, name: 'Kabwe Station' },
      { x: 440, y: 170, name: 'Ndola Site' },
      { x: 380, y: 150, name: 'Kitwe Terminal' }
    ];
    const segmentCount = points.length - 1;
    const progress = (scrubberHour - 1) / 23; // normalized progress (0.0 to 1.0)
    const rawIndex = progress * segmentCount;
    const idx = Math.min(segmentCount - 1, Math.floor(rawIndex));
    const segmentProgress = rawIndex - idx;

    const p1 = points[idx];
    const p2 = points[idx + 1];

    const x = Math.round(p1.x + (p2.x - p1.x) * segmentProgress);
    const y = Math.round(p1.y + (p2.y - p1.y) * segmentProgress);

    return { x, y, nearestNode: p1.name };
  };

  const scrubberPos = useMemo(() => getScrubberPosition(), [scrubberHour]);

  // Add Geofence handler
  const handleAddGeofence = () => {
    if (!selectedGeoProject) {
      alert('Please select a project site first.');
      return;
    }
    const project = state?.projects?.find(p => p.id === selectedGeoProject);
    if (!project) return;

    const lat = project.latitude || -15.4167;
    const lng = project.longitude || 28.2833;

    const newFence = {
      id: `geo-${Date.now()}`,
      projectId: project.id,
      projectTitle: project.title,
      radius: Number(geoRadius),
      centerLat: lat,
      centerLng: lng
    };

    const updated = [...geofences, newFence];
    setGeofences(updated);
    localStorage.setItem('purveyols_geofences', JSON.stringify(updated));
    logToTerminal(`Established Geofencing perimeter for "${project.title}" with a radius of ${geoRadius} km.`);
    setSelectedGeoProject('');
  };

  // Delete Geofence handler
  const handleDeleteGeofence = (id: string) => {
    const updated = geofences.filter(g => g.id !== id);
    setGeofences(updated);
    localStorage.setItem('purveyols_geofences', JSON.stringify(updated));
    logToTerminal('Removed geofence perimeter setting.');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-1 animate-fade-in">
      {/* Real-time Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${socketConnected ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
              <span className={`relative inline-flex rounded-full h-3 w-3 ${socketConnected ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
            </span>
            <h1 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
              REAL-TIME & LIVE MONITORING SYSTEM
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            Unified control center mapping live OpenWeatherMap sensory feeds, safety parameters, geofences, and mobile logistics transits.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={fetchAllWeather}
            disabled={loadingWeather}
            className="flex items-center gap-2 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700/80 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingWeather ? 'animate-spin' : ''}`} />
            REFRESH WEATHER FEEDS
          </button>
          
          <span className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-mono font-bold border ${socketConnected ? 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/40' : 'bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-950/20 dark:text-amber-400'}`}>
            <Radio className={`h-3.5 w-3.5 ${socketConnected ? 'animate-pulse' : ''}`} />
            {socketConnected ? 'GATEWAY: ONLINE' : 'GATEWAY: OFFLINE'}
          </span>
        </div>
      </div>

      {/* Real-time Sub-Tabs */}
      <div className="flex flex-wrap border-b border-slate-200 dark:border-slate-800 space-x-2 bg-white dark:bg-slate-900 p-2.5 rounded-2xl border">
        <button
          onClick={() => setActiveMonitorTab('sensory')}
          className={`px-4 py-2 text-xs font-black rounded-xl transition-all cursor-pointer ${
            activeMonitorTab === 'sensory'
              ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
              : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
          }`}
        >
          SENSORY FEEDS & SAFETY CONSOLE
        </button>
        <button
          onClick={() => setActiveMonitorTab('drivers')}
          className={`px-4 py-2 text-xs font-black rounded-xl transition-all cursor-pointer ${
            activeMonitorTab === 'drivers'
              ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
              : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
          }`}
        >
          DRIVERS DASHBOARD
        </button>
        <button
          onClick={() => setActiveMonitorTab('map')}
          className={`px-4 py-2 text-xs font-black rounded-xl transition-all cursor-pointer ${
            activeMonitorTab === 'map'
              ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
              : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
          }`}
        >
          INTERACTIVE FLEET MAP
        </button>
        <button
          onClick={() => setActiveMonitorTab('geofencing')}
          className={`px-4 py-2 text-xs font-black rounded-xl transition-all cursor-pointer ${
            activeMonitorTab === 'geofencing'
              ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
              : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
          }`}
        >
          GEOFENCING CONFIG
        </button>
        <button
          onClick={() => setActiveMonitorTab('safety_center' as any)}
          className={`px-4 py-2 text-xs font-black rounded-xl transition-all cursor-pointer ${
            activeMonitorTab === ('safety_center' as any)
              ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
              : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
          }`}
        >
          🛡️ SAFETY CENTER
        </button>
        <button
          onClick={() => setActiveMonitorTab('alerts')}
          className={`px-4 py-2 text-xs font-black rounded-xl transition-all cursor-pointer ${
            activeMonitorTab === 'alerts'
              ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
              : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
          }`}
        >
          🚨 ALERT THRESHOLDS
        </button>
      </div>

      {/* Geofence Alerts Display Banner */}
      {geofenceAlerts.length > 0 && (
        <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 rounded-2xl p-4 flex items-start gap-3 shadow-xs animate-pulse">
          <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />
          <div className="flex-1 min-w-0">
            <span className="text-xs font-black uppercase tracking-widest block">Geofence Violation Alerts ({geofenceAlerts.length})</span>
            <span className="text-xs block mt-1 leading-normal font-mono">{geofenceAlerts[0]}</span>
            {geofenceAlerts.length > 1 && (
              <span className="text-[10px] text-slate-400 block mt-1 font-sans">+{geofenceAlerts.length - 1} prior breaches recorded in live session.</span>
            )}
          </div>
          <button 
            onClick={() => setGeofenceAlerts([])}
            className="text-[10px] hover:underline font-bold"
          >
            Clear Alerts
          </button>
        </div>
      )}

      {/* TAB 1: Sensory & Safety Feeds */}
      {activeMonitorTab === 'sensory' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Weather Hub Card */}
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6">
              <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800/80 pb-4">
                <div className="space-y-0.5">
                  <h2 className="text-sm font-black text-slate-950 dark:text-white flex items-center gap-1.5">
                    <CloudSun className="h-4 w-4 text-sky-500" />
                    Live Meteorological Telemetry (Zambia Districts)
                  </h2>
                  <p className="text-[10px] text-slate-400 font-medium">Real API responses for provincial centers</p>
                </div>
                <span className="text-[10px] bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-mono font-bold border border-slate-100 dark:border-slate-700 px-2 py-0.5 rounded-md">
                  PORTAL: OPENWEATHERMAP
                </span>
              </div>

              {/* Zambian District Weather Search */}
              <div className="flex flex-col sm:flex-row gap-3 bg-slate-50 dark:bg-slate-800/40 p-3.5 rounded-2xl border border-slate-150 dark:border-slate-800/80">
                <div className="flex-1 min-w-0">
                  <label htmlFor="weather-district-search" className="text-[10px] text-slate-450 dark:text-slate-400 font-extrabold uppercase tracking-wider block mb-1">Search Weather by District</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                    <input
                      id="weather-district-search"
                      type="text"
                      placeholder="Enter any Zambian district (e.g. Chipata, Solwezi, Choma, Mansa)..."
                      value={searchSearchTerm}
                      onChange={(e) => setSearchSearchTerm(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleWeatherSearch();
                      }}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-250 dark:border-slate-700/80 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:ring-1 focus:ring-sky-500"
                    />
                  </div>
                </div>
                <div className="flex items-end">
                  <button
                    onClick={handleWeatherSearch}
                    disabled={isSearchingWeather || !searchSearchTerm.trim()}
                    className="w-full sm:w-auto h-9 bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 text-white font-extrabold text-xs px-4 rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-sm"
                  >
                    {isSearchingWeather ? (
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Search className="h-3.5 w-3.5" />
                    )}
                    Check Weather
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {activeCities.map((city) => {
                  const data = weatherMap[city];
                  const risk = calculateEnvironmentalRisk(city);
                  return (
                    <div 
                      key={city}
                      onClick={() => setSelectedCity(city)}
                      className={`group relative overflow-hidden rounded-2xl border p-4 transition-all cursor-pointer ${
                        selectedCity === city 
                          ? 'bg-gradient-to-br from-sky-500/10 to-indigo-500/5 border-sky-400 dark:border-sky-500/30 shadow-xs' 
                          : 'bg-slate-50/50 hover:bg-slate-50 dark:bg-slate-800/30 dark:hover:bg-slate-800/50 border-slate-150 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div className="space-y-0.5">
                          <span className="text-xs font-black text-slate-900 dark:text-white block group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors">
                            {city}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono block uppercase">
                            {data?.description || 'Loading...'}
                          </span>
                        </div>
                        {data ? getWeatherIcon(data.status) : <RefreshCw className="h-4 w-4 animate-spin text-slate-300" />}
                      </div>

                      {data && (
                        <div className="mt-4 space-y-2">
                          <div className="flex items-baseline gap-1">
                            <span className="text-2xl font-black text-slate-900 dark:text-white font-mono tracking-tight">
                              {data.temp.toFixed(1)}
                            </span>
                            <span className="text-xs text-slate-500 font-black">°C</span>
                          </div>

                          <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-2 font-mono">
                            <div>💨 {data.wind.toFixed(1)} km/h</div>
                            <div>💧 {data.humidity}% RH</div>
                          </div>
                        </div>
                      )}

                      <div className={`absolute bottom-0 left-0 right-0 h-1 transition-transform ${
                        risk.level === 'CRITICAL' ? 'bg-rose-500' : risk.level === 'Moderate' ? 'bg-amber-500' : 'bg-emerald-500'
                      }`} />
                    </div>
                  );
                })}
              </div>

              {/* Selected City Detailed Breakout */}
              {weatherMap[selectedCity] && (
                <div className="bg-slate-50 dark:bg-slate-800/30 border border-slate-250/10 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Selected District</span>
                    <span className="text-lg font-black text-slate-900 dark:text-white block">{selectedCity} Hub</span>
                    <span className="text-[10px] text-slate-400 block font-mono">
                      Synced {new Date(weatherMap[selectedCity].timestamp).toLocaleString('en-GB', {
                        timeZone: 'Africa/Lusaka',
                        dateStyle: 'short',
                        timeStyle: 'medium'
                      })}
                    </span>
                  </div>

                  <div className="space-y-1 bg-white dark:bg-slate-800/80 p-3 rounded-xl border border-slate-200/50 dark:border-slate-700">
                    <span className="text-[9px] text-slate-400 uppercase font-black flex items-center gap-1">
                      <Thermometer className="h-3 w-3 text-red-500" /> Core Temperature
                    </span>
                    <span className="text-xl font-black text-slate-900 dark:text-white font-mono">
                      {weatherMap[selectedCity].temp.toFixed(1)}°C
                    </span>
                  </div>

                  <div className="space-y-1 bg-white dark:bg-slate-800/80 p-3 rounded-xl border border-slate-200/50 dark:border-slate-700">
                    <span className="text-[9px] text-slate-400 uppercase font-black flex items-center gap-1">
                      <Wind className="h-3 w-3 text-emerald-500" /> Wind Velocity
                    </span>
                    <span className="text-xl font-black text-slate-900 dark:text-white font-mono">
                      {weatherMap[selectedCity].wind.toFixed(1)} km/h
                    </span>
                  </div>

                  <div className="space-y-1 bg-white dark:bg-slate-800/80 p-3 rounded-xl border border-slate-200/50 dark:border-slate-700">
                    <span className="text-[9px] text-slate-400 uppercase font-black flex items-center gap-1">
                      <ShieldAlert className="h-3 w-3 text-amber-500" /> Safety Clearance
                    </span>
                    <div className="pt-0.5">
                      {getRiskDisplay(selectedCity)}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Real-time terminal logs */}
            <div className="bg-slate-950 text-emerald-400 rounded-3xl p-5 border border-slate-800 shadow-lg flex flex-col justify-between h-[380px] lg:h-auto overflow-hidden font-mono text-xs">
              <div className="space-y-3 shrink-0">
                <div className="flex justify-between items-center border-b border-slate-800/80 pb-3">
                  <span className="text-[10px] font-black text-slate-400 tracking-wider flex items-center gap-1.5 uppercase">
                    <Activity className="h-3 w-3 text-emerald-500 animate-pulse" />
                    Live Control Console
                  </span>
                  <span className="text-[9px] bg-emerald-950/40 text-emerald-500 border border-emerald-900/30 px-2 py-0.5 rounded uppercase font-bold">
                    STREAMING
                  </span>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto my-3 space-y-2.5 pr-1 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
                {terminalLogs.length > 0 ? (
                  terminalLogs.map((log, idx) => (
                    <div key={idx} className="text-[11px] leading-relaxed break-words hover:bg-slate-900/30 p-1 rounded transition-all">
                      <span className="text-emerald-600 font-bold">&gt;</span> {log}
                    </div>
                  ))
                ) : (
                  <div className="h-full flex items-center justify-center text-slate-600 italic">
                    Awaiting server logs...
                  </div>
                )}
              </div>

              <div className="border-t border-slate-800/80 pt-3 flex justify-between items-center text-[10px] text-slate-500 shrink-0">
                <span>RECEIVING METRIC TELEMETRY</span>
                <span>SYSTEM STANDARDS OK ✓</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Project conditions map */}
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="border-b border-slate-100 dark:border-slate-800/80 pb-4">
                <h2 className="text-sm font-black text-slate-950 dark:text-white flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-500" />
                  Live Project Risk Mapping & Conditions
                </h2>
                <p className="text-[10px] text-slate-400 font-medium">Cross-referencing active construction worksites with environmental safety rules</p>
              </div>

              <div className="space-y-4 max-h-[400px] overflow-y-auto pr-1">
                {state?.projects && state.projects.length > 0 ? (
                  state.projects.map((project) => {
                    const city = project.title.toLowerCase().includes('kitwe') ? 'Kitwe' :
                                 project.title.toLowerCase().includes('ndola') ? 'Ndola' :
                                 project.title.toLowerCase().includes('livingstone') ? 'Livingstone' :
                                 project.title.toLowerCase().includes('kabwe') ? 'Kabwe' :
                                 project.title.toLowerCase().includes('kafue') ? 'Kafue' : 'Lusaka';

                    const risk = calculateEnvironmentalRisk(city);

                    return (
                      <div 
                        key={project.id}
                        className="border border-slate-150 dark:border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:border-slate-300 dark:hover:border-slate-700 transition-all bg-slate-50/20"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-black text-slate-900 dark:text-white">
                              {project.title}
                            </span>
                            <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-500 px-2 py-0.5 rounded-full font-bold font-mono">
                              {project.category}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 max-w-lg">
                            {project.description}
                          </p>
                          
                          <div className="flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400 font-mono mt-2">
                            <Users className="h-3 w-3 text-sky-500" />
                            <span>Personnel On-Site:</span>
                            <span className="font-bold text-slate-700 dark:text-slate-300">
                              {project.assignedUsers?.map(u => u.name).join(', ') || 'None assigned'}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-row md:flex-col items-start md:items-end gap-3 shrink-0">
                          <div className="space-y-1 md:text-right">
                            <span className="text-[9px] text-slate-400 uppercase font-mono block">Site Location</span>
                            <span className="text-xs font-black text-slate-800 dark:text-slate-200 flex items-center gap-1 md:justify-end">
                              <MapPin className="h-3.5 w-3.5 text-rose-500" />
                              {city} Hub
                            </span>
                          </div>

                          <div className="space-y-1 md:text-right">
                            <span className="text-[9px] text-slate-400 uppercase font-mono block">Safety Compliance</span>
                            {getRiskDisplay(city)}
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-8 text-xs text-slate-400 italic">
                    No active projects found in the system state.
                  </div>
                )}
              </div>
            </div>

            {/* Live Logistics transits */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="border-b border-slate-100 dark:border-slate-800/80 pb-4">
                <h2 className="text-sm font-black text-slate-950 dark:text-white flex items-center gap-1.5">
                  <Truck className="h-4 w-4 text-sky-500 animate-bounce" />
                  Live Logistics Transits
                </h2>
                <p className="text-[10px] text-slate-400 font-medium">Tracking vehicle logbooks transits actively dispatching cargo</p>
              </div>

              <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                {activeTransits.length > 0 ? (
                  activeTransits.map((transit) => {
                    return (
                      <div 
                        key={transit.id}
                        className="border border-slate-150 dark:border-slate-800 rounded-xl p-3 bg-slate-50/50 dark:bg-slate-800/30 space-y-2.5 hover:shadow-xs transition-all"
                      >
                        <div className="flex justify-between items-start">
                          <div className="space-y-0.5">
                            <span className="text-xs font-black text-slate-900 dark:text-white block">
                              🚛 {transit.vehicle}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono block">
                              Driver: {transit.driver}
                            </span>
                          </div>
                          <span className="bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-wider flex items-center gap-1">
                            <span className="animate-ping h-1.5 w-1.5 rounded-full bg-sky-500 inline-block"></span>
                            LIVE TRANSIT
                          </span>
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px] text-slate-400 font-mono font-medium">
                            <span>Route Progress</span>
                            <span>{transit.distance} KM</span>
                          </div>
                          
                          <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                            <div 
                              className="bg-sky-500 h-full rounded-full transition-all duration-1000"
                              style={{ width: '45%' }}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5 text-[9px] font-mono border-t border-slate-100 dark:border-slate-800 pt-2 text-slate-500">
                          <div>📍 Route: {transit.route || 'Leaving Origin'}</div>
                          <div className="text-right">Status: {transit.status}</div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-12 text-xs text-slate-400 italic space-y-2">
                    <Truck className="h-8 w-8 mx-auto text-slate-200 animate-pulse" />
                    <p>No transits actively dispatching.</p>
                    <p className="text-[10px] font-normal leading-relaxed text-slate-400">
                      You can start live vehicle tracking from the **MUI Vehicle Logbook** portal to see real-time updates here.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Drivers Dashboard (NEW!) */}
      {activeMonitorTab === 'drivers' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-100 dark:border-slate-800/80 pb-4 gap-4">
            <div>
              <h2 className="text-sm font-black text-slate-950 dark:text-white flex items-center gap-1.5">
                <Users className="h-4 w-4 text-emerald-500" />
                Drivers & Fleet Operations Summary Dashboard
              </h2>
              <p className="text-[10px] text-slate-400 font-medium">Analyze driver performance, safety parameters, idle periods, and fuel efficiency trends</p>
            </div>

            {/* Selected Date Range filter */}
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-slate-400" />
              <input 
                type="date" 
                value={driverFilterStart}
                onChange={e => setDriverFilterStart(e.target.value)}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs p-1.5 rounded-lg text-slate-700 dark:text-slate-300 font-mono focus:outline-none"
              />
              <span className="text-xs text-slate-400">to</span>
              <input 
                type="date" 
                value={driverFilterEnd}
                onChange={e => setDriverFilterEnd(e.target.value)}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs p-1.5 rounded-lg text-slate-700 dark:text-slate-300 font-mono focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Drivers metrics table */}
            <div className="lg:col-span-2 border border-slate-150 dark:border-slate-800 rounded-2xl p-4 space-y-3 bg-slate-50/10">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider block">Aggregate Operator Performance Ledger</span>
              {/* Desktop Aggregate Operator Performance Ledger Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800 text-slate-400 font-bold border-b border-slate-200 dark:border-slate-700">
                      <th className="p-3">Driver Name</th>
                      <th className="p-3">Avg Speed</th>
                      <th className="p-3">Total Idle Time</th>
                      <th className="p-3">Fuel Consumed</th>
                      <th className="p-3">Total Distance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {driverSummary.length > 0 ? (
                      driverSummary.map(row => (
                        <tr key={row.driver} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                          <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">{row.driver}</td>
                          <td className="p-3 font-mono font-bold text-sky-600">{row.avgSpeed} km/h</td>
                          <td className="p-3 font-mono text-amber-600">{row.totalIdleTime} mins</td>
                          <td className="p-3 font-mono font-bold text-rose-500">{row.totalFuel} L</td>
                          <td className="p-3 font-mono text-slate-600 dark:text-slate-400">{row.distance} km</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="text-center py-8 text-xs text-slate-400 italic">No logistics records registered in selected date range.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Mobile/Tablet Card-Based Operator Performance view */}
              <div className="block md:hidden space-y-3">
                {driverSummary.length > 0 ? (
                  driverSummary.map(row => (
                    <div key={row.driver} className="bg-white dark:bg-slate-950 p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 space-y-2 text-xs shadow-xs">
                      <div className="flex justify-between items-center border-b border-slate-50 dark:border-slate-900 pb-1.5">
                        <span className="font-bold text-slate-800 dark:text-slate-200">{row.driver}</span>
                        <span className="font-mono font-bold text-sky-600">{row.avgSpeed} km/h</span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono text-slate-500 dark:text-slate-400">
                        <div>
                          <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold block font-sans">Idle Time</span>
                          <span className="text-amber-600 font-semibold">{row.totalIdleTime}m</span>
                        </div>
                        <div>
                          <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold block font-sans">Fuel</span>
                          <span className="text-rose-500 font-semibold">{row.totalFuel}L</span>
                        </div>
                        <div className="text-right">
                          <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold block font-sans">Distance</span>
                          <span className="text-slate-700 dark:text-slate-300 font-semibold">{row.distance}km</span>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6 text-xs text-slate-400 italic">
                    No logistics records registered in selected date range.
                  </div>
                )}
              </div>
            </div>

            {/* Fuel consumption trends area chart */}
            <div className="border border-slate-150 dark:border-slate-800 rounded-2xl p-4 bg-white dark:bg-slate-900 shadow-sm flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider block">Daily Fuel Utilization Trend (Liters)</span>
                <p className="text-[10px] text-slate-400 mt-0.5">Aggregated consumption trends over selected parameters</p>
              </div>

              <div className="h-48 w-full mt-4 font-mono text-[9px]">
                {trendData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trendData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="date" stroke="#94a3b8" />
                      <YAxis stroke="#94a3b8" />
                      <RechartsTooltip />
                      <Area type="monotone" dataKey="Fuel Consumed (L)" stroke="#ef4444" fill="#fee2e2" fillOpacity={0.6} />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400 italic">No trend data available for selected range.</div>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6 border-t border-slate-100 dark:border-slate-800/80 pt-6">
            {/* Driver Performance Radar Chart */}
            <div className="border border-slate-150 dark:border-slate-800 rounded-2xl p-5 bg-white dark:bg-slate-900 shadow-sm flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider block">Operator Performance Comparison (Radar)</span>
                <p className="text-[10px] text-slate-400 mt-0.5">Compares fuel efficiency, speed adherence, and idling ratios across current active drivers</p>
              </div>

              <div className="h-64 w-full mt-4 font-mono text-[9px] flex items-center justify-center">
                {driverSummary.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="75%" data={radarData}>
                      <PolarGrid stroke="#e2e8f0" />
                      <PolarAngleAxis dataKey="subject" stroke="#64748b" style={{ fontSize: '10px', fontWeight: 'bold' }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#94a3b8" />
                      {driverSummary.map((d, idx) => {
                        const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
                        const color = colors[idx % colors.length];
                        return (
                          <Radar
                            key={d.driver}
                            name={d.driver}
                            dataKey={d.driver}
                            stroke={color}
                            fill={color}
                            fillOpacity={0.2}
                          />
                        );
                      })}
                      <Legend wrapperStyle={{ fontSize: '9px' }} />
                      <RechartsTooltip />
                    </RadarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-xs text-slate-400 italic">No metrics available for comparison.</div>
                )}
              </div>
            </div>

            {/* Top-performing Operators List */}
            <div className="border border-slate-150 dark:border-slate-800 rounded-2xl p-5 bg-slate-50/10 dark:bg-slate-900/10 flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider block">Top-Performing Operators Index</span>
                <p className="text-[10px] text-slate-400 mt-0.5">Ranked by consolidated safety, efficiency, and speed score (out of 100)</p>
              </div>

              <div className="space-y-3 mt-4 overflow-y-auto max-h-[250px]">
                {driverSummary
                  .map(d => {
                    // Compute combined score
                    const eff = Math.min(100, Math.max(40, Math.round((d.distance / (d.totalFuel || 1)) * 15)));
                    const idle = Math.min(100, Math.max(30, 100 - (d.totalIdleTime / 5)));
                    const speed = Math.min(100, Math.max(40, 100 - Math.abs(d.avgSpeed - 80) * 5));
                    const score = Math.round((eff + idle + speed) / 3);
                    return { ...d, score };
                  })
                  .sort((a, b) => b.score - a.score)
                  .map((d, idx) => {
                    const medals = ['🥇', '🥈', '🥉'];
                    const rankingSymbol = medals[idx] || `#${idx + 1}`;
                    return (
                      <div key={d.driver} className="flex items-center justify-between p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl">
                        <div className="flex items-center gap-3">
                          <span className="text-lg font-bold w-6 text-center">{rankingSymbol}</span>
                          <div>
                            <span className="text-xs font-black text-slate-900 dark:text-white block">{d.driver}</span>
                            <span className="text-[9px] text-slate-400 block">Covered {d.distance} km across this range</span>
                          </div>
                        </div>

                        <div className="text-right flex items-center gap-2">
                          <div className="font-mono text-xs font-black text-emerald-600 dark:text-emerald-400">{d.score} / 100</div>
                          <span className={`h-2.5 w-2.5 rounded-full ${d.score >= 80 ? 'bg-emerald-500' : d.score >= 60 ? 'bg-amber-500' : 'bg-rose-500'}`} />
                        </div>
                      </div>
                    );
                  })}

                {driverSummary.length === 0 && (
                  <div className="text-center py-12 text-xs text-slate-400 italic">No operators logged.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Interactive Fleet Map (NEW!) */}
      {activeMonitorTab === 'map' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6">
          <div className="border-b border-slate-100 dark:border-slate-800/80 pb-4">
            <h2 className="text-sm font-black text-slate-950 dark:text-white flex items-center gap-1.5">
              <Compass className="h-4 w-4 text-sky-500 animate-spin-slow" />
              Real-Time Interactive Zambia Fleet & Weather Coordinate Map
            </h2>
            <p className="text-[10px] text-slate-400 font-medium">Monitor active cargo dispatches, transit status, traffic congestion, and real-time severe weather storm radar overlays across Zambia.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Map Canvas */}
            <div className="lg:col-span-8 bg-slate-950 border border-slate-800 rounded-3xl p-4 flex flex-col items-center justify-center relative overflow-hidden" style={{ minHeight: '440px' }}>
              {mapType === 'google' ? (
                !hasValidKey ? (
                  <div className="w-full h-[408px] bg-slate-950 p-6 flex flex-col items-center justify-center text-center space-y-4">
                    <div className="h-10 w-10 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center border border-amber-500/20">
                      <AlertTriangle className="h-5 w-5 animate-pulse" />
                    </div>
                    <h3 className="font-bold text-slate-100 text-xs uppercase tracking-wider">Google Maps API Key Required</h3>
                    <p className="text-[10px] text-slate-400 max-w-sm leading-relaxed">
                      The live satellite map requires a valid <code className="font-mono text-sky-400 bg-sky-950/40 px-1 py-0.5 rounded">GOOGLE_MAPS_PLATFORM_KEY</code> environment secret in AI Studio to load maps and plot markers.
                    </p>
                    <div className="bg-slate-900 border border-slate-850 p-3.5 rounded-xl max-w-sm text-[9px] font-mono text-left text-slate-300 space-y-1.5">
                      <p className="text-sky-400 font-bold uppercase text-[8px] tracking-wider">To Add API Key:</p>
                      <p>1. Open **Settings** (⚙️ top-right) → **Secrets**.</p>
                      <p>2. Add key named `GOOGLE_MAPS_PLATFORM_KEY`.</p>
                      <p>3. The applet will compile with live maps instantly.</p>
                    </div>
                  </div>
                ) : (
                  <div className="w-full h-[408px] rounded-2xl overflow-hidden relative">
                    <APIProvider apiKey={API_KEY} version="weekly">
                      <Map
                        style={{ width: '100%', height: '408px' }}
                        defaultCenter={{ lat: -14.45, lng: 28.45 }}
                        defaultZoom={7}
                        mapId="bf50a006ef382903"
                        gestureHandling="cooperative"
                        disableDefaultUI={false}
                        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                      >
                        {/* Projects (green markers with title) */}
                        {showProjectSites && (state?.projects || []).map((project) => {
                          const lat = project.latitude || -15.4167;
                          const lng = project.longitude || 28.2833;
                          return (
                            <AdvancedMarker
                              key={`proj-gmap-${project.id}`}
                              position={{ lat, lng }}
                            >
                              <div className="flex flex-col items-center cursor-pointer select-none">
                                <div className="bg-emerald-950/90 border border-emerald-500/40 text-emerald-300 font-mono text-[8px] font-extrabold px-1.5 py-0.5 rounded shadow-lg mb-1 whitespace-nowrap">
                                  🏗️ {project.title}
                                </div>
                                <div className="h-3.5 w-3.5 rounded-full bg-emerald-500 border-2 border-white shadow-md flex items-center justify-center animate-pulse">
                                  <div className="h-1.5 w-1.5 rounded-full bg-emerald-950" />
                                </div>
                              </div>
                            </AdvancedMarker>
                          );
                        })}

                        {/* Vehicles (blue markers moving/idling/stopped) */}
                        {getActiveMapVehicles().map((vehicle) => {
                          const lat = Number(vehicle.lat) || -15.4167;
                          const lng = Number(vehicle.lng) || 28.2833;
                          const isMoving = vehicle.status === 'Moving';
                          return (
                            <AdvancedMarker
                              key={`veh-gmap-${vehicle.id}`}
                              position={{ lat, lng }}
                            >
                              <div className="flex flex-col items-center cursor-pointer select-none">
                                <div className="bg-sky-950/90 border border-sky-500/40 text-sky-300 font-mono text-[8px] font-extrabold px-1.5 py-0.5 rounded shadow-lg mb-1 whitespace-nowrap">
                                  🚛 {vehicle.plate} ({vehicle.speed} km/h)
                                </div>
                                <div className="h-3.5 w-3.5 rounded-full bg-sky-500 border-2 border-white shadow-md flex items-center justify-center">
                                  <div className={`h-1.5 w-1.5 rounded-full bg-sky-950 ${isMoving ? 'animate-ping' : ''}`} />
                                </div>
                              </div>
                            </AdvancedMarker>
                          );
                        })}

                        {/* Painted trips of completed journeys (Polylines) */}
                        {showActiveRoutes && (state?.logbooks || []).filter(l => l.status === 'completed' || l.status === 'verified').map((log, idx) => {
                          const path = getLatLngPathForTrip(log.startCity, log.endCity);
                          if (path.length === 0) return null;
                          return (
                            <CustomPolyline
                              key={`completed-gpolyline-${log.id || idx}`}
                              path={path}
                              strokeColor="#64748b"
                              strokeOpacity={0.6}
                              strokeWeight={2.5}
                            />
                          );
                        })}

                        {/* Active routes (sky-500 blue) */}
                        {showActiveRoutes && (state?.logbooks || []).filter(l => l.status === 'moving').map((log, idx) => {
                          const path = getLatLngPathForTrip(log.startCity, log.endCity);
                          if (path.length === 0) return null;
                          return (
                            <CustomPolyline
                              key={`active-gpolyline-${log.id || idx}`}
                              path={path}
                              strokeColor="#0ea5e9"
                              strokeOpacity={0.85}
                              strokeWeight={4}
                            />
                          );
                        })}
                      </Map>
                    </APIProvider>
                  </div>
                )
              ) : (
                <>
                  <div className="absolute top-4 left-4 bg-slate-900/90 border border-slate-800 text-[10px] font-mono p-2.5 rounded-lg text-slate-400 uppercase space-y-1 z-10">
                    <span className="font-extrabold text-white block">Engine Status Key</span>
                    <span className="flex items-center gap-1.5">🟢 Moving (Speed &gt; 0 km/h)</span>
                    <span className="flex items-center gap-1.5">🟡 Idling (0 km/h with engine on)</span>
                    <span className="flex items-center gap-1.5">🔴 Stopped (Engine offline)</span>
                  </div>

              {/* Map Layer Toggles Overlay (NEW!) */}
              <div className="absolute top-4 right-4 bg-slate-900/90 border border-slate-800 text-[9px] font-mono p-2.5 rounded-lg text-slate-400 uppercase space-y-2 z-10">
                <span className="font-extrabold text-white block">Map Layers Toggle</span>
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={showProjectSites} 
                    onChange={e => setShowProjectSites(e.target.checked)}
                    className="accent-emerald-500 rounded border-slate-700 bg-slate-800 cursor-pointer"
                  />
                  <span>Project Sites (Polygons)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={showActiveRoutes} 
                    onChange={e => setShowActiveRoutes(e.target.checked)}
                    className="accent-sky-500 rounded border-slate-700 bg-slate-800 cursor-pointer"
                  />
                  <span>Active Routes (Polylines)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={showFuelStations} 
                    onChange={e => setShowFuelStations(e.target.checked)}
                    className="accent-amber-500 rounded border-slate-700 bg-slate-800 cursor-pointer"
                  />
                  <span>Fuel Stations (Markers)</span>
                </label>
              </div>

              <svg viewBox="0 0 800 500" className="w-full h-full opacity-90">
                <defs>
                  <pattern id="map-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                    <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#111827" strokeWidth="0.5" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#map-grid)" />

                {/* PROJECT SITES (Polygons Layer) */}
                {showProjectSites && (
                  <g fill="#10b981" fillOpacity="0.08" stroke="#10b981" strokeWidth="1.5" strokeDasharray="3 3">
                    {/* Lusaka Site Polygon */}
                    <polygon points="380,330 430,320 425,370 375,375" />
                    {/* Copperbelt Site Polygon */}
                    <polygon points="360,130 460,140 450,195 350,185" />
                    {/* Southern/Choma Site Polygon */}
                    <polygon points="250,450 310,460 290,510 230,500" />
                    {/* Labels */}
                    <g fill="#10b981" stroke="none" fontSize="8" fontWeight="bold" fontFamily="monospace" opacity="0.8">
                      <text x="390" y="315">SITE: LUSAKA HOUSING</text>
                      <text x="365" y="125">SITE: NDOLA INDUSTRIAL</text>
                      <text x="235" y="445">SITE: CHOMA ROADWORKS</text>
                    </g>
                  </g>
                )}

                {/* DYNAMIC COMPLETED PAINTED ROUTES (Vector SVG Layer) */}
                {showActiveRoutes && (state?.logbooks || []).filter(l => l.status === 'completed' || l.status === 'verified').map((log, idx) => {
                  const path = getLatLngPathForTrip(log.startCity, log.endCity);
                  if (path.length === 0) return null;
                  const pointsStr = path.map(pt => {
                    const xy = latLngToXYVector(pt.lat, pt.lng);
                    return `${xy.x},${xy.y}`;
                  }).join(' ');
                  return (
                    <polyline
                      key={`vector-completed-route-${log.id || idx}`}
                      points={pointsStr}
                      fill="none"
                      stroke="#475569"
                      strokeWidth="2.5"
                      strokeDasharray="4 4"
                      strokeOpacity={0.6}
                    />
                  );
                })}

                {/* DYNAMIC ACTIVE DELIVERY ROUTES (Vector SVG Layer) */}
                {showActiveRoutes && (state?.logbooks || []).filter(l => l.status === 'moving').map((log, idx) => {
                  const trail = log.breadcrumbTrail || [];
                  let pointsStr = '';
                  if (trail.length > 1) {
                    pointsStr = trail.map((pt: any) => {
                      const xy = latLngToXYVector(pt.lat, pt.lng);
                      return `${xy.x},${xy.y}`;
                    }).join(' ');
                  } else {
                    const path = getLatLngPathForTrip(log.startCity, log.endCity);
                    if (path.length === 0) return null;
                    pointsStr = path.map(pt => {
                      const xy = latLngToXYVector(pt.lat, pt.lng);
                      return `${xy.x},${xy.y}`;
                    }).join(' ');
                  }
                  return (
                    <polyline
                      key={`vector-active-route-${log.id || idx}`}
                      points={pointsStr}
                      fill="none"
                      stroke="#0ea5e9"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="animate-pulse"
                      strokeOpacity={0.85}
                    />
                  );
                })}

                {/* BACKGROUND HIGHWAY CORRIDORS (Static Road Network) */}
                <g stroke="#334155" strokeWidth="2" strokeDasharray="4 4" opacity="0.5">
                  <line x1="400" y1="350" x2="395" y2="270"><title>Lusaka-Kabwe Expressway</title></line>
                  <line x1="395" y1="270" x2="440" y2="170"><title>Kabwe-Ndola Link</title></line>
                  <line x1="440" y1="170" x2="380" y2="150"><title>Ndola-Kitwe Dual Carriageway</title></line>
                  <line x1="400" y1="350" x2="280" y2="480"><title>Lusaka-Choma Expressway</title></line>
                  <line x1="280" y1="480" x2="200" y2="550"><title>Choma-Livingstone Corridor</title></line>
                </g>

                {/* FUEL STATIONS (Markers Layer) */}
                {showFuelStations && (
                  <g>
                    {/* Kabwe Fuel Station */}
                    <circle cx="395" cy="250" r="4" fill="#f59e0b" stroke="#ffffff" strokeWidth="1" />
                    <text x="403" y="253" fill="#fbbf24" fontSize="7" fontWeight="bold" fontFamily="monospace">⛽ Total Kabwe</text>
                    {/* Ndola Fuel Station */}
                    <circle cx="430" cy="185" r="4" fill="#f59e0b" stroke="#ffffff" strokeWidth="1" />
                    <text x="438" y="188" fill="#fbbf24" fontSize="7" fontWeight="bold" fontFamily="monospace">⛽ Puma Ndola</text>
                    {/* Lusaka Fuel Station */}
                    <circle cx="415" cy="365" r="4" fill="#f59e0b" stroke="#ffffff" strokeWidth="1" />
                    <text x="423" y="368" fill="#fbbf24" fontSize="7" fontWeight="bold" fontFamily="monospace">⛽ Mount Meru LSK</text>
                    {/* Choma Fuel Station */}
                    <circle cx="275" cy="495" r="4" fill="#f59e0b" stroke="#ffffff" strokeWidth="1" />
                    <text x="283" y="498" fill="#fbbf24" fontSize="7" fontWeight="bold" fontFamily="monospace">⛽ Engen Choma</text>
                  </g>
                )}

                {/* Draw Province labels */}
                <g fill="#475569" fontSize="10" fontWeight="bold" opacity="0.3" fontFamily="monospace">
                  <text x="440" y="380">LUSAKA PROVINCE</text>
                  <text x="310" y="120">COPPERBELT PROVINCE</text>
                  <text x="240" y="440">SOUTHERN PROVINCE</text>
                  <text x="320" y="240">CENTRAL PROVINCE</text>
                </g>

                {/* Draw Major Cities pins */}
                <g fill="#1e293b" stroke="#475569" strokeWidth="1">
                  <circle cx="400" cy="350" r="5" /> <text x="410" y="354" fill="#94a3b8" fontSize="9" fontWeight="bold">Lusaka Hub</text>
                  <circle cx="380" cy="150" r="5" /> <text x="390" y="154" fill="#94a3b8" fontSize="9" fontWeight="bold">Kitwe Terminal</text>
                  <circle cx="440" cy="170" r="5" /> <text x="450" y="174" fill="#94a3b8" fontSize="9" fontWeight="bold">Ndola Site</text>
                  <circle cx="200" cy="550" r="5" /> <text x="210" y="554" fill="#94a3b8" fontSize="9" fontWeight="bold">Livingstone Depot</text>
                  <circle cx="280" cy="480" r="5" /> <text x="290" y="484" fill="#94a3b8" fontSize="9" fontWeight="bold">Choma Site</text>
                  <circle cx="395" cy="270" r="5" /> <text x="405" y="274" fill="#94a3b8" fontSize="9" fontWeight="bold">Kabwe Station</text>
                </g>

                {/* DYNAMIC PROJECT MARKERS ON SVG MAP */}
                {showProjectSites && (state?.projects || []).map((project) => {
                  const lat = project.latitude || -15.4167;
                  const lng = project.longitude || 28.2833;
                  const xy = latLngToXYVector(lat, lng);
                  return (
                    <g key={`vector-proj-${project.id}`} className="select-none cursor-pointer">
                      {/* Outer pulsing shadow/ring */}
                      <circle cx={xy.x} cy={xy.y} r="10" fill="#10b981" opacity="0.15" className="animate-pulse" />
                      {/* Project Pin Circle */}
                      <circle cx={xy.x} cy={xy.y} r="5" fill="#10b981" stroke="#ffffff" strokeWidth="1.2" />
                      {/* Project Name Label */}
                      <g transform={`translate(${xy.x + 8}, ${xy.y - 4})`}>
                        <rect x="-2" y="-8" width={project.title.length * 5.5 + 14} height="12" rx="2" fill="#064e3b" fillOpacity="0.85" stroke="#059669" strokeWidth="0.5" />
                        <text x="2" y="1" fill="#a7f3d0" fontSize="7" fontWeight="bold" fontFamily="monospace">
                          🏗️ {project.title}
                        </text>
                      </g>
                    </g>
                  );
                })}

                {/* Plot active vehicles onto map with detailed driver and vehicle markers */}
                {getActiveMapVehicles().map(v => {
                  const xy = latLngToXYVector(v.lat, v.lng);
                  const isSelected = selectedMapVehiclePlate === v.plate;
                  const isMoving = v.status === 'Moving';
                  const markerColor = isSelected ? '#2563eb' : '#0ea5e9'; // Solid Blue
                  const statusColor = v.status === 'Moving' ? '#10b981' : v.status === 'Idling' ? '#f59e0b' : v.status === 'Completed' ? '#38bdf8' : '#94a3b8';
                  
                  return (
                    <g 
                      key={`vector-veh-${v.id}`} 
                      className="cursor-pointer group select-none" 
                      onClick={() => setSelectedMapVehiclePlate(v.plate)}
                    >
                      {/* Pulsing ring if Moving */}
                      {isMoving && (
                        <circle 
                          cx={xy.x} 
                          cy={xy.y} 
                          r={isSelected ? 18 : 14} 
                          fill="#0ea5e9" 
                          opacity="0.25" 
                          className="animate-ping" 
                          style={{ transformOrigin: `${xy.x}px ${xy.y}px`, animationDuration: '3s' }} 
                        />
                      )}
                      {/* Vehicle Pin Marker */}
                      <circle 
                        cx={xy.x} 
                        cy={xy.y} 
                        r={isSelected ? 8 : 6} 
                        fill={markerColor} 
                        stroke="#ffffff" 
                        strokeWidth={isSelected ? 2 : 1.5} 
                      />
                      {/* Status indicator dot */}
                      <circle cx={xy.x} cy={xy.y} r={isSelected ? 3 : 2} fill={statusColor} />
                      
                      {/* Detailed Label Popup on Select */}
                      <g transform={`translate(${xy.x + 12}, ${xy.y - 12})`} className="z-50">
                        <rect 
                          x="-4" 
                          y="-10" 
                          width={isSelected ? 150 : 105} 
                          height={isSelected ? 48 : 15} 
                          rx="4" 
                          fill={isSelected ? "#0f172a" : "#1e293b"} 
                          fillOpacity="0.95" 
                          stroke={isSelected ? "#3b82f6" : "#475569"} 
                          strokeWidth="1" 
                        />
                        <text x="2" y="1" fill="#ffffff" fontSize={isSelected ? 9 : 8} fontWeight="bold" fontFamily="monospace">
                          🚛 {v.plate}
                        </text>
                        {!isSelected && (
                          <text x="65" y="1" fill="#38bdf8" fontSize="7" fontFamily="monospace">
                            {v.speed} km/h
                          </text>
                        )}
                        {isSelected && (
                          <>
                            <text x="2" y="11" fill="#cbd5e1" fontSize="7" fontFamily="monospace">
                              Driver: {v.driver}
                            </text>
                            <text x="2" y="21" fill="#cbd5e1" fontSize="7" fontFamily="monospace">
                              Route: {v.route}
                            </text>
                            <text x="2" y="31" fill={v.status === 'Moving' ? '#4ade80' : v.status === 'Completed' ? '#38bdf8' : '#94a3b8'} fontSize="7" fontWeight="bold" fontFamily="monospace">
                              Status: {v.status} ({v.speed} km/h)
                            </text>
                          </>
                        )}
                      </g>
                    </g>
                  );
                })}
              </svg>
                </>
              )}
            </div>

            {/* Sidebar Column: Map Controls, Alert Feed & Driver Tracking Dispatch (4/12) */}
            <div className="lg:col-span-4 space-y-5 flex flex-col justify-between">
              
              {/* SECTION A: Map Layer Controls */}
              <div className="bg-slate-50 dark:bg-slate-900/40 p-4 rounded-2xl border border-slate-200/40 dark:border-slate-800 space-y-4">
                <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-2">
                  <span className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider block">Map Layer Controls</span>
                  
                  {/* LIVE SYNC STATUS PILL */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsLiveSyncEnabled(!isLiveSyncEnabled);
                      logToTerminal(`Live Synchronization ${!isLiveSyncEnabled ? 'ACTIVATED' : 'PAUSED'}.`);
                    }}
                    className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[8px] font-black tracking-widest uppercase transition-all border select-none cursor-pointer ${
                      isLiveSyncEnabled 
                        ? 'bg-emerald-950/40 border-emerald-500/20 text-emerald-400' 
                        : 'bg-rose-950/40 border-rose-500/20 text-rose-400'
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${isLiveSyncEnabled ? 'bg-emerald-500 animate-ping' : 'bg-rose-500'}`} />
                    {isLiveSyncEnabled ? 'LIVE SYNC' : 'SYNC PAUSED'}
                  </button>
                </div>

                {/* Map style segmented selector */}
                <div className="grid grid-cols-2 gap-1.5 bg-slate-100 dark:bg-slate-850 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setMapType('vector')}
                    className={`py-1 rounded-lg text-[10px] font-bold tracking-wider uppercase transition-all cursor-pointer ${
                      mapType === 'vector'
                        ? 'bg-white dark:bg-slate-700 text-slate-950 dark:text-white shadow-xs'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    Vector Map
                  </button>
                  <button
                    type="button"
                    onClick={() => setMapType('google')}
                    className={`py-1 rounded-lg text-[10px] font-bold tracking-wider uppercase transition-all cursor-pointer ${
                      mapType === 'google'
                        ? 'bg-white dark:bg-slate-700 text-slate-950 dark:text-white shadow-xs'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    Google Map
                  </button>
                </div>

                {/* Checkbox Layers list */}
                <div className="space-y-2.5 text-[10px] font-mono text-slate-600 dark:text-slate-300">
                  <label className="flex items-center gap-2.5 cursor-pointer select-none">
                    <input 
                      type="checkbox" 
                      checked={showTraffic} 
                      onChange={e => {
                        setShowTraffic(e.target.checked);
                        logToTerminal(`Real-Time Highway Traffic Overlay ${e.target.checked ? 'ENABLED' : 'DISABLED'}.`);
                      }}
                      className="accent-orange-500 h-3.5 w-3.5 rounded border-slate-300 dark:border-slate-700 bg-slate-800 cursor-pointer"
                    />
                    <span className="flex items-center gap-1">🚦 Show Real-Time Traffic Layer</span>
                  </label>

                  <label className="flex items-center gap-2.5 cursor-pointer select-none">
                    <input 
                      type="checkbox" 
                      checked={showStormRadar} 
                      onChange={e => {
                        setShowStormRadar(e.target.checked);
                        logToTerminal(`Simulated Severe Weather Storm Radar Overlay ${e.target.checked ? 'ENABLED' : 'DISABLED'}.`);
                      }}
                      className="accent-rose-500 h-3.5 w-3.5 rounded border-slate-300 dark:border-slate-700 bg-slate-800 cursor-pointer"
                    />
                    <span className="flex items-center gap-1">⛈️ Simulated Storm Radar Overlays</span>
                  </label>

                  <label className="flex items-center gap-2.5 cursor-pointer select-none">
                    <input 
                      type="checkbox" 
                      checked={showProjectSites} 
                      onChange={e => {
                        setShowProjectSites(e.target.checked);
                        logToTerminal(`Project Construction Sites Overlay ${e.target.checked ? 'ENABLED' : 'DISABLED'}.`);
                      }}
                      className="accent-emerald-500 h-3.5 w-3.5 rounded border-slate-300 dark:border-slate-700 bg-slate-800 cursor-pointer"
                    />
                    <span className="flex items-center gap-1">🏗️ Filter: Active Construction Sites</span>
                  </label>
                </div>
              </div>

              {/* SECTION B: Operational Alert Feed */}
              <div className="bg-slate-50 dark:bg-slate-900/40 p-4 rounded-2xl border border-slate-200/40 dark:border-slate-800 space-y-3">
                <span className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider block border-b border-slate-200 dark:border-slate-800 pb-2">Operational Alert Feed</span>
                <div className="space-y-2 max-h-[120px] overflow-y-auto pr-1 text-[9px] font-mono scrollbar-thin">
                  {/* Nominal default message */}
                  <div className="flex items-start gap-1.5 text-emerald-600 dark:text-emerald-400 leading-relaxed">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 mt-1 shrink-0 animate-ping" />
                    <span>[OK] All core telemetry networks reporting nominal metrics.</span>
                  </div>

                  {/* Severe weather alert block */}
                  {showStormRadar && (
                    <div className="flex items-start gap-1.5 text-rose-500 dark:text-rose-400 leading-relaxed">
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-500 mt-1 shrink-0" />
                      <span>[⚠️ WEATHER] Active localized severe storm fronts tracking near Central Province (Kabwe corridor). Drivers advised to decrease speed by 15 km/h.</span>
                    </div>
                  )}

                  {/* Traffic congestion alert block */}
                  {showTraffic && (
                    <div className="flex items-start gap-1.5 text-amber-600 dark:text-amber-400 leading-relaxed">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-500 mt-1 shrink-0" />
                      <span>[🚦 TRAFFIC] Moderate-to-heavy backlog congestion on T2 Expressway north from Lusaka Civic Center Site.</span>
                    </div>
                  )}

                  {/* Logbook entries listings */}
                  {getActiveMapVehicles().filter(v => v.status === 'Moving').map((v, i) => (
                    <div key={`alert-mov-${v.plate}-${i}`} className="flex items-start gap-1.5 text-slate-500 dark:text-slate-400 leading-relaxed">
                      <span className="h-1 w-1 rounded-full bg-sky-500 mt-1.5 shrink-0" />
                      <span>[🚛 DISPATCH] Trailed coordinates received for {v.plate} ({v.driver}). Speeding at {v.speed} KM/H via {v.route}.</span>
                    </div>
                  ))}

                  {getActiveMapVehicles().filter(v => v.status === 'Pending').map((v, i) => (
                    <div key={`alert-pend-${v.plate}-${i}`} className="flex items-start gap-1.5 text-sky-600 dark:text-sky-400 leading-relaxed">
                      <span className="h-1 w-1 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                      <span>[🕒 DISPATCH] Transit ledger {v.plate} ({v.driver}) is pending validation. Trip not started.</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* SECTION C: Driver Tracking Dispatch */}
              <div className="bg-slate-50 dark:bg-slate-900/40 p-4 rounded-2xl border border-slate-200/40 dark:border-slate-800 space-y-3 flex-grow flex flex-col min-h-[190px]">
                <span className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider block border-b border-slate-200 dark:border-slate-800 pb-2">Driver Tracking Dispatch</span>
                <div className="space-y-2.5 overflow-y-auto max-h-[190px] pr-1 flex-grow">
                  {getActiveMapVehicles().map(v => {
                    const isSelected = selectedMapVehiclePlate === v.plate;
                    const isMoving = v.status === 'Moving';
                    const isCompleted = v.status === 'Completed';
                    const isPending = v.status === 'Pending';

                    const statusBadgeClass = isMoving 
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-500/20' 
                      : isCompleted 
                        ? 'bg-slate-100 text-slate-700 dark:bg-slate-800/60 dark:text-slate-400 border border-slate-700/20' 
                        : isPending 
                          ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-400 border border-blue-500/20' 
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-500/20';

                    let colorClass = 'bg-rose-500';
                    let statusLabel = 'Stopped';
                    if (v.status === 'Moving') {
                      colorClass = 'bg-emerald-500 animate-pulse';
                      statusLabel = 'In Transit';
                    } else if (v.status === 'Completed') {
                      colorClass = 'bg-sky-500';
                      statusLabel = 'Completed';
                    } else if (v.status === 'Pending') {
                      colorClass = 'bg-slate-400';
                      statusLabel = 'Trip Not Started';
                    } else if (v.status === 'Idling') {
                      colorClass = 'bg-amber-500';
                      statusLabel = 'Idling';
                    }

                    return (
                      <div 
                        key={v.id} 
                        onClick={() => {
                          setSelectedMapVehiclePlate(v.plate);
                          logToTerminal(`Locating vehicle ${v.plate} on map...`);
                        }}
                        className={`p-2.5 rounded-xl border transition-all cursor-pointer select-none space-y-1.5 ${
                          isSelected 
                            ? 'bg-sky-50/60 dark:bg-sky-950/15 border-sky-500/40 dark:border-sky-500/30 shadow-xs' 
                            : 'bg-white dark:bg-slate-800/40 border-slate-200/60 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-850/40'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {/* Initials avatar placeholder */}
                            <div className="h-6 w-6 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[9px] font-black text-slate-600 dark:text-slate-300 shrink-0 border border-slate-200 dark:border-slate-700">
                              {v.driver.split(' ').map((n: string) => n[0]).join('')}
                            </div>
                            <div className="space-y-0.5">
                              <div className="text-[10px] font-black text-slate-900 dark:text-white leading-none">{v.plate}</div>
                              <div className="text-[8px] text-slate-400 leading-none">{v.driver}</div>
                            </div>
                          </div>

                          {/* Status Badge */}
                          <div className={`px-1.5 py-0.5 rounded text-[8px] font-black tracking-wider uppercase shrink-0 ${statusBadgeClass}`}>
                            {isMoving ? `${v.speed} KM/H` : isCompleted ? 'Completed' : isPending ? 'Trip Not Started' : 'Idling'}
                          </div>
                        </div>

                        {/* Fuel progress bar */}
                        <div className="space-y-1">
                          <div className="flex justify-between text-[7.5px] font-mono text-slate-400">
                            <span>Route: {v.route}</span>
                            <span className="font-bold">{v.fuel.toFixed(0)} L Left</span>
                          </div>
                          <div className="h-1 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div 
                              className={`h-full transition-all ${v.fuel > 30 ? 'bg-sky-500' : 'bg-rose-500'}`} 
                              style={{ width: `${Math.min(100, (v.fuel / 100) * 100)}%` }} 
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* SECTION D: Selected Vehicle Live Telemetry Console */}
              {selectedMapVehiclePlate && (() => {
                const selectedVeh = getActiveMapVehicles().find(v => v.plate === selectedMapVehiclePlate);
                if (!selectedVeh) return null;
                
                return (
                  <div className="bg-blue-50/40 dark:bg-sky-950/10 p-4 rounded-2xl border border-blue-100 dark:border-sky-900/30 space-y-3">
                    <span className="text-xs font-black text-blue-900 dark:text-sky-300 uppercase tracking-wider block border-b border-blue-150 dark:border-sky-900/30 pb-2 flex items-center justify-between">
                      <span>📡 Live Telemetry Control</span>
                      <span className="text-[9px] px-1.5 py-0.5 bg-blue-100 dark:bg-sky-950/40 rounded-md font-mono text-blue-600 dark:text-sky-400 font-bold">{selectedVeh.plate}</span>
                    </span>
                    
                    <div className="text-[10px] space-y-2">
                      <div className="flex justify-between text-slate-600 dark:text-slate-300 font-medium">
                        <span>Driver: <strong className="text-slate-900 dark:text-white">{selectedVeh.driver}</strong></span>
                        <span>Route: <strong className="text-slate-900 dark:text-white">{selectedVeh.route}</strong></span>
                      </div>
                      
                      <div className="flex justify-between text-slate-600 dark:text-slate-300 font-mono text-[9px] bg-white dark:bg-slate-950 p-1.5 rounded-lg border border-slate-100 dark:border-slate-850">
                        <span>Lat: {selectedVeh.lat.toFixed(5)}</span>
                        <span>Lng: {selectedVeh.lng.toFixed(5)}</span>
                        <span>Speed: {selectedVeh.speed} km/h</span>
                      </div>

                      <p className="text-[9px] text-slate-400 leading-normal">
                        ⚠️ **Real Life Time Mode**: Automatic movement simulation is disabled. The vehicle coordinates update ONLY when live GPS tracking signals are actively triggered below.
                      </p>

                      {selectedVeh.status === 'Moving' ? (
                        <div className="grid grid-cols-1 gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleManualGPSStep(selectedVeh)}
                            className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-[10px] uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                          >
                            <Compass className="h-3.5 w-3.5" /> Transmit GPS Step Ping
                          </button>
                          
                          <button
                            type="button"
                            onClick={() => setIsLinkingBrowserGPSToVehicle(!isLinkingBrowserGPSToVehicle)}
                            className={`w-full py-2 rounded-xl font-bold text-[10px] uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 shadow-sm cursor-pointer ${
                              isLinkingBrowserGPSToVehicle
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white animate-pulse'
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            <MapPin className="h-3.5 w-3.5" />
                            {isLinkingBrowserGPSToVehicle ? 'Browser GPS Connected' : 'Tether Browser GPS Sensor'}
                          </button>
                        </div>
                      ) : (
                        <div className="p-2 bg-slate-100 dark:bg-slate-800/40 rounded-xl text-center text-[9px] text-slate-500 font-medium">
                          Vehicle is {selectedVeh.status === 'Completed' ? 'Completed' : 'not active'}. Start a dispatch journey in the Logbooks tab to enable live tracking.
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Geofencing Configuration (NEW!) */}
      {activeMonitorTab === 'geofencing' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6">
          <div className="border-b border-slate-100 dark:border-slate-800/80 pb-4">
            <h2 className="text-sm font-black text-slate-950 dark:text-white flex items-center gap-1.5">
              <ShieldAlert className="h-4 w-4 text-amber-500" />
              Automated Site Perimeter Geofencing Setup
            </h2>
            <p className="text-[10px] text-slate-400 font-medium">Define spatial containment perimeters around active projects; automatic alert triggers if a vehicle exits site boundaries</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Geofence parameters setup form */}
            <div className="border border-slate-150 dark:border-slate-800 rounded-2xl p-5 space-y-4 bg-slate-50/10">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider block">Establish Geofence Perimeter</span>
              
              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-400 uppercase font-black">Associated Project Worksite</label>
                <select
                  value={selectedGeoProject}
                  onChange={e => setSelectedGeoProject(e.target.value)}
                  className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-200 text-xs p-2.5 rounded-lg focus:outline-none"
                >
                  <option value="">-- Choose Project Site --</option>
                  {state?.projects?.map(p => (
                    <option key={p.id} value={p.id}>{p.title} ({p.category})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[10px] text-slate-400 uppercase font-black">
                  <span>Containment Radius</span>
                  <span className="text-sky-600 font-bold font-mono">{geoRadius} km</span>
                </div>
                <input 
                  type="range" 
                  min="1" 
                  max="10" 
                  step="0.5" 
                  value={geoRadius}
                  onChange={e => setGeoRadius(Number(e.target.value))}
                  className="w-full h-1 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-sky-500"
                />
              </div>

              {selectedGeoProject && (() => {
                const proj = state?.projects?.find(p => p.id === selectedGeoProject);
                if (!proj) return null;
                return (
                  <div className="p-3 bg-white dark:bg-slate-800 border border-slate-150 rounded-xl font-mono text-[10px] text-slate-500 space-y-1">
                    <span className="font-bold text-slate-700 dark:text-slate-300 block">Site Coordinates:</span>
                    <div>Lat: {proj.latitude || -15.4167}</div>
                    <div>Lng: {proj.longitude || 28.2833}</div>
                  </div>
                );
              })()}

              <button
                onClick={handleAddGeofence}
                className="w-full text-center text-xs font-black bg-sky-500 hover:bg-sky-600 text-slate-950 py-2.5 rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                Establish Containment Perimeter
              </button>
            </div>

            {/* List of active geofences perimeters */}
            <div className="lg:col-span-2 border border-slate-150 dark:border-slate-800 rounded-2xl p-5 space-y-4">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider block">Configured Spatial Perimeters ({geofences.length})</span>
              <div className="space-y-3">
                {geofences.map(fence => (
                  <div key={fence.id} className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-250/10 dark:border-slate-800 flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <span className="font-bold text-slate-900 dark:text-white text-xs">{fence.projectTitle}</span>
                      <div className="flex items-center gap-1.5 font-mono text-[10px] text-slate-400">
                        <MapPin className="h-3.5 w-3.5 text-rose-500" />
                        <span>Center: {fence.centerLat.toFixed(4)}, {fence.centerLng.toFixed(4)}</span>
                        <span>● Limit: {fence.radius} km radius</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleDeleteGeofence(fence.id)}
                      className="p-1 hover:bg-rose-50 text-rose-500 rounded text-xs font-bold transition-all cursor-pointer"
                    >
                      Delete Fence
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: Historical Telemetry Data Viewer (NEW!) */}
      {false && activeMonitorTab === 'telemetry' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-100 dark:border-slate-800/80 pb-4 gap-4">
            <div>
              <h2 className="text-sm font-black text-slate-950 dark:text-white flex items-center gap-1.5">
                <Gauge className="h-4 w-4 text-sky-500" />
                Historical & Real-Time Telemetry Data Viewer
              </h2>
              <p className="text-[10px] text-slate-400 font-medium">Toggle between real-time streaming data and a past 24-hour graph for any selected fleet asset using Recharts</p>
            </div>

            <div className="flex items-center gap-3">
              {/* Vehicle selector */}
              <select
                value={selectedTelemetryVehicle}
                onChange={e => {
                  setSelectedTelemetryVehicle(e.target.value);
                  setRealTimePoints([]);
                }}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs p-2 rounded-lg font-mono focus:outline-none text-slate-700 dark:text-slate-300"
              >
                {mockFleetVehicles.map(v => (
                  <option key={v.plate} value={v.plate}>{v.plate} ({v.driver})</option>
                ))}
              </select>

              {/* Toggle controls */}
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                <button
                  onClick={() => setTelemetryMode('realtime')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    telemetryMode === 'realtime'
                      ? 'bg-white dark:bg-slate-900 text-sky-600 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  📡 Real-Time (3s stream)
                </button>
                <button
                  onClick={() => setTelemetryMode('historical')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    telemetryMode === 'historical'
                      ? 'bg-white dark:bg-slate-900 text-sky-600 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  📅 Past 24-Hour View
                </button>
              </div>
            </div>
          </div>

          {/* Recharts chart */}
          <div className="border border-slate-150 dark:border-slate-800 rounded-3xl p-5 bg-slate-50/10">
            <div className="flex justify-between items-center mb-4">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider block">
                {telemetryMode === 'realtime' ? 'Real-Time Telemetry Stream' : 'Past 24 Hours Metrics Graph'}: {selectedTelemetryVehicle}
              </span>
              {telemetryMode === 'realtime' && (
                <span className="text-[10px] text-emerald-500 font-bold font-mono animate-pulse">● LIVE STREAMING ACTIVE</span>
              )}
            </div>

            <div className="h-72 w-full font-mono text-[9px] mt-2">
              {telemetryMode === 'realtime' ? (
                realTimePoints.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={realTimePoints}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="time" stroke="#94a3b8" />
                      <YAxis stroke="#94a3b8" />
                      <RechartsTooltip />
                      <Legend wrapperStyle={{ fontSize: 10 }} />
                      <Line type="monotone" dataKey="speed" name="Speed (km/h)" stroke="#0ea5e9" strokeWidth={2.5} activeDot={{ r: 8 }} />
                      <Line type="monotone" dataKey="fuel" name="Fuel Level (L)" stroke="#ef4444" strokeWidth={2} />
                      <Line type="monotone" dataKey="temperature" name="Engine Temp (°C)" stroke="#f59e0b" strokeWidth={1.5} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400 italic">Connecting stream...</div>
                )
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={historicalData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="time" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <RechartsTooltip />
                    <Legend wrapperStyle={{ fontSize: 10 }} />
                    <Line type="monotone" dataKey="Speed" name="Speed (km/h)" stroke="#10b981" strokeWidth={2} />
                    <Line type="monotone" dataKey="Remaining Fuel (L)" stroke="#6366f1" strokeWidth={2} />
                    <Line type="monotone" dataKey="Engine Temperature (°C)" stroke="#ec4899" strokeWidth={1.5} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Animated Route Timeline Scrubber Section (Visible only in historical mode!) */}
          {telemetryMode === 'historical' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-4 border-t border-slate-100 dark:border-slate-800">
              {/* Scrubber Controls */}
              <div className="md:col-span-7 space-y-4">
                <div className="flex justify-between items-center">
                  <div>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider block">Route Path Timeline Animator</span>
                    <p className="text-[10px] text-slate-400 font-medium">Scrub or play to animate vehicle coordinates, engine temp, and fuel level across the last 24 hours</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setIsPlayingScrubber(!isPlayingScrubber)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer ${
                        isPlayingScrubber 
                          ? 'bg-rose-50 text-rose-600 border border-rose-200 dark:bg-rose-950/20' 
                          : 'bg-emerald-50 text-emerald-600 border border-emerald-200 dark:bg-emerald-950/20'
                      }`}
                    >
                      {isPlayingScrubber ? (
                        <>
                          <Square className="h-3 w-3 fill-rose-600" />
                          Pause Animation
                        </>
                      ) : (
                        <>
                          <Play className="h-3 w-3 fill-emerald-600" />
                          Animate Path
                        </>
                      )}
                    </button>
                    
                    <button
                      onClick={() => {
                        setIsPlayingScrubber(false);
                        setScrubberHour(1);
                      }}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-850 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer text-slate-600 dark:text-slate-300"
                    >
                      Reset
                    </button>
                  </div>
                </div>

                <div className="space-y-2 p-4 bg-slate-50/50 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800 rounded-2xl">
                  {/* Slider Input */}
                  <div className="space-y-1">
                    <input 
                      type="range"
                      min="1"
                      max="24"
                      value={scrubberHour}
                      onChange={e => {
                        setIsPlayingScrubber(false);
                        setScrubberHour(Number(e.target.value));
                      }}
                      className="w-full accent-sky-500 cursor-ew-resize h-1.5 bg-slate-200 rounded-lg appearance-none dark:bg-slate-750"
                    />
                    <div className="flex justify-between text-[10px] font-mono font-extrabold text-slate-500">
                      <span>24 Hours Ago (01:00)</span>
                      <span className="text-sky-600 font-sans font-black bg-sky-50 dark:bg-sky-950/40 px-2.5 py-0.5 rounded-full">Active Index: Hour {scrubberHour}:00</span>
                      <span>Current Hour (24:00)</span>
                    </div>
                  </div>

                  {/* Dynamic Stats for active hour */}
                  <div className="grid grid-cols-3 gap-3 pt-2">
                    <div className="p-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl">
                      <span className="text-[9px] font-mono text-slate-400 block uppercase">Speed</span>
                      <span className="text-xs font-black text-slate-800 dark:text-white font-mono">
                        {historicalData[scrubberHour - 1]?.Speed || 0} km/h
                      </span>
                    </div>
                    <div className="p-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl">
                      <span className="text-[9px] font-mono text-slate-400 block uppercase">Sensory Fuel</span>
                      <span className="text-xs font-black text-rose-600 dark:text-rose-400 font-mono">
                        {historicalData[scrubberHour - 1]?.['Remaining Fuel (L)'] || 0} L
                      </span>
                    </div>
                    <div className="p-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl">
                      <span className="text-[9px] font-mono text-slate-400 block uppercase">Engine Temp</span>
                      <span className="text-xs font-black text-amber-600 dark:text-amber-400 font-mono">
                        {historicalData[scrubberHour - 1]?.['Engine Temperature (°C)'] || 0} °C
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Animated Mini Map */}
              <div className="md:col-span-5 bg-slate-950 border border-slate-850 rounded-2xl p-4 flex flex-col items-center justify-center relative overflow-hidden min-h-[180px]">
                <div className="absolute top-2 left-2 bg-slate-900/90 border border-slate-800 text-[8px] font-mono p-1 rounded text-slate-400 uppercase z-10">
                  📍 Position: Near {scrubberPos.nearestNode}
                </div>

                <svg viewBox="0 0 800 500" className="w-full h-full opacity-90 max-h-[160px]">
                  {/* Grid pattern definition is inherited from upper map */}
                  <rect width="100%" height="100%" fill="url(#map-grid)" />

                  {/* Highway route line */}
                  <polyline points="400,350 395,270 440,170 380,150" stroke="#475569" strokeWidth="3" fill="none" strokeDasharray="3 3" opacity="0.4" />

                  {/* Cities */}
                  <circle cx="400" cy="350" r="4" fill="#334155" />
                  <circle cx="395" cy="270" r="4" fill="#334155" />
                  <circle cx="440" cy="170" r="4" fill="#334155" />
                  <circle cx="380" cy="150" r="4" fill="#334155" />

                  {/* Vehicle Marker */}
                  <circle cx={scrubberPos.x} cy={scrubberPos.y} r="8" fill="#0ea5e9" stroke="#ffffff" strokeWidth="2" className="animate-ping opacity-75" />
                  <circle cx={scrubberPos.x} cy={scrubberPos.y} r="6" fill="#0ea5e9" stroke="#ffffff" strokeWidth="1.5" />
                  
                  {/* Label */}
                  <text x={scrubberPos.x + 10} y={scrubberPos.y + 4} fill="#ffffff" fontSize="11" fontWeight="bold" fontFamily="monospace">
                    {selectedTelemetryVehicle}
                  </text>
                </svg>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 5.5: Safety Center & GPS Geofencing (NEW!) */}
      {activeMonitorTab === ('safety_center' as any) && (
        <div className="space-y-6 animate-fade-in">
          {/* Header */}
          <div className="bg-white dark:bg-slate-900 border border-slate-250/20 dark:border-slate-800 rounded-3xl p-6 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <span className="px-2.5 py-1 bg-rose-50 text-rose-600 border border-rose-100 rounded-full text-[10px] font-black uppercase tracking-widest inline-flex items-center gap-1 mb-2">
                <ShieldAlert className="h-3 w-3 text-rose-500 animate-pulse" /> Live Worksites Geofence Guard
              </span>
              <h2 className="text-xl font-black text-slate-950 dark:text-white">Zambia Worksites Safety & GPS Geofencing Center</h2>
              <p className="text-xs text-slate-500 mt-1">Cross-referencing active personnel coordinates with high-risk worksites and check-in statuses.</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => {
                  setIsTrackingWorker(!isTrackingWorker);
                  if (!isTrackingWorker) {
                    logToTerminal("Attempting to lock onto browser physical GPS sensor...");
                  } else {
                    logToTerminal("Browser GPS sensor disconnected. Switched to manual debugger simulation.");
                  }
                }}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-xs ${
                  isTrackingWorker
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <MapPin className={`h-4 w-4 ${isTrackingWorker ? 'animate-bounce' : ''}`} />
                {isTrackingWorker ? 'GPS Connected' : 'Connect Browser GPS'}
              </button>

              <button
                onClick={() => {
                  setCheckedInZones([]);
                  logToTerminal("🧹 Safety Officers cleared all active worker check-ins.");
                  alert("All worker zone check-ins have been reset.");
                }}
                className="px-4 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-600 dark:text-slate-400 rounded-xl text-xs font-bold cursor-pointer transition-all"
              >
                Reset Check-ins
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* PANEL 1: GPS Geofence Live Debugger Widget */}
            <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800/80 pb-3 mb-4">
                  <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                    <Radio className="h-4 w-4 text-rose-500 animate-pulse" />
                    Geofence Live Debugger
                  </h3>
                  <span className="text-[10px] font-mono bg-slate-50 text-slate-500 dark:bg-slate-850 px-2 py-0.5 rounded border border-slate-100 dark:border-slate-800 uppercase font-black">
                    {isTrackingWorker ? 'HARDWARE FEED' : 'EMULATOR ACTIVE'}
                  </span>
                </div>

                <div className="space-y-4">
                  {/* Coordinates Panel */}
                  <div className="p-4 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-150 dark:border-slate-800 grid grid-cols-2 gap-4 font-mono text-xs">
                    <div>
                      <span className="text-[9px] text-slate-400 uppercase font-black block mb-0.5">Worker Latitude</span>
                      <input 
                        type="number" 
                        step="0.0001"
                        value={workerLat}
                        onChange={e => {
                          setIsTrackingWorker(false);
                          setWorkerLat(parseFloat(e.target.value));
                        }}
                        className="bg-transparent text-slate-900 dark:text-white font-black focus:outline-none w-full"
                      />
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 uppercase font-black block mb-0.5">Worker Longitude</span>
                      <input 
                        type="number" 
                        step="0.0001"
                        value={workerLng}
                        onChange={e => {
                          setIsTrackingWorker(false);
                          setWorkerLng(parseFloat(e.target.value));
                        }}
                        className="bg-transparent text-slate-900 dark:text-white font-black focus:outline-none w-full"
                      />
                    </div>
                  </div>



                  {/* Distance list */}
                  <div className="space-y-2 pt-2">
                    <span className="text-[9px] text-slate-400 uppercase font-black block">Live Perimeters Proximity & Violations</span>
                    <div className="space-y-2">
                      {RESTRICTED_ZONES.map(zone => {
                        const distMeters = calculateDistanceInKm(workerLat, workerLng, zone.lat, zone.lng) * 1000;
                        const bufferOffset = alertThresholds.geofenceRadius - 150;
                        const inside = distMeters <= (zone.radius + bufferOffset);
                        const isCheckedIn = checkedInZones.includes(zone.id);

                        let statusBadge = (
                          <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded text-[9px] font-bold uppercase">
                            SAFE (OUTSIDE)
                          </span>
                        );

                        if (inside) {
                          if (zone.id === 'rz2') {
                            statusBadge = (
                              <span className="px-2 py-0.5 bg-red-100 text-red-700 border border-red-200 rounded text-[9px] font-bold uppercase animate-pulse">
                                CRITICAL BREACH
                              </span>
                            );
                          } else if (isCheckedIn) {
                            statusBadge = (
                              <span className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-100 rounded text-[9px] font-bold uppercase">
                                CHECKED IN
                              </span>
                            );
                          } else {
                            statusBadge = (
                              <span className="px-2 py-0.5 bg-rose-100 text-rose-700 border border-rose-200 rounded text-[9px] font-bold uppercase animate-pulse">
                                UNCHECKED ENTRY
                              </span>
                            );
                          }
                        }

                        return (
                          <div key={zone.id} className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-150 dark:border-slate-800/60 flex justify-between items-center gap-3">
                            <div>
                              <p className="text-[11px] font-bold text-slate-800 dark:text-slate-200">{zone.name}</p>
                              <div className="flex items-center gap-2 text-[9px] font-mono text-slate-400 mt-0.5">
                                <span>Risk: <span className="font-bold text-rose-500">{zone.risk}</span></span>
                                <span>• Limit: {zone.radius + bufferOffset}m</span>
                                <span>• Dist: {distMeters < 100000 ? `${distMeters.toFixed(0)}m` : '>100km'}</span>
                              </div>
                            </div>
                            {statusBadge}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* PANEL 2: Safety Check-In Form Component */}
            <div className="xl:col-span-4 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800/80 pb-3 mb-4">
                  <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                    <QrCode className="h-4 w-4 text-emerald-500" />
                    Safety Check-in Portal
                  </h3>
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                </div>

                {isScanningQR ? (
                  <div className="p-6 bg-slate-950 rounded-2xl border border-slate-800 flex flex-col items-center justify-center text-center space-y-4 relative overflow-hidden min-h-[300px]">
                    <div className="absolute inset-0 bg-linear-to-b from-transparent via-emerald-500/10 to-transparent pointer-events-none animate-pulse" />
                    
                    {/* Visual QR framing scanning box */}
                    <div className="relative h-44 w-44 border-2 border-dashed border-emerald-500/40 rounded-xl flex items-center justify-center p-4">
                      <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-emerald-400" />
                      <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-emerald-400" />
                      <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-emerald-400" />
                      <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-emerald-400" />
                      <QrCode className="h-24 w-24 text-emerald-500 animate-pulse opacity-80" />
                    </div>

                    <div className="space-y-1 z-10">
                      <p className="text-xs font-bold text-white uppercase tracking-wider">Scanning Site Location QR Code...</p>
                      <p className="text-[10px] text-slate-400">Locking onto designated coordinates for verification</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div className="p-4 bg-emerald-50/40 dark:bg-emerald-950/15 border border-emerald-100/50 dark:border-emerald-900/40 rounded-2xl flex items-start gap-3">
                      <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                      <div className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                        <span className="font-bold text-slate-900 dark:text-white block">Zone Attendance & Verification</span>
                        Workers are required to scan the posted site location QR code or execute a registered digital check-in to confirm attendance before entering heavy excavator or lifting perimeters.
                      </div>
                    </div>

                    <div className="space-y-3">
                      <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Target Worksites Zone</label>
                      <select 
                        value={selectedScanZone}
                        onChange={e => setSelectedScanZone(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-xs p-3 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 text-slate-800 dark:text-slate-200 font-bold"
                      >
                        <option value="rz1">Zone Alpha (Deep Excavation Area)</option>
                        <option value="rz2">Zone Beta (High Voltage Power Grid)</option>
                        <option value="rz3">Zone Gamma (Heavy Crane Swing)</option>
                      </select>
                    </div>

                    <div className="space-y-3 pt-2">
                      <button
                        onClick={() => {
                          setIsScanningQR(true);
                          setTimeout(() => {
                            setIsScanningQR(false);
                            if (!checkedInZones.includes(selectedScanZone)) {
                              const updated = [...checkedInZones, selectedScanZone];
                              setCheckedInZones(updated);
                              logToTerminal(`📱 Worker Mwansa Kabwe scanned QR code & Checked into ${RESTRICTED_ZONES.find(z => z.id === selectedScanZone)?.name}!`);
                              
                              if (navigator.vibrate) {
                                navigator.vibrate([100, 50, 100]);
                              }
                              alert(`Check-in successful! Verified safety authorization granted for: ${RESTRICTED_ZONES.find(z => z.id === selectedScanZone)?.name}`);
                            } else {
                              alert("Check-in already verified for this zone.");
                            }
                          }, 1200);
                        }}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs py-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-all"
                      >
                        <QrCode className="h-4 w-4" />
                        Scan Site Location QR Code
                      </button>

                      <button
                        onClick={() => {
                          if (!checkedInZones.includes(selectedScanZone)) {
                            const updated = [...checkedInZones, selectedScanZone];
                            setCheckedInZones(updated);
                            logToTerminal(`📱 Digital Check-in completed for ${RESTRICTED_ZONES.find(z => z.id === selectedScanZone)?.name}.`);
                            
                            if (navigator.vibrate) {
                              navigator.vibrate(100);
                            }
                            alert("Attendance checked in successfully!");
                          } else {
                            alert("Check-in already verified for this zone.");
                          }
                        }}
                        className="w-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-black text-xs py-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all border border-slate-200 dark:border-slate-750"
                      >
                        <ShieldCheck className="h-4 w-4 text-emerald-500" />
                        Perform Manual Check-in
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* PANEL 3: Local Safety Alerts log */}
            <div className="xl:col-span-3 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800/80 pb-3 mb-4">
                  <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldAlert className="h-4 w-4 text-rose-500 animate-pulse" />
                    Worksites Safety Logs
                  </h3>
                  <button 
                    onClick={() => {
                      setLocalSafetyAlerts([]);
                      localStorage.setItem('purveyols_site_safety_alerts', JSON.stringify([]));
                      logToTerminal("🧹 Safety logs history cleared by supervisor.");
                    }}
                    className="text-[9px] font-bold text-slate-400 hover:text-slate-600 transition-all cursor-pointer uppercase"
                  >
                    Clear History
                  </button>
                </div>

                <div className="space-y-2.5 max-h-[310px] overflow-y-auto pr-1">
                  {localSafetyAlerts.map((alert) => (
                    <div key={alert.id} className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-150 dark:border-slate-800 text-[11px] space-y-1">
                      <div className="flex justify-between items-start gap-2">
                        <span className="font-bold text-slate-800 dark:text-slate-200 block truncate">{alert.type}</span>
                        <span className={`px-1.5 py-0.5 border rounded text-[8px] font-bold uppercase shrink-0 ${
                          alert.severity === 'critical' ? 'bg-red-50 text-red-600 border-red-200' :
                          alert.severity === 'high' ? 'bg-orange-50 text-orange-600 border-orange-200' :
                          'bg-amber-50 text-amber-600 border-amber-200'
                        }`}>
                          {alert.severity}
                        </span>
                      </div>
                      <p className="text-slate-500 dark:text-slate-400 font-medium text-[10px]">{alert.workerName} • {alert.zone}</p>
                      <span className="text-[9px] font-mono text-slate-400 block pt-0.5">📅 {alert.date}</span>
                    </div>
                  ))}
                  {localSafetyAlerts.length === 0 && (
                    <div className="text-center py-12 text-slate-400 italic text-xs space-y-2">
                      <ShieldCheck className="h-8 w-8 mx-auto text-slate-200" />
                      <span>No active site safety violations logged. Worksites are secure.</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: Alert Threshold Configuration (NEW!) */}
      {activeMonitorTab === 'alerts' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6">
          <div className="border-b border-slate-100 dark:border-slate-800/80 pb-4">
            <h2 className="text-sm font-black text-slate-950 dark:text-white flex items-center gap-1.5">
              <Bell className="h-4 w-4 text-red-500" />
              Automated Sentinel Alert Threshold Configuration
            </h2>
            <p className="text-[10px] text-slate-400 font-medium">Configure automated risk notification settings, speed boundaries, sensory fuel drop tolerances, and engine hour caps.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Speed alert slider */}
            <div className="p-5 bg-slate-50 dark:bg-slate-800/40 border border-slate-150 dark:border-slate-800 rounded-2xl space-y-4">
              <div className="flex items-center gap-2">
                <Gauge className="h-4 w-4 text-sky-500" />
                <span className="text-xs font-bold text-slate-900 dark:text-white block">Speed Limit Adherence (km/h)</span>
              </div>
              <p className="text-[10px] text-slate-400">Triggers immediate SMS & terminal sentinel alarm if vehicle exceeds designated velocity limit.</p>
              <div className="space-y-1.5">
                <input 
                  type="range" 
                  min="50" 
                  max="120" 
                  value={alertThresholds.highSpeed}
                  onChange={e => setAlertThresholds(prev => ({ ...prev, highSpeed: Number(e.target.value) }))}
                  className="w-full accent-sky-500 cursor-ew-resize h-1.5 bg-slate-200 rounded-lg appearance-none dark:bg-slate-750"
                />
                <div className="flex justify-between text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300">
                  <span>50 km/h</span>
                  <span className="text-sky-600 dark:text-sky-400">{alertThresholds.highSpeed} km/h</span>
                  <span>120 km/h</span>
                </div>
              </div>
            </div>

            {/* Fuel drop alert slider */}
            <div className="p-5 bg-slate-50 dark:bg-slate-800/40 border border-slate-150 dark:border-slate-800 rounded-2xl space-y-4">
              <div className="flex items-center gap-2">
                <Droplets className="h-4 w-4 text-rose-500" />
                <span className="text-xs font-bold text-slate-900 dark:text-white block">Sensory Fuel Drop Alert (%)</span>
              </div>
              <p className="text-[10px] text-slate-400">Alerts engineering staff if real-time sensory readings show a drop larger than this threshold within 10 minutes.</p>
              <div className="space-y-1.5">
                <input 
                  type="range" 
                  min="5" 
                  max="50" 
                  value={alertThresholds.fuelDrop}
                  onChange={e => setAlertThresholds(prev => ({ ...prev, fuelDrop: Number(e.target.value) }))}
                  className="w-full accent-rose-500 cursor-ew-resize h-1.5 bg-slate-200 rounded-lg appearance-none dark:bg-slate-750"
                />
                <div className="flex justify-between text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300">
                  <span>5%</span>
                  <span className="text-rose-600 dark:text-rose-400">{alertThresholds.fuelDrop}% drop</span>
                  <span>50%</span>
                </div>
              </div>
            </div>

            {/* Unauthorized engine hours slider */}
            <div className="p-5 bg-slate-50 dark:bg-slate-800/40 border border-slate-150 dark:border-slate-800 rounded-2xl space-y-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-amber-500" />
                <span className="text-xs font-bold text-slate-900 dark:text-white block">Engine Work Hours Limit (Hrs/day)</span>
              </div>
              <p className="text-[10px] text-slate-400">Flags operational warnings if continuous daily operations transcend standard commercial thresholds.</p>
              <div className="space-y-1.5">
                <input 
                  type="range" 
                  min="4" 
                  max="18" 
                  value={alertThresholds.unauthorizedHours}
                  onChange={e => setAlertThresholds(prev => ({ ...prev, unauthorizedHours: Number(e.target.value) }))}
                  className="w-full accent-amber-500 cursor-ew-resize h-1.5 bg-slate-200 rounded-lg appearance-none dark:bg-slate-750"
                />
                <div className="flex justify-between text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300">
                  <span>4 hrs</span>
                  <span className="text-amber-600 dark:text-amber-400">{alertThresholds.unauthorizedHours} hrs/day</span>
                  <span>18 hrs</span>
                </div>
              </div>
            </div>

            {/* Geofence sensitivity radius slider */}
            <div className="p-5 bg-slate-50 dark:bg-slate-800/40 border border-slate-150 dark:border-slate-800 rounded-2xl space-y-4">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-rose-500" />
                <span className="text-xs font-bold text-slate-900 dark:text-white block">Geofence Sensitivity (m)</span>
              </div>
              <p className="text-[10px] text-slate-400">Sets the buffer zone radius surrounding restricted coordinates for triggering safety violation alerts.</p>
              <div className="space-y-1.5">
                <input 
                  type="range" 
                  min="50" 
                  max="500" 
                  step="10"
                  value={alertThresholds.geofenceRadius || 150}
                  onChange={e => setAlertThresholds(prev => ({ ...prev, geofenceRadius: Number(e.target.value) }))}
                  className="w-full accent-rose-500 cursor-ew-resize h-1.5 bg-slate-200 rounded-lg appearance-none dark:bg-slate-750"
                />
                <div className="flex justify-between text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300">
                  <span>50 m</span>
                  <span className="text-rose-600 dark:text-rose-400">{alertThresholds.geofenceRadius || 150} meters</span>
                  <span>500 m</span>
                </div>
              </div>
            </div>
          </div>

          {/* Save panel */}
          <div className="flex flex-col sm:flex-row justify-between items-center bg-slate-50 dark:bg-slate-800/25 border border-slate-150 dark:border-slate-800 rounded-2xl p-4 gap-4">
            <div className="flex flex-wrap gap-4 text-xs">
              <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 dark:text-slate-300">
                <input 
                  type="checkbox" 
                  defaultChecked 
                  className="accent-slate-900 dark:accent-white h-4 w-4 rounded"
                />
                Enable Terminal Logs
              </label>
              <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 dark:text-slate-300">
                <input 
                  type="checkbox" 
                  defaultChecked={alertThresholds.enableSms} 
                  onChange={e => setAlertThresholds(prev => ({ ...prev, enableSms: e.target.checked }))}
                  className="accent-slate-900 dark:accent-white h-4 w-4 rounded font-sans"
                />
                Enable Real-time SMS
              </label>
              <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 dark:text-slate-300">
                <input 
                  type="checkbox" 
                  checked={alertThresholds.geofenceNotifyPush !== false} 
                  onChange={e => setAlertThresholds(prev => ({ ...prev, geofenceNotifyPush: e.target.checked }))}
                  className="accent-slate-900 dark:accent-white h-4 w-4 rounded"
                />
                Push Notifications
              </label>
              <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 dark:text-slate-300">
                <input 
                  type="checkbox" 
                  checked={alertThresholds.geofenceNotifySound !== false} 
                  onChange={e => setAlertThresholds(prev => ({ ...prev, geofenceNotifySound: e.target.checked }))}
                  className="accent-slate-900 dark:accent-white h-4 w-4 rounded"
                />
                Audio Buzzer Sound
              </label>
            </div>

            <button
              onClick={() => {
                localStorage.setItem('purveyols_alert_thresholds', JSON.stringify(alertThresholds));
                logToTerminal(`🛡️ SENTINEL ALERT CONFIGURATION SAVED: Speed Limit=${alertThresholds.highSpeed}km/h | Geofence Radius Sensitivity=${alertThresholds.geofenceRadius}m.`);
                alert('Sentinel notification alert thresholds saved successfully!');
              }}
              className="bg-slate-900 dark:bg-slate-100 dark:text-slate-950 text-white hover:opacity-90 font-black text-xs px-5 py-2.5 rounded-xl shadow-md transition-all shrink-0 cursor-pointer"
            >
              Save Sentinel Configurations
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
