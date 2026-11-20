import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { 
  Printer, 
  Upload, 
  Download, 
  Search, 
  Plus, 
  Trash2, 
  Edit, 
  CheckCircle, 
  TrendingUp, 
  UserPlus, 
  ShieldAlert, 
  Navigation, 
  MapPin, 
  Activity, 
  Wrench, 
  Truck, 
  Settings, 
  Filter, 
  Check, 
  X, 
  ChevronRight, 
  FileText,
  Clock,
  Gauge,
  Fuel,
  Map as MapIcon,
  HelpCircle,
  AlertTriangle,
  RefreshCw
} from 'lucide-react';
import api from '../../api/axios';
import { jsPDF } from 'jspdf';
import BackButton from '../../components/BackButton';
import CompanyHeader from '../../components/CompanyHeader';
import SharePrintUploadDownloadToolbar from '../../components/SharePrintUploadDownloadToolbar';
import { ZoomableTable } from '../../components/ZoomableTable';
import { ZAMBIA_DISTRICTS } from '../../types';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend } from 'recharts';
import { io } from 'socket.io-client';
import { List } from 'react-window';

// Coordinate mapping for Zambia major cities
interface City {
  name: string;
  lat: number;
  lng: number;
  x: number;
  y: number;
}

const CITIES: Record<string, City> = {
  'Lusaka': { name: 'Lusaka', lat: -15.4167, lng: 28.2833, x: 400, y: 350 },
  'Kitwe': { name: 'Kitwe', lat: -12.8167, lng: 28.2000, x: 380, y: 150 },
  'Ndola': { name: 'Ndola', lat: -12.9667, lng: 28.6333, x: 440, y: 170 },
  'Livingstone': { name: 'Livingstone', lat: -17.8500, lng: 25.8500, x: 200, y: 550 },
  'Choma': { name: 'Choma', lat: -16.8167, lng: 26.9833, x: 280, y: 480 },
  'Kabwe': { name: 'Kabwe', lat: -14.4500, lng: 28.4500, x: 395, y: 270 },
};

// Map bounds for coordinate mapping
const mapBounds = {
  minLat: -18.5,
  maxLat: -12.0,
  minLng: 25.0,
  maxLng: 29.5,
};

function latLngToXY(lat: number, lng: number, width: number = 800, height: number = 500) {
  const x = ((lng - mapBounds.minLng) / (mapBounds.maxLng - mapBounds.minLng)) * width;
  const y = ((mapBounds.maxLat - lat) / (mapBounds.maxLat - mapBounds.minLat)) * height;
  return { x: Math.max(20, Math.min(width - 20, x)), y: Math.max(20, Math.min(height - 20, y)) };
}

// Predefined route paths connecting nodes
const ROUTE_PATHS: Record<string, string[]> = {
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

// Preset license classes
const LICENSE_CLASSES = [
  'Class A (Motorcycle)',
  'Class B (Light Vehicle)',
  'Class C (Heavy Rigid)',
  'Class D (Heavy Combination)',
];

const LogbookList = ({ onNavigate }: { onNavigate?: (tab: string, vehicleId?: string) => void }) => {
  const [logbooks, setLogbooks] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // UI Panels / Modals state
  const [openAdd, setOpenAdd] = useState(false);
  const [selectedDriverProfileId, setSelectedDriverProfileId] = useState<string>('');
  const [openEdit, setOpenEdit] = useState(false);
  const [editingEntry, setEditingEntry] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<'table' | 'map' | 'dashboard' | 'drivers' | 'vehicles'>('table');
  const [openMapModal, setOpenMapModal] = useState(false);

  // Filters & sorting
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      setSearchTerm(searchInput);
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchInput]);

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Tracking settings states
  const [simulationSpeed, setSimulationSpeed] = useState<number>(2); // 1 = Slow (30s), 2 = Normal (12s), 3 = Fast (4s)
  const [gpsPingFrequency, setGpsPingFrequency] = useState<string>('5s'); // '1s' | '5s' | '30s'
  const [lowFuelWarning, setLowFuelWarning] = useState<number>(20); // 10% | 20% | 30%

  // Active Map tracking state
  const [activeTrackingTrip, setActiveTrackingTrip] = useState<any | null>(null);
  const [selectedMapProject, setSelectedMapProject] = useState<any | null>(null);
  const [trackingProgress, setTrackingProgress] = useState<number>(0); // 0 to 100%
  const [isVehicleMoving, setIsVehicleMoving] = useState<boolean>(false);
  const [mapMode, setMapMode] = useState<'vector' | 'google'>('vector');
  
  // Driver Profiles state
  const [driverProfiles, setDriverProfiles] = useState<any[]>([]);
  const [workers, setWorkers] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [openAddDriver, setOpenAddDriver] = useState(false);
  const [openEditDriver, setOpenEditDriver] = useState(false);
  const [editingDriver, setEditingDriver] = useState<any | null>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [selectedDriverSource, setSelectedDriverSource] = useState<string>('');
  const [showOverrideDropdown, setShowOverrideDropdown] = useState<boolean>(false);
  const [overrideUserId, setOverrideUserId] = useState<string>('');
  const [liveDataMap, setLiveDataMap] = useState<Record<string, { odometer: number, fuel: number, speed: number, location: string }>>({});
  
  const [newDriver, setNewDriver] = useState({
    userId: '',
    licenseNumber: '',
    licenseClass: 'Class C (Heavy Rigid)',
    assignedVehicle: '',
    status: 'active',
    certificationLevel: 'Heavy Combination Certificate',
    customTags: ''
  });

  // Vehicle states
  const [openAddVehicle, setOpenAddVehicle] = useState(false);
  const [openEditVehicle, setOpenEditVehicle] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<any | null>(null);
  const [newVehicle, setNewVehicle] = useState({
    plate: '',
    make: '',
    model: '',
    assignedDriver: '',
    status: 'active',
    fuelConsumption: '',
    payloadCapacity: '',
    vehicleType: '',
    customTags: ''
  });

  // Dropdown search inputs for searchable custom tags
  const [vehicleSearchText, setVehicleSearchText] = useState('');
  const [driverSearchText, setDriverSearchText] = useState('');

  // Custom license class state for Add modal
  const [isCustomLicense, setIsCustomLicense] = useState(false);
  const [customLicenseText, setCustomLicenseText] = useState('');

  // Local telemetry states when vehicle is moving
  const [liveFuel, setLiveFuel] = useState<number>(0);
  const [liveOdometer, setLiveOdometer] = useState<number>(0);
  const [liveSpeed, setLiveSpeed] = useState<number>(0);

  const [newEntry, setNewEntry] = useState({
    vehicle: '',
    driver: '',
    startCity: 'Lusaka',
    endCity: 'Kitwe',
    route: 'T2 Highway via Kabwe & Ndola (Shortest suggested)',
    date: new Date().toISOString().slice(0, 10),
    distance: '380',
    fuel: '55',
    status: 'pending',
    startOdometer: '',
    endOdometer: ''
  });

  const lastEndOdometerForVehicle = useCallback((plate: string) => {
    if (!plate) return 0;
    const vehicleLogs = logbooks
      .filter(l => l.vehicle === plate)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    if (vehicleLogs.length > 0) {
      return Number(vehicleLogs[0].distance) || 0;
    }
    // Base odometer fallbacks based on plate
    return 1000;
  }, [logbooks]);

  const filteredVehiclesForSelection = useMemo(() => {
    return vehicles.filter(v => {
      const term = vehicleSearchText.toLowerCase();
      const plate = (v.plateNumber || v.plate || '').toLowerCase();
      const brand = (v.brand || v.make || '').toLowerCase();
      const model = (v.model || '').toLowerCase();
      const type = (v.vehicleType || '').toLowerCase();
      const tags = Array.isArray(v.customTags)
        ? v.customTags.map((t: string) => t.toLowerCase()).join(' ')
        : typeof v.customTags === 'string'
        ? v.customTags.toLowerCase()
        : '';
      return plate.includes(term) || brand.includes(term) || model.includes(term) || type.includes(term) || tags.includes(term);
    });
  }, [vehicles, vehicleSearchText]);

  const fuelConsumptionByVehicleType = useMemo(() => {
    const typeStats: Record<string, { totalDistance: number; totalFuel: number }> = {};
    const defaultTypes = ['Cargo Flatbed'];
    defaultTypes.forEach(t => {
      typeStats[t] = { totalDistance: 0, totalFuel: 0 };
    });

    logbooks.forEach(log => {
      const vPlate = log.vehicle;
      const vehicleObj = vehicles.find(v => (v.plateNumber || v.plate) === vPlate);
      let vType = vehicleObj ? vehicleObj.vehicleType : '';
      if (!vType) {
        vType = 'Cargo Flatbed';
      }

      if (!typeStats[vType]) {
        typeStats[vType] = { totalDistance: 0, totalFuel: 0 };
      }
      typeStats[vType].totalDistance += Number(log.distance) || 0;
      typeStats[vType].totalFuel += Number(log.fuel) || 0;
    });

    return Object.keys(typeStats)
      .map(type => {
        const stats = typeStats[type];
        const avgL100km = stats.totalDistance > 0 
          ? Number(((stats.totalFuel / stats.totalDistance) * 100).toFixed(2))
          : 0;
        return {
          vehicleType: type,
          avgL100km: avgL100km,
          totalDistance: stats.totalDistance,
          totalFuel: stats.totalFuel
        };
      });
  }, [logbooks, vehicles]);

  const handleAddVehicleSubmit = useCallback(async () => {
    if (!newVehicle.plate) {
      alert('Plate number is required.');
      return;
    }
    if (!newVehicle.fuelConsumption) {
      alert('Fuel Consumption field is mandatory.');
      return;
    }

    try {
      const tagsArray = newVehicle.customTags
        ? newVehicle.customTags.split(',').map(t => t.trim()).filter(Boolean)
        : [];

      await api.post('/api/vehicles', {
        plate: newVehicle.plate,
        plateNumber: newVehicle.plate,
        make: newVehicle.make,
        brand: newVehicle.make,
        model: newVehicle.model,
        assignedDriver: newVehicle.assignedDriver,
        status: newVehicle.status,
        fuelConsumption: Number(newVehicle.fuelConsumption),
        payloadCapacity: Number(newVehicle.payloadCapacity) || 0,
        vehicleType: newVehicle.vehicleType || 'Standard Fleet',
        customTags: tagsArray
      });

      setOpenAddVehicle(false);
      setNewVehicle({
        plate: '',
        make: '',
        model: '',
        assignedDriver: '',
        status: 'active',
        fuelConsumption: '',
        payloadCapacity: '',
        vehicleType: '',
        customTags: ''
      });
      fetchVehicles();
    } catch (err) {
      alert('Failed to register vehicle.');
    }
  }, [newVehicle]);

  const savedUser = localStorage.getItem('purveyols_user');
  const currentUser = savedUser ? JSON.parse(savedUser) : null;
  const isTopStaff = currentUser && (currentUser.role === 'director' || currentUser.role === 'admin' || currentUser.role === 'civil-engineer');

  const fetchLogbooks = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/api/logbooks');
      setLogbooks(res.data || []);
    } catch (err) {
      setError('Failed to fetch vehicle logs.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchProjects = async () => {
    try {
      const res = await api.get('/api/projects');
      setProjects(res.data || []);
    } catch (err) {
      console.error('Failed to load projects', err);
    }
  };

  const fetchDriverProfiles = async () => {
    try {
      const res = await api.get('/api/driver-profiles');
      setDriverProfiles(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Failed to load driver profiles', err);
      setDriverProfiles([]);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await api.get('/api/users');
      setUsers(res.data || []);
    } catch (err) {
      console.error('Failed to load users', err);
    }
  };

  const fetchWorkers = async () => {
    try {
      const res = await api.get('/api/workers');
      setWorkers(res.data || []);
    } catch (err) {
      console.error('Failed to load workers', err);
    }
  };

  const fetchVehicles = async () => {
    try {
      const res = await api.get('/api/vehicles');
      setVehicles(res.data || []);
    } catch (err) {
      console.error('Failed to load vehicles', err);
    }
  };

  useEffect(() => {
    fetchLogbooks();
    fetchProjects();
    fetchDriverProfiles();
    fetchUsers();
    fetchWorkers();
    fetchVehicles();
  }, []);

  useEffect(() => {
    if (newEntry.startOdometer !== '' && newEntry.endOdometer !== '') {
      const start = Number(newEntry.startOdometer);
      const end = Number(newEntry.endOdometer);
      if (!isNaN(start) && !isNaN(end) && end > start) {
        const diff = end - start;
        setNewEntry(prev => ({
          ...prev,
          distance: String(diff)
        }));
      }
    }
  }, [newEntry.startOdometer, newEntry.endOdometer]);

  // Setup real-time tracking WebSocket listener
  useEffect(() => {
    const socketUrl = window.location.origin;
    const socket = io(socketUrl, {
      transports: ['websocket', 'polling']
    });

    socket.on('connect', () => {
      console.log('LogbookList: Connected to ERP Live WebSocket Gateway.');
    });

    socket.on('vehicle_update', (updatedLog: any) => {
      console.log('LogbookList: Real-time vehicle update received:', updatedLog);
      setLogbooks(prev => {
        const index = prev.findIndex(item => item.id === updatedLog.id);
        if (index !== -1) {
          const updated = [...prev];
          updated[index] = { ...updated[index], ...updatedLog };
          return updated;
        }
        return [...prev, updatedLog];
      });

      // Update liveDataMap with actual real life time GPS telemetry
      setLiveDataMap(prev => ({
        ...prev,
        [updatedLog.id]: {
          odometer: Number(updatedLog.distance || updatedLog.odometer || 0),
          fuel: Number(updatedLog.fuel) || 60,
          speed: Number(updatedLog.speed) || 0,
          location: updatedLog.latitude ? `Lat: ${Number(updatedLog.latitude).toFixed(4)}, Lng: ${Number(updatedLog.longitude).toFixed(4)}` : 'In Transit'
        }
      }));
    });

    socket.on('vehicle_tracking_started', (updatedLog: any) => {
      console.log('LogbookList: Live tracking started for vehicle:', updatedLog);
      setLogbooks(prev => {
        const index = prev.findIndex(item => item.id === updatedLog.id);
        if (index !== -1) {
          const updated = [...prev];
          updated[index] = { ...updated[index], ...updatedLog };
          return updated;
        }
        return [...prev, updatedLog];
      });

      setLiveDataMap(prev => ({
        ...prev,
        [updatedLog.id]: {
          odometer: Number(updatedLog.distance || updatedLog.odometer || 0),
          fuel: Number(updatedLog.fuel) || 60,
          speed: Number(updatedLog.speed) || 0,
          location: updatedLog.latitude ? `Lat: ${Number(updatedLog.latitude).toFixed(4)}, Lng: ${Number(updatedLog.longitude).toFixed(4)}` : 'In Transit'
        }
      }));
    });

    socket.on('vehicle_tracking_stopped', (updatedLog: any) => {
      console.log('LogbookList: Live tracking stopped for vehicle:', updatedLog);
      setLogbooks(prev => {
        const index = prev.findIndex(item => item.id === updatedLog.id);
        if (index !== -1) {
          const updated = [...prev];
          updated[index] = { ...updated[index], ...updatedLog };
          return updated;
        }
        return [...prev, updatedLog];
      });
    });

    socket.on('projects_weather_update', () => {
      console.log('LogbookList: Live weather update, refreshing projects.');
      fetchProjects();
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // Real Life Time Only Mode: Automated client-side background movement loops are fully disabled.
  // The logbook rows will update their live odometer, fuel, and status values strictly when
  // real-life coordinate updates are received and synchronized via WebSockets.
  useEffect(() => {
    console.log("LogbookList: Real Life Time Mode active. Automated simulation loops are disabled.");
  }, []);

  // Map Animation Engine
  const animationRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isVehicleMoving && activeTrackingTrip) {
      const duration = simulationSpeed === 1 ? 30000 : simulationSpeed === 2 ? 12000 : 4000;
      const start = Date.now();
      const startFuel = Number(activeTrackingTrip.fuel) || 60;
      const totalDistance = Number(activeTrackingTrip.distance) || 300;

      animationRef.current = setInterval(() => {
        const elapsed = Date.now() - start;
        const progress = Math.min(100, (elapsed / duration) * 100);
        setTrackingProgress(progress);

        // Telemetry simulations
        const currentDistanceCovered = parseFloat(((progress / 100) * totalDistance).toFixed(1));
        const currentFuelLeft = parseFloat((startFuel - (progress / 100) * (startFuel * 0.85)).toFixed(1));
        const speed = progress < 100 ? Math.floor(75 + Math.random() * 20) : 0;

        setLiveOdometer(currentDistanceCovered);
        setLiveFuel(currentFuelLeft);
        setLiveSpeed(speed);

        if (progress >= 100) {
          setIsVehicleMoving(false);
          if (animationRef.current) clearInterval(animationRef.current);
          
          // Auto complete and update trip in backend
          api.put(`/api/logbooks/${activeTrackingTrip.id}`, {
            ...activeTrackingTrip,
            status: 'completed',
            distance: totalDistance,
            fuel: parseFloat((startFuel - currentFuelLeft).toFixed(1))
          }).then(() => {
            fetchLogbooks();
          });
        }
      }, 100);
    }

    return () => {
      if (animationRef.current) clearInterval(animationRef.current);
    };
  }, [isVehicleMoving, activeTrackingTrip, simulationSpeed]);

  const handleStartTrip = useCallback(async (trip: any) => {
    try {
      // Direct start active transit track to lead to real-time tracking backend
      await api.post(`/api/logbooks/${trip.id}/start-tracking`);
      
      if (onNavigate) {
        // Wire to the live monitoring page to feed the interactive map and other dashboards in real time
        onNavigate('live_monitoring', trip.vehicle);
      } else {
        fetchLogbooks();
        setActiveTrackingTrip(trip);
        setTrackingProgress(0);
        setLiveFuel(Number(trip.fuel) || 60);
        setLiveOdometer(0);
        setLiveSpeed(80);
        setIsVehicleMoving(true);
        setActiveTab('map');
      }
    } catch (err) {
      console.error('Failed to start real-time tracking', err);
    }
  }, [onNavigate, fetchLogbooks]);

  // Suggest Shortest Route calculations
  const suggestRoute = useCallback((start: string, end: string) => {
    if (start === end) return { route: 'Local Site Operations', dist: 10, fuel: 2 };
    
    // Exact distances based on Zambian Highways
    const key = `${start}-${end}`;
    const reverseKey = `${end}-${start}`;
    
    let dist = 150;
    let routeDesc = `T2 Highway connection`;

    if (key === 'Lusaka-Kitwe' || reverseKey === 'Lusaka-Kitwe') {
      dist = 380;
      routeDesc = 'T2 Highway north via Kabwe & Ndola (Shortest & Fastest)';
    } else if (key === 'Lusaka-Ndola' || reverseKey === 'Lusaka-Ndola') {
      dist = 320;
      routeDesc = 'T2 Highway north via Kabwe (Direct route)';
    } else if (key === 'Lusaka-Livingstone' || reverseKey === 'Lusaka-Livingstone') {
      dist = 480;
      routeDesc = 'T2 Highway south via Choma (Direct route)';
    } else if (key === 'Kitwe-Ndola' || reverseKey === 'Kitwe-Ndola') {
      dist = 60;
      routeDesc = 'M4 Dual-Carriageway Expressway (Shortest link)';
    } else if (key === 'Livingstone-Kitwe' || reverseKey === 'Livingstone-Kitwe') {
      dist = 860;
      routeDesc = 'T2 highway via Choma, Lusaka & Kabwe (Shortest arterial highway)';
    } else if (key === 'Choma-Lusaka' || reverseKey === 'Choma-Lusaka') {
      dist = 280;
      routeDesc = 'T2 Southern corridor via Mazabuka';
    } else if (key === 'Kabwe-Lusaka' || reverseKey === 'Kabwe-Lusaka') {
      dist = 140;
      routeDesc = 'T2 central corridor expressway';
    } else {
      // Calculate dynamic distance using lat/lng of selected Zambia districts
      const d1 = ZAMBIA_DISTRICTS.find(d => d.name === start);
      const d2 = ZAMBIA_DISTRICTS.find(d => d.name === end);
      if (d1 && d2) {
        const dLat = (d2.lat - d1.lat) * 111.1; // km per lat degree
        const cosMidLat = Math.cos(((d1.lat + d2.lat) / 2) * Math.PI / 180);
        const dLng = (d2.lng - d1.lng) * 111.1 * cosMidLat;
        dist = Math.ceil(Math.sqrt(dLat * dLat + dLng * dLng));
        if (dist < 15) dist = 15;
        routeDesc = `Direct connection from ${d1.name} (${d1.province} Prov.) to ${d2.name} (${d2.province} Prov.)`;
      }
    }

    const estimatedFuel = Math.ceil(dist * 0.14); // 14 Liters per 100km standard average
    return { route: routeDesc, dist, fuel: estimatedFuel };
  }, []);

  const handleAddLog = useCallback(async () => {
    if (!newEntry.vehicle || !newEntry.driver) {
      alert('Please fill all required fields');
      return;
    }
    const { route, dist, fuel } = suggestRoute(newEntry.startCity, newEntry.endCity);
    
    try {
      await api.post('/api/logbooks', {
        vehicle: newEntry.vehicle,
        driver: newEntry.driver,
        route: `${newEntry.startCity} to ${newEntry.endCity} via ${route}`,
        date: newEntry.date,
        distance: newEntry.distance ? Number(newEntry.distance) : dist,
        fuel: newEntry.fuel ? Number(newEntry.fuel) : fuel,
        status: 'pending',
        startCity: newEntry.startCity,
        endCity: newEntry.endCity,
        startOdometer: Number(newEntry.startOdometer) || 0
      });
      setOpenAdd(false);
      // Reset search inputs
      setVehicleSearchText('');
      setDriverSearchText('');
      fetchLogbooks();
    } catch (err) {
      alert('Failed to save logbook entry');
    }
  }, [newEntry, suggestRoute]);

  const handleEditSubmit = useCallback(async () => {
    if (!editingEntry) return;
    try {
      await api.put(`/api/logbooks/${editingEntry.id}`, editingEntry);
      setOpenEdit(false);
      fetchLogbooks();
    } catch (err) {
      alert('Failed to update logbook entry');
    }
  }, [editingEntry]);

  const handleDelete = useCallback(async (id: string) => {
    if (!isTopStaff) {
      alert('Deletions are restricted to Senior/Top Staff (Director, Admin, Civil Engineer) only.');
      return;
    }
    if (!window.confirm('Delete this vehicle transit entry permanently?')) return;
    try {
      await api.delete(`/api/logbooks/${id}`);
      fetchLogbooks();
    } catch (err) {
      alert('Failed to delete logbook entry');
    }
  }, [isTopStaff]);

  const formatDateLong = useCallback((date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }, []);

  const handleGenerateWeeklyReport = () => {
    try {
      const now = new Date();
      const currentDay = now.getDay();
      
      // Sunday of the current week
      const start = new Date(now);
      start.setDate(now.getDate() - currentDay);
      start.setHours(0, 0, 0, 0);

      // Saturday of the current week
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      end.setHours(23, 59, 59, 999);

      let weeklyLogs = logbooks.filter(log => {
        if (!log.date) return false;
        const logDate = new Date(log.date);
        return logDate >= start && logDate <= end;
      });

      let isFallback = false;
      if (weeklyLogs.length === 0) {
        // Fallback to past 7 days
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        sevenDaysAgo.setHours(0, 0, 0, 0);
        
        weeklyLogs = logbooks.filter(log => {
          if (!log.date) return false;
          const logDate = new Date(log.date);
          return logDate >= sevenDaysAgo;
        });
        isFallback = true;
      }

      if (weeklyLogs.length === 0) {
        alert('No vehicle transits found to compile into a report.');
        return;
      }

      // Initialize jsPDF
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const primaryColor = [15, 23, 42]; // Slate 900
      const secondaryColor = [14, 165, 233]; // Sky 500
      const lightBg = [248, 250, 252]; // Slate 50
      const borderGray = [226, 232, 240]; // Slate 200
      const textDark = [51, 65, 85]; // Slate 700

      const pageWidth = 210;
      const margin = 15;
      const contentWidth = pageWidth - 2 * margin; // 180mm

      let currentY = 15;

      // --- COMPANY HEADER ---
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
      doc.setLineWidth(0.5);
      doc.roundedRect(margin, currentY, contentWidth, 54, 3, 3, 'FD');

      // Left Brand Column
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(22);
      doc.setTextColor(153, 27, 27); // Deep Red
      doc.text('PURVEYOLS', margin + 8, currentY + 15);

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(153, 27, 27);
      doc.text('BUILDING & CIVIL CONTRACTORS', margin + 8, currentY + 21);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text([
        'P.O. Box NH 87, Plot No. 8 Buchi Road',
        'Northmead, Lusaka, Zambia',
        'Tel: +260 211 235354 | Mobile: +260 977 393879',
        'Email: purveyols@gmail.com'
      ], margin + 8, currentY + 28);

      // Right Document Details Column
      doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
      doc.roundedRect(margin + 110, currentY + 5, 60, 44, 2, 2, 'F');

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text('FLEET LOGISTICS REPORT', margin + 114, currentY + 12);

      doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
      doc.setLineWidth(0.3);
      doc.line(margin + 114, currentY + 16, margin + 166, currentY + 16);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(textDark[0], textDark[1], textDark[2]);
      
      const reportDateText = `Date: ${new Date().toLocaleDateString('en-ZM')}`;
      const statusText = `Period: ${isFallback ? 'Past 7 Days' : 'Current Week'}`;
      const recordsCountText = `Log Entries: ${weeklyLogs.length}`;
      const compiledByText = `Auth: Certified ERP`;

      doc.text(reportDateText, margin + 114, currentY + 22);
      doc.text(statusText, margin + 114, currentY + 28);
      doc.text(recordsCountText, margin + 114, currentY + 34);
      doc.text(compiledByText, margin + 114, currentY + 40);

      currentY += 60;

      // Section Title
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text('1. WEEKLY TRANSIT LEDGER', margin, currentY);

      currentY += 5;

      // Draw Grid Headers
      doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.rect(margin, currentY, contentWidth, 8, 'F');

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text('DATE', margin + 3, currentY + 5.5);
      doc.text('VEHICLE / DRIVER', margin + 25, currentY + 5.5);
      doc.text('ROUTE', margin + 70, currentY + 5.5);
      doc.text('KM', margin + 128, currentY + 5.5);
      doc.text('FUEL', margin + 143, currentY + 5.5);
      doc.text('STATUS', margin + 160, currentY + 5.5);

      currentY += 8;

      let totalDistance = 0;
      let totalFuel = 0;

      weeklyLogs.forEach((log, idx) => {
        // Page break guard
        if (currentY > 260) {
          doc.addPage();
          currentY = 20;
          
          // Redraw small page header
          doc.setFont('Helvetica', 'bold');
          doc.setFontSize(8);
          doc.setTextColor(153, 27, 27);
          doc.text('PURVEYOLS FLEET LOGISTICS • WEEKLY TRANSIT LEDGER CONTINUED', margin, currentY);
          doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
          doc.line(margin, currentY + 2, margin + contentWidth, currentY + 2);
          currentY += 8;
        }

        // Alternating background colors
        if (idx % 2 === 0) {
          doc.setFillColor(255, 255, 255);
        } else {
          doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
        }
        doc.rect(margin, currentY, contentWidth, 9, 'F');

        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(textDark[0], textDark[1], textDark[2]);

        const formattedDate = log.date ? new Date(log.date).toLocaleDateString('en-ZM', { month: 'short', day: 'numeric' }) : 'N/A';
        doc.text(formattedDate, margin + 3, currentY + 6);
        doc.text(log.vehicle || 'N/A', margin + 25, currentY + 4.5);
        
        doc.setFont('Helvetica', 'oblique');
        doc.setFontSize(7);
        doc.text(log.driver || 'N/A', margin + 25, currentY + 7.5);

        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.text(log.route ? log.route.split(' via ')[0] : 'N/A', margin + 70, currentY + 6);

        const distVal = Number(log.distance) || 0;
        const fuelVal = Number(log.fuel) || 0;
        totalDistance += distVal;
        totalFuel += fuelVal;

        doc.text(`${distVal} km`, margin + 128, currentY + 6);
        doc.text(`${fuelVal} L`, margin + 143, currentY + 6);
        doc.text(String(log.status || 'Pending').toUpperCase(), margin + 160, currentY + 6);

        currentY += 9;
      });

      // KPI Summaries
      currentY += 6;
      doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
      doc.setLineWidth(0.5);
      doc.line(margin, currentY, margin + contentWidth, currentY);

      currentY += 5;
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text('2. CUMULATIVE CONSOLIDATION', margin, currentY);

      currentY += 4;
      doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
      doc.roundedRect(margin, currentY, contentWidth, 18, 1.5, 1.5, 'F');

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(textDark[0], textDark[1], textDark[2]);
      doc.text('Total Distance Driven:', margin + 6, currentY + 7);
      doc.text('Total Fuel Consumed:', margin + 6, currentY + 12);

      doc.setFont('Helvetica', 'normal');
      doc.text(`${totalDistance.toLocaleString()} Kilometers (Zambia road networks)`, margin + 45, currentY + 7);
      doc.text(`${totalFuel.toLocaleString()} Liters of diesel fuel (Standard ERP average)`, margin + 45, currentY + 12);

      // Signature Blocks
      currentY += 32;
      doc.setDrawColor(148, 163, 184); // Slate 400
      doc.setLineWidth(0.3);
      doc.line(margin, currentY, margin + 70, currentY);
      doc.line(margin + 100, currentY, margin + 170, currentY);

      currentY += 4;
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(textDark[0], textDark[1], textDark[2]);
      doc.text('FLEET LOGISTICS COORDINATOR', margin, currentY);
      doc.text('DIRECTOR OF OPERATIONS', margin + 100, currentY);

      currentY += 4;
      doc.setFont('Helvetica', 'normal');
      doc.setTextColor(115, 125, 140);
      doc.text(`Date: ${new Date().toLocaleDateString()}`, margin, currentY);
      doc.text(`Date: ${new Date().toLocaleDateString()}`, margin + 100, currentY);

      doc.save(`Purveyols_Fleet_Weekly_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (err: any) {
      alert(`Failed to generate weekly report: ${err.message}`);
    }
  };

  const handleVerify = useCallback(async (id: string) => {
    try {
      await api.put(`/api/logbooks/${id}/verify`);
      fetchLogbooks();
    } catch (err) {
      alert('Failed to verify transit log');
    }
  }, []);

  const handleDeleteDriver = useCallback(async (id: string) => {
    if (!window.confirm('Delete this driver profile permanently?')) return;
    try {
      await api.delete(`/api/driver-profiles/${id}`);
      fetchDriverProfiles();
    } catch (err) {
      alert('Failed to delete driver profile.');
    }
  }, []);

  const handleDriverSourceChange = useCallback((sourceVal: string) => {
    setSelectedDriverSource(sourceVal);
    setShowOverrideDropdown(false);
    setOverrideUserId('');

    if (sourceVal === 'unassigned-worker') {
      // Find a worker that isn't already a driver profile
      const unassigned = workers.find(w => !driverProfiles.some(p => p.userId === w.id));
      if (unassigned) {
        setNewDriver(prev => ({ ...prev, userId: unassigned.id }));
      } else {
        setNewDriver(prev => ({ ...prev, userId: '' }));
      }
    } else if (sourceVal === 'new-user') {
      // Find a standard user that is NOT in driver profiles yet
      const availableUser = users.find(u => !driverProfiles.some(p => p.userId === u.id));
      if (availableUser) {
        setNewDriver(prev => ({ ...prev, userId: availableUser.id }));
      } else {
        setNewDriver(prev => ({ ...prev, userId: '' }));
      }
    }
  }, [workers, driverProfiles, users]);

  const handleAddDriverSubmit = useCallback(async () => {
    const finalUserId = showOverrideDropdown ? overrideUserId : newDriver.userId;
    if (!finalUserId) {
      alert('Please select or specify a valid user for this profile.');
      return;
    }
    
    const finalLicenseClass = isCustomLicense ? customLicenseText : newDriver.licenseClass;

    try {
      const tagsArray = newDriver.customTags
        ? newDriver.customTags.split(',').map(t => t.trim()).filter(Boolean)
        : [];

      await api.post('/api/driver-profiles', {
        userId: finalUserId,
        licenseNumber: newDriver.licenseNumber || 'PENDING',
        licenseClass: finalLicenseClass,
        assignedVehicle: newDriver.assignedVehicle || 'Unassigned',
        status: newDriver.status,
        certificationLevel: newDriver.certificationLevel,
        customTags: tagsArray
      });
      setOpenAddDriver(false);
      setNewDriver({
        userId: '',
        licenseNumber: '',
        licenseClass: 'Class C (Heavy Rigid)',
        assignedVehicle: '',
        status: 'active',
        certificationLevel: 'Heavy Combination Certificate',
        customTags: ''
      });
      setIsCustomLicense(false);
      setCustomLicenseText('');
      fetchDriverProfiles();
    } catch (err) {
      alert('Failed to register driver profile.');
    }
  }, [newDriver, overrideUserId, showOverrideDropdown, isCustomLicense, customLicenseText]);

  const handleEditDriverSubmit = useCallback(async () => {
    if (!editingDriver) return;
    try {
      const tagsArray = typeof editingDriver.customTags === 'string'
        ? editingDriver.customTags.split(',').map((t: string) => t.trim()).filter(Boolean)
        : Array.isArray(editingDriver.customTags)
        ? editingDriver.customTags
        : [];

      await api.put(`/api/driver-profiles/${editingDriver.id}`, {
        ...editingDriver,
        customTags: tagsArray
      });
      setOpenEditDriver(false);
      setEditingDriver(null);
      await fetchDriverProfiles();
      alert(`Driver profile for ${editingDriver.driverName || 'driver'} updated successfully.`);
    } catch (err) {
      alert('Failed to update driver profile.');
    }
  }, [editingDriver]);

  const handleEditVehicleSubmit = useCallback(async () => {
    if (!editingVehicle) return;
    try {
      const tagsArray = typeof editingVehicle.customTags === 'string'
        ? editingVehicle.customTags.split(',').map((t: string) => t.trim()).filter(Boolean)
        : Array.isArray(editingVehicle.customTags)
        ? editingVehicle.customTags
        : [];

      await api.put(`/api/vehicles/${editingVehicle.id}`, {
        ...editingVehicle,
        plate: editingVehicle.plateNumber || editingVehicle.plate,
        plateNumber: editingVehicle.plateNumber || editingVehicle.plate,
        make: editingVehicle.brand || editingVehicle.make,
        brand: editingVehicle.brand || editingVehicle.make,
        payloadCapacity: Number(editingVehicle.payloadCapacity) || 0,
        fuelConsumption: Number(editingVehicle.fuelConsumption) || 0,
        customTags: tagsArray
      });
      setOpenEditVehicle(false);
      setEditingVehicle(null);
      await fetchVehicles();
      alert(`Vehicle ${editingVehicle.plateNumber || editingVehicle.plate} updated successfully.`);
    } catch (err) {
      alert('Failed to update vehicle details.');
    }
  }, [editingVehicle]);

  const handleOpenAddDriver = useCallback(() => {
    // Find first available user that is NOT a driver yet
    const availableUser = users.find(u => !driverProfiles.some(p => p.userId === u.id));
    setNewDriver({
      userId: availableUser ? availableUser.id : '',
      licenseNumber: '',
      licenseClass: 'Class C (Heavy Rigid)',
      assignedVehicle: '',
      status: 'active',
      certificationLevel: 'Heavy Combination Certificate',
      customTags: ''
    });
    setSelectedDriverSource('new-user');
    setOpenAddDriver(true);
  }, [users, driverProfiles]);

  // Unified Driver List Selector (Memoized single source of truth)
  const getAllDrivers = useMemo(() => {
    const officialDrivers = driverProfiles.map(profile => {
      const user = users.find(u => u.id === profile.userId);
      const driverName = profile.driverName || (user ? (user.name || `${(user as any).firstName || ''} ${(user as any).lastName || ''}`.trim() || (user as any).username || 'Unknown Driver') : 'Unknown Driver');
      return {
        id: profile.id,
        driverName,
        userId: profile.userId,
        licenseNumber: profile.licenseNumber || 'ZM-DL-PENDING',
        licenseClass: profile.licenseClass || 'Class C (Heavy Rigid)',
        assignedVehicle: profile.assignedVehicle || 'Unassigned',
        status: profile.status || 'active',
        isTemporary: false,
        certificationLevel: profile.certificationLevel || 'Heavy Combination Certificate',
        customTags: profile.customTags || '',
        phone: profile.phone || (user as any)?.mobileMoneyNumber || '',
        licenseExpiry: profile.licenseExpiry || ''
      };
    });

    const mergedList = [...officialDrivers];
    logbooks.forEach(log => {
      const driverName = log.driver;
      if (driverName) {
        const alreadyExists = mergedList.some(d => d && d.driverName && d.driverName.toLowerCase() === driverName.toLowerCase());
        if (!alreadyExists) {
          mergedList.push({
            id: `temp-${driverName.replace(/\s+/g, '_')}`,
            driverName: driverName,
            userId: '',
            licenseNumber: 'N/A',
            licenseClass: 'Class C (Heavy Rigid)',
            assignedVehicle: log.vehicle || 'Unassigned',
            status: 'active',
            isTemporary: true,
            certificationLevel: 'Heavy Combination Certificate',
            customTags: '',
            phone: '',
            licenseExpiry: ''
          });
        }
      }
    });

    return mergedList;
  }, [driverProfiles, logbooks, users]);

  const filteredDriversForSelection = useMemo(() => {
    return getAllDrivers.filter(d => {
      const term = driverSearchText.toLowerCase();
      const name = (d.driverName || '').toLowerCase();
      const license = (d.licenseNumber || '').toLowerCase();
      const cls = (d.licenseClass || '').toLowerCase();
      const cert = (d.certificationLevel || '').toLowerCase();
      const tags = Array.isArray(d.customTags)
        ? d.customTags.map((t: string) => t.toLowerCase()).join(' ')
        : typeof d.customTags === 'string'
        ? d.customTags.toLowerCase()
        : '';
      return name.includes(term) || license.includes(term) || cls.includes(term) || cert.includes(term) || tags.includes(term);
    });
  }, [getAllDrivers, driverSearchText]);

  // Derived KPI statistics for the fleet
  const fleetKpis = useMemo(() => {
    const activeCount = logbooks.filter(l => l.status === 'moving').length;
    const pendingCount = logbooks.filter(l => l.status === 'pending').length;
    const completedCount = logbooks.filter(l => l.status === 'completed' || l.status === 'verified').length;
    
    let totalKm = 0;
    let totalLiters = 0;
    logbooks.forEach(l => {
      totalKm += Number(l.distance) || 0;
      totalLiters += Number(l.fuel) || 0;
    });

    const averageEfficiency = totalLiters > 0 ? parseFloat((totalKm / totalLiters).toFixed(2)) : 0;

    return {
      activeCount,
      pendingCount,
      completedCount,
      totalKm,
      totalLiters,
      averageEfficiency
    };
  }, [logbooks]);

  // Filtered and sorted logbooks list
  const filteredLogbooks = useMemo(() => {
    let result = [...logbooks];

    // Search query filter
    if (searchTerm.trim() !== '') {
      const lower = searchTerm.toLowerCase();
      result = result.filter(log => 
        (log.vehicle && log.vehicle.toLowerCase().includes(lower)) ||
        (log.driver && log.driver.toLowerCase().includes(lower)) ||
        (log.route && log.route.toLowerCase().includes(lower))
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      result = result.filter(log => log.status === statusFilter);
    }

    // Sorting
    result.sort((a, b) => {
      let valA = a[sortBy] ?? '';
      let valB = b[sortBy] ?? '';

      if (sortBy === 'distance' || sortBy === 'fuel') {
        valA = Number(valA);
        valB = Number(valB);
      } else {
        valA = String(valA).toLowerCase();
        valB = String(valB).toLowerCase();
      }

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [logbooks, searchTerm, statusFilter, sortBy, sortOrder]);

  // Table virtualization: Row renderer for FixedSizeList
  const VirtualRow = ({ index, style }: { index: number, style: React.CSSProperties }) => {
    const log = filteredLogbooks[index];
    if (!log) return null;

    const liveData = liveDataMap[log.id];
    const isMoving = log.status === 'moving';
    const currentOdom = isMoving && liveData ? liveData.odometer : log.distance;
    const currentFuel = isMoving && liveData ? liveData.fuel : log.fuel;
    const currentLoc = isMoving && liveData ? liveData.location : 'Final Destination';

    return (
      <div 
        style={style} 
        className="flex items-center hover:bg-slate-50/50 dark:hover:bg-slate-900/40 border-b border-slate-100 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 transition-colors"
      >
        <div className="w-[12%] px-4 font-semibold truncate">
          {log.date ? new Date(log.date).toLocaleDateString() : 'N/A'}
        </div>
        <div className="w-[15%] px-4 flex flex-col justify-center min-w-0">
          <span className="font-bold text-slate-900 dark:text-slate-100 truncate flex items-center gap-1">
            <Truck className="h-3 w-3 shrink-0 text-slate-400" />
            {log.vehicle || 'N/A'}
          </span>
          <span className="text-[10px] text-slate-500 font-medium truncate">
            {log.driver || 'N/A'}
          </span>
        </div>
        <div className="w-[30%] px-4 flex flex-col justify-center min-w-0">
          <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
            {log.route || 'N/A'}
          </span>
          {isMoving && (
            <span className="text-[9px] text-amber-500 font-semibold flex items-center gap-1 mt-0.5 animate-pulse">
              <Activity className="h-3 w-3" />
              {currentLoc}
            </span>
          )}
        </div>
        <div className="w-[10%] px-4 font-mono font-bold text-slate-800 dark:text-slate-200">
          {currentOdom} km
        </div>
        <div className="w-[10%] px-4 font-mono text-slate-600 dark:text-slate-400">
          {currentFuel} L
        </div>
        <div className="w-[11%] px-4">
          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
            log.status === 'verified'
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400'
              : log.status === 'completed'
              ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/40 dark:text-sky-400'
              : log.status === 'moving'
              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400 animate-pulse'
              : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
          }`}>
            {log.status || 'pending'}
          </span>
        </div>
        <div className="w-[12%] px-4 flex items-center gap-1 justify-end">
          {log.status === 'pending' && (
            <button
              onClick={() => handleStartTrip(log)}
              className="p-1 text-sky-600 hover:text-sky-800 hover:bg-sky-50 dark:hover:bg-sky-950/40 rounded transition-all cursor-pointer"
              title="Start Active Transit Track"
            >
              <Navigation className="h-4 w-4" />
            </button>
          )}
          {log.status === 'completed' && (
            <button
              onClick={() => handleVerify(log.id)}
              className="p-1 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded transition-all cursor-pointer"
              title="Verify Log Entry"
            >
              <CheckCircle className="h-4 w-4" />
            </button>
          )}
          {/* View on Map Button */}
          <button
            onClick={() => {
              if (onNavigate) {
                onNavigate('live_monitoring', log.vehicle);
              } else {
                setActiveTrackingTrip(log);
                if (log.status === 'moving') {
                  setIsVehicleMoving(true);
                  setLiveFuel(Number(log.fuel) || 60);
                  setLiveOdometer(0);
                  setLiveSpeed(80);
                } else {
                  setIsVehicleMoving(false);
                }
                setActiveTab('map');
              }
            }}
            className="p-1 text-amber-500 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/40 rounded transition-all cursor-pointer"
            title="View on Map"
          >
            <MapIcon className="h-4 w-4" />
          </button>
          <button
            onClick={() => {
              setEditingEntry(log);
              setOpenEdit(true);
            }}
            className="p-1 text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-all cursor-pointer"
            title="Edit Log"
          >
            <Edit className="h-4 w-4" />
          </button>
          {isTopStaff && (
            <button
              onClick={() => handleDelete(log.id)}
              className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded transition-all cursor-pointer"
              title="Delete Log permanently"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    );
  };

  // Render vector map with roads and live-pulsing markers
  const renderSVGMap = () => {
    const width = 800;
    const height = 500;

    // Draw active trip path coordinates
    let activeRouteCoords: { x: number; y: number }[] = [];
    if (activeTrackingTrip) {
      const start = activeTrackingTrip.startCity || 'Lusaka';
      const end = activeTrackingTrip.endCity || 'Kitwe';
      const pathNodes = ROUTE_PATHS[`${start}-${end}`] || ROUTE_PATHS[`${end}-${start}`] || [start, end];
      
      activeRouteCoords = pathNodes.map(nodeName => {
        const city = CITIES[nodeName];
        return city ? { x: city.x, y: city.y } : { x: 400, y: 350 };
      });
    }

    // Interpolate live tracking vehicle position along active route coordinates
    let trackingVehicleX = 400;
    let trackingVehicleY = 350;
    if (activeRouteCoords.length > 1) {
      const segmentsCount = activeRouteCoords.length - 1;
      const rawSegmentIndex = (trackingProgress / 100) * segmentsCount;
      const segmentIndex = Math.min(segmentsCount - 1, Math.floor(rawSegmentIndex));
      const segmentProgress = rawSegmentIndex - segmentIndex;

      const p1 = activeRouteCoords[segmentIndex];
      const p2 = activeRouteCoords[segmentIndex + 1];

      if (p1 && p2) {
        trackingVehicleX = p1.x + (p2.x - p1.x) * segmentProgress;
        trackingVehicleY = p1.y + (p2.y - p1.y) * segmentProgress;
      }
    }

    return (
      <div className="relative bg-slate-950 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl p-4 flex flex-col md:block gap-4">
        {/* Map Header HUD */}
        <div className="md:absolute md:top-4 md:left-4 z-10 bg-slate-900/90 border border-slate-800 rounded-xl p-3 md:max-w-xs text-xs backdrop-blur-md text-slate-100 shadow-xl w-full relative">
          <p className="font-bold text-sky-400 flex items-center gap-1.5">
            <Activity className="h-4 w-4 animate-pulse text-sky-500" /> Zambia GPS Live Tracker
          </p>
          <p className="text-[10px] text-slate-400 mt-1">
            Visualizing real-time truck transits, regional highway road networks, and active engineering project sites.
          </p>
        </div>

        {/* Telemetry Dashboard HUD */}
        {activeTrackingTrip && (() => {
          const fuelPercentage = Math.round((liveFuel / (Number(activeTrackingTrip.fuel) || 1)) * 100);
          const isFuelLow = isVehicleMoving && (fuelPercentage < lowFuelWarning);
          return (
            <div className="md:absolute md:top-4 md:right-4 z-10 bg-slate-900/90 border border-slate-800 rounded-xl p-4 w-full md:w-64 backdrop-blur-md text-slate-100 shadow-xl text-xs space-y-3 relative">
              <div className="flex justify-between items-center border-b border-slate-850 pb-2">
                <span className="font-bold text-slate-200">{activeTrackingTrip.vehicle}</span>
                <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${isVehicleMoving ? 'bg-amber-500/20 text-amber-400 animate-pulse' : 'bg-emerald-500/20 text-emerald-400'}`}>
                  {isVehicleMoving ? 'IN TRANSIT' : 'STATIONARY'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[10px]">
                <div className="bg-slate-950/60 p-2 rounded-lg border border-slate-850">
                  <span className="text-slate-400 block text-[9px] uppercase">Driver</span>
                  <span className="font-semibold text-slate-200 truncate block">{activeTrackingTrip.driver}</span>
                </div>
                <div className="bg-slate-950/60 p-2 rounded-lg border border-slate-850">
                  <span className="text-slate-400 block text-[9px] uppercase">Speed</span>
                  <span className="font-mono text-xs font-bold text-amber-400 flex items-center gap-0.5">
                    <Gauge className="h-3 w-3 shrink-0" /> {isVehicleMoving ? liveSpeed : 0} km/h
                  </span>
                </div>
                <div className="bg-slate-950/60 p-2 rounded-lg border border-slate-850">
                  <span className="text-slate-400 block text-[9px] uppercase">Fuel Level</span>
                  <span className="font-mono text-xs font-bold text-sky-400 flex items-center gap-0.5">
                    <Fuel className="h-3 w-3 shrink-0" /> {isVehicleMoving ? liveFuel : activeTrackingTrip.fuel} L
                  </span>
                </div>
                <div className="bg-slate-950/60 p-2 rounded-lg border border-slate-850">
                  <span className="text-slate-400 block text-[9px] uppercase">Odometer</span>
                  <span className="font-mono text-xs font-bold text-emerald-400 flex items-center gap-0.5">
                    <MapPin className="h-3 w-3 shrink-0" /> {isVehicleMoving ? liveOdometer : activeTrackingTrip.distance} km
                  </span>
                </div>
              </div>

              <div className="bg-sky-950/45 border border-sky-900/40 p-2 rounded-lg text-[10px] space-y-1">
                <span className="font-bold text-sky-300 uppercase block tracking-wider text-[8px]">Suggested Shortest Route</span>
                <p className="text-slate-300 leading-relaxed">{activeTrackingTrip.route}</p>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[9px] font-bold uppercase">
                  <span className={isFuelLow ? 'text-rose-500 animate-pulse' : 'text-slate-400'}>
                    {isFuelLow ? '⚠️ LOW FUEL WARNING' : 'Fuel depletion rate'}
                  </span>
                  <span className={isFuelLow ? 'text-rose-400' : 'text-slate-400'}>
                    {fuelPercentage}%
                  </span>
                </div>
                <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-850">
                  <div 
                    className={`h-full transition-all duration-300 ${isFuelLow ? 'bg-rose-500' : 'bg-sky-500'}`} 
                    style={{ width: `${fuelPercentage}%` }}
                  />
                </div>
              </div>

              <div className="border-t border-slate-800/80 pt-2.5 mt-2 space-y-2">
                <span className="font-bold text-[9px] uppercase text-sky-400 block tracking-wider">Manual Telemetry Adjuster</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label className="text-[8px] text-slate-400 uppercase font-bold">Odometer (km)</label>
                    <input
                      type="number"
                      placeholder={String(activeTrackingTrip.distance || 0)}
                      onBlur={async (e) => {
                        const val = Number(e.target.value);
                        if (!isNaN(val) && val >= 0) {
                          const updated = { ...activeTrackingTrip, distance: val };
                          setActiveTrackingTrip(updated);
                          await api.put(`/api/logbooks/${activeTrackingTrip.id}`, updated);
                          fetchLogbooks();
                        }
                      }}
                      onKeyDown={async (e) => {
                        if (e.key === 'Enter') {
                          const val = Number((e.target as HTMLInputElement).value);
                          if (!isNaN(val) && val >= 0) {
                            const updated = { ...activeTrackingTrip, distance: val };
                            setActiveTrackingTrip(updated);
                            await api.put(`/api/logbooks/${activeTrackingTrip.id}`, updated);
                            fetchLogbooks();
                          }
                        }
                      }}
                      className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded p-1 text-[10px] focus:outline-none focus:ring-1 focus:ring-sky-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[8px] text-slate-400 uppercase font-bold">Diesel Burn (L)</label>
                    <input
                      type="number"
                      placeholder={String(activeTrackingTrip.fuel || 0)}
                      onBlur={async (e) => {
                        const val = Number(e.target.value);
                        if (!isNaN(val) && val >= 0) {
                          const updated = { ...activeTrackingTrip, fuel: val };
                          setActiveTrackingTrip(updated);
                          await api.put(`/api/logbooks/${activeTrackingTrip.id}`, updated);
                          fetchLogbooks();
                        }
                      }}
                      onKeyDown={async (e) => {
                        if (e.key === 'Enter') {
                          const val = Number((e.target as HTMLInputElement).value);
                          if (!isNaN(val) && val >= 0) {
                            const updated = { ...activeTrackingTrip, fuel: val };
                            setActiveTrackingTrip(updated);
                            await api.put(`/api/logbooks/${activeTrackingTrip.id}`, updated);
                            fetchLogbooks();
                          }
                        }
                      }}
                      className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded p-1 text-[10px] focus:outline-none focus:ring-1 focus:ring-sky-500 font-mono"
                    />
                  </div>
                </div>
                <p className="text-[8px] text-slate-500 text-center italic">Changes automatically sync to centralized DB on enter/blur</p>
              </div>
            </div>
          );
        })()}

        {/* Dynamic Road Maps Toggle Overlay */}

        {/* Interactive SVG Zambia Map Canvas */}
        <div className="w-full overflow-x-auto">
          <svg 
            width={width} 
            height={height} 
            className="mx-auto block bg-slate-950 rounded-2xl select-none"
            style={{ minWidth: '800px' }}
          >
            {/* Grid Coordinates Reference Overlay */}
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#ffffff" strokeWidth="0.5" strokeOpacity="0.04" />
              </pattern>
            </defs>
            <rect width={width} height={height} fill="url(#grid)" />

            {/* General Zambia Territorial Boundary Outline (Simplified) */}
            <path 
              d="M 150,150 L 320,100 L 460,110 L 520,160 L 500,240 L 420,290 L 320,440 L 180,560 L 140,510 L 160,320 Z" 
              fill="#1e293b" 
              fillOpacity="0.3" 
              stroke="#475569" 
              strokeWidth="2" 
              strokeDasharray="4,4" 
            />

            {/* National Arterial Road Networks (Connective Highway Lines) */}
            {/* T2 Great North Road Highway: Lusaka - Kabwe - Ndola - Kitwe */}
            <path 
              d="M 400,350 L 395,270 L 440,170 L 380,150" 
              fill="none" 
              stroke="#334155" 
              strokeWidth="3.5" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
            />
            {/* T2 Great South Road: Lusaka - Choma - Livingstone */}
            <path 
              d="M 400,350 L 280,480 L 200,550" 
              fill="none" 
              stroke="#334155" 
              strokeWidth="3.5" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
            />

            {/* Render COMPLETED journeys as dashed reference paths */}
            {logbooks.filter(l => l.status === 'completed' || l.status === 'verified').map((log, idx) => {
              const start = log.startCity || 'Lusaka';
              const end = log.endCity || 'Kitwe';
              const pathNodes = ROUTE_PATHS[`${start}-${end}`] || ROUTE_PATHS[`${end}-${start}`] || [start, end];
              
              const pointsString = pathNodes.map(nodeName => {
                const city = CITIES[nodeName];
                return city ? `${city.x},${city.y}` : '';
              }).filter(Boolean).join(' ');

              if (!pointsString) return null;

              return (
                <polyline
                  key={`completed-${log.id || idx}`}
                  points={pointsString}
                  fill="none"
                  stroke="#64748b" // Grey polyline
                  strokeWidth="2"
                  strokeDasharray="5,5" // Dashed pattern as requested
                  strokeOpacity="0.65"
                />
              );
            })}

            {/* Render ACTIVE dynamic route polylines in neon color */}
            {activeTrackingTrip && activeRouteCoords.length > 1 && (
              <polyline
                points={activeRouteCoords.map(p => `${p.x},${p.y}`).join(' ')}
                fill="none"
                stroke="#0ea5e9" // Sky-500 neon blue
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-pulse"
              />
            )}

            {/* Regional Hub Markers & Town Node Coordinates */}
            {Object.values(CITIES).map((city) => (
              <g key={city.name} className="cursor-pointer">
                <circle cx={city.x} cy={city.y} r="5" fill="#f43f5e" className="transition-all hover:scale-150 duration-200" />
                <circle cx={city.x} cy={city.y} r="10" fill="none" stroke="#f43f5e" strokeWidth="1.5" strokeOpacity="0.3" className="animate-ping" style={{ animationDuration: '3s' }} />
                <text 
                  x={city.x} 
                  y={city.y - 12} 
                  textAnchor="middle" 
                  fill="#f1f5f9" 
                  fontSize="10" 
                  fontWeight="bold"
                  className="font-sans drop-shadow-sm pointer-events-none"
                >
                  {city.name}
                </text>
              </g>
            ))}

            {/* Active Moving Truck Marker Pin */}
            {isVehicleMoving && activeTrackingTrip && (
              <g transform={`translate(${trackingVehicleX}, ${trackingVehicleY})`} className="cursor-pointer">
                {/* Dynamic radar tracking ripples */}
                <circle cx="0" cy="0" r="16" fill="none" stroke="#38bdf8" strokeWidth="2" className="animate-ping" />
                <circle cx="0" cy="0" r="6" fill="#38bdf8" className="animate-pulse" />
                <path 
                  d="M-8,-8 L8,-8 L8,8 L-8,8 Z" 
                  fill="#0284c7" 
                  stroke="#ffffff" 
                  strokeWidth="1.5" 
                  className="animate-bounce"
                />
                {/* Vehicle name marker label on SVG map */}
                <text 
                  x="12" 
                  y="4" 
                  fill="#38bdf8" 
                  fontSize="9" 
                  fontWeight="bold" 
                  fontFamily="monospace"
                  className="drop-shadow-md select-none"
                >
                  🚛 {activeTrackingTrip.vehicle}
                </text>
              </g>
            )}
          </svg>
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 text-slate-900 dark:text-slate-100 min-h-screen">
      <BackButton />
      <CompanyHeader />

      {/* Roster & Controls Toolbar */}
      <SharePrintUploadDownloadToolbar 
        title="Fleet Logistics Ledger"
        data={logbooks}
        fields={[
          { key: 'date', label: 'Date', type: 'string' },
          { key: 'vehicle', label: 'Vehicle', type: 'string' },
          { key: 'driver', label: 'Driver', type: 'string' },
          { key: 'route', label: 'Route Corridor', type: 'string' },
          { key: 'distance', label: 'Odometer (km)', type: 'number' },
          { key: 'fuel', label: 'Fuel Consumed (L)', type: 'number' },
          { key: 'status', label: 'Status', type: 'string' }
        ]}
        onAddItem={() => setOpenAdd(true)}
      />

      {/* Main Grid: Fleet KPI Panel */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 rounded-2xl flex flex-col justify-between shadow-sm">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Active Transits</span>
          <span className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2 mt-1">
            <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse shrink-0" />
            {fleetKpis.activeCount}
          </span>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 rounded-2xl flex flex-col justify-between shadow-sm">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Pending Schedule</span>
          <span className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2 mt-1">
            <span className="h-2 w-2 rounded-full bg-slate-400 shrink-0" />
            {fleetKpis.pendingCount}
          </span>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 rounded-2xl flex flex-col justify-between shadow-sm">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Verified Completed</span>
          <span className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2 mt-1">
            <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
            {fleetKpis.completedCount}
          </span>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 rounded-2xl flex flex-col justify-between shadow-sm">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Distance</span>
          <span className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-1 mt-1">
            {fleetKpis.totalKm.toLocaleString()} <span className="text-xs text-slate-400 font-bold uppercase">km</span>
          </span>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 rounded-2xl flex flex-col justify-between shadow-sm">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Fuel Burned</span>
          <span className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-1 mt-1">
            {fleetKpis.totalLiters.toLocaleString()} <span className="text-xs text-slate-400 font-bold uppercase">L</span>
          </span>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 rounded-2xl flex flex-col justify-between shadow-sm">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Fuel Economy</span>
          <span className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-1 mt-1">
            {fleetKpis.averageEfficiency} <span className="text-xs text-slate-400 font-bold uppercase">km/L</span>
          </span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 mb-6 font-bold text-xs gap-4 shrink-0">
        <button
          onClick={() => setActiveTab('table')}
          className={`pb-3 transition-all flex items-center gap-1.5 cursor-pointer border-b-2 ${
            activeTab === 'table' 
              ? 'border-sky-500 text-sky-500' 
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Truck className="h-4 w-4" /> Transit Ledger Log
        </button>
        <button
          onClick={() => setActiveTab('map')}
          className={`pb-3 transition-all flex items-center gap-1.5 cursor-pointer border-b-2 ${
            activeTab === 'map' 
              ? 'border-sky-500 text-sky-500' 
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <MapIcon className="h-4 w-4" /> Zambia GPS Live Map
        </button>
        <button
          onClick={() => setActiveTab('drivers')}
          className={`pb-3 transition-all flex items-center gap-1.5 cursor-pointer border-b-2 ${
            activeTab === 'drivers' 
              ? 'border-sky-500 text-sky-500' 
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <UserPlus className="h-4 w-4" /> Driver Profiles
        </button>
        <button
          onClick={() => setActiveTab('vehicles')}
          className={`pb-3 transition-all flex items-center gap-1.5 cursor-pointer border-b-2 ${
            activeTab === 'vehicles' 
              ? 'border-sky-500 text-sky-500' 
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Truck className="h-4 w-4" /> Vehicle Registry
        </button>
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`pb-3 transition-all flex items-center gap-1.5 cursor-pointer border-b-2 ${
            activeTab === 'dashboard' 
              ? 'border-sky-500 text-sky-500' 
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <TrendingUp className="h-4 w-4" /> Logistics Analytics
        </button>
      </div>

      {/* TAB CONTENT: 1. TRANSIT TABLE */}
      {activeTab === 'table' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/85 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
          {/* Internal Table Filters */}
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center gap-3 justify-between bg-slate-50/50 dark:bg-slate-900/10">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search transit logs (Truck, Driver)..." 
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>
            
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-end">
              <select 
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
              >
                <option value="all">All Transit Statuses</option>
                <option value="pending">Pending</option>
                <option value="moving">In Transit</option>
                <option value="completed">Completed</option>
                <option value="verified">Verified</option>
              </select>

              <button
                onClick={handleGenerateWeeklyReport}
                className="inline-flex items-center gap-1.5 bg-[#991b1b] hover:bg-red-800 text-white px-3 py-2 rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
                title="Compile and download Certified Weekly Logistics PDF Report"
              >
                <FileText className="h-4 w-4" />
                <span>PDF Weekly Report</span>
              </button>
            </div>
          </div>

          {/* Virtualized Table Body */}
          <ZoomableTable title="Transit Logs">
            <div className="w-full overflow-x-auto">
            {/* Headers Row */}
            <div className="flex bg-slate-50 dark:bg-slate-950 border-b border-slate-150 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-500 py-3.5 px-4 select-none min-w-[800px]">
              <div className="w-[12%] px-4 flex items-center gap-1">Date</div>
              <div className="w-[15%] px-4 flex items-center gap-1">Vehicle / Truck</div>
              <div className="w-[30%] px-4 flex items-center gap-1">Route Corridor / Path</div>
              <div className="w-[10%] px-4 flex items-center gap-1">Distance</div>
              <div className="w-[10%] px-4 flex items-center gap-1">Diesel Burn</div>
              <div className="w-[11%] px-4 flex items-center gap-1">Status</div>
              <div className="w-[12%] px-4 text-right">Actions</div>
            </div>

            {loading ? (
              <div className="p-12 text-center text-xs font-medium text-slate-400 uppercase tracking-widest flex flex-col items-center justify-center gap-2">
                <RefreshCw className="h-5 w-5 animate-spin text-sky-500" />
                Loading ledger databases...
              </div>
            ) : filteredLogbooks.length === 0 ? (
              <div className="p-12 text-center text-xs font-medium text-slate-400 uppercase tracking-wider">
                No fleet transit entries logged matching filters.
              </div>
            ) : (
              // Scrollable Table Body containing all rows with action handlers and redirects
              <div className="min-w-[800px] max-h-[480px] overflow-y-auto divide-y divide-slate-150 dark:divide-slate-800">
                {filteredLogbooks.map((log, index) => {
                  const liveData = liveDataMap[log.id];
                  const isMoving = log.status === 'moving';
                  const currentOdom = isMoving && liveData ? liveData.odometer : log.distance;
                  const currentFuel = isMoving && liveData ? liveData.fuel : log.fuel;
                  const currentLoc = isMoving && liveData ? liveData.location : 'Final Destination';

                  return (
                    <div 
                      key={log.id || index}
                      className="flex items-center hover:bg-slate-50/50 dark:hover:bg-slate-900/40 text-xs text-slate-700 dark:text-slate-300 transition-colors py-3"
                    >
                      <div className="w-[12%] px-4 font-semibold truncate">
                        {log.date ? new Date(log.date).toLocaleDateString() : 'N/A'}
                      </div>
                      <div className="w-[15%] px-4 flex flex-col justify-center min-w-0">
                        <span className="font-bold text-slate-900 dark:text-slate-100 truncate flex items-center gap-1">
                          <Truck className="h-3 w-3 shrink-0 text-slate-400" />
                          {log.vehicle || 'N/A'}
                        </span>
                        <span className="text-[10px] text-slate-500 font-medium truncate">
                          {log.driver || 'N/A'}
                        </span>
                      </div>
                      <div className="w-[30%] px-4 flex flex-col justify-center min-w-0">
                        <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                          {log.route || 'N/A'}
                        </span>
                        {isMoving && (
                          <span className="text-[9px] text-amber-500 font-semibold flex items-center gap-1 mt-0.5 animate-pulse">
                            <Activity className="h-3 w-3" />
                            {currentLoc}
                          </span>
                        )}
                      </div>
                      <div className="w-[10%] px-4 font-mono font-bold text-slate-800 dark:text-slate-200">
                        {currentOdom} km
                      </div>
                      <div className="w-[10%] px-4 font-mono text-slate-600 dark:text-slate-400">
                        {currentFuel} L
                      </div>
                      <div className="w-[11%] px-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                          log.status === 'verified'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400'
                            : log.status === 'completed'
                            ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/40 dark:text-sky-400'
                            : log.status === 'moving'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400 animate-pulse'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
                        }`}>
                          {log.status || 'pending'}
                        </span>
                      </div>
                      <div className="w-[12%] px-4 flex items-center gap-1.5 justify-end">
                        {log.status === 'pending' && (
                          <button
                            onClick={() => handleStartTrip(log)}
                            className="p-1 text-sky-600 hover:text-sky-800 hover:bg-sky-50 dark:hover:bg-sky-950/40 rounded transition-all cursor-pointer"
                            title="Start Active Transit Track"
                          >
                            <Navigation className="h-4 w-4" />
                          </button>
                        )}
                        {log.status === 'completed' && (
                          <button
                            onClick={() => handleVerify(log.id)}
                            className="p-1 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded transition-all cursor-pointer"
                            title="Verify Log Entry"
                          >
                            <CheckCircle className="h-4 w-4" />
                          </button>
                        )}
                        {/* View on Map Button */}
                        <button
                          onClick={() => {
                            if (onNavigate) {
                              onNavigate('live_monitoring', log.vehicle);
                            } else {
                              setActiveTrackingTrip(log);
                              if (log.status === 'moving') {
                                setIsVehicleMoving(true);
                                setLiveFuel(Number(log.fuel) || 60);
                                setLiveOdometer(0);
                                setLiveSpeed(80);
                              } else {
                                setIsVehicleMoving(false);
                              }
                              setActiveTab('map');
                            }
                          }}
                          className="p-1 text-amber-500 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/40 rounded transition-all cursor-pointer"
                          title="View on Map"
                        >
                          <MapIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            setEditingEntry(log);
                            setOpenEdit(true);
                          }}
                          className="p-1 text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-all cursor-pointer"
                          title="Edit Log"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        {isTopStaff && (
                          <button
                            onClick={() => handleDelete(log.id)}
                            className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded transition-all cursor-pointer"
                            title="Delete Log permanently"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          </ZoomableTable>
        </div>
      )}

      {/* TAB CONTENT: 2. GPS LIVE MONITORING MAP */}
      {activeTab === 'map' && (
        <div className="space-y-4">
          {renderSVGMap()}
        </div>
      )}

      {/* TAB CONTENT: 3. DRIVER PROFILES */}
      {activeTab === 'drivers' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
            <div>
              <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 uppercase tracking-wider">Driver Profile Ledger</h4>
              <p className="text-[10px] text-slate-400 mt-0.5">Manage heavy combination certificates and regional licenses.</p>
            </div>
            <button
              onClick={handleOpenAddDriver}
              className="inline-flex items-center gap-1 bg-[#0d3b66] hover:bg-[#154c7d] text-white font-bold py-1.5 px-3 rounded-lg text-xs transition-colors shadow-xs"
            >
              <UserPlus className="h-4 w-4" /> Add Driver Profile
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {getAllDrivers.map((profile) => (
              <div 
                key={profile.id} 
                className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 shadow-sm space-y-4 flex flex-col justify-between relative overflow-hidden ${
                  profile.isTemporary 
                    ? 'border-amber-200/80 bg-amber-50/10' 
                    : 'border-slate-200/80 dark:border-slate-800'
                }`}
              >
                {profile.isTemporary && (
                  <span className="absolute top-2.5 right-2.5 bg-amber-500/20 text-amber-500 border border-amber-500/25 text-[8px] font-extrabold uppercase px-2 py-0.5 rounded-full tracking-wider animate-pulse">
                    TEMPORARY LEDGER
                  </span>
                )}
                
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full font-extrabold text-sm w-10 h-10 flex items-center justify-center">
                      {profile.driverName.charAt(0)}
                    </div>
                    <div>
                      <h5 className="font-extrabold text-slate-950 dark:text-slate-50 text-xs uppercase tracking-wide">
                        {profile.driverName}
                      </h5>
                      <span className="text-[9px] font-semibold text-slate-400">ID: {profile.id}</span>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 dark:border-slate-850 pt-3 space-y-2 text-[10px]">
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-bold uppercase">License Number:</span>
                      <span className="font-mono text-slate-800 dark:text-slate-200 font-semibold">{profile.licenseNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-bold uppercase">License Class:</span>
                      <span className="text-slate-800 dark:text-slate-200 font-semibold">{profile.licenseClass}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-bold uppercase">Assigned Truck:</span>
                      <span className="text-slate-850 dark:text-slate-100 font-bold">{profile.assignedVehicle}</span>
                    </div>
                    {profile.phone && (
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-bold uppercase">Phone:</span>
                        <span className="text-slate-800 dark:text-slate-200 font-mono">{profile.phone}</span>
                      </div>
                    )}
                    {profile.licenseExpiry && (
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-bold uppercase">License Expiry:</span>
                        <span className="text-amber-600 dark:text-amber-400 font-mono font-bold">{profile.licenseExpiry}</span>
                      </div>
                    )}
                    {profile.certificationLevel && (
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-bold uppercase">Certification:</span>
                        <span className="text-sky-600 dark:text-sky-400 font-bold">{profile.certificationLevel}</span>
                      </div>
                    )}
                    {Array.isArray(profile.customTags) && profile.customTags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2.5">
                        {profile.customTags.map((tag: string, i: number) => (
                          <span key={i} className="px-2 py-0.5 bg-sky-50 dark:bg-sky-950/40 border border-sky-100 dark:border-sky-800 text-sky-600 dark:text-sky-400 rounded-md text-[8px] font-extrabold uppercase">
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex justify-end gap-1.5 border-t border-slate-50 dark:border-slate-850 pt-3">
                  <button
                    onClick={() => {
                      setEditingDriver({
                        ...profile,
                        driverName: profile.driverName || '',
                        phone: profile.phone || '',
                        licenseNumber: profile.licenseNumber === 'N/A' ? '' : profile.licenseNumber,
                        licenseClass: profile.licenseClass === 'Unknown' ? 'Class C (Heavy Rigid)' : profile.licenseClass,
                        licenseExpiry: profile.licenseExpiry || '',
                        assignedVehicle: profile.assignedVehicle === 'N/A' ? 'Unassigned' : profile.assignedVehicle,
                        status: profile.status || 'active',
                        certificationLevel: profile.certificationLevel === 'Unknown' ? 'Heavy Combination Certificate' : profile.certificationLevel,
                        customTags: Array.isArray(profile.customTags) ? profile.customTags.join(', ') : (profile.customTags || '')
                      });
                      setOpenEditDriver(true);
                    }}
                    className="p-1.5 text-slate-500 hover:text-sky-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all"
                    title="Edit Driver Details"
                  >
                    <Edit className="h-4.5 w-4.5" />
                  </button>
                  {!profile.isTemporary && (
                    <button
                      onClick={() => handleDeleteDriver(profile.id)}
                      className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-all"
                      title="Delete Driver"
                    >
                      <Trash2 className="h-4.5 w-4.5" />
                    </button>
                  )}
                  {profile.isTemporary && (
                    <button
                      onClick={() => {
                        setEditingDriver({
                          ...profile,
                          driverName: profile.driverName || '',
                          phone: profile.phone || '',
                          licenseNumber: 'ZM-DL-' + Math.floor(10000 + Math.random() * 90000),
                          licenseClass: 'Class C (Heavy Rigid)',
                          licenseExpiry: '',
                          assignedVehicle: profile.assignedVehicle === 'N/A' ? 'Unassigned' : profile.assignedVehicle,
                          status: 'active',
                          certificationLevel: 'Heavy Combination Certificate',
                          customTags: ''
                        });
                        setOpenEditDriver(true);
                      }}
                      className="text-[9px] bg-[#0d3b66] hover:bg-[#1a4a75] text-white font-extrabold px-3 py-1 rounded-lg transition-all uppercase tracking-wider"
                    >
                      Register Profile
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'vehicles' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
            <div>
              <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 uppercase tracking-wider">Fleet Vehicle Registry</h4>
              <p className="text-[10px] text-slate-400 mt-0.5">Manage haulage capacities, machinery type codes, and mandatory fuel consumption benchmarks.</p>
            </div>
            <button
              onClick={() => setOpenAddVehicle(true)}
              className="inline-flex items-center gap-1.5 bg-[#0d3b66] hover:bg-[#154c7d] text-white font-bold py-1.5 px-3 rounded-lg text-xs transition-colors shadow-xs"
            >
              <Truck className="h-4 w-4" /> Add Vehicle
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {vehicles.map((v) => {
              const plate = v.plateNumber || v.plate;
              const type = v.vehicleType || 'Standard Fleet';
              const make = v.brand || v.make || 'Volvo';
              const model = v.model || 'FMX-460';
              const capacity = v.payloadCapacity || 20;
              const fuelCons = v.fuelConsumption || 14.5;
              const status = v.status || 'active';
              const driverName = v.assignedDriver || 'Unassigned';

              return (
                <div 
                  key={v.id} 
                  className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4 flex flex-col justify-between relative overflow-hidden"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full font-extrabold text-sm w-10 h-10 flex items-center justify-center">
                        <Truck className="h-5 w-5 text-sky-500" />
                      </div>
                      <div>
                        <h5 className="font-extrabold text-slate-950 dark:text-slate-50 text-xs uppercase tracking-wide">
                          {plate}
                        </h5>
                        <span className="text-[9px] font-semibold text-slate-400">{make} {model}</span>
                      </div>
                    </div>

                    <div className="border-t border-slate-100 dark:border-slate-850 pt-3 space-y-2 text-[10px]">
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-bold uppercase">Vehicle Type:</span>
                        <span className="text-slate-800 dark:text-slate-200 font-semibold">{type}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-bold uppercase">Payload Capacity:</span>
                        <span className="text-slate-800 dark:text-slate-200 font-semibold">{capacity} Tons</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-bold uppercase">Fuel Consumption:</span>
                        <span className="text-rose-500 dark:text-rose-400 font-bold">{fuelCons} L/100km</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-bold uppercase">Primary Driver:</span>
                        <span className="text-slate-850 dark:text-slate-100 font-bold">{driverName}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400 font-bold uppercase">Status:</span>
                        <span className={`px-2 py-0.5 rounded-full text-[8px] font-extrabold uppercase ${
                          status === 'active' 
                            ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' 
                            : status === 'maintenance'
                            ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                            : 'bg-slate-500/10 text-slate-500 border border-slate-500/20'
                        }`}>
                          {status}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-between items-center border-t border-slate-50 dark:border-slate-850 pt-3">
                    <div className="flex flex-wrap gap-1">
                      {Array.isArray(v.customTags) && v.customTags.map((tag: string, i: number) => (
                        <span key={i} className="px-2 py-0.5 bg-sky-50 dark:bg-sky-950/40 border border-sky-100 dark:border-sky-800 text-sky-600 dark:text-sky-400 rounded-md text-[8px] font-extrabold uppercase">
                          {tag}
                        </span>
                      ))}
                    </div>
                    
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setEditingVehicle({
                            id: v.id,
                            plate: plate,
                            plateNumber: plate,
                            make: make,
                            brand: make,
                            model: model,
                            vehicleType: type,
                            payloadCapacity: capacity,
                            fuelConsumption: fuelCons,
                            assignedDriver: driverName,
                            status: status,
                            customTags: Array.isArray(v.customTags) ? v.customTags.join(', ') : (v.customTags || '')
                          });
                          setOpenEditVehicle(true);
                        }}
                        className="p-1.5 text-sky-600 hover:text-sky-700 hover:bg-sky-50 dark:hover:bg-sky-950/40 rounded-lg transition-all"
                        title="Edit Vehicle Details"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={async () => {
                          if (!window.confirm(`Delete vehicle ${plate} permanently?`)) return;
                          try {
                            await api.delete(`/api/vehicles/${v.id}`);
                            fetchVehicles();
                          } catch (err) {
                            alert('Failed to delete vehicle.');
                          }
                        }}
                        className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-all"
                        title="Delete Vehicle"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB CONTENT: 4. ANALYTICS & LOGISTICS CHARTS */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Chart 1: Distance by Vehicle */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Distance Driven by Vehicle (km)</h4>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={logbooks.slice(0, 10)}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity="0.1" />
                    <XAxis dataKey="vehicle" stroke="#94a3b8" fontSize="10" />
                    <YAxis stroke="#94a3b8" fontSize="10" />
                    <RechartsTooltip />
                    <Bar dataKey="distance" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart 2: Fuel Consumption by Vehicle */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Fuel Burned by Vehicle (Liters)</h4>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={logbooks.slice(0, 10)}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity="0.1" />
                    <XAxis dataKey="vehicle" stroke="#94a3b8" fontSize="10" />
                    <YAxis stroke="#94a3b8" fontSize="10" />
                    <RechartsTooltip />
                    <Bar dataKey="fuel" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>


          </div>
        </div>
      )}

      {/* ===================== MODALS / POPUPS ===================== */}

      {/* 1. ADD TRANSIT ENTRY MODAL */}
      {openAdd && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-100 dark:border-slate-850 flex justify-between items-center shrink-0">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-50 uppercase tracking-wider flex items-center gap-1.5">
                <Truck className="h-5 w-5 text-sky-500" />
                Schedule New Transit Log
              </h3>
              <button onClick={() => setOpenAdd(false)} className="text-slate-400 hover:text-slate-600 rounded p-1 transition-all">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Truck Plate Number</label>
                    <button 
                      type="button" 
                      onClick={() => setOpenAddVehicle(true)} 
                      className="text-[9px] text-sky-500 font-extrabold hover:underline"
                    >
                      + Add Vehicle
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="Search Plate/Type..."
                    value={vehicleSearchText}
                    onChange={(e) => setVehicleSearchText(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2 focus:outline-none focus:ring-1 focus:ring-sky-500 placeholder-slate-400 text-xs"
                  />
                  <select
                    value={newEntry.vehicle}
                    onChange={(e) => {
                      const val = e.target.value;
                      // Auto assign driver if mapped
                      const profile = getAllDrivers.find(p => p.assignedVehicle === val);
                      setNewEntry(prev => ({
                        ...prev,
                        vehicle: val,
                        driver: profile ? profile.driverName : prev.driver
                      }));
                    }}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2 focus:outline-none focus:ring-1 focus:ring-sky-500 text-xs"
                  >
                    <option value="">Select Vehicle ({filteredVehiclesForSelection.length})</option>
                    {filteredVehiclesForSelection.map(v => (
                      <option key={v.id} value={v.plateNumber || v.plate}>{v.plateNumber || v.plate} — {v.vehicleType || 'Standard Fleet'} ({v.brand || v.make || 'Volvo'})</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Assigned Driver</label>
                    <button 
                      type="button" 
                      onClick={() => setOpenAddDriver(true)} 
                      className="text-[9px] text-sky-500 font-extrabold hover:underline"
                    >
                      + Add Driver
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="Search Name/Cert..."
                    value={driverSearchText}
                    onChange={(e) => setDriverSearchText(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2 focus:outline-none focus:ring-1 focus:ring-sky-500 placeholder-slate-400 text-xs"
                  />
                  <select
                    value={newEntry.driver}
                    onChange={(e) => setNewEntry(prev => ({ ...prev, driver: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2 focus:outline-none focus:ring-1 focus:ring-sky-500 text-xs"
                  >
                    <option value="">Select Driver ({filteredDriversForSelection.length})</option>
                    {filteredDriversForSelection.map(d => (
                      <option key={d.id} value={d.driverName}>{d.driverName} — {d.licenseClass || 'Unknown'}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Start Location Hub</label>
                  <select
                    value={newEntry.startCity}
                    onChange={(e) => {
                      const val = e.target.value;
                      const { route, dist, fuel } = suggestRoute(val, newEntry.endCity);
                      setNewEntry(prev => ({
                        ...prev,
                        startCity: val,
                        route,
                        distance: String(dist),
                        fuel: String(fuel)
                      }));
                    }}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  >
                    {Object.keys(CITIES).map(k => <option key={k} value={k}>{k}</option>)}
                    {ZAMBIA_DISTRICTS.map(d => <option key={d.name} value={d.name}>{d.name} ({d.province})</option>)}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">End Destination Terminal</label>
                  <select
                    value={newEntry.endCity}
                    onChange={(e) => {
                      const val = e.target.value;
                      const { route, dist, fuel } = suggestRoute(newEntry.startCity, val);
                      setNewEntry(prev => ({
                        ...prev,
                        endCity: val,
                        route,
                        distance: String(dist),
                        fuel: String(fuel)
                      }));
                    }}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  >
                    {Object.keys(CITIES).map(k => <option key={k} value={k}>{k}</option>)}
                    {ZAMBIA_DISTRICTS.map(d => <option key={d.name} value={d.name}>{d.name} ({d.province})</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Suggested Highway Route</label>
                <input 
                  type="text" 
                  value={newEntry.route}
                  disabled
                  className="w-full bg-slate-100 dark:bg-slate-950 text-slate-500 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 font-semibold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Start Odometer (km)</label>
                <input 
                  type="number" 
                  placeholder={`Expected: ${lastEndOdometerForVehicle(newEntry.vehicle)} km`}
                  value={newEntry.startOdometer}
                  onChange={(e) => setNewEntry(prev => ({ ...prev, startOdometer: e.target.value }))}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Distance (km)</label>
                  <input 
                    type="number" 
                    placeholder="Auto-estimated"
                    value={newEntry.distance}
                    onChange={(e) => setNewEntry(prev => ({ ...prev, distance: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Fuel Log (Liters)</label>
                  <input 
                    type="number" 
                    placeholder="Auto-estimated"
                    value={newEntry.fuel}
                    onChange={(e) => setNewEntry(prev => ({ ...prev, fuel: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Log Date</label>
                  <input 
                    type="date" 
                    value={newEntry.date}
                    onChange={(e) => setNewEntry(prev => ({ ...prev, date: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                </div>
              </div>

              {Number(newEntry.distance) > 0 && Number(newEntry.fuel) > 0 && (
                <div className="p-3 bg-sky-50 dark:bg-sky-950/20 border border-sky-150 dark:border-sky-800 rounded-xl flex items-center justify-between text-[11px] text-[#0d3b66] dark:text-sky-300 font-bold">
                  <span className="flex items-center gap-1.5">
                    <Fuel className="h-4 w-4 text-sky-500" />
                    Trip Fuel Efficiency Indicator:
                  </span>
                  <span className="font-mono bg-sky-500/10 text-sky-600 dark:text-sky-400 px-2 py-0.5 rounded-md border border-sky-500/20">
                    {((Number(newEntry.fuel) / Number(newEntry.distance)) * 100).toFixed(1)} L/100km
                  </span>
                </div>
              )}
            </div>

            <div className="p-5 border-t border-slate-100 dark:border-slate-850 flex justify-end gap-2 shrink-0">
              <button 
                type="button" 
                onClick={() => setOpenAdd(false)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-50 rounded-xl text-xs font-bold"
              >
                Cancel
              </button>
              <button 
                type="button" 
                onClick={handleAddLog}
                className="px-5 py-2 bg-sky-500 hover:bg-sky-600 text-white font-bold rounded-xl text-xs shadow-xs cursor-pointer"
              >
                Schedule Journey
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. EDIT TRANSIT ENTRY MODAL */}
      {openEdit && editingEntry && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-100 dark:border-slate-850 flex justify-between items-center shrink-0">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-50 uppercase tracking-wider flex items-center gap-1.5">
                <Truck className="h-5 w-5 text-sky-500" />
                Edit Transit Log Entry
              </h3>
              <button onClick={() => setOpenEdit(false)} className="text-slate-400 hover:text-slate-600 rounded p-1 transition-all">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Truck Plate Number</label>
                  <input 
                    type="text" 
                    value={editingEntry.vehicle}
                    onChange={(e) => setEditingEntry((prev: any) => ({ ...prev, vehicle: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Assigned Driver</label>
                  <input 
                    type="text" 
                    value={editingEntry.driver}
                    onChange={(e) => setEditingEntry((prev: any) => ({ ...prev, driver: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Highway Route Path</label>
                <input 
                  type="text" 
                  value={editingEntry.route}
                  onChange={(e) => setEditingEntry((prev: any) => ({ ...prev, route: e.target.value }))}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Distance (km)</label>
                  <input 
                    type="number" 
                    value={editingEntry.distance}
                    onChange={(e) => setEditingEntry((prev: any) => ({ ...prev, distance: Number(e.target.value) }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Diesel (Liters)</label>
                  <input 
                    type="number" 
                    value={editingEntry.fuel}
                    onChange={(e) => setEditingEntry((prev: any) => ({ ...prev, fuel: Number(e.target.value) }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status</label>
                  <select
                    value={editingEntry.status}
                    onChange={(e) => setEditingEntry((prev: any) => ({ ...prev, status: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  >
                    <option value="pending">Pending</option>
                    <option value="moving">moving</option>
                    <option value="completed">completed</option>
                    <option value="verified">verified</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="p-5 border-t border-slate-100 dark:border-slate-850 flex justify-end gap-2 shrink-0">
              <button 
                type="button" 
                onClick={() => setOpenEdit(false)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-50 rounded-xl text-xs font-bold"
              >
                Cancel
              </button>
              <button 
                type="button" 
                onClick={handleEditSubmit}
                className="px-5 py-2 bg-sky-500 hover:bg-sky-600 text-white font-bold rounded-xl text-xs shadow-xs cursor-pointer"
              >
                Update Log
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. REGISTER DRIVER PROFILE MODAL */}
      {openAddDriver && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-100 dark:border-slate-850 flex justify-between items-center shrink-0">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-50 uppercase tracking-wider flex items-center gap-1.5">
                <UserPlus className="h-5 w-5 text-sky-500" />
                Register Driver Profile
              </h3>
              <button onClick={() => setOpenAddDriver(false)} className="text-slate-400 hover:text-slate-600 rounded p-1 transition-all">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Roster User Account source</label>
                <select
                  value={selectedDriverSource}
                  onChange={(e) => handleDriverSourceChange(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                >
                  <option value="new-user">Standard User Account</option>
                  <option value="unassigned-worker">Manual Unassigned Field Worker</option>
                </select>
              </div>

              {/* Account Dropdowns */}
              {selectedDriverSource === 'new-user' && (
                <div className="space-y-1.5 animate-fade-in">
                  {showOverrideDropdown ? (
                    <div>
                      <label className="block text-[10px] font-bold text-[#0d3b66] dark:text-sky-400 uppercase tracking-wider">System User ID Override</label>
                      <input
                        type="text"
                        placeholder="Enter custom User ID (e.g. usr-1)"
                        value={overrideUserId}
                        onChange={(e) => setOverrideUserId(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="block text-[10px] font-bold text-[#0d3b66] dark:text-sky-400 uppercase tracking-wider">Select Standard User</label>
                      <select
                        value={newDriver.userId}
                        onChange={(e) => setNewDriver(prev => ({ ...prev, userId: e.target.value }))}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                      >
                        <option value="">Choose User...</option>
                        {users.map(u => (
                          <option key={u.id} value={u.id}>{u.name || `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.username} ({u.role})</option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div className="flex justify-end">
                    <button 
                      onClick={() => setShowOverrideDropdown(!showOverrideDropdown)}
                      className="text-[9px] text-sky-500 font-bold hover:underline cursor-pointer"
                    >
                      {showOverrideDropdown ? "Use Default Selection" : "Override with System ID"}
                    </button>
                  </div>
                </div>
              )}

              {selectedDriverSource === 'unassigned-worker' && (
                <div className="space-y-1.5 animate-fade-in">
                  <label className="block text-[10px] font-bold text-[#0d3b66] uppercase tracking-wider">Select Unassigned Worker</label>
                  <select
                    value={newDriver.userId}
                    onChange={(e) => setNewDriver(prev => ({ ...prev, userId: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  >
                    <option value="">Choose Field Worker...</option>
                    {workers.map(w => (
                      <option key={w.id} value={w.id}>{w.fullName} — {w.trade || 'General Worker'}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">License Number</label>
                  <input 
                    type="text" 
                    placeholder="e.g. ZM-DL-98724"
                    value={newDriver.licenseNumber}
                    onChange={(e) => setNewDriver(prev => ({ ...prev, licenseNumber: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">License Certificate Class</label>
                  {!isCustomLicense ? (
                    <select
                      value={newDriver.licenseClass}
                      onChange={(e) => {
                        if (e.target.value === 'CUSTOM') {
                          setIsCustomLicense(true);
                        } else {
                          setNewDriver(prev => ({ ...prev, licenseClass: e.target.value }));
                        }
                      }}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                    >
                      {LICENSE_CLASSES.map(cls => <option key={cls} value={cls}>{cls}</option>)}
                      <option value="CUSTOM">Specify Custom...</option>
                    </select>
                  ) : (
                    <div className="flex gap-1">
                      <input 
                        type="text" 
                        placeholder="e.g. Class CE (Articulated)"
                        value={customLicenseText}
                        onChange={(e) => setCustomLicenseText(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                      />
                      <button 
                        onClick={() => {
                          setIsCustomLicense(false);
                          setCustomLicenseText('');
                        }}
                        className="bg-slate-100 hover:bg-slate-200 border border-slate-250 p-2 rounded-lg text-slate-500"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Assigned Truck</label>
                  <select
                    value={newDriver.assignedVehicle}
                    onChange={(e) => setNewDriver(prev => ({ ...prev, assignedVehicle: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  >
                    <option value="Unassigned">Unassigned</option>
                    {vehicles.map(v => (
                      <option key={v.id} value={v.plateNumber || v.plate}>{v.plateNumber || v.plate} ({v.brand || v.make || 'Volvo'})</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Profile Status</label>
                  <select
                    value={newDriver.status}
                    onChange={(e) => setNewDriver(prev => ({ ...prev, status: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  >
                    <option value="active">Active Duty</option>
                    <option value="suspended">Suspended</option>
                    <option value="on-leave">On Leave</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Certification Level</label>
                  <select
                    value={newDriver.certificationLevel}
                    onChange={(e) => setNewDriver(prev => ({ ...prev, certificationLevel: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  >
                    <option value="Heavy Combination Certificate">Heavy Combination Certificate</option>
                    <option value="Double Road Train Certificate">Double Road Train Certificate</option>
                    <option value="Hazardous Materials Permit">Hazardous Materials Permit</option>
                    <option value="Standard Driver Level">Standard Driver Level</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Searchable Custom Tags (comma-separated)</label>
                  <input
                    type="text"
                    placeholder="e.g. Project-A, Site-Ndola"
                    value={newDriver.customTags}
                    onChange={(e) => setNewDriver(prev => ({ ...prev, customTags: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                </div>
              </div>
            </div>

            <div className="p-5 border-t border-slate-100 dark:border-slate-850 flex justify-end gap-2 shrink-0">
              <button 
                type="button" 
                onClick={() => setOpenAddDriver(false)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-50 rounded-xl text-xs font-bold"
              >
                Cancel
              </button>
              <button 
                type="button" 
                onClick={handleAddDriverSubmit}
                className="px-5 py-2 bg-sky-500 hover:bg-sky-600 text-white font-bold rounded-xl text-xs shadow-xs cursor-pointer"
              >
                Register Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. EDIT DRIVER PROFILE MODAL */}
      {openEditDriver && editingDriver && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-100 dark:border-slate-850 flex justify-between items-center shrink-0">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-50 uppercase tracking-wider flex items-center gap-1.5">
                <Edit className="h-5 w-5 text-sky-500" />
                Edit Driver Profile: {editingDriver.driverName}
              </h3>
              <button onClick={() => setOpenEditDriver(false)} className="text-slate-400 hover:text-slate-600 rounded p-1 transition-all">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Driver Full Name</label>
                  <input 
                    type="text" 
                    value={editingDriver.driverName || ''}
                    onChange={(e) => setEditingDriver((prev: any) => ({ ...prev, driverName: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500 font-bold"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Phone Number</label>
                  <input 
                    type="text" 
                    value={editingDriver.phone || ''}
                    onChange={(e) => setEditingDriver((prev: any) => ({ ...prev, phone: e.target.value }))}
                    placeholder="+260 97X XXX XXX"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">License Number</label>
                  <input 
                    type="text" 
                    value={editingDriver.licenseNumber || ''}
                    onChange={(e) => setEditingDriver((prev: any) => ({ ...prev, licenseNumber: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500 font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">License Class</label>
                  <input 
                    type="text" 
                    value={editingDriver.licenseClass || ''}
                    onChange={(e) => setEditingDriver((prev: any) => ({ ...prev, licenseClass: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500 font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">License Expiry Date</label>
                  <input 
                    type="date" 
                    value={editingDriver.licenseExpiry || ''}
                    onChange={(e) => setEditingDriver((prev: any) => ({ ...prev, licenseExpiry: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500 font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Certification Level</label>
                  <select
                    value={editingDriver.certificationLevel || 'Heavy Combination Certificate'}
                    onChange={(e) => setEditingDriver((prev: any) => ({ ...prev, certificationLevel: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500 font-semibold"
                  >
                    <option value="Heavy Combination Certificate">Heavy Combination Certificate</option>
                    <option value="Double Road Train Certificate">Double Road Train Certificate</option>
                    <option value="Hazardous Materials Permit">Hazardous Materials Permit</option>
                    <option value="Standard Driver Level">Standard Driver Level</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Assigned Truck</label>
                  <select
                    value={editingDriver.assignedVehicle || 'Unassigned'}
                    onChange={(e) => setEditingDriver((prev: any) => ({ ...prev, assignedVehicle: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500 font-semibold"
                  >
                    <option value="Unassigned">Unassigned</option>
                    {vehicles.map(v => (
                      <option key={v.id} value={v.plateNumber || v.plate}>{v.plateNumber || v.plate} ({v.brand || v.make || 'Volvo'})</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Profile Status</label>
                  <select
                    value={editingDriver.status || 'active'}
                    onChange={(e) => setEditingDriver((prev: any) => ({ ...prev, status: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500 font-semibold"
                  >
                    <option value="active">Active Duty</option>
                    <option value="suspended">Suspended</option>
                    <option value="on-leave">On Leave</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Custom Tags (comma-separated)</label>
                <input 
                  type="text" 
                  value={editingDriver.customTags || ''}
                  onChange={(e) => setEditingDriver((prev: any) => ({ ...prev, customTags: e.target.value }))}
                  placeholder="e.g. Copperbelt, Fuel-Efficient, Certified"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
              </div>
            </div>

            <div className="p-5 border-t border-slate-100 dark:border-slate-850 flex justify-end gap-2 shrink-0">
              <button 
                type="button" 
                onClick={() => setOpenEditDriver(false)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-50 rounded-xl text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button 
                type="button" 
                onClick={handleEditDriverSubmit}
                className="px-5 py-2 bg-sky-500 hover:bg-sky-600 text-white font-bold rounded-xl text-xs shadow-xs cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4B. EDIT VEHICLE MODAL */}
      {openEditVehicle && editingVehicle && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-100 dark:border-slate-850 flex justify-between items-center shrink-0">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-50 uppercase tracking-wider flex items-center gap-1.5">
                <Truck className="h-5 w-5 text-sky-500" />
                Edit Vehicle Details ({editingVehicle.plateNumber || editingVehicle.plate})
              </h3>
              <button onClick={() => setOpenEditVehicle(false)} className="text-slate-400 hover:text-slate-600 rounded p-1 transition-all">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Plate Number</label>
                  <input 
                    type="text" 
                    value={editingVehicle.plateNumber || editingVehicle.plate || ''}
                    onChange={(e) => setEditingVehicle((prev: any) => ({ ...prev, plate: e.target.value, plateNumber: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500 font-bold uppercase"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Vehicle Type</label>
                  <select
                    value={editingVehicle.vehicleType || 'Standard Fleet'}
                    onChange={(e) => setEditingVehicle((prev: any) => ({ ...prev, vehicleType: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500 font-semibold"
                  >
                    <option value="Tipper Truck">Tipper Truck</option>
                    <option value="Concrete Mixer">Concrete Mixer</option>
                    <option value="Lowbed Trailer">Lowbed Trailer</option>
                    <option value="Light Duty Bakkie">Light Duty Bakkie</option>
                    <option value="Standard Fleet">Standard Fleet</option>
                    <option value="Heavy Hauler">Heavy Hauler</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Brand / Make</label>
                  <input 
                    type="text" 
                    value={editingVehicle.brand || editingVehicle.make || ''}
                    onChange={(e) => setEditingVehicle((prev: any) => ({ ...prev, make: e.target.value, brand: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500 font-semibold"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Model</label>
                  <input 
                    type="text" 
                    value={editingVehicle.model || ''}
                    onChange={(e) => setEditingVehicle((prev: any) => ({ ...prev, model: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Payload Capacity (Tons)</label>
                  <input 
                    type="number" 
                    value={editingVehicle.payloadCapacity || ''}
                    onChange={(e) => setEditingVehicle((prev: any) => ({ ...prev, payloadCapacity: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500 font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Fuel Consumption (L/100km)</label>
                  <input 
                    type="number" 
                    step="0.1"
                    value={editingVehicle.fuelConsumption || ''}
                    onChange={(e) => setEditingVehicle((prev: any) => ({ ...prev, fuelConsumption: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Primary Driver</label>
                  <select
                    value={editingVehicle.assignedDriver || 'Unassigned'}
                    onChange={(e) => setEditingVehicle((prev: any) => ({ ...prev, assignedDriver: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500 font-semibold"
                  >
                    <option value="Unassigned">Unassigned</option>
                    {getAllDrivers.map(d => (
                      <option key={d.id} value={d.driverName}>{d.driverName}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Vehicle Status</label>
                  <select
                    value={editingVehicle.status || 'active'}
                    onChange={(e) => setEditingVehicle((prev: any) => ({ ...prev, status: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500 font-semibold"
                  >
                    <option value="active">Active Duty</option>
                    <option value="maintenance">Under Maintenance</option>
                    <option value="inactive">Inactive / Standby</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Custom Tags (comma-separated)</label>
                <input 
                  type="text" 
                  value={editingVehicle.customTags || ''}
                  onChange={(e) => setEditingVehicle((prev: any) => ({ ...prev, customTags: e.target.value }))}
                  placeholder="e.g. Lusaka-Hub, Heavy-Transport"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
              </div>
            </div>

            <div className="p-5 border-t border-slate-100 dark:border-slate-850 flex justify-end gap-2 shrink-0">
              <button 
                type="button" 
                onClick={() => setOpenEditVehicle(false)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-50 rounded-xl text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button 
                type="button" 
                onClick={handleEditVehicleSubmit}
                className="px-5 py-2 bg-sky-500 hover:bg-sky-600 text-white font-bold rounded-xl text-xs shadow-xs cursor-pointer"
              >
                Save Vehicle Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. REGISTER VEHICLE MODAL */}
      {openAddVehicle && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-100 dark:border-slate-850 flex justify-between items-center shrink-0">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-50 uppercase tracking-wider flex items-center gap-1.5">
                <Truck className="h-5 w-5 text-sky-500" />
                Register New Fleet Vehicle
              </h3>
              <button onClick={() => setOpenAddVehicle(false)} className="text-slate-400 hover:text-slate-600 rounded p-1 transition-all">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Plate Number (Mandatory)</label>
                  <input 
                    type="text" 
                    placeholder="e.g. ZAM-7482-B"
                    value={newVehicle.plate}
                    onChange={(e) => setNewVehicle(prev => ({ ...prev, plate: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500 font-bold uppercase"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Vehicle Type</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Tipper, Excavator, Cargo Truck"
                    value={newVehicle.vehicleType}
                    onChange={(e) => setNewVehicle(prev => ({ ...prev, vehicleType: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500 font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Make / Brand</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Volvo"
                    value={newVehicle.make}
                    onChange={(e) => setNewVehicle(prev => ({ ...prev, make: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Model Series</label>
                  <input 
                    type="text" 
                    placeholder="e.g. FMX-460"
                    value={newVehicle.model}
                    onChange={(e) => setNewVehicle(prev => ({ ...prev, model: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Payload Capacity (Tons)</label>
                  <input 
                    type="number" 
                    placeholder="e.g. 20"
                    value={newVehicle.payloadCapacity}
                    onChange={(e) => setNewVehicle(prev => ({ ...prev, payloadCapacity: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-rose-500 uppercase tracking-wider font-extrabold flex items-center gap-1">
                    Fuel Consumption (L/100km) *
                  </label>
                  <input 
                    type="number" 
                    step="0.1"
                    placeholder="e.g. 14.5"
                    value={newVehicle.fuelConsumption}
                    onChange={(e) => setNewVehicle(prev => ({ ...prev, fuelConsumption: e.target.value }))}
                    className="w-full bg-rose-50/20 dark:bg-slate-950 border border-rose-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-rose-500 font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Assign Primary Driver</label>
                  <select
                    value={newVehicle.assignedDriver}
                    onChange={(e) => setNewVehicle(prev => ({ ...prev, assignedDriver: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  >
                    <option value="">Unassigned</option>
                    {getAllDrivers.map(d => (
                      <option key={d.id} value={d.driverName}>{d.driverName}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Operational Status</label>
                  <select
                    value={newVehicle.status}
                    onChange={(e) => setNewVehicle(prev => ({ ...prev, status: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  >
                    <option value="active">Active Fleet</option>
                    <option value="maintenance">Under Maintenance</option>
                    <option value="out-of-service">Out of Service</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Searchable Custom Tags (comma-separated)</label>
                <input
                  type="text"
                  placeholder="e.g. Copperbelt-Route, Solwezi-Mine, Heavy-Duty"
                  value={newVehicle.customTags}
                  onChange={(e) => setNewVehicle(prev => ({ ...prev, customTags: e.target.value }))}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
              </div>
            </div>

            <div className="p-5 border-t border-slate-100 dark:border-slate-850 flex justify-end gap-2 shrink-0">
              <button 
                type="button" 
                onClick={() => setOpenAddVehicle(false)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-50 rounded-xl text-xs font-bold"
              >
                Cancel
              </button>
              <button 
                type="button" 
                onClick={handleAddVehicleSubmit}
                className="px-5 py-2 bg-[#0d3b66] hover:bg-[#1c4d7d] text-white font-bold rounded-xl text-xs shadow-xs cursor-pointer"
              >
                Register Vehicle
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LogbookList;
