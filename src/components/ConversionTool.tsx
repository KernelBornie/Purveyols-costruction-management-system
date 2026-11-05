// src/components/ConversionTool.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  Paper, Typography, Box, Tabs, Tab, TextField,
  Button, MenuItem, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Card, CardContent, Divider, Stack, IconButton, Alert,
  Tooltip, Checkbox, FormControlLabel, Autocomplete, Chip
} from '@mui/material';
import {
  concreteMixes,
  blockwork,
  brickwork,
  plaster,
  paintCoverageRates,
  soilMultipliers,
  steelWeights,
  brcFabrics,
  nailsReference,
  galvanisedPipes,
  roadWorksEquipment,
  asphaltRates,
  blockmakingOutputs,
  pointingRates,
  roughCastRates
} from '../data/zambianCivilConstants';

interface CustomGridProps {
  container?: boolean;
  item?: boolean;
  spacing?: number;
  xs?: number | string;
  md?: number | string;
  lg?: number | string;
  sx?: any;
  children?: React.ReactNode;
  [key: string]: any;
}

const Grid: React.FC<CustomGridProps> = ({ container, item, spacing, xs, md, lg, sx, children, ...props }) => {
  if (container) {
    const spaceVal = spacing !== undefined ? spacing : 4;
    return (
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          width: `calc(100% + ${spaceVal * 8}px)`,
          marginLeft: `-${spaceVal * 4}px`,
          marginRight: `-${spaceVal * 4}px`,
          marginTop: `-${spaceVal * 4}px`,
          ...sx
        }}
        {...props}
      >
        {children}
      </Box>
    );
  }

  const getWidth = (val: number | string | undefined) => {
    if (val === undefined) return undefined;
    if (typeof val === 'string') return val;
    return `${(val / 12) * 100}%`;
  };

  const spaceVal = spacing !== undefined ? spacing : 4;
  const paddingValue = `${spaceVal * 4}px`;

  const itemSx = {
    flexGrow: 0,
    maxWidth: getWidth(xs) || '100%',
    flexBasis: getWidth(xs) || '100%',
    width: getWidth(xs) || '100%',
    paddingLeft: paddingValue,
    paddingRight: paddingValue,
    paddingTop: paddingValue,
    paddingBottom: paddingValue,
    ...(md !== undefined && {
      '@media (min-width: 900px)': {
        maxWidth: getWidth(md),
        flexBasis: getWidth(md),
        width: getWidth(md),
      }
    }),
    ...(lg !== undefined && {
      '@media (min-width: 1200px)': {
        maxWidth: getWidth(lg),
        flexBasis: getWidth(lg),
        width: getWidth(lg),
      }
    }),
    boxSizing: 'border-box' as const,
    ...sx
  };

  return (
    <Box sx={itemSx} {...props}>
      {children}
    </Box>
  );
};

import {
  Calculator, Hammer, Compass, Map, Ruler, RefreshCw,
  Trash, Save, RotateCcw, HelpCircle, ArrowRightLeft,
  Briefcase, Activity, Droplets, Grid3X3, Sparkles,
  Info, BookOpen, Scale, Thermometer, Zap, Gauge
} from 'lucide-react';
import ReferenceMaterialBrowser from './ReferenceMaterialBrowser';
import ReferenceMaterialModal, { REFERENCE_DIAGRAMS_INDEX } from './ReferenceMaterialModal';

// ==================== UNIT CONVERTER CONFIG ====================
export interface ConversionOption {
  id: string;
  label: string;
  category: string;
  unitFrom: string;
  unitTo: string;
  formula: string;
  convert: (val: number) => number;
}

export const conversionOptions: ConversionOption[] = [
  // Length / Distance
  { id: 'm_ft', label: 'Meters to Feet (m → ft)', category: 'Length / Distance', unitFrom: 'm', unitTo: 'ft', formula: 'm × 3.28084', convert: (v) => v * 3.28084 },
  { id: 'ft_m', label: 'Feet to Meters (ft → m)', category: 'Length / Distance', unitFrom: 'ft', unitTo: 'm', formula: 'ft ÷ 3.28084', convert: (v) => v / 3.28084 },
  { id: 'in_mm', label: 'Inches to Millimeters (in → mm)', category: 'Length / Distance', unitFrom: 'in', unitTo: 'mm', formula: 'in × 25.4', convert: (v) => v * 25.4 },
  { id: 'mm_in', label: 'Millimeters to Inches (mm → in)', category: 'Length / Distance', unitFrom: 'mm', unitTo: 'in', formula: 'mm ÷ 25.4', convert: (v) => v / 25.4 },
  { id: 'yd_m', label: 'Yards to Meters (yd → m)', category: 'Length / Distance', unitFrom: 'yd', unitTo: 'm', formula: 'yd × 0.9144', convert: (v) => v * 0.9144 },
  { id: 'm_yd', label: 'Meters to Yards (m → yd)', category: 'Length / Distance', unitFrom: 'm', unitTo: 'yd', formula: 'm ÷ 0.9144', convert: (v) => v / 0.9144 },
  { id: 'mi_km', label: 'Miles to Kilometers (mi → km)', category: 'Length / Distance', unitFrom: 'mi', unitTo: 'km', formula: 'mi × 1.609344', convert: (v) => v * 1.609344 },
  { id: 'km_mi', label: 'Kilometers to Miles (km → mi)', category: 'Length / Distance', unitFrom: 'km', unitTo: 'mi', formula: 'km ÷ 1.609344', convert: (v) => v / 1.609344 },

  // Area
  { id: 'm2_ft2', label: 'Square Meters to Square Feet (m² → ft²)', category: 'Area', unitFrom: 'm²', unitTo: 'ft²', formula: 'm² × 10.76391', convert: (v) => v * 10.76391 },
  { id: 'ft2_m2', label: 'Square Feet to Square Meters (ft² → m²)', category: 'Area', unitFrom: 'ft²', unitTo: 'm²', formula: 'ft² ÷ 10.76391', convert: (v) => v / 10.76391 },
  { id: 'ha_ac', label: 'Hectares to Acres (ha → ac)', category: 'Area', unitFrom: 'ha', unitTo: 'ac', formula: 'ha × 2.47105', convert: (v) => v * 2.47105 },
  { id: 'ac_ha', label: 'Acres to Hectares (ac → ha)', category: 'Area', unitFrom: 'ac', unitTo: 'ha', formula: 'ac ÷ 2.47105', convert: (v) => v / 2.47105 },
  { id: 'km2_mi2', label: 'Square Kilometers to Square Miles (km² → mi²)', category: 'Area', unitFrom: 'km²', unitTo: 'mi²', formula: 'km² × 0.386102', convert: (v) => v * 0.386102 },
  { id: 'mi2_km2', label: 'Square Miles to Square Kilometers (mi² → km²)', category: 'Area', unitFrom: 'mi²', unitTo: 'km²', formula: 'mi² ÷ 0.386102', convert: (v) => v / 0.386102 },

  // Volume / Capacity
  { id: 'm3_cft', label: 'Cubic Meters to Cubic Feet (m³ → cft)', category: 'Volume / Capacity', unitFrom: 'm³', unitTo: 'cft', formula: 'm³ × 35.31467', convert: (v) => v * 35.31467 },
  { id: 'cft_m3', label: 'Cubic Feet to Cubic Meters (cft → m³)', category: 'Volume / Capacity', unitFrom: 'cft', unitTo: 'm³', formula: 'cft ÷ 35.31467', convert: (v) => v / 35.31467 },
  { id: 'l_gal', label: 'Liters to US Gallons (L → gal US)', category: 'Volume / Capacity', unitFrom: 'L', unitTo: 'gal US', formula: 'L × 0.264172', convert: (v) => v * 0.264172 },
  { id: 'gal_l', label: 'US Gallons to Liters (gal US → L)', category: 'Volume / Capacity', unitFrom: 'gal US', unitTo: 'L', formula: 'gal US ÷ 0.264172', convert: (v) => v / 0.264172 },
  { id: 'l_impgal', label: 'Liters to Imperial Gallons (L → gal Imp)', category: 'Volume / Capacity', unitFrom: 'L', unitTo: 'gal Imp', formula: 'L × 0.219969', convert: (v) => v * 0.219969 },
  { id: 'impgal_l', label: 'Imperial Gallons to Liters (gal Imp → L)', category: 'Volume / Capacity', unitFrom: 'gal Imp', unitTo: 'L', formula: 'gal Imp ÷ 0.219969', convert: (v) => v / 0.219969 },

  // Weight / Mass
  { id: 'kg_lbs', label: 'Kilograms to Pounds (kg → lbs)', category: 'Weight / Mass', unitFrom: 'kg', unitTo: 'lbs', formula: 'kg × 2.204622', convert: (v) => v * 2.204622 },
  { id: 'lbs_kg', label: 'Pounds to Kilograms (lbs → kg)', category: 'Weight / Mass', unitFrom: 'lbs', unitTo: 'kg', formula: 'lbs ÷ 2.204622', convert: (v) => v / 2.204622 },
  { id: 't_ton', label: 'Metric Tonnes to US Short Tons (t → ton)', category: 'Weight / Mass', unitFrom: 't', unitTo: 'ton', formula: 't × 1.102311', convert: (v) => v * 1.102311 },
  { id: 'ton_t', label: 'US Short Tons to Metric Tonnes (ton → t)', category: 'Weight / Mass', unitFrom: 'ton', unitTo: 't', formula: 'ton ÷ 1.102311', convert: (v) => v / 1.102311 },

  // Pressure / Stress
  { id: 'mpa_psi', label: 'Megapascals to PSI (MPa → psi)', category: 'Pressure / Stress', unitFrom: 'MPa', unitTo: 'psi', formula: 'MPa × 145.0377', convert: (v) => v * 145.0377 },
  { id: 'psi_mpa', label: 'PSI to Megapascals (psi → MPa)', category: 'Pressure / Stress', unitFrom: 'psi', unitTo: 'MPa', formula: 'psi ÷ 145.0377', convert: (v) => v / 145.0377 },
  { id: 'bar_kpa', label: 'Bar to Kilopascals (bar → kPa)', category: 'Pressure / Stress', unitFrom: 'bar', unitTo: 'kPa', formula: 'bar × 100', convert: (v) => v * 100 },
  { id: 'kpa_bar', label: 'Kilopascals to Bar (kPa → bar)', category: 'Pressure / Stress', unitFrom: 'kPa', unitTo: 'bar', formula: 'kPa ÷ 100', convert: (v) => v / 100 },

  // Temperature
  { id: 'c_f', label: 'Celsius to Fahrenheit (°C → °F)', category: 'Temperature', unitFrom: '°C', unitTo: '°F', formula: '(°C × 9/5) + 32', convert: (v) => (v * 9) / 5 + 32 },
  { id: 'f_c', label: 'Fahrenheit to Celsius (°F → °C)', category: 'Temperature', unitFrom: '°F', unitTo: '°C', formula: '(°F - 32) × 5/9', convert: (v) => ((v - 32) * 5) / 9 },

  // Power
  { id: 'kw_hp', label: 'Kilowatts to Horsepower (kW → hp)', category: 'Power', unitFrom: 'kW', unitTo: 'hp', formula: 'kW × 1.341022', convert: (v) => v * 1.341022 },
  { id: 'hp_kw', label: 'Horsepower to Kilowatts (hp → kW)', category: 'Power', unitFrom: 'hp', unitTo: 'kW', formula: 'hp ÷ 1.341022', convert: (v) => v / 1.341022 },

  // Thermal Resistance
  { id: 'rip_rsi', label: 'R-Value (US Imperial) to RSI (Metric) (ft²·°F·h/Btu → m²·K/W)', category: 'Thermal Resistance', unitFrom: 'ft²·°F·h/Btu', unitTo: 'm²·K/W', formula: 'US × 0.17611', convert: (v) => v * 0.1761101838 },
  { id: 'rsi_rip', label: 'RSI (Metric) to R-Value (US Imperial) (m²·K/W → ft²·°F·h/Btu)', category: 'Thermal Resistance', unitFrom: 'm²·K/W', unitTo: 'ft²·°F·h/Btu', formula: 'RSI ÷ 0.17611', convert: (v) => v / 0.1761101838 },
  { id: 'uip_usi', label: 'U-Value (US Imperial) to U-Value (Metric) (Btu/h·ft²·°F → W/m²·K)', category: 'Thermal Resistance', unitFrom: 'Btu/h·ft²·°F', unitTo: 'W/m²·K', formula: 'US × 5.67826', convert: (v) => v * 5.678263 },
  { id: 'usi_uip', label: 'U-Value (Metric) to U-Value (US Imperial) (W/m²·K → Btu/h·ft²·°F)', category: 'Thermal Resistance', unitFrom: 'W/m²·K', unitTo: 'Btu/h·ft²·°F', formula: 'Metric ÷ 5.67826', convert: (v) => v / 5.678263 },

  // Hydraulic Flow & Pressure
  { id: 'psi_mh2o', label: 'PSI to Meters of Water Head (psi → m H₂O)', category: 'Hydraulic Flow & Pressure', unitFrom: 'psi', unitTo: 'm H₂O', formula: 'psi × 0.70307', convert: (v) => v * 0.70306957829 },
  { id: 'mh2o_psi', label: 'Meters of Water Head to PSI (m H₂O → psi)', category: 'Hydraulic Flow & Pressure', unitFrom: 'm H₂O', unitTo: 'psi', formula: 'm H₂O ÷ 0.70307', convert: (v) => v / 0.70306957829 },
  { id: 'bar_mh2o', label: 'Bar to Meters of Water Head (bar → m H₂O)', category: 'Hydraulic Flow & Pressure', unitFrom: 'bar', unitTo: 'm H₂O', formula: 'bar × 10.19716', convert: (v) => v * 10.197162129 },
  { id: 'mh2o_bar', label: 'Meters of Water Head to Bar (m H₂O → bar)', category: 'Hydraulic Flow & Pressure', unitFrom: 'm H₂O', unitTo: 'bar', formula: 'm H₂O ÷ 10.19716', convert: (v) => v / 10.197162129 },
  { id: 'm3h_gpm', label: 'Cubic Meters per Hour to US Gallons per Minute (m³/h → GPM)', category: 'Hydraulic Flow & Pressure', unitFrom: 'm³/h', unitTo: 'GPM', formula: 'm³/h × 4.40287', convert: (v) => v * 4.40286754 },
  { id: 'gpm_m3h', label: 'US Gallons per Minute to Cubic Meters per Hour (GPM → m³/h)', category: 'Hydraulic Flow & Pressure', unitFrom: 'GPM', unitTo: 'm³/h', formula: 'GPM ÷ 4.40287', convert: (v) => v / 4.40286754 },

  // Force & Torque
  { id: 'kn_lbf', label: 'Kilonewtons to Pound-force (kN → lbf)', category: 'Force & Torque', unitFrom: 'kN', unitTo: 'lbf', formula: 'kN × 224.8089', convert: (v) => v * 224.808943 },
  { id: 'lbf_kn', label: 'Pound-force to Kilonewtons (lbf → kN)', category: 'Force & Torque', unitFrom: 'lbf', unitTo: 'kN', formula: 'lbf ÷ 224.8089', convert: (v) => v / 224.808943 },
  { id: 'n_kgf', label: 'Newtons to Kilogram-force (N → kgf)', category: 'Force & Torque', unitFrom: 'N', unitTo: 'kgf', formula: 'N ÷ 9.80665', convert: (v) => v / 9.80665 },
  { id: 'kgf_n', label: 'Kilogram-force to Newtons (kgf → N)', category: 'Force & Torque', unitFrom: 'kgf', unitTo: 'N', formula: 'kgf × 9.80665', convert: (v) => v * 9.80665 },
  { id: 'nm_lbft', label: 'Newton-meters to Pound-feet (N·m → lb·ft)', category: 'Force & Torque', unitFrom: 'N·m', unitTo: 'lb·ft', formula: 'N·m × 0.73756', convert: (v) => v * 0.737562149 },
  { id: 'lbft_nm', label: 'Pound-feet to Newton-meters (lb·ft → N·m)', category: 'Force & Torque', unitFrom: 'lb·ft', unitTo: 'N·m', formula: 'lb·ft ÷ 0.73756', convert: (v) => v / 0.737562149 },

  // Density & Specific Gravity
  { id: 'pcf_kgm3', label: 'Pounds per Cubic Foot to Kilograms per Cubic Meter (lb/ft³ → kg/m³)', category: 'Density & Specific Gravity', unitFrom: 'lb/ft³', unitTo: 'kg/m³', formula: 'lb/ft³ × 16.01846', convert: (v) => v * 16.018463 },
  { id: 'kgm3_pcf', label: 'Kilograms per Cubic Meter to Pounds per Cubic Foot (kg/m³ → lb/ft³)', category: 'Density & Specific Gravity', unitFrom: 'kg/m³', unitTo: 'lb/ft³', formula: 'kg/m³ ÷ 16.01846', convert: (v) => v / 16.018463 },
  { id: 'sg_kgm3', label: 'Specific Gravity to Density (SG → kg/m³)', category: 'Density & Specific Gravity', unitFrom: 'SG', unitTo: 'kg/m³', formula: 'SG × 1000', convert: (v) => v * 1000 },
  { id: 'kgm3_sg', label: 'Density to Specific Gravity (kg/m³ → SG)', category: 'Density & Specific Gravity', unitFrom: 'kg/m³', unitTo: 'SG', formula: 'kg/m³ ÷ 1000', convert: (v) => v / 1000 },

  // Thermal Conductivity
  { id: 'btuft_wmk', label: 'Thermal Conductivity US to Metric (Btu/h·ft·°F → W/m·K)', category: 'Thermal Conductivity', unitFrom: 'Btu/h·ft·°F', unitTo: 'W/m·K', formula: 'US × 1.730735', convert: (v) => v * 1.730735 },
  { id: 'wmk_btuft', label: 'Thermal Conductivity Metric to US (W/m·K → Btu/h·ft·°F)', category: 'Thermal Conductivity', unitFrom: 'W/m·K', unitTo: 'Btu/h·ft·°F', formula: 'Metric ÷ 1.730735', convert: (v) => v / 1.730735 }
];

// ==================== MAIN COMPONENT ====================
export default function ConversionTool() {
  const [activeTab, setActiveTab] = useState(0);

  // ----- Concrete state (starts from zero for clean initial budget) -----
  const [concreteLen, setConcreteLen] = useState(0);
  const [concreteWid, setConcreteWid] = useState(0);
  const [concreteDepth, setConcreteDepth] = useState(0.15);
  const [concreteMix, setConcreteMix] = useState('1:2:4');
  const [concreteBagSize, setConcreteBagSize] = useState(50);
  const [concreteQty, setConcreteQty] = useState(0);

  // ----- Steel state (starts from zero) -----
  const [steelDia, setSteelDia] = useState(12);
  const [steelLen, setSteelLen] = useState(12);
  const [steelQty, setSteelQty] = useState(0);

  // ----- Bricks state (starts from zero) -----
  const [brickLength, setBrickLength] = useState(0);
  const [brickHeight, setBrickHeight] = useState(0);
  const [brickWaste, setBrickWaste] = useState(10);

  // ----- Improved CAD Scale state (starts from zero) -----
  const [cadSheetSize, setCadSheetSize] = useState('A3');
  const [cadCustomScale, setCadCustomScale] = useState(100);
  const [cadDrawingVal, setCadDrawingVal] = useState(0);
  const [cadDrawingWidth, setCadDrawingWidth] = useState(420);
  const [cadDrawingHeight, setCadDrawingHeight] = useState(297);
  const [cadSlabThickness, setCadSlabThickness] = useState(0.15);
  const [cadWallHeight, setCadWallHeight] = useState(3.0);
  const [cadPolygonPoints, setCadPolygonPoints] = useState('');
  
  // ----- CAD Rebar state (starts from zero) -----
  const [cadRebarDia, setCadRebarDia] = useState(10);
  const [cadRebarTotalLength, setCadRebarTotalLength] = useState(12.0);
  const [cadRebarQty, setCadRebarQty] = useState(0);
  const [cadMode, setCadMode] = useState('sheet');
  
  // ----- Dynamic standard selectors -----
  const [cadConcreteMix, setCadConcreteMix] = useState('1:2:4');
  const [cadWallStyle, setCadWallStyle] = useState('block_150mm');

  // ----- Interactive Standards Reference Panel states -----
  const [refTab, setRefTab] = useState(0);
  const [refAlert, setRefAlert] = useState<string | null>(null);
  const [openReferenceBrowser, setOpenReferenceBrowser] = useState(false);
  
  // ----- Metrology Reference Modal states -----
  const [openRefMaterialModal, setOpenRefMaterialModal] = useState(false);
  const [selectedRefMaterialId, setSelectedRefMaterialId] = useState<string | null>(null);
  const [takeoffNotes, setTakeoffNotes] = useState('');

  const triggerRefAlert = (msg: string) => {
    setRefAlert(msg);
    setTimeout(() => {
      setRefAlert(null);
    }, 4000);
  };

  const handleApplyParameterFromModal = (val: number, name: string) => {
    if (val < 1) {
      // Applied depth or thickness
      setCadSlabThickness(val);
      setConcreteDepth(val);
      triggerRefAlert(`Successfully applied standard thickness of ${val * 1000}mm from diagram "${name}"!`);
    } else if (val >= 300) {
      // Applied culvert / pipe diameter
      setCulvertPipeId(val);
      triggerRefAlert(`Successfully applied standard pipe diameter of ${val}mm from diagram "${name}"!`);
    }
  };

  const takeoffRecommendations = React.useMemo(() => {
    const list: any[] = [];
    const notesLower = takeoffNotes.toLowerCase();

    // Scan free-text custom keyword inputs to surface relevant diagrams
    if (notesLower.includes('concrete') || notesLower.includes('slab') || notesLower.includes('mix') || notesLower.includes('cement')) {
      const p25 = REFERENCE_DIAGRAMS_INDEX.find(d => d.id === 'civil-est-p25');
      const p9 = REFERENCE_DIAGRAMS_INDEX.find(d => d.id === 'civil-est-p9');
      const p8 = REFERENCE_DIAGRAMS_INDEX.find(d => d.id === 'civil-est-p8');
      if (p25) list.push(p25);
      if (p9) list.push(p9);
      if (p8) list.push(p8);
    }
    if (notesLower.includes('brick') || notesLower.includes('block') || notesLower.includes('masonry') || notesLower.includes('wall')) {
      const p12 = REFERENCE_DIAGRAMS_INDEX.find(d => d.id === 'civil-est-p12');
      const mortar = REFERENCE_DIAGRAMS_INDEX.find(d => d.id === 'mortar-table');
      const p15 = REFERENCE_DIAGRAMS_INDEX.find(d => d.id === 'civil-est-p15');
      if (p12) list.push(p12);
      if (mortar) list.push(mortar);
      if (p15) list.push(p15);
    }
    if (notesLower.includes('plaster') || notesLower.includes('screed') || notesLower.includes('render') || notesLower.includes('finish')) {
      const p16 = REFERENCE_DIAGRAMS_INDEX.find(d => d.id === 'civil-est-p16');
      const p15mm = REFERENCE_DIAGRAMS_INDEX.find(d => d.id === 'plaster-15mm');
      const p17 = REFERENCE_DIAGRAMS_INDEX.find(d => d.id === 'civil-est-p17');
      if (p16) list.push(p16);
      if (p15mm) list.push(p15mm);
      if (p17) list.push(p17);
    }
    if (notesLower.includes('rebar') || notesLower.includes('steel') || notesLower.includes('reinforce') || notesLower.includes('mesh')) {
      const p11 = REFERENCE_DIAGRAMS_INDEX.find(d => d.id === 'civil-est-p11');
      const p10 = REFERENCE_DIAGRAMS_INDEX.find(d => d.id === 'civil-est-p10');
      if (p11) list.push(p11);
      if (p10) list.push(p10);
    }
    if (notesLower.includes('excav') || notesLower.includes('earth') || notesLower.includes('soil') || notesLower.includes('trench')) {
      const p6 = REFERENCE_DIAGRAMS_INDEX.find(d => d.id === 'civil-est-p6');
      const p7 = REFERENCE_DIAGRAMS_INDEX.find(d => d.id === 'civil-est-p7');
      if (p6) list.push(p6);
      if (p7) list.push(p7);
    }
    if (notesLower.includes('drain') || notesLower.includes('culvert') || notesLower.includes('pipe') || notesLower.includes('septic')) {
      const p20 = REFERENCE_DIAGRAMS_INDEX.find(d => d.id === 'civil-est-p20');
      const p35 = REFERENCE_DIAGRAMS_INDEX.find(d => d.id === 'civil-est-p35');
      if (p20) list.push(p20);
      if (p35) list.push(p35);
    }
    if (notesLower.includes('road') || notesLower.includes('asphalt') || notesLower.includes('pave') || notesLower.includes('tar')) {
      const p23 = REFERENCE_DIAGRAMS_INDEX.find(d => d.id === 'civil-est-p23');
      const p40 = REFERENCE_DIAGRAMS_INDEX.find(d => d.id === 'civil-est-p40');
      if (p23) list.push(p23);
      if (p40) list.push(p40);
    }

    // Fallbacks based on selected drop-downs
    if (list.length === 0) {
      if (cadConcreteMix) {
        const p25 = REFERENCE_DIAGRAMS_INDEX.find(d => d.id === 'civil-est-p25');
        if (p25) list.push(p25);
      }
      if (cadWallStyle) {
        const p12 = REFERENCE_DIAGRAMS_INDEX.find(d => d.id === 'civil-est-p12');
        if (p12) list.push(p12);
      }
      if (cadMode === 'rebar') {
        const p11 = REFERENCE_DIAGRAMS_INDEX.find(d => d.id === 'civil-est-p11');
        if (p11) list.push(p11);
      }
    }

    // Filter unique items and limit to 3 items
    const uniqueIds = Array.from(new Set(list.map(d => d.id)));
    return uniqueIds.map(id => list.find(d => d.id === id)).slice(0, 3);
  }, [takeoffNotes, cadConcreteMix, cadWallStyle, cadMode]);

  const handleApplyConcreteMix = (mix: string) => {
    setCadConcreteMix(mix);
    triggerRefAlert(`Successfully applied standard concrete mix "${mix}" to CAD slab volume cement calculation!`);
  };

  const handleApplyWallStyle = (style: string) => {
    setCadWallStyle(style);
    triggerRefAlert(`Successfully applied Zambian standard wall style "${style}" to CAD block/brick count takeoff!`);
  };

  const handleApplySlabDepth = (depth: number) => {
    setCadSlabThickness(depth);
    triggerRefAlert(`Successfully applied standard plaster thickness "${depth * 1000}mm (${depth}m)" to CAD slab/plaster depth!`);
  };

  const handleApplyRebarDia = (dia: number) => {
    setCadRebarDia(dia);
    setCadMode('rebar');
    triggerRefAlert(`Successfully applied standard SABS 920 rebar diameter "Y${dia}" to CAD rebar calculator!`);
  };
  
  // ----- Plaster & Screed state (starts from zero) -----
  const [plasterWallArea, setPlasterWallArea] = useState(0);
  const [plasterThick, setPlasterThick] = useState(15);
  const [plasterRatio, setPlasterRatio] = useState('1:4');
  const [screedFloorArea, setScreedFloorArea] = useState(0);
  const [screedThick, setScreedThick] = useState(30);
  const [screedRatio, setScreedRatio] = useState('1:3');

  // ----- Boundary Wall state (starts from zero) -----
  const [boundaryLength, setBoundaryLength] = useState(0);
  const [boundaryHeight, setBoundaryHeight] = useState(0);
  const [blockSize, setBlockSize] = useState('6inch');
  const [boundaryPillarSpacing, setBoundaryPillarSpacing] = useState(3.0);
  const [includeFoundationBeam, setIncludeFoundationBeam] = useState(true);
  const [includeRingBeam, setIncludeRingBeam] = useState(true);

  // ----- Septic & Soakaway state (starts from zero) -----
  const [septicOccupants, setSepticOccupants] = useState(0);
  const [septicSoilType, setSepticSoilType] = useState('laterite');
  const [soakawayTrenchCount, setSoakawayTrenchCount] = useState(2);

  // ----- Water Tank Stand state (starts from zero) -----
  const [tankCapacity, setTankCapacity] = useState(0);
  const [standHeight, setStandHeight] = useState(0);
  const [steelType, setSteelType] = useState('equalangle');

  // ----- Roofing state (starts from zero) -----
  const [roofLen, setRoofLen] = useState(0);
  const [roofWid, setRoofWid] = useState(0);
  const [roofPitch, setRoofPitch] = useState(18);

  // ----- Excavation state (starts from zero) -----
  const [excavLen, setExcavLen] = useState(0);
  const [excavWid, setExcavWid] = useState(0);
  const [excavDepth, setExcavDepth] = useState(0);

  // ----- Paint state (starts from zero) -----
  const [paintArea, setPaintArea] = useState(0);
  const [paintCoats, setPaintCoats] = useState(2);
  const [paintCoverage, setPaintCoverage] = useState(8);

  // ----- Timber state (starts from zero) -----
  const [timberThick, setTimberThick] = useState(0);
  const [timberWid, setTimberWid] = useState(0);
  const [timberLen, setTimberLen] = useState(0);

  // ----- Asphalt state (starts from zero) -----
  const [asphLen, setAsphLen] = useState(0);
  const [asphWid, setAsphWid] = useState(0);
  const [asphDepth, setAsphDepth] = useState(0);

  // ----- Slope state -----
  const [slopeRise, setSlopeRise] = useState(0);
  const [slopeRun, setSlopeRun] = useState(15);

  // ----- Pipe state (starts from zero) -----
  const [pipeLen, setPipeLen] = useState(0);
  const [pipeJointLen, setPipeJointLen] = useState(6);
  const [pipeFittings, setPipeFittings] = useState(10);
  const [pipeMode, setPipeMode] = useState('reticulation');
  const [culvertPipeId, setCulvertPipeId] = useState(600);
  const [culvertWallThick, setCulvertWallThick] = useState(75);
  const [culvertLength, setCulvertLength] = useState(0);
  const [culvertBeddingDepth, setCulvertBeddingDepth] = useState(150);
  const [culvertCoverDepth, setCulvertCoverDepth] = useState(0.8);
  const [culvertSideClearance, setCulvertSideClearance] = useState(300);
  const [culvertEncasement, setCulvertEncasement] = useState('cradle');

  // ----- Ceiling state (starts from zero) -----
  const [ceilLen, setCeilLen] = useState(0);
  const [ceilWid, setCeilWid] = useState(0);
  const [ceilBoardArea, setCeilBoardArea] = useState(2.88);

  // ----- Drywall state (starts from zero) -----
  const [drywallLen, setDrywallLen] = useState(0);
  const [drywallHt, setDrywallHt] = useState(0);
  const [drywallBoardArea, setDrywallBoardArea] = useState(2.88);

  // ----- Tiling state (starts from zero) -----
  const [tileLen, setTileLen] = useState(0);
  const [tileWid, setTileWid] = useState(0);
  const [tileSize, setTileSize] = useState(60);

  // ----- CCTV state (starts from zero) -----
  const [cctvWidth, setCctvWidth] = useState(0);
  const [cctvFov, setCctvFov] = useState(90);
  const [cctvMp, setCctvMp] = useState(4);

  // ----- PDF Civil Estimate Integration states (starts from zero) -----
  const [brickType, setBrickType] = useState('100mm');
  const [excavSoilType, setExcavSoilType] = useState('Ordinary');
  const [roughCastArea, setRoughCastArea] = useState(0);
  const [roughCastMix, setRoughCastMix] = useState('1:3');
  const [roughCastThick, setRoughCastThick] = useState('15mm');
  const [blockmakingType, setBlockmakingType] = useState('hollow_block_6inch');
  const [blockmakingQty, setBlockmakingQty] = useState(0);
  const [blockmakingTeamHours, setBlockmakingTeamHours] = useState(8);
  const [blockmakingMix, setBlockmakingMix] = useState('1:4');
  const [blockmakingBagSize, setBlockmakingBagSize] = useState(50);
  const [pointingArea, setPointingArea] = useState(0);
  const [pointingMix, setPointingMix] = useState('pointing_1:3');
  const [pointingThick, setPointingThick] = useState('10mm');
  const [roadArea, setRoadArea] = useState(0);
  const [roadThickness, setRoadThickness] = useState(150);
  const [roadType, setRoadType] = useState('gravel');
  const [roadBaseThick, setRoadBaseThick] = useState(150);
  const [roadWorkType, setRoadWorkType] = useState('grading');
  const [labourRate, setLabourRate] = useState(45);
  const [regionalLocation, setRegionalLocation] = useState('Lusaka');

  // New cost parameters for the added PDF features
  const [pointingM2Cost, setPointingM2Cost] = useState(35);
  const [roughCastM2Cost, setRoughCastM2Cost] = useState(40);
  const [roadWorkM2Cost, setRoadWorkM2Cost] = useState(25);
  const [blockmakingPieceCost, setBlockmakingPieceCost] = useState(5);

  // ----- Scale state -----
  const [drawingVal, setDrawingVal] = useState(1);
  const [scaleFactor, setScaleFactor] = useState(100);

  // ----- UTM state -----
  const [utmZone, setUtmZone] = useState('35S');
  const [utmEasting, setUtmEasting] = useState(639000);
  const [utmNorthing, setUtmNorthing] = useState(8294000);

  // ----- Unit Converter state -----
  const [convVal, setConvVal] = useState(1);
  const [convType, setConvType] = useState('m_ft');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // ----- Cost Summary state -----
  const [cementBagCost, setCementBagCost] = useState(175);
  const [sandM3Cost, setSandM3Cost] = useState(350);
  const [stoneM3Cost, setStoneM3Cost] = useState(480);
  const [steelKgCost, setSteelKgCost] = useState(26);
  const [brickUnitCost, setBrickUnitCost] = useState(1.8);

  // New cost parameters for comprehensive takeoff
  const [roofingSheetCost, setRoofingSheetCost] = useState(150);
  const [excavationM3Cost, setExcavationM3Cost] = useState(80);
  const [paintLitreCost, setPaintLitreCost] = useState(95);
  const [timberFbmCost, setTimberFbmCost] = useState(35);
  const [asphaltTonneCost, setAsphaltTonneCost] = useState(1600);
  const [pipeJointCost, setPipeJointCost] = useState(180);
  const [culvertPipeMeterCost, setCulvertPipeMeterCost] = useState(450);
  const [ceilingBoardCost, setCeilingBoardCost] = useState(140);
  const [drywallSheetCost, setDrywallSheetCost] = useState(180);
  const [tileUnitCost, setTileUnitCost] = useState(45);
  const [cctvCamCost, setCctvCamCost] = useState(950);
  const [surveyPointCost, setSurveyPointCost] = useState(500);
  const [surveyPointsCount, setSurveyPointsCount] = useState(0);

  // ----- Wire & Fasteners state (starts from zero) -----
  const [wireSteelTonnes, setWireSteelTonnes] = useState(0);
  const [wireKgCost, setWireKgCost] = useState(12);

  // ----- Currency & Live/Offline Exchange Rate state -----
  const [currency, setCurrency] = useState<'ZMW' | 'USD'>('ZMW');
  const [usdExchangeRate, setUsdExchangeRate] = useState<number>(() => {
    // Check local offline cache first to guarantee availability even without internet
    try {
      const cached = localStorage.getItem('purveyols_usd_exchange_rate');
      if (cached) {
        const parsed = parseFloat(cached);
        if (!isNaN(parsed) && parsed > 0) return parsed;
      }
    } catch (e) {}
    return 20.37; // Standard baseline USD/ZMW exchange rate
  });
  const [isRateLoading, setIsRateLoading] = useState(false);
  const [rateLastFetched, setRateLastFetched] = useState<string>(() => {
    try {
      return localStorage.getItem('purveyols_usd_exchange_rate_time') || '';
    } catch (e) {
      return '';
    }
  });
  const [isOfflineRate, setIsOfflineRate] = useState<boolean>(() => typeof navigator !== 'undefined' ? !navigator.onLine : false);

  // ----- Saved Estimates state -----
  const [savedEstimates, setSavedEstimates] = useState([]);
  const [estimateName, setEstimateName] = useState('');
  const [saveAlert, setSaveAlert] = useState(false);

  // Load saved estimates from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('purveyols_estimates');
    if (saved) setSavedEstimates(JSON.parse(saved));
  }, []);

  // Resilient live exchange rate fetcher with offline caching
  const fetchLiveExchangeRate = useCallback(async () => {
    setIsRateLoading(true);
    let liveRate: number | null = null;

    // 1. Try server-side proxy endpoint first
    try {
      const response = await fetch('/api/exchange-rate');
      if (response.ok) {
        const data = await response.json();
        if (data && data.rate && !isNaN(Number(data.rate))) {
          liveRate = Number(data.rate);
        }
      }
    } catch (err) {
      console.warn('Server exchange rate proxy unavailable, attempting client fallback...', err);
    }

    // 2. Client-side direct public fallback if online and server didn't provide rate
    if (!liveRate && navigator.onLine) {
      try {
        const directResp = await fetch('https://open.er-api.com/v6/latest/USD');
        if (directResp.ok) {
          const directData = await directResp.json();
          if (directData?.rates?.ZMW) {
            liveRate = Number(directData.rates.ZMW);
          }
        }
      } catch (directErr) {
        console.warn('Direct live exchange rate fetch failed:', directErr);
      }
    }

    // 3. Update active rate & localStorage cache, or gracefully retain offline cache
    if (liveRate && liveRate > 0) {
      setUsdExchangeRate(liveRate);
      setIsOfflineRate(false);
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setRateLastFetched(timeStr);
      try {
        localStorage.setItem('purveyols_usd_exchange_rate', String(liveRate));
        localStorage.setItem('purveyols_usd_exchange_rate_time', timeStr);
      } catch (e) {}
    } else {
      // Offline mode or network error: retain cached exchange rate without failing
      setIsOfflineRate(true);
      try {
        const cached = localStorage.getItem('purveyols_usd_exchange_rate');
        if (cached) {
          const parsed = parseFloat(cached);
          if (!isNaN(parsed) && parsed > 0) setUsdExchangeRate(parsed);
        }
      } catch (e) {}
    }
    setIsRateLoading(false);
  }, []);

  // Trigger live rate fetch on mount, on reconnection, and every 60 seconds
  useEffect(() => {
    fetchLiveExchangeRate();

    const handleOnline = () => {
      setIsOfflineRate(false);
      fetchLiveExchangeRate();
    };

    const handleOffline = () => {
      setIsOfflineRate(true);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const interval = setInterval(() => {
      if (navigator.onLine) {
        fetchLiveExchangeRate();
      }
    }, 60000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
    };
  }, [fetchLiveExchangeRate]);

  // Handler to reset all takeoff calculations cleanly back to zero
  const handleResetToZero = () => {
    setConcreteLen(0);
    setConcreteWid(0);
    setConcreteDepth(0.15);
    setConcreteQty(0);
    setSteelQty(0);
    setBrickLength(0);
    setBrickHeight(0);
    setCadDrawingVal(0);
    setCadPolygonPoints('');
    setCadRebarQty(0);
    setPlasterWallArea(0);
    setScreedFloorArea(0);
    setBoundaryLength(0);
    setBoundaryHeight(0);
    setSepticOccupants(0);
    setTankCapacity(0);
    setStandHeight(0);
    setRoofLen(0);
    setRoofWid(0);
    setExcavLen(0);
    setExcavWid(0);
    setExcavDepth(0);
    setPaintArea(0);
    setTimberThick(0);
    setTimberWid(0);
    setTimberLen(0);
    setAsphLen(0);
    setAsphWid(0);
    setAsphDepth(0);
    setPipeLen(0);
    setCulvertLength(0);
    setCeilLen(0);
    setCeilWid(0);
    setDrywallLen(0);
    setDrywallHt(0);
    setTileLen(0);
    setTileWid(0);
    setCctvWidth(0);
    setRoughCastArea(0);
    setBlockmakingQty(0);
    setPointingArea(0);
    setRoadArea(0);
    setWireSteelTonnes(0);
    setSurveyPointsCount(0);
    triggerRefAlert('Budget reset! All takeoff dimensions and quantities are at zero.');
  };

  // Handler to load standard sample takeoff demo parameters into Cost Summary
  const handleLoadSampleTakeoff = () => {
    setConcreteLen(10);
    setConcreteWid(10);
    setConcreteDepth(0.15);
    setConcreteQty(1);
    setSteelDia(12);
    setSteelLen(12);
    setSteelQty(24);
    setBrickLength(25);
    setBrickHeight(3);
    setCadDrawingVal(15);
    setCadPolygonPoints('20,20 220,20 220,170 20,170');
    setCadRebarQty(10);
    setPlasterWallArea(80);
    setScreedFloorArea(50);
    setBoundaryLength(120);
    setBoundaryHeight(2.4);
    setSepticOccupants(8);
    setTankCapacity(5000);
    setStandHeight(3.0);
    setRoofLen(15);
    setRoofWid(8);
    setExcavLen(20);
    setExcavWid(5);
    setExcavDepth(1.8);
    setPaintArea(150);
    setTimberThick(2);
    setTimberWid(4);
    setTimberLen(12);
    setAsphLen(100);
    setAsphWid(6);
    setAsphDepth(40);
    setPipeLen(180);
    setCulvertLength(30);
    setCeilLen(8);
    setCeilWid(6);
    setDrywallLen(12);
    setDrywallHt(2.8);
    setTileLen(12);
    setTileWid(10);
    setCctvWidth(45);
    setRoughCastArea(50);
    setBlockmakingQty(500);
    setPointingArea(50);
    setRoadArea(1000);
    setWireSteelTonnes(1.0);
    setSurveyPointsCount(4);
    triggerRefAlert('Sample project takeoff loaded into Cost Summary.');
  };

  // ========== CALCULATION FUNCTIONS ==========
  const calcConcrete = () => {
    const l = concreteLen || 0, w = concreteWid || 0, d = concreteDepth || 0;
    const vol = l * w * d * concreteQty;
    const mix = concreteMixes[concreteMix] || concreteMixes['1:2:4'];
    
    const cementKg = vol * mix.cement;
    const sandM3 = vol * (mix.sand / 1600);
    const stoneM3 = vol * (mix.stone / 1500);
    
    const bags = Math.ceil(cementKg / concreteBagSize);
    
    const laborHours = vol * 3.5;
    const laborCost = laborHours * labourRate;

    return { 
      volume: vol.toFixed(2), 
      cementBags: bags, 
      sandM3: sandM3.toFixed(2), 
      stoneM3: stoneM3.toFixed(2),
      laborHours: laborHours.toFixed(1),
      laborCost: laborCost.toFixed(2)
    };
  };

  const calcSteel = () => {
    const diaKey = `${steelDia}mm`;
    const weightObj = steelWeights[diaKey as keyof typeof steelWeights];
    const unitWeight = weightObj ? weightObj.weight : (steelDia * steelDia) / 162;
    const totalWeight = unitWeight * steelLen * steelQty;
    const tyingWireKg = totalWeight * (weightObj?.tyingWire || 0.02);
    
    return { 
      unitW: unitWeight.toFixed(3), 
      totalW: totalWeight.toFixed(2), 
      tonnes: (totalWeight / 1000).toFixed(4),
      tyingWireKg: tyingWireKg.toFixed(2)
    };
  };

  const calcBricks = () => {
    const area = brickLength * brickHeight;
    const type = brickwork[brickType] || brickwork['100mm'];
    
    const count = Math.ceil(area * type.bricksPerM2 * (1 + brickWaste / 100));
    const cementBags = Math.ceil(area * type.mortar.cement);
    const sandM3 = area * type.mortar.sand;
    const bricklayerHours = area * type.labour.bricklayer;
    const helperHours = area * type.labour.helper;
    const totalLabourHours = area * type.labour.laborHours;
    const labourCost = totalLabourHours * labourRate;

    return { 
      area: area.toFixed(2), 
      count,
      single: count,
      double: count * 2,
      cementBags,
      mortarCementBags: cementBags,
      sandM3: sandM3.toFixed(3),
      mortarSandM3: sandM3.toFixed(3),
      bricklayerHours: bricklayerHours.toFixed(1),
      helperHours: helperHours.toFixed(1),
      totalLabourHours: totalLabourHours.toFixed(1),
      labourCost: labourCost.toFixed(2),
      totalLabourCost: labourCost.toFixed(2)
    };
  };

  const calcRoofing = () => {
    const flat = roofLen * roofWid;
    const pitchRad = (roofPitch * Math.PI) / 180;
    const sloped = flat / Math.cos(pitchRad);
    const sheets = Math.ceil(sloped / (3 * 0.68));
    return { flat: flat.toFixed(2), sloped: sloped.toFixed(2), sheets };
  };

  const calcExcavation = () => {
    const vol = excavLen * excavWid * excavDepth;
    const multiplierObj: any = soilMultipliers[excavSoilType as keyof typeof soilMultipliers] || { factor: 1.0, bulking: 0.2 };
    const weight = vol * 1.6;
    const trips = Math.ceil(weight / 10);
    
    const bulkingFactor = multiplierObj.bulking || 0.20;
    const bulkedVol = vol * (1 + bulkingFactor);
    const baseLaborHoursPerM3 = 4.0;
    const adjustedLaborHoursPerM3 = baseLaborHoursPerM3 * multiplierObj.factor;
    const totalLaborHours = vol * adjustedLaborHoursPerM3;
    const totalLabourCost = totalLaborHours * labourRate;

    return { 
      vol: vol.toFixed(2), 
      bulkedVol: bulkedVol.toFixed(2),
      weight: weight.toFixed(2), 
      trips,
      laborHours: totalLaborHours.toFixed(1),
      labourCost: totalLabourCost.toFixed(2),
      laborCost: totalLabourCost.toFixed(2),
      multiplier: multiplierObj.factor
    };
  };

  const calcPaint = () => {
    const totalLitres = Math.ceil((paintArea * paintCoats) / paintCoverage);
    const tins5L = Math.ceil(totalLitres / 5);
    return { totalLitres, tins5L };
  };

  const calcTimber = () => {
    const bf = (timberThick * timberWid * timberLen) / 12;
    const m3 = bf * 0.002359737;
    return { bf: bf.toFixed(1), m3: m3.toFixed(5) };
  };

  const calcAsphalt = () => {
    const area = asphLen * asphWid;
    const vol = (area * asphDepth) / 1000;
    const tonnes = vol * asphaltRates.hot_mix_density;
    const primerLitres = area * asphaltRates.primer;
    return { area: area.toFixed(2), tonnes: tonnes.toFixed(2), primerLitres: primerLitres.toFixed(1) };
  };

  const calcSlope = () => {
    if (slopeRun === 0) return { percent: 0, degrees: 0 };
    const percent = (slopeRise / slopeRun) * 100;
    const degrees = (Math.atan(slopeRise / slopeRun) * 180) / Math.PI;
    return { percent: percent.toFixed(2), degrees: degrees.toFixed(2) };
  };

  const calcPipe = () => {
    const joints = Math.ceil(pipeLen / pipeJointLen);
    const withWaste = Math.ceil(joints * (1 + pipeFittings / 100));
    return { joints, withWaste };
  };

  // ----- NEW CALCULATION: BLOCKMAKING -----
  const calcBlockmaking = () => {
    const qty = blockmakingQty || 0;
    const type = blockmakingType || 'block_150';
    
    const ratios: Record<string, { cement: number; sand: number; layingHours: number }> = {
      'block_100': { cement: 0.01, sand: 0.002, layingHours: 0.05 },
      'block_150': { cement: 0.014, sand: 0.0028, layingHours: 0.07 },
      'block_200': { cement: 0.02, sand: 0.004, layingHours: 0.09 },
      'hollow_block_6inch': { cement: 0.014, sand: 0.0028, layingHours: 0.07 },
      'hollow_block_8inch': { cement: 0.02, sand: 0.004, layingHours: 0.09 },
      'roof_tile': { cement: 0.005, sand: 0.001, layingHours: 0.03 },
      'paving_flag': { cement: 0.012, sand: 0.0024, layingHours: 0.05 }
    };

    const factor = ratios[type] || ratios['block_150'];
    const cementBags = Math.ceil(qty * factor.cement * (blockmakingMix === '1:3' ? 1.25 : blockmakingMix === '1:5' ? 0.85 : 1.0));
    const sandM3 = Number((qty * factor.sand).toFixed(3));
    
    const laborHoursPerPiece = factor.layingHours;
    const totalLabourHours = qty * laborHoursPerPiece;
    const totalLabourCost = totalLabourHours * labourRate;

    return {
      qty,
      cementBags,
      sandM3,
      labourHours: totalLabourHours.toFixed(1),
      labourCost: totalLabourCost.toFixed(2)
    };
  };

  // ----- NEW CALCULATION: POINTING (fully safe) -----
  const calcPointing = () => {
    const area = pointingArea || 0;
    const rate = (pointingRates && (pointingRates[pointingMix as keyof typeof pointingRates] || pointingRates['pointing_1:3'])) ||
                 { cement: 0.08, sand: 0.012, labour: { totalHours: 0.6 } };
    const cementBags = Math.ceil(area * rate.cement);
    const sandM3 = area * rate.sand;
    const totalLabourHours = area * (rate.labour?.totalHours || 0.6);
    const totalLabourCost = totalLabourHours * labourRate;
    return {
      area,
      cementBags,
      sandM3: sandM3.toFixed(3),
      labourHours: totalLabourHours.toFixed(1),
      labourCost: totalLabourCost.toFixed(2)
    };
  };

  // ----- NEW CALCULATION: ROUGH CAST (fully safe) -----
  const calcRoughCast = () => {
    const area = roughCastArea || 0;
    const rate = (roughCastRates && (roughCastRates[roughCastMix as keyof typeof roughCastRates] || roughCastRates['1:3'])) ||
                 { cement: 0.25, sand: 0.03, laborHours: 0.5 };
    const cementBags = Math.ceil(area * rate.cement);
    const sandM3 = area * rate.sand;
    const totalLabourHours = area * (rate.laborHours || 0.5);
    const totalLabourCost = totalLabourHours * labourRate;
    return {
      area,
      cementBags,
      sandM3: sandM3.toFixed(3),
      labourHours: totalLabourHours.toFixed(1),
      labourCost: totalLabourCost.toFixed(2)
    };
  };

  // ----- NEW CALCULATION: ROAD WORKS -----
  const calcRoadWorks = () => {
    const area = roadArea || 0;
    const thicknessM = (roadBaseThick || 150) / 1000;
    const vol = area * thicknessM;
    
    const graderRate = roadWorksEquipment['grader'].outputRate;
    const rollerRate = roadWorksEquipment['roller'].outputRate;
    const graderShifts = area / graderRate;
    const rollerShifts = area / rollerRate;
    
    const waterLitres = area * 15;
    const waterBowsers = waterLitres / roadWorksEquipment['bowser'].outputRate;

    const baseLabourHours = area * 0.15;
    const totalLabourCost = baseLabourHours * labourRate;

    const primerLitres = area * asphaltRates.primer;
    const coldAsphaltTonnes = area * (asphaltRates.stellalite_5_70 || 18.0) / 1000;

    const baseVol = vol.toFixed(2);
    const primeCoat = primerLitres.toFixed(1);
    const sandBlinding = (area * 0.01).toFixed(2);
    const subgradeVol = (area * 0.15).toFixed(2);

    return {
      area,
      volume: vol.toFixed(2),
      baseVol,
      primeCoat,
      sandBlinding,
      subgradeVol,
      graderShifts: graderShifts.toFixed(2),
      rollerShifts: rollerShifts.toFixed(2),
      waterLitres: waterLitres.toLocaleString(),
      waterBowsers: waterBowsers.toFixed(2),
      primerLitres: primerLitres.toFixed(1),
      coldAsphaltTonnes: coldAsphaltTonnes.toFixed(2),
      labourHours: baseLabourHours.toFixed(1),
      labourCost: totalLabourCost.toFixed(2)
    };
  };

  const calcDrainageCulvert = () => {
    const id = culvertPipeId || 300;
    const t = culvertWallThick || 50;
    const od = (id + 2 * t) / 1000;
    const w = od + (2 * culvertSideClearance / 1000);
    const bd = culvertBeddingDepth / 1000;
    const h = bd + od + culvertCoverDepth;
    const l = culvertLength || 0;

    const excavVol = l * w * h;
    
    let concreteVol = 0;
    let beddingVol = l * w * bd;
    
    if (culvertEncasement === 'none') {
      concreteVol = beddingVol;
    } else if (culvertEncasement === 'cradle') {
      const cradleBox = l * w * (bd + od / 2);
      const pipeHalfVol = l * 0.5 * Math.PI * Math.pow(od, 2) / 4;
      concreteVol = Math.max(0, cradleBox - pipeHalfVol);
    } else if (culvertEncasement === 'encased') {
      const encaseBox = l * w * (bd + od + 0.15);
      const pipeVol = l * Math.PI * Math.pow(od, 2) / 4;
      concreteVol = Math.max(0, encaseBox - pipeVol);
    }
    
    const pipeVolTotal = l * Math.PI * Math.pow(od, 2) / 4;
    let backfillVol = 0;
    if (culvertEncasement === 'none') {
      backfillVol = Math.max(0, excavVol - beddingVol - pipeVolTotal);
    } else if (culvertEncasement === 'cradle') {
      const topHalfPipe = l * 0.5 * Math.PI * Math.pow(od, 2) / 4;
      backfillVol = Math.max(0, excavVol - concreteVol - topHalfPipe);
    } else if (culvertEncasement === 'encased') {
      backfillVol = Math.max(0, excavVol - concreteVol);
    }

    const dryVol = concreteVol * 1.54;
    const parts = 1 + 2 + 4;
    const cementBags = Math.ceil((dryVol * (1 / parts) * 1440) / 50);
    const sandM3 = Number((dryVol * (2 / parts)).toFixed(2));
    const stoneM3 = Number((dryVol * (4 / parts)).toFixed(2));

    const concreteCost = (cementBags * cementBagCost) + (sandM3 * sandM3Cost) + (stoneM3 * stoneM3Cost);

    return {
      od: od.toFixed(3),
      trenchW: w.toFixed(3),
      trenchH: h.toFixed(3),
      excavVol: excavVol.toFixed(2),
      concreteVol: concreteVol.toFixed(2),
      backfillVol: backfillVol.toFixed(2),
      cementBags,
      sandM3: sandM3.toFixed(2),
      stoneM3: stoneM3.toFixed(2),
      concreteCost: concreteCost.toFixed(2)
    };
  };

  const calcCadRebar = () => {
    const dia = cadRebarDia || 10;
    const len = cadRebarTotalLength || 0;
    const qty = cadRebarQty || 0;
    const totalLen = len * qty;
    const unitW = (dia * dia) / 162;
    const totalW = unitW * totalLen;
    const stockBars = Math.ceil(totalLen / 12);
    const totalCost = totalW * steelKgCost;
    return {
      unitW: unitW.toFixed(3),
      totalLen: totalLen.toFixed(2),
      totalW: totalW.toFixed(2),
      tonnes: (totalW / 1000).toFixed(3),
      stockBars,
      totalCost: totalCost.toFixed(2)
    };
  };

  const calcCeiling = () => {
    const area = ceilLen * ceilWid;
    const boards = Math.ceil(area / ceilBoardArea);
    return { area: area.toFixed(2), boards };
  };

  const calcDrywall = () => {
    const area = drywallLen * drywallHt;
    const sheets = Math.ceil(area / drywallBoardArea);
    return { area: area.toFixed(2), sheets };
  };

  const calcTiling = () => {
    const area = tileLen * tileWid;
    const tileArea = (tileSize * tileSize) / 10000;
    const baseTiles = Math.ceil(area / tileArea);
    const total = Math.ceil(baseTiles * 1.1);
    return { area: area.toFixed(2), baseTiles, total };
  };

  const calcCCTV = () => {
    const cams = Math.ceil(360 / cctvFov);
    return { cams };
  };

  // ----- NEW CALCULATION: ADVANCED CAD SCALE TAKEOFF -----
  const calcImprovedScale = () => {
    let w_mm = cadDrawingWidth;
    let h_mm = cadDrawingHeight;
    if (cadSheetSize === 'A0') { w_mm = 1189; h_mm = 841; }
    else if (cadSheetSize === 'A1') { w_mm = 841; h_mm = 594; }
    else if (cadSheetSize === 'A2') { w_mm = 594; h_mm = 420; }
    else if (cadSheetSize === 'A3') { w_mm = 420; h_mm = 297; }
    else if (cadSheetSize === 'A4') { w_mm = 297; h_mm = 210; }

    const s = cadCustomScale;
    const actualWidth_m = (w_mm * s) / 1000;
    const actualHeight_m = (h_mm * s) / 1000;
    const actualPageArea_m2 = actualWidth_m * actualHeight_m;

    const measuredLine_m = (cadDrawingVal * s) / 1000;

    let polyPoints: { x: number, y: number }[] = [];
    try {
      if (cadPolygonPoints && cadPolygonPoints.trim()) {
        polyPoints = cadPolygonPoints.trim().split(/\s+/).map(p => {
          const [x, y] = p.split(',').map(Number);
          return { x: x || 0, y: y || 0 };
        });
      }
    } catch (e) {
      polyPoints = [];
    }

    let polyArea_mm2 = 0;
    let polyPerim_mm = 0;
    if (polyPoints.length >= 3) {
      let j = polyPoints.length - 1;
      for (let i = 0; i < polyPoints.length; i++) {
        polyArea_mm2 += (polyPoints[j].x + polyPoints[i].x) * (polyPoints[j].y - polyPoints[i].y);
        const dx = polyPoints[i].x - polyPoints[j].x;
        const dy = polyPoints[i].y - polyPoints[j].y;
        polyPerim_mm += Math.sqrt(dx * dx + dy * dy);
        j = i;
      }
      polyArea_mm2 = Math.abs(polyArea_mm2 / 2);
    }

    const actualPolyArea_m2 = polyArea_mm2 * Math.pow(s / 1000, 2);
    const actualPolyPerim_m = polyPerim_mm * (s / 1000);

    const slabVol_m3 = actualPolyArea_m2 * cadSlabThickness;
    const mixObj = concreteMixes[cadConcreteMix] || concreteMixes['1:2:4'];
    const cementBagsForSlab = Math.ceil((slabVol_m3 * mixObj.cement) / 50);

    const wallArea_m2 = actualPolyPerim_m * cadWallHeight;
    
    let brickCountRequired = 0;
    let wallStyleLabel = 'Generic';
    let bricksPerM2 = 110;
    if (cadWallStyle.startsWith('block_')) {
      const key = cadWallStyle.substring(6); // '100mm', '150mm', '200mm'
      const blockObj = blockwork[key] || blockwork['150mm'];
      bricksPerM2 = blockObj.blocksPerM2;
      brickCountRequired = Math.ceil(wallArea_m2 * bricksPerM2 * 1.1); // 10% wastage
      wallStyleLabel = `${key} Blockwork`;
    } else if (cadWallStyle.startsWith('brick_')) {
      const key = cadWallStyle.substring(6); // '100mm', '200mm', 'face_brick'
      const brickObj = brickwork[key] || brickwork['100mm'];
      bricksPerM2 = brickObj.bricksPerM2;
      brickCountRequired = Math.ceil(wallArea_m2 * bricksPerM2 * 1.1); // 10% wastage
      wallStyleLabel = key === 'face_brick' ? 'Face Brickwork' : `${key} Brickwork`;
    } else {
      brickCountRequired = Math.ceil(wallArea_m2 * 110);
    }

    return {
      pageWidth_m: actualWidth_m.toFixed(2),
      pageHeight_m: actualHeight_m.toFixed(2),
      pageArea_m2: actualPageArea_m2.toFixed(2),
      line_m: measuredLine_m.toFixed(2),
      polyArea_m2: actualPolyArea_m2.toFixed(2),
      polyPerim_m: actualPolyPerim_m.toFixed(2),
      slabVol_m3: slabVol_m3.toFixed(2),
      cementBags: cementBagsForSlab,
      bricks: brickCountRequired,
      polyPoints,
      w_mm,
      h_mm,
      cadConcreteMix,
      cadWallStyle,
      wallStyleLabel,
      bricksPerM2
    };
  };

  // ----- NEW CALCULATION: PLASTER & SCREED ESTIMATOR (fully safe) -----
  const calcPlasterScreed = () => {
    const plasterVolWet = plasterWallArea * (plasterThick / 1000);
    const key = `${plasterThick}mm_${plasterRatio}`;
    const pConst = (plaster && (plaster[key] || plaster['13mm_1:4'])) || { cement: 0.15, sand: 0.02, labour: { laborHours: 0.6 } };
    const plasterCementBags = Math.ceil(plasterWallArea * pConst.cement);
    const plasterSandM3 = plasterWallArea * pConst.sand;
    const plasterLabourHours = plasterWallArea * (pConst.labour?.laborHours || 0.6);

    const sKey = `screed_${screedThick}mm_${screedRatio}`;
    const sConst = (plaster && (plaster[sKey] || plaster['screed_30mm_1:3'])) || { cement: 0.36, sand: 0.038, labour: { laborHours: 1.0 } };
    const screedCementBags = Math.ceil(screedFloorArea * sConst.cement);
    const screedSandM3 = screedFloorArea * sConst.sand;
    const screedLabourHours = screedFloorArea * (sConst.labour?.laborHours || 1.0);

    const totalCementBags = plasterCementBags + screedCementBags;
    const totalSandM3 = plasterSandM3 + screedSandM3;
    const totalLabourHours = plasterLabourHours + screedLabourHours;
    const totalLabourCost = totalLabourHours * labourRate;

    return {
      plasterVol: plasterVolWet.toFixed(3),
      plasterBags: plasterCementBags,
      plasterSand: plasterSandM3.toFixed(2),
      screedVol: (screedFloorArea * (screedThick / 1000)).toFixed(3),
      screedBags: screedCementBags,
      screedSand: screedSandM3.toFixed(2),
      totalBags: totalCementBags,
      totalSand: totalSandM3.toFixed(2),
      plasterCost: (plasterCementBags * cementBagCost + plasterSandM3 * sandM3Cost).toFixed(2),
      screedCost: (screedCementBags * cementBagCost + screedSandM3 * sandM3Cost).toFixed(2),
      laborHours: totalLabourHours.toFixed(1),
      labourCost: totalLabourCost.toFixed(2)
    };
  };

  // ----- NEW CALCULATION: ZAMBIAN BOUNDARY BLOCKWORK -----
  const calcBoundaryWall = () => {
    const l = boundaryLength || 0;
    const h = boundaryHeight || 0;
    if (l <= 0 || h <= 0) {
      return {
        area: '0.0',
        blocksCount: 0,
        pillarCount: 0,
        concreteVol: '0.00',
        cementBags: 0,
        sandM3: '0.0',
        stoneM3: '0.0',
        steelY12_kg: '0.0',
        steelY10_kg: '0.0',
        steelR6_kg: '0.0',
        blockCost: '0.00',
        materialCost: '0.00'
      };
    }
    const area = l * h;
    
    const baseBlocks = area * 12.5; 
    const totalBlocks = Math.ceil(baseBlocks * 1.1); 

    const pillarCount = Math.ceil(l / boundaryPillarSpacing) + 1;
    const pillarConcreteVol = pillarCount * (0.3 * 0.3 * h);
    
    const pillarY12Length = pillarCount * 4 * h;
    const pillarY12Weight = pillarY12Length * (12 * 12 / 162);
    
    const linksCountPerPillar = (h / 0.2) + 1;
    const pillarR6Length = pillarCount * linksCountPerPillar * 1.1;
    const pillarR6Weight = pillarR6Length * (6 * 6 / 162);

    const foundationConcreteVol = includeFoundationBeam ? (l * 0.6 * 0.23) : 0;
    const ringBeamConcreteVol = includeRingBeam ? (l * 0.15 * 0.20) : 0;
    
    const totalConcreteVol = pillarConcreteVol + foundationConcreteVol + ringBeamConcreteVol;

    const fndSteelY12Length = includeFoundationBeam ? (l * 4) : 0;
    const fndSteelY12Weight = fndSteelY12Length * (12 * 12 / 162);
    const fndLinksCount = includeFoundationBeam ? (l / 0.25) : 0;
    const fndSteelR6Length = includeFoundationBeam ? (fndLinksCount * 1.4) : 0;
    const fndSteelR6Weight = fndSteelR6Length * (6 * 6 / 162);

    const ringSteelY10Length = includeRingBeam ? (l * 4) : 0;
    const ringSteelY10Weight = ringSteelY10Length * (10 * 10 / 162);
    const ringLinksCount = includeRingBeam ? (l / 0.25) : 0;
    const ringSteelR6Length = includeRingBeam ? (ringLinksCount * 1.0) : 0;
    const ringSteelR6Weight = ringSteelR6Length * (6 * 6 / 162);

    const totalCementBagsForConcrete = Math.ceil(totalConcreteVol * 1.54 * 1440 * (1/7) / 50); 
    const totalSandM3ForConcrete = totalConcreteVol * 1.54 * (2/7);
    const totalStoneM3ForConcrete = totalConcreteVol * 1.54 * (4/7);

    const mortarCementBags = Math.ceil(totalBlocks / 70);
    const mortarSandM3 = mortarCementBags * 0.2; 

    const grandCementBags = totalCementBagsForConcrete + mortarCementBags;
    const grandSandM3 = totalSandM3ForConcrete + mortarSandM3;

    const totalY12Weight = pillarY12Weight + fndSteelY12Weight;
    const totalY10Weight = ringSteelY10Weight;
    const totalR6Weight = pillarR6Weight + fndSteelR6Weight + ringSteelR6Weight;

    const blockUnitPrice = blockSize === '8inch' ? 15.5 : (blockSize === '6inch' ? 12.5 : 9.5);
    const blockCost = totalBlocks * blockUnitPrice;
    const cementCost = grandCementBags * cementBagCost;
    const sandCost = grandSandM3 * sandM3Cost;
    const stoneCost = totalStoneM3ForConcrete * stoneM3Cost;
    const steelCost = (totalY12Weight + totalY10Weight + totalR6Weight) * steelKgCost;

    const grandTotalCost = blockCost + cementCost + sandCost + stoneCost + steelCost;

    return {
      area: area.toFixed(1),
      blocksCount: totalBlocks,
      pillarCount,
      concreteVol: totalConcreteVol.toFixed(2),
      cementBags: grandCementBags,
      sandM3: grandSandM3.toFixed(1),
      stoneM3: totalStoneM3ForConcrete.toFixed(1),
      steelY12_kg: totalY12Weight.toFixed(1),
      steelY10_kg: totalY10Weight.toFixed(1),
      steelR6_kg: totalR6Weight.toFixed(1),
      blockCost: blockCost.toFixed(2),
      materialCost: grandTotalCost.toFixed(2)
    };
  };

  // ----- NEW CALCULATION: SEPTIC TANK & SOAKAWAY -----
  const calcSepticSoakaway = () => {
    if (!septicOccupants || septicOccupants <= 0) {
      return {
        flow: 0,
        reqVol: '0.00',
        length: '0.0',
        width: '0.0',
        depth: '0.0',
        soilLabel: 'Pending input',
        soakLength: '0.0',
        excavation: '0.0',
        bricks: 0
      };
    }
    const occupants = septicOccupants;
    const dailyFlow = occupants * 150;
    const sludgeVol = occupants * 120;
    const totalVolLiters = dailyFlow + sludgeVol;
    const reqVolM3 = Math.max(2.5, totalVolLiters / 1000); 

    const depth = 1.6; 
    const width = Math.sqrt(reqVolM3 / (2.5 * depth));
    const finalWidth = Math.max(1.2, Math.round(width * 10) / 10);
    const finalLength = Math.round(finalWidth * 2.5 * 10) / 10;
    
    let absorptionRate = 25; 
    let soilLabel = 'Laterite (Medium clayey/sandy)';
    if (septicSoilType === 'clay') {
      absorptionRate = 10;
      soilLabel = 'Black Cotton Clay (Low absorption - requires trench/biolytic treatment)';
    } else if (septicSoilType === 'sandy') {
      absorptionRate = 45;
      soilLabel = 'Sandy Loam (Good absorption)';
    } else if (septicSoilType === 'gravel') {
      absorptionRate = 60;
      soilLabel = 'Gravelly/Fissured rock (High absorption)';
    }

    const reqSoakArea = dailyFlow / absorptionRate;
    const trenchLength = reqSoakArea / 2.0;
    const finalTrenchLen = Math.max(8.0, Math.round(trenchLength * 10) / 10);

    const excavVol = finalLength * finalWidth * 2.0; 
    const perimeter = 2 * (finalLength + finalWidth);
    const brickCount = Math.ceil(perimeter * 2.0 * 110); 
    
    return {
      flow: dailyFlow,
      reqVol: reqVolM3.toFixed(2),
      length: finalLength.toFixed(1),
      width: finalWidth.toFixed(1),
      depth: depth.toFixed(1),
      soilLabel,
      soakLength: finalTrenchLen.toFixed(1),
      excavation: excavVol.toFixed(1),
      bricks: brickCount
    };
  };

  // ----- NEW CALCULATION: OVERHEAD WATER TANK STAND -----
  const calcWaterStand = () => {
    if (!tankCapacity || !standHeight || tankCapacity <= 0 || standHeight <= 0) {
      return {
        totalLoad_tonnes: '0.0',
        sideLen: '0.0',
        concreteVol: '0.00',
        cementBags: 0,
        sandM3: '0.0',
        stoneM3: '0.0',
        steelLen: '0.0',
        steelWeight: '0',
        profileAngle: '50 × 50 × 5 mm equal angle',
        profileSHS: '50 × 50 × 4 mm square tube'
      };
    }
    const capacity = tankCapacity;
    const h = standHeight;

    let sideLen = 1.8;
    if (capacity <= 2500) sideLen = 1.5;
    else if (capacity >= 10000) sideLen = 2.6;

    const platformSlabVol = sideLen * sideLen * 0.15;
    const footingVol = 4 * (0.6 * 0.6 * 0.6);
    const totalConcrete = platformSlabVol + footingVol;

    const colLen = 4 * h;
    const levels = h >= 4.5 ? 3 : (h >= 3.0 ? 2 : 1);
    const horizLen = 4 * sideLen * levels;

    const levelHeight = h / levels;
    const diagSingleLen = Math.sqrt(sideLen * sideLen + levelHeight * levelHeight);
    const diagLen = 4 * levels * diagSingleLen * 2; 

    const totalSteelLen = colLen + horizLen + diagLen;

    let profileAngle = '75 × 75 × 6 mm equal angle';
    let profileSHS = '75 × 75 × 4 mm square tube';
    let steelWeightPerM = 6.8; 
    if (capacity <= 2500 && h <= 3) {
      profileAngle = '50 × 50 × 5 mm equal angle';
      profileSHS = '50 × 50 × 4 mm square tube';
      steelWeightPerM = 3.8;
    } else if (capacity >= 10000 || h >= 4.5) {
      profileAngle = '100 × 100 × 8 mm equal angle';
      profileSHS = '100 × 100 × 6 mm square tube';
      steelWeightPerM = 12.2;
    }

    const totalSteelWeight = totalSteelLen * steelWeightPerM;

    const cementBags = Math.ceil(totalConcrete * 1.54 * 1440 * (1 / 5.5) / 50);
    const sandM3 = totalConcrete * 1.54 * (1.5 / 5.5);
    const stoneM3 = totalConcrete * 1.54 * (3 / 5.5);

    return {
      totalLoad_tonnes: ((capacity + 1500) / 1000).toFixed(1), 
      sideLen: sideLen.toFixed(1),
      concreteVol: totalConcrete.toFixed(2),
      cementBags,
      sandM3: sandM3.toFixed(1),
      stoneM3: stoneM3.toFixed(1),
      steelLen: totalSteelLen.toFixed(1),
      steelWeight: totalSteelWeight.toFixed(0),
      profileAngle,
      profileSHS
    };
  };

  const calcUtm = () => {
    const lat = -15.4167 + (utmNorthing - 8294000) / 111000;
    const lng = 28.2833 + (utmEasting - 639000) / 107000;
    return { lat: lat.toFixed(6), lng: lng.toFixed(6) };
  };

  const performUnitConversion = () => {
    const val = Number(convVal) || 0;
    const option = conversionOptions.find(o => o.id === convType);
    if (!option) return '0';
    const result = option.convert(val);
    const rounded = Number(result.toFixed(4));
    return `${val} ${option.unitFrom} = ${rounded.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 4 })} ${option.unitTo}`;
  };

  // ----- WIRE & FASTENERS CALCULATION -----
  const calcWire = () => {
    const steelTonnes = wireSteelTonnes || 0;
    const factor = 5; // 5 kg tying wire per tonne of steel (from PDF)
    const tyingWireKg = steelTonnes * factor;
    const totalCost = tyingWireKg * wireKgCost;
    return {
      steelTonnes: steelTonnes.toFixed(2),
      tyingWireKg: tyingWireKg.toFixed(2),
      totalCost: totalCost.toFixed(2)
    };
  };

  const getCombinedCost = () => {
    const c = calcConcrete();
    const s = calcSteel();
    const b = calcBricks();
    const ps = calcPlasterScreed();
    const bw = calcBoundaryWall();
    const ws = calcWaterStand();
    const culv = calcDrainageCulvert();
    const cadRebar = calcCadRebar();
    const cadScale = calcImprovedScale();
    const septic = calcSepticSoakaway();
    const roof = calcRoofing();
    const excav = calcExcavation();
    const paint = calcPaint();
    const timber = calcTimber();
    const asphalt = calcAsphalt();
    const pipeRet = calcPipe();
    const ceil = calcCeiling();
    const drywall = calcDrywall();
    const tiling = calcTiling();
    const cctv = calcCCTV();
    
    // PDF added features
    const blockm = calcBlockmaking();
    const point = calcPointing();
    const rough = calcRoughCast();
    const road = calcRoadWorks();

    // 1. Cement: Concrete tab + Plaster/Screed tab + Boundary wall + Water stand + Culvert concrete + CAD scale slab + Pointing cement + Rough Cast cement
    const culvertCement = pipeMode === 'drainage' ? Number(culv.cementBags) : 0;
    const totalCementBags = Number(c.cementBags) + Number(ps.totalBags) + Number(bw.cementBags) + Number(ws.cementBags) + culvertCement + Number(cadScale.cementBags) + Number(point.cementBags) + Number(rough.cementBags);

    // 2. Sand: Concrete + Plaster/Screed + Boundary wall + Water stand + Culvert concrete + Pointing sand + Rough Cast sand
    const culvertSand = pipeMode === 'drainage' ? Number(culv.sandM3) : 0;
    const totalSandM3 = Number(c.sandM3) + Number(ps.totalSand) + Number(bw.sandM3) + Number(ws.sandM3) + culvertSand + Number(point.sandM3) + Number(rough.sandM3);

    // 3. Stone: Concrete + Boundary wall + Water stand + Culvert concrete
    const culvertStone = pipeMode === 'drainage' ? Number(culv.stoneM3) : 0;
    const totalStoneM3 = Number(c.stoneM3) + Number(bw.stoneM3) + Number(ws.stoneM3) + culvertStone;
    
    // 4. Steel: Rebar tab + Boundary wall rebar + Water stand steel profile + CAD Rebar
    const steelBoundaryKg = Number(bw.steelY12_kg) + Number(bw.steelY10_kg) + Number(bw.steelR6_kg);
    const totalSteelKg = Number(s.totalW) + steelBoundaryKg + Number(ws.steelWeight) + Number(cadRebar.totalW);

    // 5. Bricks / Blocks: Bricks tab + Boundary wall block count + Septic tank brick count + CAD scale wall bricks
    const totalBricksCount = Number(b.single) + Number(bw.blocksCount) + Number(septic.bricks) + Number(cadScale.bricks);

    // 6. Roofing: sheets count
    const totalRoofSheets = Number(roof.sheets);

    // 7. Excavation: Excavation tab volume + Septic tank excavation + Drainage culvert trench excavation
    const culvertExcav = pipeMode === 'drainage' ? Number(culv.excavVol) : 0;
    const totalExcavationM3 = Number(excav.vol) + Number(septic.excavation) + culvertExcav;

    // 8. Paint: total litres
    const totalPaintLitres = Number(paint.totalLitres);

    // 9. Timber: Board Feet (FBM)
    const totalTimberBF = Number(timber.bf);

    // 10. Asphalt: hot-mix tonnes
    const totalAsphaltTonnes = Number(asphalt.tonnes);

    // 11. Pipes (Reticulation): joints count with fittings allowance
    const totalPipeJoints = pipeMode === 'reticulation' ? Number(pipeRet.withWaste) : 0;

    // 12. Drainage precast culvert pipe (m)
    const totalCulvertPipeM = pipeMode === 'drainage' ? Number(culvertLength) : 0;

    // 13. Ceiling: boards count
    const totalCeilingBoards = Number(ceil.boards);

    // 14. Drywall: sheets count
    const totalDrywallSheets = Number(drywall.sheets);

    // 15. Tiling: total tiles count
    const totalTiles = Number(tiling.total);

    // 16. CCTV: cameras count
    const totalCams = Number(cctv.cams);

    // 17. UTM Ground Control Survey Points (starts from zero unless points specified)
    const totalSurveyPoints = surveyPointsCount || 0;

    // Base rates in active currency (adjust by exchange rate if USD)
    const factor = currency === 'USD' ? (1 / usdExchangeRate) : 1;

    const rateCement = cementBagCost * factor;
    const rateSand = sandM3Cost * factor;
    const rateStone = stoneM3Cost * factor;
    const rateSteel = steelKgCost * factor;
    const rateBrick = brickUnitCost * factor;
    const rateRoof = roofingSheetCost * factor;
    const rateExcav = excavationM3Cost * factor;
    const ratePaint = paintLitreCost * factor;
    const rateTimber = timberFbmCost * factor;
    const rateAsphalt = asphaltTonneCost * factor;
    const ratePipe = pipeJointCost * factor;
    const rateCulvert = culvertPipeMeterCost * factor;
    const rateCeiling = ceilingBoardCost * factor;
    const rateDrywall = drywallSheetCost * factor;
    const rateTile = tileUnitCost * factor;
    const rateCctv = cctvCamCost * factor;
    const rateSurvey = surveyPointCost * factor;

    // Subtotal costs
    const cementTotalCost = totalCementBags * rateCement;
    const sandTotalCost = totalSandM3 * rateSand;
    const stoneTotalCost = totalStoneM3 * rateStone;
    const steelTotalCost = totalSteelKg * rateSteel;
    const brickTotalCost = totalBricksCount * rateBrick;
    const roofingTotalCost = totalRoofSheets * rateRoof;
    const excavationTotalCost = totalExcavationM3 * rateExcav;
    const paintTotalCost = totalPaintLitres * ratePaint;
    const timberTotalCost = totalTimberBF * rateTimber;
    const asphaltTotalCost = totalAsphaltTonnes * rateAsphalt;
    const pipeTotalCost = totalPipeJoints * ratePipe;
    const culvertPipeTotalCost = totalCulvertPipeM * rateCulvert;
    const ceilingTotalCost = totalCeilingBoards * rateCeiling;
    const drywallTotalCost = totalDrywallSheets * rateDrywall;
    const tileTotalCost = totalTiles * rateTile;
    const cctvTotalCost = totalCams * rateCctv;
    const surveyTotalCost = totalSurveyPoints * rateSurvey;

    // Pointing, Rough Cast, Blockmaking, Road Works additions
    const ratePointing = pointingM2Cost * factor;
    const rateRoughCast = roughCastM2Cost * factor;
    const rateRoadWork = roadWorkM2Cost * factor;
    const rateBlockmaking = blockmakingPieceCost * factor;

    const pointingTotalCost = pointingArea * ratePointing;
    const roughCastTotalCost = roughCastArea * rateRoughCast;
    const roadWorkTotalCost = roadArea * rateRoadWork;
    const blockmakingTotalCost = blockmakingQty * rateBlockmaking;

    // Combine all labor costs
    const totalLabourHours = Number(c.laborHours) + Number(b.totalLabourHours) + Number(ps.laborHours) + Number(excav.laborHours) + Number(blockm.labourHours) + Number(point.labourHours) + Number(rough.labourHours) + Number(road.labourHours);
    const labourTotalCost = totalLabourHours * (labourRate * factor);

    const grandTotal = cementTotalCost + sandTotalCost + stoneTotalCost + steelTotalCost + brickTotalCost +
                       roofingTotalCost + excavationTotalCost + paintTotalCost + timberTotalCost + asphaltTotalCost +
                       pipeTotalCost + culvertPipeTotalCost + ceilingTotalCost + drywallTotalCost + tileTotalCost +
                       cctvTotalCost + surveyTotalCost + pointingTotalCost + roughCastTotalCost + roadWorkTotalCost + blockmakingTotalCost + labourTotalCost;

    return {
      totalCementBags,
      totalSandM3,
      totalStoneM3,
      totalSteelKg,
      totalBricksCount,
      totalRoofSheets,
      totalExcavationM3,
      totalPaintLitres,
      totalTimberBF,
      totalAsphaltTonnes,
      totalPipeJoints,
      totalCulvertPipeM,
      totalCeilingBoards,
      totalDrywallSheets,
      totalTiles,
      totalCams,
      totalSurveyPoints,
      
      // new ones
      pointingArea,
      roughCastArea,
      roadArea,
      blockmakingQty,
      pointingTotalCost,
      roughCastTotalCost,
      roadWorkTotalCost,
      blockmakingTotalCost,
      totalLabourHours,
      labourTotalCost,

      rateCement,
      rateSand,
      rateStone,
      rateSteel,
      rateBrick,
      rateRoof,
      rateExcav,
      ratePaint,
      rateTimber,
      rateAsphalt,
      ratePipe,
      rateCulvert,
      rateCeiling,
      rateDrywall,
      rateTile,
      rateCctv,
      rateSurvey,
      ratePointing,
      rateRoughCast,
      rateRoadWork,
      rateBlockmaking,

      cementTotalCost,
      sandTotalCost,
      stoneTotalCost,
      steelTotalCost,
      brickTotalCost,
      roofingTotalCost,
      excavationTotalCost,
      paintTotalCost,
      timberTotalCost,
      asphaltTotalCost,
      pipeTotalCost,
      culvertPipeTotalCost,
      ceilingTotalCost,
      drywallTotalCost,
      tileTotalCost,
      cctvTotalCost,
      surveyTotalCost,

      grandTotal: grandTotal.toFixed(2)
    };
  };

  const handleSaveEstimate = () => {
    if (!estimateName.trim()) return;
    const newEstimate = {
      id: 'est_' + Math.random().toString(36).substr(2, 9),
      name: estimateName,
      date: new Date().toLocaleString(),
      data: {
        concreteLen, concreteWid, concreteDepth, concreteMix, concreteBagSize, concreteQty,
        steelDia, steelLen, steelQty,
        brickLength, brickHeight, brickWaste,
        roofLen, roofWid, roofPitch,
        excavLen, excavWid, excavDepth,
        paintArea, paintCoats, paintCoverage,
        timberThick, timberWid, timberLen,
        asphLen, asphWid, asphDepth,
        slopeRise, slopeRun,
        pipeLen, pipeJointLen, pipeFittings,
        ceilLen, ceilWid, ceilBoardArea,
        drywallLen, drywallHt, drywallBoardArea,
        tileLen, tileWid, tileSize,
        cctvWidth, cctvFov, cctvMp,
        drawingVal, scaleFactor,
        utmZone, utmEasting, utmNorthing,
        cementBagCost, sandM3Cost, stoneM3Cost, steelKgCost, brickUnitCost,
        roofingSheetCost, excavationM3Cost, paintLitreCost, timberFbmCost, asphaltTonneCost,
        pipeJointCost, culvertPipeMeterCost, ceilingBoardCost, drywallSheetCost, tileUnitCost,
        cctvCamCost, surveyPointCost, currency, usdExchangeRate,
        cadSheetSize, cadCustomScale, cadDrawingVal, cadDrawingWidth, cadDrawingHeight,
        cadSlabThickness, cadWallHeight, cadPolygonPoints,
        cadConcreteMix, cadWallStyle,
        plasterWallArea, plasterThick, plasterRatio, screedFloorArea, screedThick, screedRatio,
        boundaryLength, boundaryHeight, blockSize, boundaryPillarSpacing, includeFoundationBeam, includeRingBeam,
        septicOccupants, septicSoilType, soakawayTrenchCount,
        tankCapacity, standHeight, steelType,
        pipeMode, culvertPipeId, culvertWallThick, culvertLength, culvertBeddingDepth, culvertCoverDepth, culvertSideClearance, culvertEncasement,
        cadRebarDia, cadRebarTotalLength, cadRebarQty, cadMode,
        // wire & fasteners
        wireSteelTonnes, wireKgCost
      }
    };
    const updated = [newEstimate, ...savedEstimates];
    setSavedEstimates(updated);
    localStorage.setItem('purveyols_estimates', JSON.stringify(updated));
    setEstimateName('');
    setSaveAlert(true);
    setTimeout(() => setSaveAlert(false), 2500);
  };

  const handleLoadEstimate = (est) => {
    const d = est.data;
    if (d.concreteLen !== undefined) setConcreteLen(d.concreteLen);
    if (d.concreteWid !== undefined) setConcreteWid(d.concreteWid);
    if (d.concreteDepth !== undefined) setConcreteDepth(d.concreteDepth);
    if (d.concreteMix !== undefined) setConcreteMix(d.concreteMix);
    if (d.concreteBagSize !== undefined) setConcreteBagSize(d.concreteBagSize);
    if (d.concreteQty !== undefined) setConcreteQty(d.concreteQty);
    if (d.steelDia !== undefined) setSteelDia(d.steelDia);
    if (d.steelLen !== undefined) setSteelLen(d.steelLen);
    if (d.steelQty !== undefined) setSteelQty(d.steelQty);
    if (d.brickLength !== undefined) setBrickLength(d.brickLength);
    if (d.brickHeight !== undefined) setBrickHeight(d.brickHeight);
    if (d.brickWaste !== undefined) setBrickWaste(d.brickWaste);
    if (d.roofLen !== undefined) setRoofLen(d.roofLen);
    if (d.roofWid !== undefined) setRoofWid(d.roofWid);
    if (d.roofPitch !== undefined) setRoofPitch(d.roofPitch);
    if (d.excavLen !== undefined) setExcavLen(d.excavLen);
    if (d.excavWid !== undefined) setExcavWid(d.excavWid);
    if (d.excavDepth !== undefined) setExcavDepth(d.excavDepth);
    if (d.paintArea !== undefined) setPaintArea(d.paintArea);
    if (d.paintCoats !== undefined) setPaintCoats(d.paintCoats);
    if (d.paintCoverage !== undefined) setPaintCoverage(d.paintCoverage);
    if (d.timberThick !== undefined) setTimberThick(d.timberThick);
    if (d.timberWid !== undefined) setTimberWid(d.timberWid);
    if (d.timberLen !== undefined) setTimberLen(d.timberLen);
    if (d.asphLen !== undefined) setAsphLen(d.asphLen);
    if (d.asphWid !== undefined) setAsphWid(d.asphWid);
    if (d.asphDepth !== undefined) setAsphDepth(d.asphDepth);
    if (d.slopeRise !== undefined) setSlopeRise(d.slopeRise);
    if (d.slopeRun !== undefined) setSlopeRun(d.slopeRun);
    if (d.pipeLen !== undefined) setPipeLen(d.pipeLen);
    if (d.pipeJointLen !== undefined) setPipeJointLen(d.pipeJointLen);
    if (d.pipeFittings !== undefined) setPipeFittings(d.pipeFittings);
    if (d.pipeMode !== undefined) setPipeMode(d.pipeMode);
    if (d.culvertPipeId !== undefined) setCulvertPipeId(d.culvertPipeId);
    if (d.culvertWallThick !== undefined) setCulvertWallThick(d.culvertWallThick);
    if (d.culvertLength !== undefined) setCulvertLength(d.culvertLength);
    if (d.culvertBeddingDepth !== undefined) setCulvertBeddingDepth(d.culvertBeddingDepth);
    if (d.culvertCoverDepth !== undefined) setCulvertCoverDepth(d.culvertCoverDepth);
    if (d.culvertSideClearance !== undefined) setCulvertSideClearance(d.culvertSideClearance);
    if (d.culvertEncasement !== undefined) setCulvertEncasement(d.culvertEncasement);
    if (d.cadRebarDia !== undefined) setCadRebarDia(d.cadRebarDia);
    if (d.cadRebarTotalLength !== undefined) setCadRebarTotalLength(d.cadRebarTotalLength);
    if (d.cadRebarQty !== undefined) setCadRebarQty(d.cadRebarQty);
    if (d.cadMode !== undefined) setCadMode(d.cadMode);
    if (d.ceilLen !== undefined) setCeilLen(d.ceilLen);
    if (d.ceilWid !== undefined) setCeilWid(d.ceilWid);
    if (d.ceilBoardArea !== undefined) setCeilBoardArea(d.ceilBoardArea);
    if (d.drywallLen !== undefined) setDrywallLen(d.drywallLen);
    if (d.drywallHt !== undefined) setDrywallHt(d.drywallHt);
    if (d.drywallBoardArea !== undefined) setDrywallBoardArea(d.drywallBoardArea);
    if (d.tileLen !== undefined) setTileLen(d.tileLen);
    if (d.tileWid !== undefined) setTileWid(d.tileWid);
    if (d.tileSize !== undefined) setTileSize(d.tileSize);
    if (d.cctvWidth !== undefined) setCctvWidth(d.cctvWidth);
    if (d.cctvFov !== undefined) setCctvFov(d.cctvFov);
    if (d.cctvMp !== undefined) setCctvMp(d.cctvMp);
    if (d.drawingVal !== undefined) setDrawingVal(d.drawingVal);
    if (d.scaleFactor !== undefined) setScaleFactor(d.scaleFactor);
    if (d.utmZone !== undefined) setUtmZone(d.utmZone);
    if (d.utmEasting !== undefined) setUtmEasting(d.utmEasting);
    if (d.utmNorthing !== undefined) setUtmNorthing(d.utmNorthing);
    if (d.cementBagCost !== undefined) setCementBagCost(d.cementBagCost);
    if (d.sandM3Cost !== undefined) setSandM3Cost(d.sandM3Cost);
    if (d.stoneM3Cost !== undefined) setStoneM3Cost(d.stoneM3Cost);
    if (d.steelKgCost !== undefined) setSteelKgCost(d.steelKgCost);
    if (d.brickUnitCost !== undefined) setBrickUnitCost(d.brickUnitCost);
    if (d.roofingSheetCost !== undefined) setRoofingSheetCost(d.roofingSheetCost);
    if (d.excavationM3Cost !== undefined) setExcavationM3Cost(d.excavationM3Cost);
    if (d.paintLitreCost !== undefined) setPaintLitreCost(d.paintLitreCost);
    if (d.timberFbmCost !== undefined) setTimberFbmCost(d.timberFbmCost);
    if (d.asphaltTonneCost !== undefined) setAsphaltTonneCost(d.asphaltTonneCost);
    if (d.pipeJointCost !== undefined) setPipeJointCost(d.pipeJointCost);
    if (d.culvertPipeMeterCost !== undefined) setCulvertPipeMeterCost(d.culvertPipeMeterCost);
    if (d.ceilingBoardCost !== undefined) setCeilingBoardCost(d.ceilingBoardCost);
    if (d.drywallSheetCost !== undefined) setDrywallSheetCost(d.drywallSheetCost);
    if (d.tileUnitCost !== undefined) setTileUnitCost(d.tileUnitCost);
    if (d.cctvCamCost !== undefined) setCctvCamCost(d.cctvCamCost);
    if (d.surveyPointCost !== undefined) setSurveyPointCost(d.surveyPointCost);
    if (d.currency !== undefined) setCurrency(d.currency);
    if (d.usdExchangeRate !== undefined) setUsdExchangeRate(d.usdExchangeRate);
    if (d.cadSheetSize !== undefined) setCadSheetSize(d.cadSheetSize);
    if (d.cadCustomScale !== undefined) setCadCustomScale(d.cadCustomScale);
    if (d.cadDrawingVal !== undefined) setCadDrawingVal(d.cadDrawingVal);
    if (d.cadDrawingWidth !== undefined) setCadDrawingWidth(d.cadDrawingWidth);
    if (d.cadDrawingHeight !== undefined) setCadDrawingHeight(d.cadDrawingHeight);
    if (d.cadSlabThickness !== undefined) setCadSlabThickness(d.cadSlabThickness);
    if (d.cadWallHeight !== undefined) setCadWallHeight(d.cadWallHeight);
    if (d.cadPolygonPoints !== undefined) setCadPolygonPoints(d.cadPolygonPoints);
    if (d.cadConcreteMix !== undefined) setCadConcreteMix(d.cadConcreteMix);
    if (d.cadWallStyle !== undefined) setCadWallStyle(d.cadWallStyle);
    if (d.plasterWallArea !== undefined) setPlasterWallArea(d.plasterWallArea);
    if (d.plasterThick !== undefined) setPlasterThick(d.plasterThick);
    if (d.plasterRatio !== undefined) setPlasterRatio(d.plasterRatio);
    if (d.screedFloorArea !== undefined) setScreedFloorArea(d.screedFloorArea);
    if (d.screedThick !== undefined) setScreedThick(d.screedThick);
    if (d.screedRatio !== undefined) setScreedRatio(d.screedRatio);
    if (d.boundaryLength !== undefined) setBoundaryLength(d.boundaryLength);
    if (d.boundaryHeight !== undefined) setBoundaryHeight(d.boundaryHeight);
    if (d.blockSize !== undefined) setBlockSize(d.blockSize);
    if (d.boundaryPillarSpacing !== undefined) setBoundaryPillarSpacing(d.boundaryPillarSpacing);
    if (d.includeFoundationBeam !== undefined) setIncludeFoundationBeam(d.includeFoundationBeam);
    if (d.includeRingBeam !== undefined) setIncludeRingBeam(d.includeRingBeam);
    if (d.septicOccupants !== undefined) setSepticOccupants(d.septicOccupants);
    if (d.septicSoilType !== undefined) setSepticSoilType(d.septicSoilType);
    if (d.soakawayTrenchCount !== undefined) setSoakawayTrenchCount(d.soakawayTrenchCount);
    if (d.tankCapacity !== undefined) setTankCapacity(d.tankCapacity);
    if (d.standHeight !== undefined) setStandHeight(d.standHeight);
    if (d.steelType !== undefined) setSteelType(d.steelType);
    // wire & fasteners
    if (d.wireSteelTonnes !== undefined) setWireSteelTonnes(d.wireSteelTonnes);
    if (d.wireKgCost !== undefined) setWireKgCost(d.wireKgCost);
  };

  const handleDeleteEstimate = (id) => {
    const updated = savedEstimates.filter(e => e.id !== id);
    setSavedEstimates(updated);
    localStorage.setItem('purveyols_estimates', JSON.stringify(updated));
  };

  // ========== RENDER HELPERS ==========
  const StandardsBadge = ({ code, description }: { code: string; description: string }) => (
    <Tooltip title={description} arrow>
      <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, bgcolor: '#e3f2fd', px: 1.5, py: 0.5, borderRadius: '12px', fontSize: '0.65rem', fontWeight: 'bold', color: '#0d47a1' }}>
        <BookOpen size={12} />
        {code}
      </Box>
    </Tooltip>
  );

  const ProfessionalNote = ({ children, sx = {} }: { children: any; sx?: any }) => (
    <Box sx={{ mt: 2, p: 1.5, bgcolor: '#f5f5f5', borderRadius: '8px', borderLeft: '4px solid #1a237e', ...sx }}>
      <Typography variant="caption" color="textSecondary" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Info size={14} />
        {children}
      </Typography>
    </Box>
  );

  // ========== RENDER ==========
  const costData = getCombinedCost();

  return (
    <Paper sx={{ p: { xs: 2, sm: 3 }, borderRadius: '12px', maxWidth: '100%', overflowX: 'hidden', boxSizing: 'border-box' }}>
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, justifyContent: 'space-between', alignItems: { xs: 'flex-start', md: 'center' }, gap: 2, mb: 3 }}>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 1, color: '#1a237e' }}>
            📐 Civil Engineering Metrology & Takeoff Suite
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Perform takeoff design calculations for concrete mixes, reinforcement, brick masonry, drainage elevations, CAD scaling, and UTM conversion – all based on recognised Zambian and international civil codes (SABS / ZABS).
          </Typography>
        </Box>

        {/* Persistent Exchange Rate Hub (Always visible across all tabs, both online & offline) */}
        <Card 
          variant="outlined" 
          sx={{ 
            p: 2, 
            bgcolor: isOfflineRate ? '#fff7ed' : '#f0fdf4', 
            border: '1px solid',
            borderColor: isOfflineRate ? '#fdba74' : '#86efac', 
            borderRadius: '12px', 
            display: 'flex', 
            flexDirection: 'column', 
            alignItems: { xs: 'flex-start', sm: 'flex-end' }, 
            minWidth: { xs: '100%', sm: 260 },
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
            transition: 'all 0.2s ease-in-out',
            position: 'relative'
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: 1 }}>
            <Typography variant="caption" sx={{ fontWeight: '800', letterSpacing: '0.5px', color: isOfflineRate ? '#9a3412' : '#166534', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <span>💱</span> Current Exchange Rate
            </Typography>
            <Chip 
              size="small" 
              label={isOfflineRate ? 'Offline Cached' : 'Live Bank Rate'} 
              color={isOfflineRate ? 'warning' : 'success'} 
              sx={{ height: 18, fontSize: '0.65rem', fontWeight: 'bold' }} 
            />
          </Box>

          <Typography variant="h5" sx={{ fontWeight: '800', color: isOfflineRate ? '#c2410c' : '#15803d', mt: 0.5, display: 'flex', alignItems: 'center', gap: 1 }}>
            1 USD = {usdExchangeRate.toFixed(2)} ZMW
          </Typography>

          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', mt: 0.5, gap: 1, flexWrap: 'wrap' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Button
                size="small"
                variant={currency === 'ZMW' ? 'contained' : 'outlined'}
                color="success"
                onClick={() => setCurrency('ZMW')}
                sx={{ minWidth: 44, height: 22, px: 0.75, py: 0, fontSize: '0.7rem', fontWeight: 'bold', borderRadius: '4px' }}
              >
                ZMW
              </Button>
              <Button
                size="small"
                variant={currency === 'USD' ? 'contained' : 'outlined'}
                color="success"
                onClick={() => setCurrency('USD')}
                sx={{ minWidth: 44, height: 22, px: 0.75, py: 0, fontSize: '0.7rem', fontWeight: 'bold', borderRadius: '4px' }}
              >
                USD
              </Button>
            </Box>

            <Tooltip title="Fetch live exchange rate from open banking feed">
              <Button
                size="small"
                variant="text"
                onClick={fetchLiveExchangeRate}
                disabled={isRateLoading}
                startIcon={<RefreshCw size={12} className={isRateLoading ? 'animate-spin' : ''} />}
                sx={{ height: 22, px: 1, fontSize: '0.7rem', textTransform: 'none', color: isOfflineRate ? '#c2410c' : '#15803d', fontWeight: '600' }}
              >
                {isRateLoading ? 'Fetching...' : rateLastFetched ? `Live (${rateLastFetched})` : 'Sync Live'}
              </Button>
            </Tooltip>
          </Box>

          <Box sx={{ width: '100%', mt: 0.75, pt: 0.75, borderTop: '1px dashed', borderColor: isOfflineRate ? '#fed7aa' : '#bbf7d0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="caption" sx={{ fontSize: '0.65rem', color: 'text.secondary' }}>
              Budget only in Cost Summary
            </Typography>
            <Button
              size="small"
              variant="text"
              onClick={() => setActiveTab(17)}
              sx={{ fontSize: '0.65rem', p: 0, minWidth: 'auto', textTransform: 'none', fontWeight: 'bold', color: '#166534' }}
            >
              View BOQ Tab 17 →
            </Button>
          </Box>
        </Card>
      </Box>

      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={activeTab} onChange={(e, v) => setActiveTab(v)} variant="scrollable" scrollButtons="auto">
          <Tab label="Concrete" />
          <Tab label="Steel" />
          <Tab label="Bricks" />
          <Tab label="Roofing" />
          <Tab label="Excavation" />
          <Tab label="Paint" />
          <Tab label="Timber" />
          <Tab label="Asphalt" />
          <Tab label="Slope" />
          <Tab label="Pipe" />
          <Tab label="Ceiling" />
          <Tab label="Drywall" />
          <Tab label="Tiling" />
          <Tab label="CCTV" />
          <Tab label="CAD Takeoff & Scale" />
          <Tab label="UTM" />
          <Tab label="Unit Converter" />
          <Tab label="Cost Summary" />
          <Tab label="Plaster & Screed" />
          <Tab label="Boundary Wall" />
          <Tab label="Septic & Soakaway" />
          <Tab label="Water Tank Stand" />
          <Tab label="Blockmaking" />
          <Tab label="Pointing" />
          <Tab label="Rough Cast" />
          <Tab label="Road Works" />
          <Tab label="Materials Reference" />
          <Tab label="Wire & Fasteners" />
          <Tab label="Reference Diagrams" />
        </Tabs>
      </Box>

      {/* ----- TAB 0: CONCRETE ----- */}
      {activeTab === 0 && (
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Concrete Mix Design (SABS 1200 G)</Typography>
            <StandardsBadge code="SABS 1200 G" description="Structural concrete – mix design, compaction, and curing" />
          </Box>
          <Grid container spacing={4}>
            <Grid item xs={12} md={5}>
              <Card variant="outlined" sx={{ p: 2, borderRadius: '10px' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Parameters</Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <TextField label="Length (m)" type="number" value={concreteLen} onChange={e => setConcreteLen(Number(e.target.value))} size="small" fullWidth helperText="Enter the total length of the element" />
                  <TextField label="Width (m)" type="number" value={concreteWid} onChange={e => setConcreteWid(Number(e.target.value))} size="small" fullWidth helperText="Width of the section" />
                  <TextField label="Depth / Thickness (m)" type="number" value={concreteDepth} onChange={e => setConcreteDepth(Number(e.target.value))} size="small" fullWidth helperText="Depth for beams/slabs; thickness for slabs" />
                  <TextField label="Mix Ratio" select value={concreteMix} onChange={e => setConcreteMix(e.target.value)} size="small" fullWidth>
                    <MenuItem value="1:1.5:3">C25 (1:1.5:3) – Structural</MenuItem>
                    <MenuItem value="1:2:4">C20 (1:2:4) – General</MenuItem>
                    <MenuItem value="1:3:6">C15 (1:3:6) – Mass concrete</MenuItem>
                    <MenuItem value="1:1:2">C30 (1:1:2) – High Strength</MenuItem>
                  </TextField>
                  <Box sx={{ p: 1.5, bgcolor: '#e0f2f1', borderRadius: '6px', mt: 1 }}>
                    <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 'bold' }}>Mix Details:</Typography>
                    <Typography variant="body2" color="teal" sx={{ fontWeight: '500' }}>
                      {concreteMixes[concreteMix as keyof typeof concreteMixes]?.description || 'Custom concrete mix proportion'}
                    </Typography>
                  </Box>
                  <TextField label="Cement Bag Size (kg)" select value={concreteBagSize} onChange={e => setConcreteBagSize(Number(e.target.value))} size="small" fullWidth>
                    <MenuItem value={50}>50 kg (Zambian standard)</MenuItem>
                    <MenuItem value={42.5}>42.5 kg</MenuItem>
                  </TextField>
                  <TextField label="Quantity" type="number" value={concreteQty} onChange={e => setConcreteQty(Number(e.target.value))} size="small" fullWidth helperText="Number of identical elements" />
                </Box>
              </Card>
            </Grid>
            <Grid item xs={12} md={7}>
              <Card variant="outlined" sx={{ bgcolor: '#fafafa', p: 3, height: '100%', borderRadius: '10px' }}>
                <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 2 }}>Concrete Takeoff Results</Typography>
                <Grid container spacing={2}>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Wet Volume</Typography><Typography variant="h4" sx={{ fontWeight: 'bold', color: '#1a237e' }}>{calcConcrete().volume} m³</Typography></Box></Grid>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Cement (bags)</Typography><Typography variant="h4" sx={{ fontWeight: 'bold', color: '#b71c1c' }}>{calcConcrete().cementBags}</Typography></Box></Grid>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Sand (m³)</Typography><Typography variant="h5" sx={{ fontWeight: 'bold' }}>{calcConcrete().sandM3}</Typography></Box></Grid>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Stone (m³)</Typography><Typography variant="h5" sx={{ fontWeight: 'bold' }}>{calcConcrete().stoneM3}</Typography></Box></Grid>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Labor Hours</Typography><Typography variant="h6" sx={{ fontWeight: 'bold', color: '#e65100' }}>{calcConcrete().laborHours} hrs</Typography></Box></Grid>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Labor Cost</Typography><Typography variant="h6" sx={{ fontWeight: 'bold', color: '#e65100' }}>{currency} {Number(calcConcrete().laborCost).toLocaleString()}</Typography></Box></Grid>
                </Grid>
                <ProfessionalNote>
                  Dry volume factor 1.54 applied (standard compaction allowance). Mix proportions based on SABS 1200 G. Labor estimated at 3.5 hrs/m³ at a base labor rate of {currency} {labourRate}/hr.
                </ProfessionalNote>
              </Card>
            </Grid>
          </Grid>
        </Box>
      )}

      {/* ----- TAB 1: STEEL ----- */}
      {activeTab === 1 && (
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Reinforcement Steel (SABS 920)</Typography>
            <StandardsBadge code="SABS 920" description="High‑yield steel bars for concrete reinforcement" />
          </Box>
          <Grid container spacing={4}>
            <Grid item xs={12} md={5}>
              <Card variant="outlined" sx={{ p: 2, borderRadius: '10px' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Rebar Parameters</Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <TextField label="Diameter (mm)" select value={steelDia} onChange={e => setSteelDia(Number(e.target.value))} size="small" fullWidth helperText="Nominal bar diameter">
                    <MenuItem value={8}>Y8</MenuItem><MenuItem value={10}>Y10</MenuItem><MenuItem value={12}>Y12</MenuItem>
                    <MenuItem value={16}>Y16</MenuItem><MenuItem value={20}>Y20</MenuItem><MenuItem value={25}>Y25</MenuItem>
                  </TextField>
                  <TextField label="Length per bar (m)" type="number" value={steelLen} onChange={e => setSteelLen(Number(e.target.value))} size="small" fullWidth helperText="Single bar length" />
                  <TextField label="Quantity" type="number" value={steelQty} onChange={e => setSteelQty(Number(e.target.value))} size="small" fullWidth helperText="Total number of bars" />
                </Box>
              </Card>
            </Grid>
            <Grid item xs={12} md={7}>
              <Card variant="outlined" sx={{ bgcolor: '#fafafa', p: 3, height: '100%', borderRadius: '10px' }}>
                <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 2 }}>Steel Weight Results</Typography>
                <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center', mb: 2 }}>
                  <Typography variant="body2" color="textSecondary">Unit Weight (kg/m)</Typography>
                  <Typography variant="h5">{calcSteel().unitW}</Typography>
                  <Typography variant="caption" color="textSecondary">Formula: D² / 162</Typography>
                </Box>
                <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}>
                  <Typography variant="body2" color="textSecondary">Total Weight</Typography>
                  <Typography variant="h3" sx={{ fontWeight: 'bold', color: '#1b5e20' }}>{calcSteel().totalW} kg</Typography>
                  <Typography variant="subtitle1" color="textSecondary">({calcSteel().tonnes} Tonnes)</Typography>
                </Box>
                <ProfessionalNote>
                  Weight per metre based on SABS 920 standard density (7850 kg/m³). Add 5‑8% for laps and wastage.
                </ProfessionalNote>
              </Card>
            </Grid>
          </Grid>
        </Box>
      )}

      {/* ----- TAB 2: BRICKS ----- */}
      {activeTab === 2 && (
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Brick Masonry (SABS 227)</Typography>
            <StandardsBadge code="SABS 227" description="Clay and cement bricks – dimensions and strength" />
          </Box>
          <Grid container spacing={4}>
            <Grid item xs={12} md={5}>
              <Card variant="outlined" sx={{ p: 2, borderRadius: '10px' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Wall Parameters</Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <TextField label="Wall Length (m)" type="number" value={brickLength} onChange={e => setBrickLength(Number(e.target.value))} size="small" fullWidth helperText="Total horizontal length" />
                  <TextField label="Wall Height (m)" type="number" value={brickHeight} onChange={e => setBrickHeight(Number(e.target.value))} size="small" fullWidth helperText="Total vertical height" />
                  <TextField label="Wastage (%)" type="number" value={brickWaste} onChange={e => setBrickWaste(Number(e.target.value))} size="small" fullWidth helperText="Allow for breakages and cutting" />
                  <TextField label="Brick / Block Type" select value={brickType} onChange={e => setBrickType(e.target.value)} size="small" fullWidth helperText="Select standard brick or block size">
                    <MenuItem value="brick_standard">Standard Brick (220x105x75mm)</MenuItem>
                    <MenuItem value="block_100">100mm Block (400x100x200mm)</MenuItem>
                    <MenuItem value="block_150">150mm Block (400x150x200mm)</MenuItem>
                    <MenuItem value="block_200">200mm Block (400x200x200mm)</MenuItem>
                  </TextField>
                </Box>
              </Card>
            </Grid>
            <Grid item xs={12} md={7}>
              <Card variant="outlined" sx={{ bgcolor: '#fafafa', p: 3, height: '100%', borderRadius: '10px' }}>
                <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 2 }}>Masonry Quantities</Typography>
                <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center', mb: 2 }}>
                  <Typography variant="body2" color="textSecondary">Wall Area</Typography>
                  <Typography variant="h5">{calcBricks().area} m²</Typography>
                </Box>
                <Grid container spacing={2}>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Required Units</Typography><Typography variant="h6" sx={{ color: '#1b5e20', fontWeight: 'bold' }}>{calcBricks().single.toLocaleString()} pcs</Typography></Box></Grid>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Double Skin (Brick Only)</Typography><Typography variant="h6">{calcBricks().double.toLocaleString()} pcs</Typography></Box></Grid>
                  
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Mortar Cement (bags)</Typography><Typography variant="h6" sx={{ fontWeight: 'bold' }}>{calcBricks().mortarCementBags} bags</Typography></Box></Grid>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Mortar Sand (m³)</Typography><Typography variant="h6" sx={{ fontWeight: 'bold' }}>{calcBricks().mortarSandM3} m³</Typography></Box></Grid>
                  
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Labor Hours</Typography><Typography variant="h6" sx={{ color: '#e65100', fontWeight: 'bold' }}>{calcBricks().totalLabourHours} hrs</Typography></Box></Grid>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Labor Cost</Typography><Typography variant="h6" sx={{ color: '#e65100', fontWeight: 'bold' }}>{currency} {Number(calcBricks().totalLabourCost).toLocaleString()}</Typography></Box></Grid>
                </Grid>
                <ProfessionalNote>
                  Based on constants from the Zambian Civil Estimate guidelines. Mortar calculated assuming a 1:4 mix proportion for joints. Labor is based on local rates of {currency} {labourRate}/hr.
                </ProfessionalNote>
              </Card>
            </Grid>
          </Grid>
        </Box>
      )}

      {/* ----- TAB 3: ROOFING ----- */}
      {activeTab === 3 && (
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Roofing & Pitches (SABS 0190)</Typography>
            <StandardsBadge code="SABS 0190" description="Corrugated steel sheet roofing – installation and spacing" />
          </Box>
          <Grid container spacing={4}>
            <Grid item xs={12} md={5}>
              <Card variant="outlined" sx={{ p: 2, borderRadius: '10px' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Roof Geometry</Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <TextField label="Length (m)" type="number" value={roofLen} onChange={e => setRoofLen(Number(e.target.value))} size="small" fullWidth helperText="Building length along roof ridge" />
                  <TextField label="Width (m)" type="number" value={roofWid} onChange={e => setRoofWid(Number(e.target.value))} size="small" fullWidth helperText="Building width (eave to eave)" />
                  <TextField label="Pitch (degrees)" type="number" value={roofPitch} onChange={e => setRoofPitch(Number(e.target.value))} size="small" fullWidth helperText="Roof slope angle (common: 15‑25°)" />
                </Box>
              </Card>
            </Grid>
            <Grid item xs={12} md={7}>
              <Card variant="outlined" sx={{ bgcolor: '#fafafa', p: 3, height: '100%', borderRadius: '10px' }}>
                <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 2 }}>Roofing Takeoff</Typography>
                <Grid container spacing={2}>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Flat Area</Typography><Typography variant="h6">{calcRoofing().flat} m²</Typography></Box></Grid>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Sloped Area</Typography><Typography variant="h6">{calcRoofing().sloped} m²</Typography></Box></Grid>
                </Grid>
                <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center', mt: 2 }}>
                  <Typography variant="body2" color="textSecondary">3m IBR Sheets Required</Typography>
                  <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#1a237e' }}>{calcRoofing().sheets}</Typography>
                </Box>
                <ProfessionalNote>
                  Assumes standard 0.68 m effective cover width per sheet. Add 5‑10% for ridges, valleys, and overlaps.
                </ProfessionalNote>
              </Card>
            </Grid>
          </Grid>
        </Box>
      )}

      {/* ----- TAB 4: EXCAVATION ----- */}
      {activeTab === 4 && (
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Excavation & Earthworks (SABS 1200 D)</Typography>
            <StandardsBadge code="SABS 1200 D" description="Earthworks – excavation, compaction, and haulage" />
          </Box>
          <Grid container spacing={4}>
            <Grid item xs={12} md={5}>
              <Card variant="outlined" sx={{ p: 2, borderRadius: '10px' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Excavation Dimensions</Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <TextField label="Length (m)" type="number" value={excavLen} onChange={e => setExcavLen(Number(e.target.value))} size="small" fullWidth helperText="Trench or pad length" />
                  <TextField label="Width (m)" type="number" value={excavWid} onChange={e => setExcavWid(Number(e.target.value))} size="small" fullWidth helperText="Trench or pad width" />
                  <TextField label="Depth (m)" type="number" value={excavDepth} onChange={e => setExcavDepth(Number(e.target.value))} size="small" fullWidth helperText="Excavation depth" />
                  <TextField label="Soil Type" select value={excavSoilType} onChange={e => setExcavSoilType(e.target.value)} size="small" fullWidth helperText="Affects density, bulking, and labor rate">
                    <MenuItem value="loose_sand">Loose Sand / Gravel</MenuItem>
                    <MenuItem value="compact_clay">Compact Clay</MenuItem>
                    <MenuItem value="soft_rock">Soft Rock / Weathered Granite</MenuItem>
                    <MenuItem value="hard_rock">Hard Rock (Requires Jackhammer)</MenuItem>
                  </TextField>
                </Box>
              </Card>
            </Grid>
            <Grid item xs={12} md={7}>
              <Card variant="outlined" sx={{ bgcolor: '#fafafa', p: 3, height: '100%', borderRadius: '10px' }}>
                <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 2 }}>Earthworks Results</Typography>
                <Grid container spacing={2}>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">In-Situ Volume</Typography><Typography variant="h6">{calcExcavation().vol} m³</Typography></Box></Grid>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Bulked Volume (Haulage)</Typography><Typography variant="h6" sx={{ color: '#0d47a1', fontWeight: 'bold' }}>{calcExcavation().bulkedVol} m³</Typography></Box></Grid>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Soil Weight</Typography><Typography variant="h6">{calcExcavation().weight} Tonnes</Typography></Box></Grid>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Truck Trips (10t tipper)</Typography><Typography variant="h6">{calcExcavation().trips}</Typography></Box></Grid>
                  
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Labor Hours</Typography><Typography variant="h6" sx={{ color: '#e65100', fontWeight: 'bold' }}>{calcExcavation().laborHours} hrs</Typography></Box></Grid>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Labor Cost</Typography><Typography variant="h6" sx={{ color: '#e65100', fontWeight: 'bold' }}>{currency} {Number(calcExcavation().laborCost).toLocaleString()}</Typography></Box></Grid>
                </Grid>
                <ProfessionalNote>
                  Soil bulking factors and excavation labor rates are aligned with the Zambian Civil Estimate standards (SABS 1200 D). Labor is calculated based on {currency} {labourRate}/hr.
                </ProfessionalNote>
              </Card>
            </Grid>
          </Grid>
        </Box>
      )}

      {/* ----- TAB 5: PAINT ----- */}
      {activeTab === 5 && (
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Paint & Coatings (SABS 1132)</Typography>
            <StandardsBadge code="SABS 1132" description="Painting systems – coverage rates and application" />
          </Box>
          <Grid container spacing={4}>
            <Grid item xs={12} md={5}>
              <Card variant="outlined" sx={{ p: 2, borderRadius: '10px' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Paint Parameters</Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <TextField label="Surface Area (m²)" type="number" value={paintArea} onChange={e => setPaintArea(Number(e.target.value))} size="small" fullWidth helperText="Total area to be painted" />
                  <TextField label="Coats" type="number" value={paintCoats} onChange={e => setPaintCoats(Number(e.target.value))} size="small" fullWidth helperText="Number of coats (usually 2)" />
                  <TextField label="Coverage (m²/L)" type="number" value={paintCoverage} onChange={e => setPaintCoverage(Number(e.target.value))} size="small" fullWidth helperText="Typical 8‑10 m²/L for quality paint" />
                </Box>
              </Card>
            </Grid>
            <Grid item xs={12} md={7}>
              <Card variant="outlined" sx={{ bgcolor: '#fafafa', p: 3, height: '100%', borderRadius: '10px' }}>
                <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 2 }}>Paint Quantity</Typography>
                <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center', mb: 2 }}>
                  <Typography variant="body2" color="textSecondary">Total Litres</Typography>
                  <Typography variant="h3" sx={{ fontWeight: 'bold', color: '#1a237e' }}>{calcPaint().totalLitres} L</Typography>
                </Box>
                <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}>
                  <Typography variant="body2" color="textSecondary">5‑Litre Tins</Typography>
                  <Typography variant="h5">{calcPaint().tins5L}</Typography>
                </Box>
                <ProfessionalNote>
                  Coverage based on smooth, primed surfaces. For rough or porous surfaces, reduce coverage by 15‑20%.
                </ProfessionalNote>
              </Card>
            </Grid>
          </Grid>
        </Box>
      )}

      {/* ----- TAB 6: TIMBER ----- */}
      {activeTab === 6 && (
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Timber & Lumber (SABS 1783)</Typography>
            <StandardsBadge code="SABS 1783" description="Structural timber – grading and allowable stresses" />
          </Box>
          <Grid container spacing={4}>
            <Grid item xs={12} md={5}>
              <Card variant="outlined" sx={{ p: 2, borderRadius: '10px' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Timber Dimensions</Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <TextField label="Thickness (inches)" type="number" value={timberThick} onChange={e => setTimberThick(Number(e.target.value))} size="small" fullWidth helperText='Nominal thickness (e.g., 2" for 2x4)' />
                  <TextField label="Width (inches)" type="number" value={timberWid} onChange={e => setTimberWid(Number(e.target.value))} size="small" fullWidth helperText="Nominal width" />
                  <TextField label="Length (feet)" type="number" value={timberLen} onChange={e => setTimberLen(Number(e.target.value))} size="small" fullWidth helperText="Length of each piece" />
                </Box>
              </Card>
            </Grid>
            <Grid item xs={12} md={7}>
              <Card variant="outlined" sx={{ bgcolor: '#fafafa', p: 3, height: '100%', borderRadius: '10px' }}>
                <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 2 }}>Timber Volume</Typography>
                <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center', mb: 2 }}>
                  <Typography variant="body2" color="textSecondary">Board Feet (FBM)</Typography>
                  <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#1a237e' }}>{calcTimber().bf}</Typography>
                  <Typography variant="caption" color="textSecondary">Formula: (T″ × W″ × L′) / 12</Typography>
                </Box>
                <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}>
                  <Typography variant="body2" color="textSecondary">Cubic Metres</Typography>
                  <Typography variant="h5">{calcTimber().m3} m³</Typography>
                </Box>
                <ProfessionalNote>
                  Board feet conversion uses actual nominal dimensions. For dressed timber, actual sizes are smaller – adjust accordingly.
                </ProfessionalNote>
              </Card>
            </Grid>
          </Grid>
        </Box>
      )}

      {/* ----- TAB 7: ASPHALT ----- */}
      {activeTab === 7 && (
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Asphalt Pavement (SABS 0270)</Typography>
            <StandardsBadge code="SABS 0270" description="Asphalt mixes – design and construction" />
          </Box>
          <Grid container spacing={4}>
            <Grid item xs={12} md={5}>
              <Card variant="outlined" sx={{ p: 2, borderRadius: '10px' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Pavement Geometry</Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <TextField label="Length (m)" type="number" value={asphLen} onChange={e => setAsphLen(Number(e.target.value))} size="small" fullWidth helperText="Road or car park length" />
                  <TextField label="Width (m)" type="number" value={asphWid} onChange={e => setAsphWid(Number(e.target.value))} size="small" fullWidth helperText="Pavement width" />
                  <TextField label="Depth (mm)" type="number" value={asphDepth} onChange={e => setAsphDepth(Number(e.target.value))} size="small" fullWidth helperText="Compacted asphalt thickness (typically 40‑60 mm)" />
                </Box>
              </Card>
            </Grid>
            <Grid item xs={12} md={7}>
              <Card variant="outlined" sx={{ bgcolor: '#fafafa', p: 3, height: '100%', borderRadius: '10px' }}>
                <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 2 }}>Asphalt Quantities</Typography>
                <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center', mb: 2 }}>
                  <Typography variant="body2" color="textSecondary">Surface Area</Typography>
                  <Typography variant="h5">{calcAsphalt().area} m²</Typography>
                </Box>
                <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}>
                  <Typography variant="body2" color="textSecondary">Hot‑Mix Tonnes</Typography>
                  <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#1a237e' }}>{calcAsphalt().tonnes} Tonnes</Typography>
                </Box>
                <ProfessionalNote>
                  Asphalt density assumed 2.4 t/m³. Add 5% for losses during laying and compaction.
                </ProfessionalNote>
              </Card>
            </Grid>
          </Grid>
        </Box>
      )}

      {/* ----- TAB 8: SLOPE ----- */}
      {activeTab === 8 && (
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Slope & Gradient (SABS 1200 L)</Typography>
            <StandardsBadge code="SABS 1200 L" description="Road and drainage gradients – design and setting out" />
          </Box>
          <Grid container spacing={4}>
            <Grid item xs={12} md={5}>
              <Card variant="outlined" sx={{ p: 2, borderRadius: '10px' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Slope Parameters</Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <TextField label="Rise (m)" type="number" value={slopeRise} onChange={e => setSlopeRise(Number(e.target.value))} size="small" fullWidth helperText="Vertical change" />
                  <TextField label="Run (m)" type="number" value={slopeRun} onChange={e => setSlopeRun(Number(e.target.value))} size="small" fullWidth helperText="Horizontal distance" />
                </Box>
              </Card>
            </Grid>
            <Grid item xs={12} md={7}>
              <Card variant="outlined" sx={{ bgcolor: '#fafafa', p: 3, height: '100%', borderRadius: '10px' }}>
                <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 2 }}>Gradient Results</Typography>
                <Grid container spacing={2}>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Percentage</Typography><Typography variant="h5">{calcSlope().percent} %</Typography></Box></Grid>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Degrees</Typography><Typography variant="h5">{calcSlope().degrees} °</Typography></Box></Grid>
                </Grid>
                <ProfessionalNote>
                  Gradient affects drainage and vehicle safety. For roads, typical maximum is 8‑10% (approx. 1 in 10).
                </ProfessionalNote>
              </Card>
            </Grid>
          </Grid>
        </Box>
      )}

      {/* ----- TAB 9: PIPE ----- */}
      {activeTab === 9 && (
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Pipeline & Drainage Engineering</Typography>
            <StandardsBadge code="SABS 1200 DB" description="Earthworks (Pipe trenches) & Bedding support standards" />
          </Box>

          <Tabs
            value={pipeMode}
            onChange={(e, v) => setPipeMode(v)}
            textColor="primary"
            indicatorColor="primary"
            variant="fullWidth"
            sx={{ mb: 3, borderBottom: 1, borderColor: 'divider' }}
          >
            <Tab value="reticulation" label="Water Pipe Reticulation" />
            <Tab value="drainage" label="Road Drainage & Culvert Calculator" />
          </Tabs>

          {pipeMode === 'reticulation' ? (
            <Grid container spacing={4}>
              <Grid item xs={12} md={5}>
                <Card variant="outlined" sx={{ p: 2, borderRadius: '10px' }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Pipe Run</Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <TextField label="Total Run (m)" type="number" value={pipeLen} onChange={e => setPipeLen(Number(e.target.value))} size="small" fullWidth helperText="Total pipeline length" />
                    <TextField label="Joint Length (m)" type="number" value={pipeJointLen} onChange={e => setPipeJointLen(Number(e.target.value))} size="small" fullWidth helperText="Standard pipe length (e.g., 6m for PVC)" />
                    <TextField label="Fittings Allowance (%)" type="number" value={pipeFittings} onChange={e => setPipeFittings(Number(e.target.value))} size="small" fullWidth helperText="Extra for bends, tees, and wastage" />
                  </Box>
                </Card>
              </Grid>
              <Grid item xs={12} md={7}>
                <Card variant="outlined" sx={{ bgcolor: '#fafafa', p: 3, height: '100%', borderRadius: '10px' }}>
                  <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 2 }}>Joints & Fittings</Typography>
                  <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center', mb: 2 }}>
                    <Typography variant="body2" color="textSecondary">Joints Needed</Typography>
                    <Typography variant="h5">{calcPipe().joints}</Typography>
                  </Box>
                  <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}>
                    <Typography variant="body2" color="textSecondary">With Waste Allowance</Typography>
                    <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#1a237e' }}>{calcPipe().withWaste}</Typography>
                  </Box>
                  <ProfessionalNote>
                    Allowance includes normal cutting, couplings, and fittings. For complex layouts, increase to 15‑20%.
                  </ProfessionalNote>
                </Card>
              </Grid>
            </Grid>
          ) : (
            <Grid container spacing={4}>
              <Grid item xs={12} md={5}>
                <Card variant="outlined" sx={{ p: 2.5, borderRadius: '10px', display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Trench & Pipe Parameters</Typography>
                    <Box sx={{ display: 'flex', gap: 0.5 }}>
                      <Button variant="outlined" size="small" sx={{ fontSize: '0.65rem', py: 0.2, px: 0.8 }} onClick={() => {
                        setCulvertPipeId(600);
                        setCulvertWallThick(75);
                        setCulvertEncasement('cradle');
                        setCulvertCoverDepth(0.8);
                      }}>Class B Cradle</Button>
                      <Button variant="outlined" size="small" sx={{ fontSize: '0.65rem', py: 0.2, px: 0.8 }} onClick={() => {
                        setCulvertPipeId(900);
                        setCulvertWallThick(100);
                        setCulvertEncasement('encased');
                        setCulvertCoverDepth(1.2);
                      }}>Class A Encased</Button>
                    </Box>
                  </Box>
                  
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <TextField label="Pipe Inside ID (mm)" type="number" value={culvertPipeId} onChange={e => setCulvertPipeId(Number(e.target.value))} size="small" fullWidth helperText="Internal pipe diameter" />
                    </Grid>
                    <Grid item xs={6}>
                      <TextField label="Wall Thickness (mm)" type="number" value={culvertWallThick} onChange={e => setCulvertWallThick(Number(e.target.value))} size="small" fullWidth helperText="Concrete wall thickness" />
                    </Grid>
                  </Grid>

                  <TextField label="Installation Length (m)" type="number" value={culvertLength} onChange={e => setCulvertLength(Number(e.target.value))} size="small" fullWidth helperText="Total longitudinal culvert length" />
                  
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <TextField label="Bedding Depth (mm)" type="number" value={culvertBeddingDepth} onChange={e => setCulvertBeddingDepth(Number(e.target.value))} size="small" fullWidth helperText="Bedding height below pipe" />
                    </Grid>
                    <Grid item xs={6}>
                      <TextField label="Cover Depth (m)" type="number" value={culvertCoverDepth} onChange={e => setCulvertCoverDepth(Number(e.target.value))} size="small" fullWidth helperText="Backfill height above pipe crown" />
                    </Grid>
                  </Grid>

                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <TextField label="Side Clearance (mm)" type="number" value={culvertSideClearance} onChange={e => setCulvertSideClearance(Number(e.target.value))} size="small" fullWidth helperText="Clearance space on each side" />
                    </Grid>
                    <Grid item xs={6}>
                      <TextField
                        select
                        label="Support Structure"
                        value={culvertEncasement}
                        onChange={e => setCulvertEncasement(e.target.value)}
                        size="small"
                        fullWidth
                      >
                        <MenuItem value="none">No Encasement (Bedding Only)</MenuItem>
                        <MenuItem value="cradle">180° Concrete Cradle (Class B)</MenuItem>
                        <MenuItem value="encased">360° Encasement (Class A)</MenuItem>
                      </TextField>
                    </Grid>
                  </Grid>
                </Card>
              </Grid>

              <Grid item xs={12} md={7}>
                <Card variant="outlined" sx={{ bgcolor: '#fafafa', p: 3, height: '100%', borderRadius: '10px', display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <Box sx={{ borderBottom: '1px solid #e2e8f0', pb: 1.5 }}>
                    <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold' }}>Trench & Concrete Volumes</Typography>
                    <Typography variant="caption" color="textSecondary">Computed based on standard trench geometry matching pipe OD: {calcDrainageCulvert().od} m</Typography>
                  </Box>

                  <Grid container spacing={2}>
                    <Grid item xs={4}>
                      <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
                        <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 'bold' }}>Trench Width</Typography>
                        <Typography variant="h5" sx={{ mt: 0.5, fontWeight: 'bold' }}>{calcDrainageCulvert().trenchW} m</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={4}>
                      <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
                        <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 'bold' }}>Trench Depth</Typography>
                        <Typography variant="h5" sx={{ mt: 0.5, fontWeight: 'bold' }}>{calcDrainageCulvert().trenchH} m</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={4}>
                      <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
                        <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 'bold' }}>Excavation Vol</Typography>
                        <Typography variant="h5" sx={{ mt: 0.5, fontWeight: 'bold', color: '#b91c1c' }}>{calcDrainageCulvert().excavVol} m³</Typography>
                      </Box>
                    </Grid>
                  </Grid>

                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center', border: '1px solid #e2e8f0', height: '100%' }}>
                        <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 'bold' }}>Backfill Soil Volume</Typography>
                        <Typography variant="h5" sx={{ mt: 0.5, fontWeight: 'bold', color: '#15803d' }}>{calcDrainageCulvert().backfillVol} m³</Typography>
                        <Typography variant="caption" color="textSecondary" sx={{ display: 'block', mt: 1 }}>Approx. {Math.ceil(Number(calcDrainageCulvert().backfillVol) * 1.6 / 10)} truck trips</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center', border: '1px solid #e2e8f0', height: '100%' }}>
                        <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 'bold' }}>Concrete Surround</Typography>
                        <Typography variant="h5" sx={{ mt: 0.5, fontWeight: 'bold', color: '#1a237e' }}>{calcDrainageCulvert().concreteVol} m³</Typography>
                        <Typography variant="caption" color="textSecondary" sx={{ display: 'block', mt: 1 }}>Est. Cost: {Number(calcDrainageCulvert().concreteCost).toLocaleString()} ZMW</Typography>
                      </Box>
                    </Grid>
                  </Grid>

                  {Number(calcDrainageCulvert().concreteVol) > 0 && (
                    <Box sx={{ bgcolor: '#eff6ff', p: 2.5, borderRadius: '8px', border: '1px solid #bfdbfe' }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: '#1e3a8a', mb: 1.5 }}>
                        Concrete Material Takeoff (Standard C20 / 1:2:4 Mix)
                      </Typography>
                      <Grid container spacing={2}>
                        <Grid item xs={4}>
                          <Typography variant="caption" color="textSecondary">Cement Bags (50kg)</Typography>
                          <Typography variant="subtitle1" sx={{ fontWeight: 'bold', color: '#1e3a8a' }}>{calcDrainageCulvert().cementBags} Bags</Typography>
                        </Grid>
                        <Grid item xs={4}>
                          <Typography variant="caption" color="textSecondary">Sand Volume</Typography>
                          <Typography variant="subtitle1" sx={{ fontWeight: 'bold', color: '#1e3a8a' }}>{calcDrainageCulvert().sandM3} m³</Typography>
                        </Grid>
                        <Grid item xs={4}>
                          <Typography variant="caption" color="textSecondary">Stone Volume</Typography>
                          <Typography variant="subtitle1" sx={{ fontWeight: 'bold', color: '#1e3a8a' }}>{calcDrainageCulvert().stoneM3} m³</Typography>
                        </Grid>
                      </Grid>
                    </Box>
                  )}

                  <ProfessionalNote>
                    Based on SABS 1200 DB standard specifications. Side clearance should range from 150mm to 350mm depending on pipe size to allow adequate soil compaction around the haunches.
                  </ProfessionalNote>
                </Card>
              </Grid>
            </Grid>
          )}
        </Box>
      )}

      {/* ----- TAB 10: CEILING ----- */}
      {activeTab === 10 && (
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Ceiling Installation (SABS 0147)</Typography>
            <StandardsBadge code="SABS 0147" description="Gypsum and fibre cement ceilings – fixing and finishing" />
          </Box>
          <Grid container spacing={4}>
            <Grid item xs={12} md={5}>
              <Card variant="outlined" sx={{ p: 2, borderRadius: '10px' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Ceiling Area</Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <TextField label="Room Length (m)" type="number" value={ceilLen} onChange={e => setCeilLen(Number(e.target.value))} size="small" fullWidth helperText="Length of ceiling area" />
                  <TextField label="Room Width (m)" type="number" value={ceilWid} onChange={e => setCeilWid(Number(e.target.value))} size="small" fullWidth helperText="Width of ceiling area" />
                  <TextField label="Board Area (m²)" type="number" value={ceilBoardArea} onChange={e => setCeilBoardArea(Number(e.target.value))} size="small" fullWidth helperText="Area per standard board (e.g., 1.2m×2.4m = 2.88m²)" />
                </Box>
              </Card>
            </Grid>
            <Grid item xs={12} md={7}>
              <Card variant="outlined" sx={{ bgcolor: '#fafafa', p: 3, height: '100%', borderRadius: '10px' }}>
                <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 2 }}>Ceiling Quantities</Typography>
                <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center', mb: 2 }}>
                  <Typography variant="body2" color="textSecondary">Ceiling Area</Typography>
                  <Typography variant="h5">{calcCeiling().area} m²</Typography>
                </Box>
                <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}>
                  <Typography variant="body2" color="textSecondary">Boards Required</Typography>
                  <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#1a237e' }}>{calcCeiling().boards}</Typography>
                </Box>
                <ProfessionalNote>
                  Add 5% for cutting and breakage. For suspended ceilings, also account for grid system and hangers.
                </ProfessionalNote>
              </Card>
            </Grid>
          </Grid>
        </Box>
      )}

      {/* ----- TAB 11: DRYWALL ----- */}
      {activeTab === 11 && (
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Drywall Partitioning (SABS 0147)</Typography>
            <StandardsBadge code="SABS 0147" description="Drywall framing and boarding – acoustic and fire ratings" />
          </Box>
          <Grid container spacing={4}>
            <Grid item xs={12} md={5}>
              <Card variant="outlined" sx={{ p: 2, borderRadius: '10px' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Wall Geometry</Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <TextField label="Wall Length (m)" type="number" value={drywallLen} onChange={e => setDrywallLen(Number(e.target.value))} size="small" fullWidth helperText="Total partition length" />
                  <TextField label="Wall Height (m)" type="number" value={drywallHt} onChange={e => setDrywallHt(Number(e.target.value))} size="small" fullWidth helperText="Ceiling height" />
                  <TextField label="Board Area (m²)" type="number" value={drywallBoardArea} onChange={e => setDrywallBoardArea(Number(e.target.value))} size="small" fullWidth helperText="Area per 4'×8' sheet (2.88m²)" />
                </Box>
              </Card>
            </Grid>
            <Grid item xs={12} md={7}>
              <Card variant="outlined" sx={{ bgcolor: '#fafafa', p: 3, height: '100%', borderRadius: '10px' }}>
                <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 2 }}>Drywall Quantities</Typography>
                <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center', mb: 2 }}>
                  <Typography variant="body2" color="textSecondary">Wall Area</Typography>
                  <Typography variant="h5">{calcDrywall().area} m²</Typography>
                </Box>
                <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}>
                  <Typography variant="body2" color="textSecondary">Sheets (4'×8')</Typography>
                  <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#1a237e' }}>{calcDrywall().sheets}</Typography>
                </Box>
                <ProfessionalNote>
                  Include framing studs, track, screws, and joint compound. Add 5‑10% for openings and waste.
                </ProfessionalNote>
              </Card>
            </Grid>
          </Grid>
        </Box>
      )}

      {/* ----- TAB 12: TILING ----- */}
      {activeTab === 12 && (
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Tiling & Floor Finishes (SABS 0196)</Typography>
            <StandardsBadge code="SABS 0196" description="Ceramic and porcelain tiles – fixing and grouting" />
          </Box>
          <Grid container spacing={4}>
            <Grid item xs={12} md={5}>
              <Card variant="outlined" sx={{ p: 2, borderRadius: '10px' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Floor Dimensions</Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <TextField label="Floor Length (m)" type="number" value={tileLen} onChange={e => setTileLen(Number(e.target.value))} size="small" fullWidth helperText="Length of floor area" />
                  <TextField label="Floor Width (m)" type="number" value={tileWid} onChange={e => setTileWid(Number(e.target.value))} size="small" fullWidth helperText="Width of floor area" />
                  <TextField label="Tile Size (cm)" type="number" value={tileSize} onChange={e => setTileSize(Number(e.target.value))} size="small" fullWidth helperText="Dimension of one tile (square or side)" />
                </Box>
              </Card>
            </Grid>
            <Grid item xs={12} md={7}>
              <Card variant="outlined" sx={{ bgcolor: '#fafafa', p: 3, height: '100%', borderRadius: '10px' }}>
                <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 2 }}>Tiling Quantities</Typography>
                <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center', mb: 2 }}>
                  <Typography variant="body2" color="textSecondary">Floor Area</Typography>
                  <Typography variant="h5">{calcTiling().area} m²</Typography>
                </Box>
                <Grid container spacing={2}>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Net Tiles</Typography><Typography variant="h6">{calcTiling().baseTiles.toLocaleString()}</Typography></Box></Grid>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">With 10% Waste</Typography><Typography variant="h6" sx={{ fontWeight: 'bold', color: '#b71c1c' }}>{calcTiling().total.toLocaleString()}</Typography></Box></Grid>
                </Grid>
                <ProfessionalNote>
                  Includes 10% for cutting, breakage, and pattern matching. For larger tiles, add 15%.
                </ProfessionalNote>
              </Card>
            </Grid>
          </Grid>
        </Box>
      )}

      {/* ----- TAB 13: CCTV ----- */}
      {activeTab === 13 && (
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>CCTV Coverage (SABS 0198)</Typography>
            <StandardsBadge code="SABS 0198" description="Closed‑circuit television systems – design and installation" />
          </Box>
          <Grid container spacing={4}>
            <Grid item xs={12} md={5}>
              <Card variant="outlined" sx={{ p: 2, borderRadius: '10px' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Site Parameters</Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <TextField label="Area Width (m)" type="number" value={cctvWidth} onChange={e => setCctvWidth(Number(e.target.value))} size="small" fullWidth helperText="Approximate site width" />
                  <TextField label="Camera FOV (deg)" type="number" value={cctvFov} onChange={e => setCctvFov(Number(e.target.value))} size="small" fullWidth helperText="Horizontal field of view (typical 90‑120°)" />
                  <TextField label="Resolution (MP)" type="number" value={cctvMp} onChange={e => setCctvMp(Number(e.target.value))} size="small" fullWidth disabled helperText="(For reference only)" />
                </Box>
              </Card>
            </Grid>
            <Grid item xs={12} md={7}>
              <Card variant="outlined" sx={{ bgcolor: '#fafafa', p: 3, height: '100%', borderRadius: '10px' }}>
                <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 2 }}>Camera Count</Typography>
                <Box sx={{ p: 3, bg: 'white', borderRadius: '8px', textAlign: 'center' }}>
                  <Typography variant="body2" color="textSecondary">Cameras Required</Typography>
                  <Typography variant="h2" sx={{ fontWeight: 'bold', color: '#1a237e' }}>{calcCCTV().cams}</Typography>
                  <Typography variant="caption" color="textSecondary">Based on 360° coverage with overlapping FOV</Typography>
                </Box>
                <ProfessionalNote>
                  Calculation assumes 360° coverage with overlapping fields. For areas with obstructions, increase count.
                </ProfessionalNote>
              </Card>
            </Grid>
          </Grid>
        </Box>
      )}

      {/* ----- TAB 14: CAD TAKEOFF & SCALE ----- */}
      {activeTab === 14 && (
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2, flexWrap: 'wrap' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Advanced CAD Takeoff & Material Metrology</Typography>
            <StandardsBadge code="ISO 5457 / SABS 920" description="Technical drawings, sheet scaling, and high-yield reinforcement steel" />
            <Box sx={{ ml: 'auto', display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
              <Button
                variant="contained"
                color="secondary"
                onClick={() => {
                  setSelectedRefMaterialId(null);
                  setOpenRefMaterialModal(true);
                }}
                startIcon={<Sparkles className="h-4 w-4" />}
                size="small"
                sx={{ textTransform: 'none', fontWeight: 'bold', borderRadius: '8px', px: 2, bgcolor: '#8b5cf6', '&:hover': { bgcolor: '#7c3aed' } }}
              >
                Takeoff Diagrams Overlay
              </Button>
              <Button
                variant="contained"
                color="primary"
                onClick={() => setOpenReferenceBrowser(true)}
                startIcon={<BookOpen className="h-4 w-4" />}
                size="small"
                sx={{ textTransform: 'none', fontWeight: 'bold', borderRadius: '8px', px: 2 }}
              >
                Reference Material Browser
              </Button>
            </Box>
          </Box>

          <ReferenceMaterialBrowser
            isOpen={openReferenceBrowser}
            onClose={() => setOpenReferenceBrowser(false)}
            onApplySlabDepth={handleApplySlabDepth}
            currentDepth={cadSlabThickness}
          />

          <ReferenceMaterialModal
            open={openRefMaterialModal}
            onClose={() => {
              setOpenRefMaterialModal(false);
              setSelectedRefMaterialId(null);
            }}
            onApplyParameter={handleApplyParameterFromModal}
            currentValue={cadSlabThickness}
            initialDiagramId={selectedRefMaterialId}
          />

          <Tabs
            value={cadMode}
            onChange={(e, v) => setCadMode(v)}
            textColor="primary"
            indicatorColor="primary"
            variant="fullWidth"
            sx={{ mb: 3, borderBottom: 1, borderColor: 'divider' }}
          >
            <Tab value="sheet" label="ISO Drawing Sizing & Plan Takeoff" />
            <Tab value="rebar" label="Reinforcement Steel Bar (Rebar) Takeoff" />
          </Tabs>

          {cadMode === 'sheet' ? (
            <Grid container spacing={3}>
              {/* Left Column: Takeoff Settings & Smart Recommendation Box */}
              <Grid item xs={12} md={4}>
                <Card variant="outlined" sx={{ p: 2, borderRadius: '10px', height: '100%', display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Takeoff Settings</Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <TextField label="Sheet Standard Size" select value={cadSheetSize} onChange={e => setCadSheetSize(e.target.value)} size="small" fullWidth>
                      <MenuItem value="A0">A0 (1189 × 841 mm)</MenuItem>
                      <MenuItem value="A1">A1 (841 × 594 mm)</MenuItem>
                      <MenuItem value="A2">A2 (594 × 420 mm)</MenuItem>
                      <MenuItem value="A3">A3 (420 × 297 mm)</MenuItem>
                      <MenuItem value="A4">A4 (297 × 210 mm)</MenuItem>
                    </TextField>
                    <TextField label="Scale Ratio (1 : X)" type="number" value={cadCustomScale} onChange={e => setCadCustomScale(Number(e.target.value))} size="small" fullWidth helperText="Drawing scale factor (e.g. 50, 100, 200)" />
                    <TextField label="Single Line Measurement (mm on sheet)" type="number" value={cadDrawingVal} onChange={e => setCadDrawingVal(Number(e.target.value))} size="small" fullWidth helperText="Measured distance on paper drawing" />
                    
                    <Divider sx={{ my: 0.5 }} />
                    <Typography variant="subtitle2" color="primary" sx={{ fontWeight: 'bold' }}>Polygonal Takeoff Coordinates</Typography>
                    <Box sx={{ mb: 0.5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      <Button variant="outlined" size="small" sx={{ fontSize: '0.6rem', py: 0.2 }} onClick={() => setCadPolygonPoints('20,20 320,20 320,170 20,170')}>Rectangle</Button>
                      <Button variant="outlined" size="small" sx={{ fontSize: '0.6rem', py: 0.2 }} onClick={() => setCadPolygonPoints('20,20 320,20 320,100 200,100 200,170 20,170')}>L-Shape</Button>
                      <Button variant="outlined" size="small" sx={{ fontSize: '0.6rem', py: 0.2 }} onClick={() => setCadPolygonPoints('20,70 120,70 120,20 220,20 220,70 320,70 320,140 20,140')}>T-Shape</Button>
                    </Box>
                    <TextField label="Polygon Nodes (x,y points)" multiline rows={2} value={cadPolygonPoints} onChange={e => setCadPolygonPoints(e.target.value)} size="small" fullWidth helperText="Space-separated X,Y coordinates in mm" />
                    
                    <Grid container spacing={1}>
                      <Grid item xs={6}><TextField label="Slab Depth (m)" type="number" value={cadSlabThickness} onChange={e => setCadSlabThickness(Number(e.target.value))} size="small" fullWidth /></Grid>
                      <Grid item xs={6}><TextField label="Wall Height (m)" type="number" value={cadWallHeight} onChange={e => setCadWallHeight(Number(e.target.value))} size="small" fullWidth /></Grid>
                    </Grid>
                    <Grid container spacing={1}>
                      <Grid item xs={6}>
                        <TextField
                          label="Concrete Mix Design"
                          select
                          value={cadConcreteMix}
                          onChange={e => setCadConcreteMix(e.target.value)}
                          size="small"
                          fullWidth
                        >
                          <MenuItem value="1:1:2">1:1:2 (C30 Pre-stressed)</MenuItem>
                          <MenuItem value="1:1.5:3">1:1.5:3 (C25 High Structural)</MenuItem>
                          <MenuItem value="1:2:4">1:2:4 (C20 General)</MenuItem>
                          <MenuItem value="1:3:6">1:3:6 (C15 Foundations)</MenuItem>
                        </TextField>
                      </Grid>
                      <Grid item xs={6}>
                        <TextField
                          label="Wall Style Standard"
                          select
                          value={cadWallStyle}
                          onChange={e => setCadWallStyle(e.target.value)}
                          size="small"
                          fullWidth
                        >
                          <MenuItem value="block_100mm">100mm Block (19/m²)</MenuItem>
                          <MenuItem value="block_150mm">150mm Block (13/m²)</MenuItem>
                          <MenuItem value="block_200mm">200mm Block (10/m²)</MenuItem>
                          <MenuItem value="brick_100mm">Single Skin Brick (50/m²)</MenuItem>
                          <MenuItem value="brick_200mm">Double Skin Brick (100/m²)</MenuItem>
                          <MenuItem value="brick_face_brick">Face Brickwork (65/m²)</MenuItem>
                        </TextField>
                      </Grid>
                    </Grid>

                    <Divider sx={{ my: 0.5 }} />
                    <TextField
                      label="Takeoff Description / Custom Keywords"
                      placeholder="e.g., concrete slab, face brickwork..."
                      value={takeoffNotes}
                      onChange={e => setTakeoffNotes(e.target.value)}
                      size="small"
                      fullWidth
                      helperText="Type terms to get automatic standard diagram recommendations"
                    />

                    {/* Smart Recommendation Pop-up inside Settings Column */}
                    {takeoffRecommendations.length > 0 && (
                      <Box sx={{ mt: 1, p: 1.5, bgcolor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                          <Sparkles className="h-4 w-4 text-emerald-600 animate-pulse" />
                          <Typography variant="caption" sx={{ fontWeight: 'bold', color: '#15803d', fontSize: '0.75rem' }}>
                            Smart Reference Recommendations
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                          {takeoffRecommendations.map(rec => (
                            <Box key={rec.id} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 1, bgcolor: '#ffffff', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                              <Box sx={{ minWidth: 0, mr: 1 }}>
                                <Typography variant="caption" sx={{ fontWeight: 'bold', display: 'block', color: '#1e293b', fontSize: '0.7rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {rec.title}
                                </Typography>
                                <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.6rem', display: 'block' }}>
                                  Category: {rec.category}
                                </Typography>
                              </Box>
                              <Button
                                size="small"
                                variant="outlined"
                                color="success"
                                onClick={() => {
                                  setSelectedRefMaterialId(rec.id);
                                  setOpenRefMaterialModal(true);
                                }}
                                sx={{ py: 0.2, px: 1, minWidth: 0, textTransform: 'none', fontSize: '0.65rem', fontWeight: 'bold' }}
                              >
                                View
                              </Button>
                            </Box>
                          ))}
                        </Box>
                      </Box>
                    )}
                  </Box>
                </Card>
              </Grid>

              {/* Middle Column: Ground Sizing & Material Estimates */}
              <Grid item xs={12} md={5}>
                <Card variant="outlined" sx={{ bgcolor: '#fafafa', p: 2.5, height: '100%', borderRadius: '10px' }}>
                  <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 1, fontSize: '1rem' }}>Ground Sizing & Material Estimates</Typography>
                  
                  <Grid container spacing={1.5} sx={{ mb: 2 }}>
                    <Grid item xs={4}><Box sx={{ p: 1, bg: 'white', border: '1px solid #e2e8f0', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" sx={{ fontSize: '0.7rem' }} color="textSecondary">Ground Dist</Typography><Typography variant="subtitle1" sx={{ fontWeight: 'bold', color: '#1a237e' }}>{calcImprovedScale().line_m} m</Typography></Box></Grid>
                    <Grid item xs={4}><Box sx={{ p: 1, bg: 'white', border: '1px solid #e2e8f0', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" sx={{ fontSize: '0.7rem' }} color="textSecondary">Takeoff Area</Typography><Typography variant="subtitle1" sx={{ fontWeight: 'bold', color: '#1b5e20' }}>{calcImprovedScale().polyArea_m2} m²</Typography></Box></Grid>
                    <Grid item xs={4}><Box sx={{ p: 1, bg: 'white', border: '1px solid #e2e8f0', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" sx={{ fontSize: '0.7rem' }} color="textSecondary">Perimeter</Typography><Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>{calcImprovedScale().polyPerim_m} m</Typography></Box></Grid>
                  </Grid>

                  {/* Polygonal Takeoff SVG Plotter */}
                  <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 'bold', display: 'block', mb: 1 }}>Takeoff Plan Boundary Preview (scaled to fit sheet bounds)</Typography>
                  <Box sx={{ bg: '#eceff1', p: 1.5, borderRadius: '8px', border: '1px dashed #cfd8dc', display: 'flex', justifyContent: 'center', mb: 2 }}>
                    <svg width="100%" height="150" viewBox={`0 0 ${calcImprovedScale().w_mm} ${calcImprovedScale().h_mm}`} style={{ border: '1px solid #b0bec5', backgroundColor: '#ffffff' }}>
                      <polygon points={cadPolygonPoints} fill="rgba(33, 150, 243, 0.25)" stroke="#1e88e5" strokeWidth="2" />
                      {calcImprovedScale().polyPoints.map((pt, idx) => (
                        <g key={idx}>
                          <circle cx={pt.x} cy={pt.y} r="4" fill="#d32f2f" />
                          <text x={pt.x + 5} y={pt.y - 5} fontSize="11" fill="#37474f" fontWeight="bold">P{idx + 1}({pt.x},{pt.y})</text>
                        </g>
                      ))}
                      {/* Sheet Frame Watermark */}
                      <text x="10" y={calcImprovedScale().h_mm - 10} fontSize="10" fill="#90a4ae">{cadSheetSize} SHEET ({calcImprovedScale().w_mm}mm x {calcImprovedScale().h_mm}mm) - SCALE 1:{cadCustomScale}</text>
                    </svg>
                  </Box>

                  <Grid container spacing={1.5}>
                    <Grid item xs={6}>
                      <Box sx={{ p: 1.5, bg: '#e8f5e9', border: '1px solid #a5d6a7', borderRadius: '8px', textAlign: 'center', height: '100%' }}>
                        <Typography variant="body2" sx={{ fontSize: '0.75rem' }} color="textSecondary">Slab Concrete Volume</Typography>
                        <Typography variant="subtitle1" sx={{ fontWeight: 'bold', color: '#1b5e20' }}>{calcImprovedScale().slabVol_m3} m³</Typography>
                        <Typography variant="caption" color="textSecondary" sx={{ fontSize: '0.65rem', display: 'block', mt: 0.5 }}>
                          ({calcImprovedScale().cementBags} Cement bags - Mix {calcImprovedScale().cadConcreteMix})
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ p: 1.5, bg: '#ffebee', border: '1px solid #ef9a9a', borderRadius: '8px', textAlign: 'center', height: '100%' }}>
                        <Typography variant="body2" sx={{ fontSize: '0.75rem' }} color="textSecondary">{calcImprovedScale().wallStyleLabel} Count</Typography>
                        <Typography variant="subtitle1" sx={{ fontWeight: 'bold', color: '#c2185b' }}>{calcImprovedScale().bricks.toLocaleString()} Pcs</Typography>
                        <Typography variant="caption" color="textSecondary" sx={{ fontSize: '0.65rem', display: 'block', mt: 0.5 }}>
                          ({calcImprovedScale().bricksPerM2} pcs/m² + 10% waste)
                        </Typography>
                      </Box>
                    </Grid>
                  </Grid>

                  <ProfessionalNote sx={{ mt: 1.5, p: 1 }}>
                    Slab Wet volume uses 1.54 multiplier for compaction. Masonry totals include 10% waste index.
                  </ProfessionalNote>
                </Card>
              </Grid>

              {/* Right Column: SABS/ZABS Standards Quick-Access Side-Pane */}
              <Grid item xs={12} md={3}>
                <Card variant="outlined" sx={{ p: 2, borderRadius: '10px', height: '100%', bgcolor: '#ffffff', display: 'flex', flexDirection: 'column' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5, borderBottom: '1px solid #e2e8f0', pb: 1 }}>
                    <Scale className="h-4 w-4 text-blue-600" />
                    <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: '#1e293b' }}>
                      SABS/ZABS Side-Pane
                    </Typography>
                  </Box>
                  <Typography variant="caption" color="textSecondary" sx={{ display: 'block', mb: 1.5, fontSize: '0.68rem', lineHeight: 1.3 }}>
                    Click standard thumbnails to expand and import specifications instantly.
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, overflowY: 'auto', flex: 1, pr: 0.5, maxHeight: '420px' }}>
                    {[
                      { id: 'civil-est-p25', title: 'Page 25 - Concrete Mixes', category: 'Concrete', src: '/civil estimates/CIVIL_ESTIMATE_2[1].pdf-image-025.png' },
                      { id: 'civil-est-p12', title: 'Page 12 - Brickwork Constants', category: 'Masonry', src: '/civil estimates/CIVIL_ESTIMATE_2[1].pdf-image-012.png' },
                      { id: 'civil-est-p11', title: 'Page 11 - SABS Rebar Weights', category: 'Concrete', src: '/civil estimates/CIVIL_ESTIMATE_2[1].pdf-image-011.png' },
                      { id: 'mortar-table', title: 'Mortar Consumption Rates', category: 'Masonry', src: '/images/mortar-table.png' },
                      { id: 'plaster-15mm', title: '15mm Plaster Standard', category: 'Plaster', src: '/images/plaster-15mm.png' }
                    ].map(item => (
                      <Box
                        key={item.id}
                        onClick={() => {
                          setSelectedRefMaterialId(item.id);
                          setOpenRefMaterialModal(true);
                        }}
                        sx={{
                          p: 1,
                          borderRadius: '8px',
                          border: '1px solid #e2e8f0',
                          cursor: 'pointer',
                          display: 'flex',
                          gap: 1.5,
                          alignItems: 'center',
                          bgcolor: '#f8fafc',
                          transition: 'all 0.2s',
                          '&:hover': {
                            borderColor: 'primary.main',
                            bgcolor: '#eff6ff',
                            transform: 'translateY(-1px)'
                          }
                        }}
                      >
                        <Box sx={{ width: '44px', height: '44px', bg: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', shrink: 0 }}>
                          <img
                            src={item.src}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                            onError={(e: any) => { e.target.src = "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?q=80&w=150&auto=format&fit=crop"; }}
                          />
                        </Box>
                        <Box sx={{ minWidth: 0, flex: 1 }}>
                          <Typography variant="caption" sx={{ fontWeight: 'bold', display: 'block', color: '#1e293b', fontSize: '0.7rem', lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.title}
                          </Typography>
                          <Chip
                            label={item.category}
                            size="small"
                            sx={{ height: '15px', fontSize: '0.55rem', fontWeight: 'bold', mt: 0.3, bgcolor: '#e2e8f0', color: '#475569' }}
                          />
                        </Box>
                      </Box>
                    ))}
                  </Box>
                </Card>
              </Grid>
            </Grid>
          ) : (
            <Grid container spacing={3}>
              {/* Left Column: Rebar Settings & Smart Recommendation Box */}
              <Grid item xs={12} md={4}>
                <Card variant="outlined" sx={{ p: 2, borderRadius: '10px', height: '100%', display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Rebar Sizing Parameters</Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <TextField
                      select
                      label="Bar Diameter (SABS 920)"
                      value={cadRebarDia}
                      onChange={e => setCadRebarDia(Number(e.target.value))}
                      size="small"
                      fullWidth
                      helperText="Standard structural bar diameter in mm"
                    >
                      <MenuItem value={8}>8 mm (stirrup / tie)</MenuItem>
                      <MenuItem value={10}>10 mm (slab mesh / secondary)</MenuItem>
                      <MenuItem value={12}>12 mm (slab mesh / primary beam)</MenuItem>
                      <MenuItem value={16}>16 mm (structural column / beam)</MenuItem>
                      <MenuItem value={20}>20 mm (heavy column)</MenuItem>
                      <MenuItem value={25}>25 mm (civil bridge / foundation)</MenuItem>
                      <MenuItem value={32}>32 mm (heavy load structural)</MenuItem>
                      <MenuItem value={40}>40 mm (specialized retaining wall)</MenuItem>
                    </TextField>

                    <TextField
                      label="Cut Length per Bar (m)"
                      type="number"
                      value={cadRebarTotalLength}
                      onChange={e => setCadRebarTotalLength(Number(e.target.value))}
                      size="small"
                      fullWidth
                      helperText="Exact single cut length"
                    />

                    <TextField
                      label="Quantity of Bars"
                      type="number"
                      value={cadRebarQty}
                      onChange={e => setCadRebarQty(Number(e.target.value))}
                      size="small"
                      fullWidth
                      helperText="Number of identical bars of this length"
                    />

                    <Divider sx={{ my: 0.5 }} />
                    <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: 'text.secondary' }}>Structural Presets</Typography>
                    <Box sx={{ display: 'flex', gap: 0.8, flexWrap: 'wrap' }}>
                      <Button variant="outlined" size="small" sx={{ fontSize: '0.6rem', py: 0.2 }} onClick={() => {
                        setCadRebarDia(10);
                        setCadRebarTotalLength(6.0);
                        setCadRebarQty(50);
                      }}>Y10 Slab Grid</Button>
                      <Button variant="outlined" size="small" sx={{ fontSize: '0.6rem', py: 0.2 }} onClick={() => {
                        setCadRebarDia(12);
                        setCadRebarTotalLength(12.0);
                        setCadRebarQty(20);
                      }}>Y12 Beam Main</Button>
                      <Button variant="outlined" size="small" sx={{ fontSize: '0.6rem', py: 0.2 }} onClick={() => {
                        setCadRebarDia(8);
                        setCadRebarTotalLength(1.4);
                        setCadRebarQty(120);
                      }}>Y8 Column Ties</Button>
                    </Box>

                    <Divider sx={{ my: 0.5 }} />
                    <TextField
                      label="Takeoff Description / Custom Keywords"
                      placeholder="e.g., steel reinforcement, Y12 bar, stirrup..."
                      value={takeoffNotes}
                      onChange={e => setTakeoffNotes(e.target.value)}
                      size="small"
                      fullWidth
                      helperText="Type terms to get automatic standard diagram recommendations"
                    />

                    {/* Smart Recommendation Pop-up inside Settings Column */}
                    {takeoffRecommendations.length > 0 && (
                      <Box sx={{ mt: 1, p: 1.5, bgcolor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                          <Sparkles className="h-4 w-4 text-emerald-600 animate-pulse" />
                          <Typography variant="caption" sx={{ fontWeight: 'bold', color: '#15803d', fontSize: '0.75rem' }}>
                            Smart Reference Recommendations
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                          {takeoffRecommendations.map(rec => (
                            <Box key={rec.id} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 1, bgcolor: '#ffffff', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                              <Box sx={{ minWidth: 0, mr: 1 }}>
                                <Typography variant="caption" sx={{ fontWeight: 'bold', display: 'block', color: '#1e293b', fontSize: '0.7rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {rec.title}
                                </Typography>
                                <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.6rem', display: 'block' }}>
                                  Category: {rec.category}
                                </Typography>
                              </Box>
                              <Button
                                size="small"
                                variant="outlined"
                                color="success"
                                onClick={() => {
                                  setSelectedRefMaterialId(rec.id);
                                  setOpenRefMaterialModal(true);
                                }}
                                sx={{ py: 0.2, px: 1, minWidth: 0, textTransform: 'none', fontSize: '0.65rem', fontWeight: 'bold' }}
                              >
                                View
                              </Button>
                            </Box>
                          ))}
                        </Box>
                      </Box>
                    )}
                  </Box>
                </Card>
              </Grid>

              {/* Middle Column: Rebar Takeoff Results */}
              <Grid item xs={12} md={5}>
                <Card variant="outlined" sx={{ bgcolor: '#fafafa', p: 2.5, height: '100%', borderRadius: '10px', display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <Box sx={{ borderBottom: '1px solid #e2e8f0', pb: 1 }}>
                    <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', fontSize: '1rem' }}>Rebar Takeoff Results</Typography>
                    <Typography variant="caption" color="textSecondary" sx={{ fontSize: '0.68rem' }}>Computed according to SABS 920 standards for steel mass calculations</Typography>
                  </Box>

                  <Grid container spacing={1.5}>
                    <Grid item xs={4}>
                      <Box sx={{ p: 1.5, bg: 'white', borderRadius: '8px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
                        <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 'bold', fontSize: '0.65rem' }}>Unit Weight</Typography>
                        <Typography variant="subtitle1" sx={{ mt: 0.5, fontWeight: 'bold' }}>{calcCadRebar().unitW} kg/m</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={4}>
                      <Box sx={{ p: 1.5, bg: 'white', borderRadius: '8px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
                        <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 'bold', fontSize: '0.65rem' }}>Total Length</Typography>
                        <Typography variant="subtitle1" sx={{ mt: 0.5, fontWeight: 'bold' }}>{calcCadRebar().totalLen} m</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={4}>
                      <Box sx={{ p: 1.5, bg: 'white', borderRadius: '8px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
                        <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 'bold', fontSize: '0.65rem' }}>Total Weight</Typography>
                        <Typography variant="subtitle1" sx={{ mt: 0.5, fontWeight: 'bold', color: '#1a237e' }}>{calcCadRebar().totalW} kg</Typography>
                      </Box>
                    </Grid>
                  </Grid>

                  {/* Corrugated Bar Visual preview */}
                  <Box sx={{ bg: '#f1f5f9', p: 1.5, borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                    <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 'bold', display: 'block', mb: 1 }}>Interactive SABS 920 Bar Cross‑Section Preview</Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <svg width="100%" height="45" style={{ background: '#ffffff', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                        <rect x="10" y="15" width="90%" height={Math.max(6, Math.min(22, cadRebarDia))} rx="4" fill="#64748b" stroke="#475569" strokeWidth="1" />
                        {Array.from({ length: 18 }).map((_, i) => (
                          <line
                            key={i}
                            x1={30 + i * 18}
                            y1={15}
                            x2={38 + i * 18}
                            y2={15 + Math.max(6, Math.min(22, cadRebarDia))}
                            stroke="#334155"
                            strokeWidth="2.5"
                          />
                        ))}
                        <text x="50%" y="28" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="bold">Y{cadRebarDia}</text>
                      </svg>
                    </Box>
                  </Box>

                  <Grid container spacing={1.5}>
                    <Grid item xs={6}>
                      <Box sx={{ p: 1.5, bg: '#f0fdf4', borderRadius: '8px', textAlign: 'center', border: '1px solid #bbf7d0', height: '100%' }}>
                        <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 'bold', fontSize: '0.68rem' }}>12m Commercial Stock Bars</Typography>
                        <Typography variant="subtitle1" sx={{ mt: 0.5, fontWeight: 'bold', color: '#166534' }}>{calcCadRebar().stockBars} Bars</Typography>
                        <Typography variant="caption" color="textSecondary" sx={{ fontSize: '0.6rem', display: 'block' }}>Standard 12m commercial lengths</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ p: 1.5, bg: '#eff6ff', borderRadius: '8px', textAlign: 'center', border: '1px solid #bfdbfe', height: '100%' }}>
                        <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 'bold', fontSize: '0.68rem' }}>Estimated Steel Cost</Typography>
                        <Typography variant="subtitle1" sx={{ mt: 0.5, fontWeight: 'bold', color: '#1e40af' }}>{Number(calcCadRebar().totalCost).toLocaleString()} ZMW</Typography>
                        <Typography variant="caption" color="textSecondary" sx={{ fontSize: '0.6rem', display: 'block' }}>At {steelKgCost} ZMW/kg rate</Typography>
                      </Box>
                    </Grid>
                  </Grid>

                  <ProfessionalNote sx={{ p: 1, mt: 0.5 }}>
                    D² / 162 yields the weight in kg/m matching SABS 920 standard requirements.
                  </ProfessionalNote>
                </Card>
              </Grid>

              {/* Right Column: SABS/ZABS Standards Quick-Access Side-Pane */}
              <Grid item xs={12} md={3}>
                <Card variant="outlined" sx={{ p: 2, borderRadius: '10px', height: '100%', bgcolor: '#ffffff', display: 'flex', flexDirection: 'column' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5, borderBottom: '1px solid #e2e8f0', pb: 1 }}>
                    <Scale className="h-4 w-4 text-blue-600" />
                    <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: '#1e293b' }}>
                      SABS/ZABS Side-Pane
                    </Typography>
                  </Box>
                  <Typography variant="caption" color="textSecondary" sx={{ display: 'block', mb: 1.5, fontSize: '0.68rem', lineHeight: 1.3 }}>
                    Click standard thumbnails to expand and import specifications instantly.
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, overflowY: 'auto', flex: 1, pr: 0.5, maxHeight: '420px' }}>
                    {[
                      { id: 'civil-est-p11', title: 'Page 11 - SABS Rebar Weights', category: 'Concrete', src: '/civil estimates/CIVIL_ESTIMATE_2[1].pdf-image-011.png' },
                      { id: 'civil-est-p10', title: 'Page 10 - Bar Bending Specs', category: 'Concrete', src: '/civil estimates/CIVIL_ESTIMATE_2[1].pdf-image-010.png' },
                      { id: 'civil-est-p25', title: 'Page 25 - Concrete Mixes', category: 'Concrete', src: '/civil estimates/CIVIL_ESTIMATE_2[1].pdf-image-025.png' },
                      { id: 'mortar-table', title: 'Mortar Consumption Rates', category: 'Masonry', src: '/images/mortar-table.png' },
                      { id: 'civil-est-p12', title: 'Page 12 - Brickwork Constants', category: 'Masonry', src: '/civil estimates/CIVIL_ESTIMATE_2[1].pdf-image-012.png' }
                    ].map(item => (
                      <Box
                        key={item.id}
                        onClick={() => {
                          setSelectedRefMaterialId(item.id);
                          setOpenRefMaterialModal(true);
                        }}
                        sx={{
                          p: 1,
                          borderRadius: '8px',
                          border: '1px solid #e2e8f0',
                          cursor: 'pointer',
                          display: 'flex',
                          gap: 1.5,
                          alignItems: 'center',
                          bgcolor: '#f8fafc',
                          transition: 'all 0.2s',
                          '&:hover': {
                            borderColor: 'primary.main',
                            bgcolor: '#eff6ff',
                            transform: 'translateY(-1px)'
                          }
                        }}
                      >
                        <Box sx={{ width: '44px', height: '44px', bg: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', shrink: 0 }}>
                          <img
                            src={item.src}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                            onError={(e: any) => { e.target.src = "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?q=80&w=150&auto=format&fit=crop"; }}
                          />
                        </Box>
                        <Box sx={{ minWidth: 0, flex: 1 }}>
                          <Typography variant="caption" sx={{ fontWeight: 'bold', display: 'block', color: '#1e293b', fontSize: '0.7rem', lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.title}
                          </Typography>
                          <Chip
                            label={item.category}
                            size="small"
                            sx={{ height: '15px', fontSize: '0.55rem', fontWeight: 'bold', mt: 0.3, bgcolor: '#e2e8f0', color: '#475569' }}
                          />
                        </Box>
                      </Box>
                    ))}
                  </Box>
                </Card>
              </Grid>
            </Grid>
          )}

          {/* ----- CAD CALCULATOR REFERENCED STANDARDS & DIAGRAMS PANEL ----- */}
          <Card id="cad-standards-reference-panel" variant="outlined" sx={{ mt: 4, borderRadius: '12px', border: '1px solid #bfdbfe', overflow: 'hidden' }}>
            <Box sx={{ bgcolor: '#eff6ff', px: 3, py: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #bfdbfe' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <BookOpen className="h-5 w-5 text-blue-600" />
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', color: '#1e3a8a' }}>
                  ZABS / SABS Civil Engineering Takeoff Standards & Reference Diagrams
                </Typography>
              </Box>
              <Chip label="Zambian Civil Estimates Reference" color="primary" size="small" sx={{ fontWeight: 'bold', fontSize: '0.7rem' }} />
            </Box>
            
            <CardContent sx={{ p: 3 }}>
              <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
                Click any of the standard specifications or reference diagram images below to instantly import them as parameters in your CAD Takeoff calculator!
              </Typography>

              <Grid container spacing={4}>
                {/* Tables & Constants */}
                <Grid item xs={12} md={7}>
                  <Box sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}>
                    <Tabs
                      value={refTab}
                      onChange={(e, v) => setRefTab(v)}
                      textColor="primary"
                      indicatorColor="primary"
                      variant="scrollable"
                      scrollButtons="auto"
                      sx={{ minHeight: '36px' }}
                    >
                      <Tab label="Concrete Mixes" sx={{ fontSize: '0.75rem', py: 1, minHeight: '36px' }} />
                      <Tab label="Blockmaking" sx={{ fontSize: '0.75rem', py: 1, minHeight: '36px' }} />
                      <Tab label="Brickwork Style" sx={{ fontSize: '0.75rem', py: 1, minHeight: '36px' }} />
                      <Tab label="Plaster & Screed" sx={{ fontSize: '0.75rem', py: 1, minHeight: '36px' }} />
                      <Tab label="Rebar Dia (SABS)" sx={{ fontSize: '0.75rem', py: 1, minHeight: '36px' }} />
                    </Tabs>
                  </Box>

                  {refTab === 0 && (
                    <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: '8px' }}>
                      <Table size="small">
                        <TableHead sx={{ bgcolor: '#f8fafc' }}>
                          <TableRow>
                            <TableCell sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>Mix Ratio</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>Cement (Bags/m³)</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>Sand (m³)</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>Stone (m³)</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>Action</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          <TableRow hover>
                            <TableCell sx={{ fontSize: '0.75rem' }}><strong>1:1:2 (C30)</strong><br/><span style={{fontSize: '10px', color: '#64748b'}}>Pre-stressed</span></TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>10.2 Bags</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.425 m³</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>1.033 m³</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>
                              <Button variant="contained" size="small" sx={{ fontSize: '0.65rem', py: 0.5 }} onClick={() => handleApplyConcreteMix('1:1:2')}>Apply</Button>
                            </TableCell>
                          </TableRow>
                          <TableRow hover>
                            <TableCell sx={{ fontSize: '0.75rem' }}><strong>1:1.5:3 (C25)</strong><br/><span style={{fontSize: '10px', color: '#64748b'}}>High structural</span></TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>8.6 Bags</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.469 m³</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>1.067 m³</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>
                              <Button variant="contained" size="small" sx={{ fontSize: '0.65rem', py: 0.5 }} onClick={() => handleApplyConcreteMix('1:1.5:3')}>Apply</Button>
                            </TableCell>
                          </TableRow>
                          <TableRow hover>
                            <TableCell sx={{ fontSize: '0.75rem' }}><strong>1:2:4 (C20)</strong><br/><span style={{fontSize: '10px', color: '#64748b'}}>General structural</span></TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>7.6 Bags</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.500 m³</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>1.100 m³</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>
                              <Button variant="contained" size="small" sx={{ fontSize: '0.65rem', py: 0.5 }} onClick={() => handleApplyConcreteMix('1:2:4')}>Apply</Button>
                            </TableCell>
                          </TableRow>
                          <TableRow hover>
                            <TableCell sx={{ fontSize: '0.75rem' }}><strong>1:3:6 (C15)</strong><br/><span style={{fontSize: '10px', color: '#64748b'}}>Mass foundations</span></TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>5.1 Bags</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.526 m³</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>1.158 m³</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>
                              <Button variant="contained" size="small" sx={{ fontSize: '0.65rem', py: 0.5 }} onClick={() => handleApplyConcreteMix('1:3:6')}>Apply</Button>
                            </TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </TableContainer>
                  )}

                  {refTab === 1 && (
                    <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: '8px' }}>
                      <Table size="small">
                        <TableHead sx={{ bgcolor: '#f8fafc' }}>
                          <TableRow>
                            <TableCell sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>Block Type</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>Blocks/m²</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>Cement (Bags/10)</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>Sand (m³/10)</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>Action</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          <TableRow hover>
                            <TableCell sx={{ fontSize: '0.75rem' }}><strong>100mm Block</strong><br/><span style={{fontSize: '10px', color: '#64748b'}}>Partition wall</span></TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>19 pcs</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>1.20 Bags</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.120 m³</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>
                              <Button variant="contained" size="small" sx={{ fontSize: '0.65rem', py: 0.5 }} onClick={() => handleApplyWallStyle('block_100mm')}>Apply</Button>
                            </TableCell>
                          </TableRow>
                          <TableRow hover>
                            <TableCell sx={{ fontSize: '0.75rem' }}><strong>150mm Block</strong><br/><span style={{fontSize: '10px', color: '#64748b'}}>Standard outer</span></TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>13 pcs</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>1.20 Bags</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.200 m³</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>
                              <Button variant="contained" size="small" sx={{ fontSize: '0.65rem', py: 0.5 }} onClick={() => handleApplyWallStyle('block_150mm')}>Apply</Button>
                            </TableCell>
                          </TableRow>
                          <TableRow hover>
                            <TableCell sx={{ fontSize: '0.75rem' }}><strong>200mm Block</strong><br/><span style={{fontSize: '10px', color: '#64748b'}}>Load bearing</span></TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>10 pcs</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>1.20 Bags</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.200 m³</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>
                              <Button variant="contained" size="small" sx={{ fontSize: '0.65rem', py: 0.5 }} onClick={() => handleApplyWallStyle('block_200mm')}>Apply</Button>
                            </TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </TableContainer>
                  )}

                  {refTab === 2 && (
                    <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: '8px' }}>
                      <Table size="small">
                        <TableHead sx={{ bgcolor: '#f8fafc' }}>
                          <TableRow>
                            <TableCell sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>Wall Style</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>Bricks/m²</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>Cement (Bags/m²)</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>Sand (m³/m²)</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>Action</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          <TableRow hover>
                            <TableCell sx={{ fontSize: '0.75rem' }}><strong>Single Skin (100mm)</strong><br/><span style={{fontSize: '10px', color: '#64748b'}}>Standard brick partition</span></TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>50 pcs</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.15 Bags</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.023 m³</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>
                              <Button variant="contained" size="small" sx={{ fontSize: '0.65rem', py: 0.5 }} onClick={() => handleApplyWallStyle('brick_100mm')}>Apply</Button>
                            </TableCell>
                          </TableRow>
                          <TableRow hover>
                            <TableCell sx={{ fontSize: '0.75rem' }}><strong>Double Skin (200mm)</strong><br/><span style={{fontSize: '10px', color: '#64748b'}}>Load-bearing brick boundary</span></TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>100 pcs</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.32 Bags</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.059 m³</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>
                              <Button variant="contained" size="small" sx={{ fontSize: '0.65rem', py: 0.5 }} onClick={() => handleApplyWallStyle('brick_200mm')}>Apply</Button>
                            </TableCell>
                          </TableRow>
                          <TableRow hover>
                            <TableCell sx={{ fontSize: '0.75rem' }}><strong>Face Brickwork</strong><br/><span style={{fontSize: '10px', color: '#64748b'}}>Exterior decorative face</span></TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>65 pcs</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.15 Bags</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.023 m³</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>
                              <Button variant="contained" size="small" sx={{ fontSize: '0.65rem', py: 0.5 }} onClick={() => handleApplyWallStyle('brick_face_brick')}>Apply</Button>
                            </TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </TableContainer>
                  )}

                  {refTab === 3 && (
                    <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: '8px' }}>
                      <Table size="small">
                        <TableHead sx={{ bgcolor: '#f8fafc' }}>
                          <TableRow>
                            <TableCell sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>Thickness / Ratio</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>Cement (Bags/m²)</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>Sand (m³/m²)</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>Depth (m)</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>Action</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          <TableRow hover>
                            <TableCell sx={{ fontSize: '0.75rem' }}><strong>13mm Plaster 1:4</strong></TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.15 Bags</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.020 m³</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.013 m</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>
                              <Button variant="contained" size="small" sx={{ fontSize: '0.65rem', py: 0.5 }} onClick={() => handleApplySlabDepth(0.013)}>Apply Depth</Button>
                            </TableCell>
                          </TableRow>
                          <TableRow hover>
                            <TableCell sx={{ fontSize: '0.75rem' }}><strong>15mm Plaster 1:3</strong></TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.21 Bags</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.022 m³</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.015 m</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>
                              <Button variant="contained" size="small" sx={{ fontSize: '0.65rem', py: 0.5 }} onClick={() => handleApplySlabDepth(0.015)}>Apply Depth</Button>
                            </TableCell>
                          </TableRow>
                          <TableRow hover>
                            <TableCell sx={{ fontSize: '0.75rem' }}><strong>20mm Plaster 1:4</strong></TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.23 Bags</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.031 m³</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.020 m</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>
                              <Button variant="contained" size="small" sx={{ fontSize: '0.65rem', py: 0.5 }} onClick={() => handleApplySlabDepth(0.020)}>Apply Depth</Button>
                            </TableCell>
                          </TableRow>
                          <TableRow hover>
                            <TableCell sx={{ fontSize: '0.75rem' }}><strong>30mm Screed 1:3</strong></TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.36 Bags</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.038 m³</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.030 m</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>
                              <Button variant="contained" size="small" sx={{ fontSize: '0.65rem', py: 0.5 }} onClick={() => handleApplySlabDepth(0.030)}>Apply Depth</Button>
                            </TableCell>
                          </TableRow>
                          <TableRow hover>
                            <TableCell sx={{ fontSize: '0.75rem' }}><strong>40mm Screed 1:4</strong></TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.44 Bags</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.058 m³</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>0.040 m</TableCell>
                            <TableCell sx={{ fontSize: '0.75rem' }}>
                              <Button variant="contained" size="small" sx={{ fontSize: '0.65rem', py: 0.5 }} onClick={() => handleApplySlabDepth(0.040)}>Apply Depth</Button>
                            </TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </TableContainer>
                  )}

                  {refTab === 4 && (
                    <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: '8px' }}>
                      <Table size="small">
                        <TableHead sx={{ bgcolor: '#f8fafc' }}>
                          <TableRow>
                            <TableCell sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>Diameter</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>Unit Weight (kg/m)</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>Tying Wire %</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>Action</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {Object.keys(steelWeights).map((key) => {
                            const val = steelWeights[key];
                            const numDia = parseInt(key);
                            return (
                              <TableRow key={key} hover>
                                <TableCell sx={{ fontSize: '0.75rem' }}><strong>Y{key}</strong></TableCell>
                                <TableCell sx={{ fontSize: '0.75rem' }}>{val.weight} kg/m</TableCell>
                                <TableCell sx={{ fontSize: '0.75rem' }}>{(val.tyingWire * 100).toFixed(0)}%</TableCell>
                                <TableCell sx={{ fontSize: '0.75rem' }}>
                                  <Button variant="contained" size="small" sx={{ fontSize: '0.65rem', py: 0.5 }} onClick={() => handleApplyRebarDia(numDia)}>Apply Dia</Button>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  )}
                </Grid>

                {/* Diagrams */}
                <Grid item xs={12} md={5}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <Box>
                      <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                        <span>🖼️ Interactive Plaster Thickness Diagrams</span>
                        <Tooltip title="Click any diagram to instantly apply its standard thickness to the CAD calculator depth!">
                          <Info className="h-4 w-4 text-blue-500 cursor-pointer" />
                        </Tooltip>
                      </Typography>
                      <Typography variant="caption" color="textSecondary" sx={{ mb: 1.5, display: 'block' }}>
                        Click a diagram below to set CAD Slab/Plaster Depth:
                      </Typography>
                      
                      <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', justifyContent: 'space-between' }}>
                        <Tooltip title="Click to set CAD depth to 12mm (0.012m)">
                          <Box 
                            onClick={() => handleApplySlabDepth(0.012)}
                            sx={{ 
                              textAlign: 'center', 
                              p: 1, 
                              border: cadSlabThickness === 0.012 ? '2px solid #3b82f6' : '1px solid #e2e8f0',
                              borderRadius: '8px', 
                              cursor: 'pointer',
                              bgcolor: cadSlabThickness === 0.012 ? '#eff6ff' : 'white',
                              transition: 'all 0.2s',
                              flex: '1 1 28%',
                              '&:hover': { transform: 'scale(1.03)', borderColor: '#3b82f6' }
                            }}
                          >
                            <img src="/images/plaster-12mm.png" alt="12mm plaster" style={{ width: '100%', height: '55px', objectFit: 'contain', borderRadius: '4px' }} referrerPolicy="no-referrer" />
                            <Typography variant="caption" sx={{ display: 'block', mt: 0.5, fontWeight: 'bold', fontSize: '0.65rem' }}>12mm Plaster</Typography>
                          </Box>
                        </Tooltip>

                        <Tooltip title="Click to set CAD depth to 15mm (0.015m)">
                          <Box 
                            onClick={() => handleApplySlabDepth(0.015)}
                            sx={{ 
                              textAlign: 'center', 
                              p: 1, 
                              border: cadSlabThickness === 0.015 ? '2px solid #3b82f6' : '1px solid #e2e8f0',
                              borderRadius: '8px', 
                              cursor: 'pointer',
                              bgcolor: cadSlabThickness === 0.015 ? '#eff6ff' : 'white',
                              transition: 'all 0.2s',
                              flex: '1 1 28%',
                              '&:hover': { transform: 'scale(1.03)', borderColor: '#3b82f6' }
                            }}
                          >
                            <img src="/images/plaster-15mm.png" alt="15mm plaster" style={{ width: '100%', height: '55px', objectFit: 'contain', borderRadius: '4px' }} referrerPolicy="no-referrer" />
                            <Typography variant="caption" sx={{ display: 'block', mt: 0.5, fontWeight: 'bold', fontSize: '0.65rem' }}>15mm Plaster</Typography>
                          </Box>
                        </Tooltip>

                        <Tooltip title="Click to set CAD depth to 20mm (0.020m)">
                          <Box 
                            onClick={() => handleApplySlabDepth(0.020)}
                            sx={{ 
                              textAlign: 'center', 
                              p: 1, 
                              border: cadSlabThickness === 0.020 ? '2px solid #3b82f6' : '1px solid #e2e8f0',
                              borderRadius: '8px', 
                              cursor: 'pointer',
                              bgcolor: cadSlabThickness === 0.020 ? '#eff6ff' : 'white',
                              transition: 'all 0.2s',
                              flex: '1 1 28%',
                              '&:hover': { transform: 'scale(1.03)', borderColor: '#3b82f6' }
                            }}
                          >
                            <img src="/images/plaster-20mm.png" alt="20mm plaster" style={{ width: '100%', height: '55px', objectFit: 'contain', borderRadius: '4px' }} referrerPolicy="no-referrer" />
                            <Typography variant="caption" sx={{ display: 'block', mt: 0.5, fontWeight: 'bold', fontSize: '0.65rem' }}>20mm Plaster</Typography>
                          </Box>
                        </Tooltip>
                      </Box>
                    </Box>

                    <Divider />

                    <Box>
                      <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                        <span>📋 Zambian Mortar Mix Standard Reference</span>
                      </Typography>
                      <Box sx={{ border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden', bg: '#f8fafc', p: 1 }}>
                        <img 
                          src="/images/mortar-table.png" 
                          alt="Mortar table" 
                          style={{ width: '100%', height: 'auto', maxHeight: '180px', objectFit: 'contain', borderRadius: '4px' }} 
                          referrerPolicy="no-referrer"
                        />
                      </Box>
                      <Typography variant="caption" color="textSecondary" sx={{ display: 'block', mt: 0.5, fontStyle: 'italic', fontSize: '0.65rem', textAlign: 'center' }}>
                        ZABS standard cement-to-sand volumetric mix table for mortar and plaster
                      </Typography>
                    </Box>
                  </Box>
                </Grid>
              </Grid>

              {refAlert && (
                <Alert severity="success" sx={{ mt: 3, py: 0.5, fontSize: '0.75rem', borderRadius: '8px' }} icon={<Sparkles className="h-4 w-4 text-emerald-500" />}>
                  {refAlert}
                </Alert>
              )}
            </CardContent>
          </Card>
        </Box>
      )}

      {/* ----- TAB 15: UTM ----- */}
      {activeTab === 15 && (
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>UTM to WGS84 (Zambia)</Typography>
            <StandardsBadge code="WGS84 / UTM" description="Universal Transverse Mercator projection for Zambia" />
          </Box>
          <Grid container spacing={4}>
            <Grid item xs={12} md={5}>
              <Card variant="outlined" sx={{ p: 2, borderRadius: '10px' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>UTM Coordinates</Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <TextField label="UTM Zone" select value={utmZone} onChange={e => setUtmZone(e.target.value)} size="small" fullWidth>
                    <MenuItem value="35S">35S (Lusaka/West)</MenuItem>
                    <MenuItem value="36S">36S (Eastern)</MenuItem>
                  </TextField>
                  <TextField label="Easting (m)" type="number" value={utmEasting} onChange={e => setUtmEasting(Number(e.target.value))} size="small" fullWidth helperText="Eastern coordinate" />
                  <TextField label="Northing (m)" type="number" value={utmNorthing} onChange={e => setUtmNorthing(Number(e.target.value))} size="small" fullWidth helperText="Northern coordinate" />
                  <Button variant="outlined" size="small" onClick={() => { setUtmEasting(639000); setUtmNorthing(8294000); setUtmZone('35S'); }} startIcon={<RefreshCw size={16} />}>Reset</Button>
                </Box>
              </Card>
            </Grid>
            <Grid item xs={12} md={7}>
              <Card variant="outlined" sx={{ bgcolor: '#fafafa', p: 3, height: '100%', borderRadius: '10px' }}>
                <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 2 }}>WGS84 Lat/Long</Typography>
                <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center', mb: 2 }}>
                  <Typography variant="body2" color="textSecondary">Latitude</Typography>
                  <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#1a237e' }}>{calcUtm().lat}° S</Typography>
                </Box>
                <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}>
                  <Typography variant="body2" color="textSecondary">Longitude</Typography>
                  <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#1a237e' }}>{calcUtm().lng}° E</Typography>
                </Box>
                <ProfessionalNote>
                  Conversion uses simple projection approximation for central Zambia. For high precision, use official datum shift parameters.
                </ProfessionalNote>
              </Card>
            </Grid>
          </Grid>
        </Box>
      )}

      {/* ----- TAB 16: UNIT CONVERTER ----- */}
      {activeTab === 16 && (() => {
        const selectedOption = conversionOptions.find(o => o.id === convType) || conversionOptions[0];
        const filteredOptions = selectedCategory === 'All' 
          ? conversionOptions 
          : conversionOptions.filter(o => o.category === selectedCategory);

        const categoriesConfig = [
          'All',
          'Length / Distance',
          'Area',
          'Volume / Capacity',
          'Weight / Mass',
          'Pressure / Stress',
          'Temperature',
          'Power',
          'Thermal Resistance',
          'Hydraulic Flow & Pressure',
          'Force & Torque',
          'Density & Specific Gravity',
          'Thermal Conductivity'
        ];

        const renderCategoryIcon = (name: string) => {
          switch (name) {
            case 'All': return <Calculator size={14} />;
            case 'Length / Distance': return <Ruler size={14} />;
            case 'Area': return <Grid3X3 size={14} />;
            case 'Volume / Capacity': return <Droplets size={14} />;
            case 'Weight / Mass': return <Scale size={14} />;
            case 'Pressure / Stress': return <Gauge size={14} />;
            case 'Temperature': return <Thermometer size={14} />;
            case 'Power': return <Zap size={14} />;
            case 'Thermal Resistance': return <Thermometer size={14} />;
            case 'Hydraulic Flow & Pressure': return <Droplets size={14} />;
            case 'Force & Torque': return <Hammer size={14} />;
            case 'Density & Specific Gravity': return <Scale size={14} />;
            case 'Thermal Conductivity': return <Zap size={14} />;
            default: return null;
          }
        };

        return (
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Metrology Unit Converter</Typography>
              <StandardsBadge code="SI / Imperial" description="Common engineering unit conversions" />
            </Box>
            <Grid container spacing={3}>
              <Grid item xs={12} md={5}>
                <Card variant="outlined" sx={{ p: 3, borderRadius: '10px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)' }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Conversion Settings</Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                    
                    {/* Searchable Category Dropdown */}
                    <Box>
                      <Typography variant="caption" color="textSecondary" sx={{ fontWeight: '600', display: 'block', mb: 1 }}>
                        Conversion Category (Searchable Dropdown)
                      </Typography>
                      <Autocomplete
                        options={categoriesConfig}
                        value={selectedCategory}
                        onChange={(event, newValue) => {
                          if (newValue) {
                            setSelectedCategory(newValue);
                            const filtered = newValue === 'All' 
                              ? conversionOptions 
                              : conversionOptions.filter(o => o.category === newValue);
                            if (filtered.length > 0 && !filtered.some(o => o.id === convType)) {
                              setConvType(filtered[0].id);
                            }
                          }
                        }}
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            label="Search & Select Category"
                            size="small"
                            fullWidth
                            placeholder="Type category name..."
                          />
                        )}
                        sx={{ bgcolor: 'white' }}
                      />
                    </Box>

                    {/* Category quick filter chips */}
                    <Box>
                      <Typography variant="caption" color="textSecondary" sx={{ fontWeight: '600', display: 'block', mb: 1 }}>
                        Or Quick Filter by Chip
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', maxMaxHeight: 120, overflowY: 'auto' }}>
                        {categoriesConfig.map((cat) => (
                          <Chip
                            key={cat}
                            icon={renderCategoryIcon(cat) || undefined}
                            label={cat}
                            onClick={() => {
                              setSelectedCategory(cat);
                              const filtered = cat === 'All' 
                                ? conversionOptions 
                                : conversionOptions.filter(o => o.category === cat);
                              if (filtered.length > 0 && !filtered.some(o => o.id === convType)) {
                                setConvType(filtered[0].id);
                              }
                            }}
                            color={selectedCategory === cat ? "primary" : "default"}
                            variant={selectedCategory === cat ? "filled" : "outlined"}
                            size="small"
                            sx={{ cursor: 'pointer', py: 1.5 }}
                          />
                        ))}
                      </Box>
                    </Box>

                    {/* Searchable Autocomplete Select */}
                    <Box>
                      <Typography variant="caption" color="textSecondary" sx={{ fontWeight: '600', display: 'block', mb: 1 }}>
                        Conversion Type (Searchable)
                      </Typography>
                      <Autocomplete
                        options={filteredOptions}
                        groupBy={(option) => option.category}
                        getOptionLabel={(option) => option.label}
                        value={selectedOption}
                        onChange={(event, newValue) => {
                          if (newValue) {
                            setConvType(newValue.id);
                          }
                        }}
                        isOptionEqualToValue={(option, value) => option.id === value.id}
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            label="Select or Type Conversion"
                            size="small"
                            fullWidth
                            placeholder="Type unit (e.g. Meter, PSI, kW...)"
                          />
                        )}
                        sx={{ bgcolor: 'white' }}
                      />
                    </Box>

                    {/* Numeric Value Input with dynamic end adornment */}
                    <Box>
                      <Typography variant="caption" color="textSecondary" sx={{ fontWeight: '600', display: 'block', mb: 1 }}>
                        Value to Convert
                      </Typography>
                      <TextField
                        type="number"
                        value={convVal}
                        onChange={e => setConvVal(Number(e.target.value))}
                        size="small"
                        fullWidth
                        placeholder="Enter numerical value..."
                        slotProps={{
                          input: {
                            endAdornment: (
                              <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 'bold', mr: 1 }}>
                                {selectedOption.unitFrom}
                              </Typography>
                            )
                          }
                        }}
                      />
                    </Box>

                  </Box>
                </Card>
              </Grid>

              <Grid item xs={12} md={7}>
                <Card variant="outlined" sx={{ bgcolor: '#f8fafc', p: 3, borderRadius: '10px', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', p: 2, bg: 'white', borderRadius: '8px', border: '1px solid #e2e8f0', mb: 3 }}>
                    <Typography variant="caption" color="textSecondary" sx={{ textTransform: 'uppercase', letterSpacing: 1.5, fontWeight: 'bold' }}>
                      Live Conversion Result
                    </Typography>
                    <Typography variant="h3" sx={{ fontWeight: 'bold', color: '#1e293b', my: 2, fontSize: { xs: '1.75rem', sm: '2.25rem', md: '2.5rem' } }}>
                      {performUnitConversion()}
                    </Typography>
                    <Chip 
                      label={`Formula: ${selectedOption.formula}`} 
                      size="small" 
                      variant="outlined" 
                      color="secondary"
                      sx={{ fontWeight: '500', bgcolor: '#f8fafc' }} 
                    />
                  </Box>

                  <Box>
                    <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1.5, color: '#475569', display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Activity size={16} /> Quick Reference Scale ({selectedOption.unitFrom} → {selectedOption.unitTo})
                    </Typography>
                    <Grid container spacing={1.5}>
                      {[1, 5, 10, 25, 50, 100, 500, 1000].map((refValue) => {
                        const res = selectedOption.convert(refValue);
                        return (
                          <Grid item xs={6} sm={3} key={refValue}>
                            <Box sx={{ p: 1.2, bgcolor: 'white', borderRadius: '6px', border: '1px solid #f1f5f9', textAlign: 'center', transition: 'all 0.2s', '&:hover': { transform: 'translateY(-2px)', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)', borderColor: '#cbd5e1' } }}>
                              <Typography variant="caption" sx={{ color: '#64748b', display: 'block', fontWeight: '500' }}>
                                {refValue} {selectedOption.unitFrom}
                              </Typography>
                              <Typography variant="body2" sx={{ fontWeight: '700', color: '#0f172a' }}>
                                {Number(res.toFixed(3)).toLocaleString(undefined, { maximumFractionDigits: 3 })} {selectedOption.unitTo}
                              </Typography>
                            </Box>
                          </Grid>
                        );
                      })}
                    </Grid>
                  </Box>

                  <Box sx={{ mt: 3 }}>
                    <ProfessionalNote>
                      Conversion uses high-precision constants aligned with SI and NIST metrology guidelines. Always verify calibration settings before critical execution.
                    </ProfessionalNote>
                  </Box>
                </Card>
              </Grid>
            </Grid>
          </Box>
        );
      })()}

      {/* ----- TAB 17: COST SUMMARY ----- */}
      {activeTab === 17 && (() => {
        const costData = getCombinedCost();
        return (
          <Box>
            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, justifyContent: 'space-between', alignItems: { xs: 'flex-start', md: 'center' }, gap: 2, mb: 3 }}>
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Project Cost Takeoff (BOQ)</Typography>
                <StandardsBadge code="SABS / ZABS BOQ" description="Standards-compliant Bill of Quantities estimation" />
              </Box>
              
              <Stack direction="row" spacing={1.5} sx={{ width: { xs: '100%', md: 'auto' }, alignItems: 'center', flexWrap: 'wrap' }}>
                <Typography variant="body2" color="textSecondary" sx={{ fontWeight: 'bold' }}>Currency:</Typography>
                <Button 
                  variant={currency === 'ZMW' ? 'contained' : 'outlined'} 
                  color="primary" 
                  size="small" 
                  onClick={() => setCurrency('ZMW')}
                  sx={{ borderRadius: '20px', px: 2 }}
                >
                  ZMW
                </Button>
                <Button 
                  variant={currency === 'USD' ? 'contained' : 'outlined'} 
                  color="primary" 
                  size="small" 
                  onClick={() => setCurrency('USD')}
                  sx={{ borderRadius: '20px', px: 2 }}
                >
                  USD
                </Button>
                {currency === 'USD' && (
                  <TextField
                    label="Rate (ZMW/$)"
                    type="number"
                    value={usdExchangeRate}
                    onChange={e => setUsdExchangeRate(Number(e.target.value))}
                    size="small"
                    sx={{ width: 100 }}
                  />
                )}
                <Button
                  variant="outlined"
                  color="inherit"
                  size="small"
                  onClick={handleResetToZero}
                  startIcon={<RotateCcw size={14} />}
                  sx={{ borderRadius: '20px', textTransform: 'none', fontWeight: 'bold' }}
                >
                  Reset to Zero
                </Button>
                <Button
                  variant="contained"
                  color="success"
                  size="small"
                  onClick={handleLoadSampleTakeoff}
                  startIcon={<Sparkles size={14} />}
                  sx={{ borderRadius: '20px', textTransform: 'none', fontWeight: 'bold' }}
                >
                  Load Sample
                </Button>
              </Stack>
            </Box>

            <Grid container spacing={4} sx={{ mb: 4 }}>
              <Grid item xs={12} md={7}>
                <Card variant="outlined" sx={{ p: 3, borderRadius: '10px' }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Unit Rates (Base ZMW)</Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={6} sm={4}><TextField label="Cement (per 50kg)" type="number" value={cementBagCost} onChange={e => setCementBagCost(Number(e.target.value))} size="small" fullWidth helperText="Market price in ZMW" /></Grid>
                    <Grid item xs={6} sm={4}><TextField label="Sand (per m³)" type="number" value={sandM3Cost} onChange={e => setSandM3Cost(Number(e.target.value))} size="small" fullWidth helperText="Market price in ZMW" /></Grid>
                    <Grid item xs={6} sm={4}><TextField label="Stone (per m³)" type="number" value={stoneM3Cost} onChange={e => setStoneM3Cost(Number(e.target.value))} size="small" fullWidth helperText="Market price in ZMW" /></Grid>
                    <Grid item xs={6} sm={4}><TextField label="Steel (per kg)" type="number" value={steelKgCost} onChange={e => setSteelKgCost(Number(e.target.value))} size="small" fullWidth helperText="Market price in ZMW" /></Grid>
                    <Grid item xs={6} sm={4}><TextField label="Brick (per unit)" type="number" value={brickUnitCost} onChange={e => setBrickUnitCost(Number(e.target.value))} size="small" fullWidth helperText="Market price in ZMW" /></Grid>
                    <Grid item xs={6} sm={4}><TextField label="Roof Sheet (unit)" type="number" value={roofingSheetCost} onChange={e => setRoofingSheetCost(Number(e.target.value))} size="small" fullWidth helperText="Market price in ZMW" /></Grid>
                    <Grid item xs={6} sm={4}><TextField label="Excavation (per m³)" type="number" value={excavationM3Cost} onChange={e => setExcavationM3Cost(Number(e.target.value))} size="small" fullWidth helperText="Labor/m³ rate in ZMW" /></Grid>
                    <Grid item xs={6} sm={4}><TextField label="Paint (per Litre)" type="number" value={paintLitreCost} onChange={e => setPaintLitreCost(Number(e.target.value))} size="small" fullWidth helperText="Market price in ZMW" /></Grid>
                    <Grid item xs={6} sm={4}><TextField label="Timber (per FBM)" type="number" value={timberFbmCost} onChange={e => setTimberFbmCost(Number(e.target.value))} size="small" fullWidth helperText="Market price in ZMW" /></Grid>
                    <Grid item xs={6} sm={4}><TextField label="Asphalt (per Tonne)" type="number" value={asphaltTonneCost} onChange={e => setAsphaltTonneCost(Number(e.target.value))} size="small" fullWidth helperText="Market price in ZMW" /></Grid>
                    <Grid item xs={6} sm={4}><TextField label="Pipe (per 6m Joint)" type="number" value={pipeJointCost} onChange={e => setPipeJointCost(Number(e.target.value))} size="small" fullWidth helperText="Market price in ZMW" /></Grid>
                    <Grid item xs={6} sm={4}><TextField label="Culvert Pipe (per m)" type="number" value={culvertPipeMeterCost} onChange={e => setCulvertPipeMeterCost(Number(e.target.value))} size="small" fullWidth helperText="Market price in ZMW" /></Grid>
                    <Grid item xs={6} sm={4}><TextField label="Ceiling (per Board)" type="number" value={ceilingBoardCost} onChange={e => setCeilingBoardCost(Number(e.target.value))} size="small" fullWidth helperText="Market price in ZMW" /></Grid>
                    <Grid item xs={6} sm={4}><TextField label="Drywall (per Sheet)" type="number" value={drywallSheetCost} onChange={e => setDrywallSheetCost(Number(e.target.value))} size="small" fullWidth helperText="Market price in ZMW" /></Grid>
                    <Grid item xs={6} sm={4}><TextField label="Tile (per Piece)" type="number" value={tileUnitCost} onChange={e => setTileUnitCost(Number(e.target.value))} size="small" fullWidth helperText="Market price in ZMW" /></Grid>
                    <Grid item xs={6} sm={4}><TextField label="CCTV Camera (unit)" type="number" value={cctvCamCost} onChange={e => setCctvCamCost(Number(e.target.value))} size="small" fullWidth helperText="Market price in ZMW" /></Grid>
                    <Grid item xs={12} sm={8}><TextField label="UTM Survey Point (unit)" type="number" value={surveyPointCost} onChange={e => setSurveyPointCost(Number(e.target.value))} size="small" fullWidth helperText="GPS/UTM setting-out service rate in ZMW" /></Grid>
                    <Grid item xs={6} sm={4}><TextField label="Tying Wire (per kg)" type="number" value={wireKgCost} onChange={e => setWireKgCost(Number(e.target.value))} size="small" fullWidth helperText="Market price per kg" /></Grid>
                  </Grid>
                </Card>
              </Grid>
              <Grid item xs={12} md={5}>
                <Card 
                  variant="outlined" 
                  sx={{ 
                    background: 'linear-gradient(135deg, #064e3b 0%, #022c22 100%)', 
                    color: 'white', 
                    p: 4, 
                    display: 'flex', 
                    flexDirection: 'column', 
                    justifyContent: 'center', 
                    borderRadius: '12px', 
                    height: '100%',
                    boxShadow: '0 10px 25px -5px rgba(2, 44, 34, 0.4), 0 8px 10px -6px rgba(2, 44, 34, 0.4)',
                    border: '1px solid #047857'
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                    <Typography variant="subtitle1" sx={{ opacity: 0.9, fontWeight: '500', textTransform: 'uppercase', letterSpacing: '1px', fontSize: '0.85rem' }}>
                      Estimated Total Budget
                    </Typography>
                    {Number(costData.grandTotal) === 0 && (
                      <Chip
                        size="small"
                        label="Clean Baseline (0.00)"
                        sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white', fontWeight: 'bold', fontSize: '0.65rem' }}
                      />
                    )}
                  </Box>
                  <Typography variant="h2" sx={{ fontWeight: '800', my: 2, color: '#34d399', textShadow: '0 2px 4px rgba(0,0,0,0.3)', fontSize: { xs: '2.25rem', sm: '2.75rem', md: '3rem' } }}>
                    {currency} {Number(costData.grandTotal).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Typography>
                  <Divider sx={{ bgcolor: 'rgba(255,255,255,0.15)', my: 2 }} />
                  <Typography variant="body2" sx={{ opacity: 0.85, mb: 2, lineHeight: 1.6 }}>
                    Comprehensive sum aggregated across concrete mixes, structural steel, brick masonry, site excavations, pipelines, roofing, internal finishes, and CAD scale takeoff.
                  </Typography>
                  <Box sx={{ bgcolor: 'rgba(255,255,255,0.08)', p: 1.5, borderRadius: '8px', mb: 2, border: '1px solid rgba(255,255,255,0.1)' }}>
                    <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 'bold', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                      <span>Active Exchange Rate:</span>
                      <span>1.00 USD = {usdExchangeRate.toFixed(2)} ZMW {isOfflineRate ? '(Offline Cached)' : '(Live Rate)'}</span>
                    </Typography>
                  </Box>
                  <Typography variant="caption" sx={{ opacity: 0.6, mt: 1, display: 'block', fontStyle: 'italic' }}>
                    * Values based on structural codes and standard compaction factors. Obtain dynamic supplier quotes before site works.
                  </Typography>
                </Card>
              </Grid>
            </Grid>

            {/* Save Estimate */}
            <Card variant="outlined" sx={{ p: 3, mb: 4, bgcolor: '#fafafa', borderRadius: '10px' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1.5 }}>Save / Load Estimates</Typography>
              {saveAlert && <Alert severity="success" sx={{ mb: 2 }}>Estimate saved locally!</Alert>}
              <Stack direction="row" spacing={2}>
                <TextField placeholder="Estimate name (e.g., Phase 1 Slab)" value={estimateName} onChange={e => setEstimateName(e.target.value)} size="small" fullWidth helperText="Give a descriptive name to store all takeoff parameters" />
                <Button variant="contained" color="primary" onClick={handleSaveEstimate} startIcon={<Save size={16} />}>Save</Button>
              </Stack>
            </Card>

            <Grid container spacing={4}>
              <Grid item xs={12} md={4}>
                <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2 }}>Saved Estimates</Typography>
                <Paper variant="outlined" sx={{ maxHeight: 420, overflow: 'auto', p: 1, borderRadius: '10px' }}>
                  {savedEstimates.length === 0 ? (
                    <Typography variant="body2" color="textSecondary" sx={{ p: 2, textAlign: 'center' }}>No saved estimates.</Typography>
                  ) : (
                    <Stack spacing={1}>
                      {savedEstimates.map(est => (
                        <Card key={est.id} variant="outlined" sx={{ p: 1.5, cursor: 'pointer', '&:hover': { bgcolor: '#f7fafc' }, borderRadius: '8px' }} onClick={() => handleLoadEstimate(est)}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Box><Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>{est.name}</Typography><Typography variant="caption" color="textSecondary">{est.date}</Typography></Box>
                            <IconButton size="small" color="error" onClick={(e) => { e.stopPropagation(); handleDeleteEstimate(est.id); }}><Trash size={14} /></IconButton>
                          </Box>
                        </Card>
                      ))}
                    </Stack>
                  )}
                </Paper>
              </Grid>
              <Grid item xs={12} md={8}>
                <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2 }}>Comprehensive Material & Works Takeoff Summary</Typography>
                <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: '10px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)' }}>
                  <Table>
                    <TableHead sx={{ bgcolor: '#f1f5f9' }}>
                      <TableRow>
                        <TableCell sx={{ fontWeight: '800', color: '#1e293b' }}>Material / Work Element</TableCell>
                        <TableCell align="right" sx={{ fontWeight: '800', color: '#1e293b' }}>Takeoff Qty</TableCell>
                        <TableCell align="right" sx={{ fontWeight: '800', color: '#1e293b' }}>Rate ({currency})</TableCell>
                        <TableCell align="right" sx={{ fontWeight: '800', color: '#1e293b' }}>Subtotal ({currency})</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {[
                        { name: 'Cement (50kg bags)', qty: costData.totalCementBags, rate: costData.rateCement, subtotal: costData.cementTotalCost },
                        { name: 'Sand (m³)', qty: costData.totalSandM3, rate: costData.rateSand, subtotal: costData.sandTotalCost, decimals: 2 },
                        { name: 'Stone (m³)', qty: costData.totalStoneM3, rate: costData.rateStone, subtotal: costData.stoneTotalCost, decimals: 2 },
                        { name: 'Steel Reinforcement (kg)', qty: costData.totalSteelKg, rate: costData.rateSteel, subtotal: costData.steelTotalCost, decimals: 2 },
                        { name: 'Bricks & Blocks (units)', qty: costData.totalBricksCount, rate: costData.rateBrick, subtotal: costData.brickTotalCost },
                        { name: 'Roofing Sheets (units)', qty: costData.totalRoofSheets, rate: costData.rateRoof, subtotal: costData.roofingTotalCost },
                        { name: 'Excavation & Earthworks (m³)', qty: costData.totalExcavationM3, rate: costData.rateExcav, subtotal: costData.excavationTotalCost, decimals: 2 },
                        { name: 'Paint (litres)', qty: costData.totalPaintLitres, rate: costData.ratePaint, subtotal: costData.paintTotalCost },
                        { name: 'Timber (Board Feet - FBM)', qty: costData.totalTimberBF, rate: costData.rateTimber, subtotal: costData.timberTotalCost, decimals: 1 },
                        { name: 'Asphalt Pavement (tonnes)', qty: costData.totalAsphaltTonnes, rate: costData.rateAsphalt, subtotal: costData.asphaltTotalCost, decimals: 2 },
                        { name: 'Water Reticulation Pipes (joints)', qty: costData.totalPipeJoints, rate: costData.ratePipe, subtotal: costData.pipeTotalCost },
                        { name: 'Precast Drainage Culvert (m)', qty: costData.totalCulvertPipeM, rate: costData.rateCulvert, subtotal: costData.culvertPipeTotalCost },
                        { name: 'Ceiling Boards (units)', qty: costData.totalCeilingBoards, rate: costData.rateCeiling, subtotal: costData.ceilingTotalCost },
                        { name: 'Drywall Sheets (units)', qty: costData.totalDrywallSheets, rate: costData.rateDrywall, subtotal: costData.drywallTotalCost },
                        { name: 'Floor / Wall Tiling (units)', qty: costData.totalTiles, rate: costData.rateTile, subtotal: costData.tileTotalCost },
                        { name: 'CCTV Security (cameras)', qty: costData.totalCams, rate: costData.rateCctv, subtotal: costData.cctvTotalCost },
                        { name: 'UTM Survey / Setting Out (points)', qty: costData.totalSurveyPoints, rate: costData.rateSurvey, subtotal: costData.surveyTotalCost },
                      ].map((item, idx) => {
                        const isActive = item.qty > 0;
                        return (
                          <TableRow 
                            key={idx}
                            sx={{ 
                              opacity: isActive ? 1 : 0.45,
                              bgcolor: isActive ? '#f0fdf4' : '#fafafa',
                              borderLeft: isActive ? '4px solid #10b981' : '4px solid transparent',
                              transition: 'all 0.2s',
                              '&:hover': {
                                bgcolor: isActive ? '#dcfce7 !important' : '#f1f5f9 !important',
                                opacity: 1
                              }
                            }}
                          >
                            <TableCell sx={{ fontWeight: isActive ? 'bold' : 'normal', color: isActive ? '#065f46' : 'inherit' }}>
                              {item.name}
                            </TableCell>
                            <TableCell align="right" sx={{ fontWeight: isActive ? 'bold' : 'normal' }}>
                              {item.qty === 0 ? '0' : item.qty.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: item.decimals || 0 })}
                            </TableCell>
                            <TableCell align="right">
                              {item.rate.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </TableCell>
                            <TableCell align="right" sx={{ fontWeight: isActive ? '800' : 'normal', color: isActive ? '#047857' : 'inherit' }}>
                              {item.subtotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Grid>
            </Grid>
          </Box>
        );
      })()}

      {/* ----- TAB 18: PLASTER & SCREED ----- */}
      {activeTab === 18 && (
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Plaster & Floor Screed Metrology (SABS 1200 / ZABS)</Typography>
            <StandardsBadge code="ZABS / SABS" description="Plaster and screed material mix proportions and takeoff" />
          </Box>
          <Grid container spacing={4}>
            <Grid item xs={12} md={5}>
              <Card variant="outlined" sx={{ p: 2, borderRadius: '10px' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Parameters</Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <Typography variant="subtitle2" color="primary" sx={{ fontWeight: 'bold' }}>Wall Plastering</Typography>
                  <TextField label="Wall Area (m²)" type="number" value={plasterWallArea} onChange={e => setPlasterWallArea(Number(e.target.value))} size="small" fullWidth helperText="Total wall surface area to plaster" />
                  <TextField label="Thickness (mm)" type="number" value={plasterThick} onChange={e => setPlasterThick(Number(e.target.value))} size="small" fullWidth helperText="Standard 12mm to 15mm plaster" />
                  <TextField label="Plaster Mix Ratio" select value={plasterRatio} onChange={e => setPlasterRatio(e.target.value)} size="small" fullWidth>
                    <MenuItem value="1:3">1:3 – Internal/High strength</MenuItem>
                    <MenuItem value="1:4">1:4 – General purpose</MenuItem>
                    <MenuItem value="1:5">1:5 – External light duty</MenuItem>
                  </TextField>

                  <Divider sx={{ my: 1 }} />

                  <Typography variant="subtitle2" color="primary" sx={{ fontWeight: 'bold' }}>Floor Screed</Typography>
                  <TextField label="Floor Area (m²)" type="number" value={screedFloorArea} onChange={e => setScreedFloorArea(Number(e.target.value))} size="small" fullWidth helperText="Total floor surface area to screed" />
                  <TextField label="Thickness (mm)" type="number" value={screedThick} onChange={e => setScreedThick(Number(e.target.value))} size="small" fullWidth helperText="Screed thickness (standard 25mm to 40mm)" />
                  <TextField label="Screed Mix Ratio" select value={screedRatio} onChange={e => setScreedRatio(e.target.value)} size="small" fullWidth>
                    <MenuItem value="1:3">1:3 – Rich screed (Heavy wear)</MenuItem>
                    <MenuItem value="1:4">1:4 – Standard screed</MenuItem>
                  </TextField>
                </Box>
              </Card>
            </Grid>
            <Grid item xs={12} md={7}>
              <Card variant="outlined" sx={{ bgcolor: '#fafafa', p: 3, height: '100%', borderRadius: '10px' }}>
                <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 2 }}>Plaster & Screed Material Takeoff</Typography>
                
                <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1 }}>Wall Plaster Subtotals</Typography>
                <Grid container spacing={2} sx={{ mb: 3 }}>
                  <Grid item xs={4}><Box sx={{ p: 1.5, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Wet Vol</Typography><Typography variant="h6" sx={{ fontWeight: 'bold' }}>{calcPlasterScreed().plasterVol} m³</Typography></Box></Grid>
                  <Grid item xs={4}><Box sx={{ p: 1.5, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Cement Bags</Typography><Typography variant="h6" sx={{ fontWeight: 'bold', color: '#b71c1c' }}>{calcPlasterScreed().plasterBags}</Typography></Box></Grid>
                  <Grid item xs={4}><Box sx={{ p: 1.5, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Plaster Sand</Typography><Typography variant="h6" sx={{ fontWeight: 'bold' }}>{calcPlasterScreed().plasterSand} m³</Typography></Box></Grid>
                </Grid>

                <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1 }}>Floor Screed Subtotals</Typography>
                <Grid container spacing={2} sx={{ mb: 3 }}>
                  <Grid item xs={4}><Box sx={{ p: 1.5, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Wet Vol</Typography><Typography variant="h6" sx={{ fontWeight: 'bold' }}>{calcPlasterScreed().screedVol} m³</Typography></Box></Grid>
                  <Grid item xs={4}><Box sx={{ p: 1.5, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Cement Bags</Typography><Typography variant="h6" sx={{ fontWeight: 'bold', color: '#b71c1c' }}>{calcPlasterScreed().screedBags}</Typography></Box></Grid>
                  <Grid item xs={4}><Box sx={{ p: 1.5, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">River Sand</Typography><Typography variant="h6" sx={{ fontWeight: 'bold' }}>{calcPlasterScreed().screedSand} m³</Typography></Box></Grid>
                </Grid>

                <Divider sx={{ my: 2 }} />

                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1, color: '#1b5e20' }}>Combined Totals & Cost</Typography>
                <Grid container spacing={2}>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: '#e8f5e9', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Total Cement Bags</Typography><Typography variant="h4" sx={{ fontWeight: 'bold', color: '#1b5e20' }}>{calcPlasterScreed().totalBags} Bags</Typography></Box></Grid>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: '#e8f5e9', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Total Sand Volume</Typography><Typography variant="h4" sx={{ fontWeight: 'bold', color: '#1b5e20' }}>{calcPlasterScreed().totalSand} m³</Typography></Box></Grid>
                </Grid>
                <ProfessionalNote>
                  A dry volume shrinkage factor of 1.25 is applied for plaster and screed mixes. Subtotal costs are integrated directly into the Cost Summary tab.
                </ProfessionalNote>
              </Card>
            </Grid>
          </Grid>
        </Box>
      )}

      {/* ----- TAB 19: BOUNDARY WALL ----- */}
      {activeTab === 19 && (
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Zambian Boundary Wall & Blockwork Design</Typography>
            <StandardsBadge code="ZABS Blockwork" description="Pillar spacing, concrete foundation, and reinforcement" />
          </Box>
          <Grid container spacing={4}>
            <Grid item xs={12} md={5}>
              <Card variant="outlined" sx={{ p: 2, borderRadius: '10px' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Wall Specifications</Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <TextField label="Total Wall Length (m)" type="number" value={boundaryLength} onChange={e => setBoundaryLength(Number(e.target.value))} size="small" fullWidth helperText="Total perimeter wall run in meters" />
                  <TextField label="Wall Height (m)" type="number" value={boundaryHeight} onChange={e => setBoundaryHeight(Number(e.target.value))} size="small" fullWidth helperText="Finished wall height from footing" />
                  <TextField label="Block Size" select value={blockSize} onChange={e => setBlockSize(e.target.value)} size="small" fullWidth>
                    <MenuItem value="6inch">6-Inch Concrete Hollow Block (150mm)</MenuItem>
                    <MenuItem value="8inch">8-Inch Concrete Hollow Block (200mm)</MenuItem>
                    <MenuItem value="4inch">4-Inch Solid Block (100mm)</MenuItem>
                  </TextField>
                  <TextField label="Pillar/Column Spacing (m)" type="number" value={boundaryPillarSpacing} onChange={e => setBoundaryPillarSpacing(Number(e.target.value))} size="small" fullWidth helperText="Distance between reinforced concrete columns (normally 3.0m)" />
                  
                  <FormControlLabel control={<Checkbox checked={includeFoundationBeam} onChange={e => setIncludeFoundationBeam(e.target.checked)} />} label="Include Concrete Foundation Strip" />
                  <FormControlLabel control={<Checkbox checked={includeRingBeam} onChange={e => setIncludeRingBeam(e.target.checked)} />} label="Include Reinforced Top Ring Beam" />
                </Box>
              </Card>
            </Grid>
            <Grid item xs={12} md={7}>
              <Card variant="outlined" sx={{ bgcolor: '#fafafa', p: 3, height: '100%', borderRadius: '10px' }}>
                <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 2 }}>Boundary Material Takeoff</Typography>
                
                <Grid container spacing={2} sx={{ mb: 2 }}>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Concrete Hollow Blocks</Typography><Typography variant="h4" sx={{ fontWeight: 'bold', color: '#1a237e' }}>{calcBoundaryWall().blocksCount.toLocaleString()}</Typography><Typography variant="caption" color="textSecondary">(Incl. 10% waste)</Typography></Box></Grid>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">RC Pillars Needed</Typography><Typography variant="h4" sx={{ fontWeight: 'bold', color: '#0d47a1' }}>{calcBoundaryWall().pillarCount}</Typography><Typography variant="caption" color="textSecondary">300x300mm Columns</Typography></Box></Grid>
                </Grid>

                <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1 }}>Structural Materials</Typography>
                <Grid container spacing={2} sx={{ mb: 2 }}>
                  <Grid item xs={4}><Box sx={{ p: 1.5, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Cement Bags</Typography><Typography variant="h6" sx={{ fontWeight: 'bold', color: '#b71c1c' }}>{calcBoundaryWall().cementBags} Bags</Typography></Box></Grid>
                  <Grid item xs={4}><Box sx={{ p: 1.5, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Sand</Typography><Typography variant="h6" sx={{ fontWeight: 'bold' }}>{calcBoundaryWall().sandM3} m³</Typography></Box></Grid>
                  <Grid item xs={4}><Box sx={{ p: 1.5, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Crushed Stone</Typography><Typography variant="h6" sx={{ fontWeight: 'bold' }}>{calcBoundaryWall().stoneM3} m³</Typography></Box></Grid>
                </Grid>

                <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1 }}>Structural Steel Reinforcement (Rebars)</Typography>
                <Grid container spacing={2} sx={{ mb: 2 }}>
                  <Grid item xs={4}><Box sx={{ p: 1.5, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Y12 High Yield</Typography><Typography variant="h6" sx={{ fontWeight: 'bold' }}>{calcBoundaryWall().steelY12_kg} kg</Typography></Box></Grid>
                  <Grid item xs={4}><Box sx={{ p: 1.5, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Y10 High Yield</Typography><Typography variant="h6" sx={{ fontWeight: 'bold' }}>{calcBoundaryWall().steelY10_kg} kg</Typography></Box></Grid>
                  <Grid item xs={4}><Box sx={{ p: 1.5, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">R6 Mild Links</Typography><Typography variant="h6" sx={{ fontWeight: 'bold' }}>{calcBoundaryWall().steelR6_kg} kg</Typography></Box></Grid>
                </Grid>

                <ProfessionalNote>
                  Estimates standard 1:3 cement mortar jointing. Foundation: 600x230mm trench strip with 4Y12 main bars + R6 links @ 250mm centers. Ring-beam: 150x200mm with 4Y10 main bars.
                </ProfessionalNote>
              </Card>
            </Grid>
          </Grid>
        </Box>
      )}

      {/* ----- TAB 20: SEPTIC & SOAKAWAY ----- */}
      {activeTab === 20 && (
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Subsurface Sewage Septic Tank & Soakaway Designer</Typography>
            <StandardsBadge code="ZABS SANS 10400" description="Subsurface soil drainage & wastewater disposal sizing" />
          </Box>
          <Grid container spacing={4}>
            <Grid item xs={12} md={5}>
              <Card variant="outlined" sx={{ p: 2, borderRadius: '10px' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Design Parameters</Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <TextField label="Number of Occupants (Users)" type="number" value={septicOccupants} onChange={e => setSepticOccupants(Number(e.target.value))} size="small" fullWidth helperText="Total household or office residents" />
                  <TextField label="Soil Percolation Type" select value={septicSoilType} onChange={e => setSepticSoilType(e.target.value)} size="small" fullWidth>
                    <MenuItem value="laterite">Laterite (Medium Clay/Sandy)</MenuItem>
                    <MenuItem value="sandy">Sandy Loam / Coarse Sand</MenuItem>
                    <MenuItem value="clay">Black Cotton Clay (Poor drainage)</MenuItem>
                    <MenuItem value="gravel">Fissured / Gravelly Rock</MenuItem>
                  </TextField>
                  <TextField label="Soakaway Trench Count" type="number" value={soakawayTrenchCount} onChange={e => setSoakawayTrenchCount(Number(e.target.value))} size="small" fullWidth helperText="Number of sub-branches for soakaway drains" />
                </Box>
              </Card>
            </Grid>
            <Grid item xs={12} md={7}>
              <Card variant="outlined" sx={{ bgcolor: '#fafafa', p: 3, height: '100%', borderRadius: '10px' }}>
                <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 2 }}>Sizing & Excavation Takeoff</Typography>
                
                <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, color: '#0d47a1' }}>Septic Chamber Dimensions (Double Chambered)</Typography>
                <Grid container spacing={2} sx={{ mb: 3 }}>
                  <Grid item xs={4}><Box sx={{ p: 1.5, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Length</Typography><Typography variant="h6" sx={{ fontWeight: 'bold' }}>{calcSepticSoakaway().length} m</Typography></Box></Grid>
                  <Grid item xs={4}><Box sx={{ p: 1.5, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Width</Typography><Typography variant="h6" sx={{ fontWeight: 'bold' }}>{calcSepticSoakaway().width} m</Typography></Box></Grid>
                  <Grid item xs={4}><Box sx={{ p: 1.5, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Liquid Depth</Typography><Typography variant="h6" sx={{ fontWeight: 'bold' }}>{calcSepticSoakaway().depth} m</Typography></Box></Grid>
                </Grid>

                <Grid container spacing={2} sx={{ mb: 3 }}>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Effective Volume</Typography><Typography variant="h5" sx={{ fontWeight: 'bold', color: '#1b5e20' }}>{calcSepticSoakaway().reqVol} m³</Typography><Typography variant="caption" color="textSecondary">({calcSepticSoakaway().flow} Litres/day)</Typography></Box></Grid>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Bricks Required</Typography><Typography variant="h5" sx={{ fontWeight: 'bold', color: '#b71c1c' }}>{calcSepticSoakaway().bricks.toLocaleString()} Bricks</Typography><Typography variant="caption" color="textSecondary">For double skin walling</Typography></Box></Grid>
                </Grid>

                <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, color: '#e65100' }}>Soakaway Absorption Drain Sizing</Typography>
                <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', mb: 1 }}>
                  <Typography variant="body2" color="textSecondary">Soil Category: <strong>{calcSepticSoakaway().soilLabel}</strong></Typography>
                  <Typography variant="subtitle1" sx={{ fontWeight: 'bold', color: '#e65100', mt: 1 }}>
                    Required Trench Run: {calcSepticSoakaway().soakLength} meters total
                  </Typography>
                  {soakawayTrenchCount > 1 && (
                    <Typography variant="caption" color="textSecondary" sx={{ display: 'block', mt: 0.5 }}>
                      Split into {soakawayTrenchCount} separate parallel trenches of {(Number(calcSepticSoakaway().soakLength) / soakawayTrenchCount).toFixed(1)}m each.
                    </Typography>
                  )}
                </Box>
                
                <ProfessionalNote>
                  Sizes conform to Zambian code of practice / SANS 10400-P. High clay (Black Cotton Soil) absorbs poorly; bio-filtration tanks are recommended as alternatives in Lusaka West and parts of Central Province.
                </ProfessionalNote>
              </Card>
            </Grid>
          </Grid>
        </Box>
      )}

      {/* ----- TAB 21: WATER TANK STAND ----- */}
      {activeTab === 21 && (
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Elevated Structural Steel Water Tank Stand Designer</Typography>
            <StandardsBadge code="ZABS / BS 5950" description="Structural steelwork design - columns, bracing & foundations" />
          </Box>
          <Grid container spacing={4}>
            <Grid item xs={12} md={5}>
              <Card variant="outlined" sx={{ p: 2, borderRadius: '10px' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Stand Specifications</Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <TextField label="Water Tank Capacity (Litres)" select value={tankCapacity} onChange={e => setTankCapacity(Number(e.target.value))} size="small" fullWidth>
                    <MenuItem value={1000}>1,000 Litres</MenuItem>
                    <MenuItem value={2500}>2,500 Litres</MenuItem>
                    <MenuItem value={5000}>5,000 Litres (Zambian Standard residential)</MenuItem>
                    <MenuItem value={10000}>10,000 Litres (Commercial/Institutional)</MenuItem>
                  </TextField>
                  <TextField label="Stand Height (meters)" type="number" value={standHeight} onChange={e => setStandHeight(Number(e.target.value))} size="small" fullWidth helperText="Tower height from ground level to top platform" />
                </Box>
              </Card>
            </Grid>
            <Grid item xs={12} md={7}>
              <Card variant="outlined" sx={{ bgcolor: '#fafafa', p: 3, height: '100%', borderRadius: '10px' }}>
                <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 2 }}>Structural Steel & Concrete Takeoff</Typography>
                
                <Grid container spacing={2} sx={{ mb: 3 }}>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Dead+Live Load Design</Typography><Typography variant="h5" sx={{ fontWeight: 'bold', color: '#b71c1c' }}>{calcWaterStand().totalLoad_tonnes} Tonnes</Typography><Typography variant="caption" color="textSecondary">(Including steel structure)</Typography></Box></Grid>
                  <Grid item xs={6}><Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Platform Footprint</Typography><Typography variant="h5" sx={{ fontWeight: 'bold' }}>{calcWaterStand().sideLen}m × {calcWaterStand().sideLen}m</Typography><Typography variant="caption" color="textSecondary">Square base platform</Typography></Box></Grid>
                </Grid>

                <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, color: '#1a237e' }}>Recommended Steel Section Profiles</Typography>
                <Box sx={{ p: 2, bg: '#e8eaf6', borderRadius: '8px', mb: 3 }}>
                  <Typography variant="body2">Columns & Bracing Angles: <strong>{calcWaterStand().profileAngle}</strong></Typography>
                  <Typography variant="body2" sx={{ mt: 0.5 }}>Alternative SHS Columns: <strong>{calcWaterStand().profileSHS}</strong></Typography>
                  <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: '#1a237e', mt: 1 }}>
                    Estimated Total Steel Length: {calcWaterStand().steelLen}m ({calcWaterStand().steelWeight} kg)
                  </Typography>
                </Box>

                <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1 }}>Civil Works foundation & RC Platform Slab</Typography>
                <Grid container spacing={2}>
                  <Grid item xs={4}><Box sx={{ p: 1.5, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Concrete Vol</Typography><Typography variant="h6" sx={{ fontWeight: 'bold' }}>{calcWaterStand().concreteVol} m³</Typography></Box></Grid>
                  <Grid item xs={4}><Box sx={{ p: 1.5, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Cement Bags</Typography><Typography variant="h6" sx={{ fontWeight: 'bold', color: '#b71c1c' }}>{calcWaterStand().cementBags} Bags</Typography></Box></Grid>
                  <Grid item xs={4}><Box sx={{ p: 1.5, bg: 'white', borderRadius: '8px', textAlign: 'center' }}><Typography variant="body2" color="textSecondary">Aggregate Sand</Typography><Typography variant="h6" sx={{ fontWeight: 'bold' }}>{calcWaterStand().sandM3} m³</Typography></Box></Grid>
                </Grid>

                <ProfessionalNote>
                  Concrete foundations assume 4 single pad footings (600x600x600mm) in medium stable soil. Platform slab 150mm reinforced concrete. Design is compliant with BS 5950.
                </ProfessionalNote>
              </Card>
            </Grid>
          </Grid>
        </Box>
      )}

      {/* ----- TAB 22: BLOCKMAKING ----- */}
      {activeTab === 22 && (() => {
        const res = calcBlockmaking();
        return (
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Blockmaking Production Calculator</Typography>
              <StandardsBadge code="ZABS / SABS 1215" description="Concrete masonry units - standard block dimensions & compression" />
            </Box>
            <Grid container spacing={4}>
              <Grid item xs={12} md={5}>
                <Card variant="outlined" sx={{ p: 2, borderRadius: '10px' }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Production Options</Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <TextField label="Block Type to Make" select value={blockmakingType} onChange={e => setBlockmakingType(e.target.value)} size="small" fullWidth>
                      <MenuItem value="block_100">100mm Block (400x100x200mm)</MenuItem>
                      <MenuItem value="block_150">150mm Block (400x150x200mm)</MenuItem>
                      <MenuItem value="block_200">200mm Block (400x200x200mm)</MenuItem>
                    </TextField>
                    <TextField label="Block Quantity" type="number" value={blockmakingQty} onChange={e => setBlockmakingQty(Number(e.target.value))} size="small" fullWidth helperText="Total number of blocks to cast" />
                    <TextField label="Mortar Mix Ratio" select value={blockmakingMix} onChange={e => setBlockmakingMix(e.target.value)} size="small" fullWidth>
                      <MenuItem value="1:3">1:3 Mix (Very Strong)</MenuItem>
                      <MenuItem value="1:4">1:4 Mix (Medium / Loadbearing)</MenuItem>
                      <MenuItem value="1:5">1:5 Mix (Non‑loadbearing partition)</MenuItem>
                    </TextField>
                    <TextField label="Cement Bag Size (kg)" select value={blockmakingBagSize} onChange={e => setBlockmakingBagSize(Number(e.target.value))} size="small" fullWidth>
                      <MenuItem value={50}>50 kg (Zambian Standard)</MenuItem>
                      <MenuItem value={42.5}>42.5 kg</MenuItem>
                    </TextField>
                  </Box>
                </Card>
              </Grid>
              <Grid item xs={12} md={7}>
                <Card variant="outlined" sx={{ bgcolor: '#fafafa', p: 3, height: '100%', borderRadius: '10px' }}>
                  <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 2 }}>Materials & Labour Takeoff</Typography>
                  <Grid container spacing={2} sx={{ mb: 3 }}>
                    <Grid item xs={6}>
                      <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}>
                        <Typography variant="body2" color="textSecondary">Cement Required</Typography>
                        <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#b71c1c' }}>{res.cementBags} Bags</Typography>
                        <Typography variant="caption" color="textSecondary">{blockmakingBagSize} kg bags</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}>
                        <Typography variant="body2" color="textSecondary">Clean Sand Required</Typography>
                        <Typography variant="h5" sx={{ fontWeight: 'bold' }}>{res.sandM3} m³</Typography>
                        <Typography variant="caption" color="textSecondary">Excludes curing water</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}>
                        <Typography variant="body2" color="textSecondary">Estimated Labor</Typography>
                        <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#e65100' }}>{res.labourHours} hrs</Typography>
                        <Typography variant="caption" color="textSecondary">Based on SABS 1215 standards</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}>
                        <Typography variant="body2" color="textSecondary">Labor Cost</Typography>
                        <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#e65100' }}>{currency} {Number(res.labourCost).toLocaleString()}</Typography>
                        <Typography variant="caption" color="textSecondary">At {currency} {labourRate}/hr</Typography>
                      </Box>
                    </Grid>
                  </Grid>

                  <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, color: '#1a237e' }}>Est. Production Cost Breakdown</Typography>
                  <Box sx={{ p: 2, bg: '#e8eaf6', borderRadius: '8px' }}>
                    <Typography variant="body2">Materials Cost: <strong>{currency} {(Number(res.cementBags) * cementBagCost + Number(res.sandM3) * sandM3Cost).toFixed(2)}</strong></Typography>
                    <Typography variant="body2" sx={{ mt: 0.5 }}>Labour subtotal: <strong>{currency} {res.labourCost}</strong></Typography>
                    <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: '#1a237e', mt: 1 }}>
                      Total Cast Cost: {currency} {(Number(res.cementBags) * cementBagCost + Number(res.sandM3) * sandM3Cost + Number(res.labourCost)).toFixed(2)} (Approx. {currency} {((Number(res.cementBags) * cementBagCost + Number(res.sandM3) * sandM3Cost + Number(res.labourCost)) / (blockmakingQty || 1)).toFixed(2)} per block)
                    </Typography>
                  </Box>

                  <ProfessionalNote>
                    Blocks should be wet-cured under shade for at least 7-14 days to meet required SABS compression strengths. Avoid direct hot Zambian sun during initial curing.
                  </ProfessionalNote>
                </Card>
              </Grid>
            </Grid>
          </Box>
        );
      })()}

      {/* ----- TAB 23: POINTING ----- */}
      {activeTab === 23 && (() => {
        const res = calcPointing();
        return (
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Pointing Estimation</Typography>
              <StandardsBadge code="SABS Civil Works" description="Pointing to joints in brick/stone masonry" />
            </Box>
            <Grid container spacing={4}>
              <Grid item xs={12} md={5}>
                <Card variant="outlined" sx={{ p: 2, borderRadius: '10px' }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Pointing Parameters</Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <TextField label="Area (m²)" type="number" value={pointingArea} onChange={e => setPointingArea(Number(e.target.value))} size="small" fullWidth helperText="Total joint surface area to point" />
                    <TextField label="Mortar Mix Ratio" select value={pointingMix} onChange={e => setPointingMix(e.target.value)} size="small" fullWidth>
                      <MenuItem value="1:1">1:1 Mix (High Strength)</MenuItem>
                      <MenuItem value="1:2">1:2 Mix (Standard External)</MenuItem>
                      <MenuItem value="1:3">1:3 Mix (Standard Internal)</MenuItem>
                    </TextField>
                    <TextField label="Joint Thickness" select value={pointingThick} onChange={e => setPointingThick(e.target.value)} size="small" fullWidth>
                      <MenuItem value="10mm">10 mm joints</MenuItem>
                      <MenuItem value="15mm">15 mm joints</MenuItem>
                      <MenuItem value="20mm">20 mm joints</MenuItem>
                    </TextField>
                  </Box>
                </Card>
              </Grid>
              <Grid item xs={12} md={7}>
                <Card variant="outlined" sx={{ bgcolor: '#fafafa', p: 3, height: '100%', borderRadius: '10px' }}>
                  <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 2 }}>Materials & Labour Takeoff</Typography>
                  <Grid container spacing={2} sx={{ mb: 3 }}>
                    <Grid item xs={6}>
                      <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}>
                        <Typography variant="body2" color="textSecondary">Cement Required</Typography>
                        <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#b71c1c' }}>{res.cementBags} Bags</Typography>
                        <Typography variant="caption" color="textSecondary">50 kg bags</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}>
                        <Typography variant="body2" color="textSecondary">Fine Sand Required</Typography>
                        <Typography variant="h5" sx={{ fontWeight: 'bold' }}>{res.sandM3} m³</Typography>
                        <Typography variant="caption" color="textSecondary">Clean plaster-grade sand</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}>
                        <Typography variant="body2" color="textSecondary">Estimated Labor</Typography>
                        <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#e65100' }}>{res.labourHours} hrs</Typography>
                        <Typography variant="caption" color="textSecondary">Based on 0.5 - 0.7 hrs/m²</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}>
                        <Typography variant="body2" color="textSecondary">Labor Cost</Typography>
                        <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#e65100' }}>{currency} {Number(res.labourCost).toLocaleString()}</Typography>
                        <Typography variant="caption" color="textSecondary">At {currency} {labourRate}/hr</Typography>
                      </Box>
                    </Grid>
                  </Grid>

                  <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, color: '#1a237e' }}>Est. Cost Breakdown</Typography>
                  <Box sx={{ p: 2, bg: '#e8eaf6', borderRadius: '8px' }}>
                    <Typography variant="body2">Materials: <strong>{currency} {(Number(res.cementBags) * cementBagCost + Number(res.sandM3) * sandM3Cost).toFixed(2)}</strong></Typography>
                    <Typography variant="body2" sx={{ mt: 0.5 }}>Labour subtotal: <strong>{currency} {res.labourCost}</strong></Typography>
                    <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: '#1a237e', mt: 1 }}>
                      Total Pointing Cost: {currency} {(Number(res.cementBags) * cementBagCost + Number(res.sandM3) * sandM3Cost + Number(res.labourCost)).toFixed(2)}
                    </Typography>
                  </Box>

                  <ProfessionalNote>
                    Joints should be raked out to a depth of at least 10mm before pointing is applied to guarantee maximum adhesion. Dampen the joints before packing pointing mortar.
                  </ProfessionalNote>
                </Card>
              </Grid>
            </Grid>
          </Box>
        );
      })()}

      {/* ----- TAB 24: ROUGH CAST ----- */}
      {activeTab === 24 && (() => {
        const res = calcRoughCast();
        return (
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Rough Cast & Tyrolean Plastering</Typography>
              <StandardsBadge code="SABS External Finish" description="Rough textured rendering – material application rates" />
            </Box>
            <Grid container spacing={4}>
              <Grid item xs={12} md={5}>
                <Card variant="outlined" sx={{ p: 2, borderRadius: '10px' }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Rough Cast Parameters</Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <TextField label="Area (m²)" type="number" value={roughCastArea} onChange={e => setRoughCastArea(Number(e.target.value))} size="small" fullWidth helperText="Total wall surface to cover" />
                    <TextField label="Mix Ratio" select value={roughCastMix} onChange={e => setRoughCastMix(e.target.value)} size="small" fullWidth>
                      <MenuItem value="1:3">1:3 Mix (Strong protective)</MenuItem>
                      <MenuItem value="1:4">1:4 Mix (Standard external)</MenuItem>
                    </TextField>
                    <TextField label="Rough Cast Thickness" select value={roughCastThick} onChange={e => setRoughCastThick(e.target.value)} size="small" fullWidth>
                      <MenuItem value="10mm">10 mm thickness</MenuItem>
                      <MenuItem value="15mm">15 mm thickness</MenuItem>
                      <MenuItem value="20mm">20 mm thickness</MenuItem>
                    </TextField>
                  </Box>
                </Card>
              </Grid>
              <Grid item xs={12} md={7}>
                <Card variant="outlined" sx={{ bgcolor: '#fafafa', p: 3, height: '100%', borderRadius: '10px' }}>
                  <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 2 }}>Materials & Labour Takeoff</Typography>
                  <Grid container spacing={2} sx={{ mb: 3 }}>
                    <Grid item xs={6}>
                      <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}>
                        <Typography variant="body2" color="textSecondary">Cement Required</Typography>
                        <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#b71c1c' }}>{res.cementBags} Bags</Typography>
                        <Typography variant="caption" color="textSecondary">50 kg bags</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}>
                        <Typography variant="body2" color="textSecondary">Coarse Sand Required</Typography>
                        <Typography variant="h5" sx={{ fontWeight: 'bold' }}>{res.sandM3} m³</Typography>
                        <Typography variant="caption" color="textSecondary">Coarse/sharp plastering sand</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}>
                        <Typography variant="body2" color="textSecondary">Estimated Labor</Typography>
                        <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#e65100' }}>{res.labourHours} hrs</Typography>
                        <Typography variant="caption" color="textSecondary">Based on 0.5 - 0.7 hrs/m²</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}>
                        <Typography variant="body2" color="textSecondary">Labor Cost</Typography>
                        <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#e65100' }}>{currency} {Number(res.labourCost).toLocaleString()}</Typography>
                        <Typography variant="caption" color="textSecondary">At {currency} {labourRate}/hr</Typography>
                      </Box>
                    </Grid>
                  </Grid>

                  <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, color: '#1a237e' }}>Est. Cost Breakdown</Typography>
                  <Box sx={{ p: 2, bg: '#e8eaf6', borderRadius: '8px' }}>
                    <Typography variant="body2">Materials Cost: <strong>{currency} {(Number(res.cementBags) * cementBagCost + Number(res.sandM3) * sandM3Cost).toFixed(2)}</strong></Typography>
                    <Typography variant="body2" sx={{ mt: 0.5 }}>Labour subtotal: <strong>{currency} {res.labourCost}</strong></Typography>
                    <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: '#1a237e', mt: 1 }}>
                      Total Rough Cast Cost: {currency} {(Number(res.cementBags) * cementBagCost + Number(res.sandM3) * sandM3Cost + Number(res.labourCost)).toFixed(2)}
                    </Typography>
                  </Box>

                  <ProfessionalNote>
                    Rough cast (or Tyrolean flicking) is a highly durable weathered textured finish. Spray with light misting water after 24 hours to promote slow cement hydration and prevent hairline cracks.
                  </ProfessionalNote>
                </Card>
              </Grid>
            </Grid>
          </Box>
        );
      })()}

      {/* ----- TAB 25: ROAD WORKS ----- */}
      {activeTab === 25 && (() => {
        const res = calcRoadWorks();
        return (
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Road Works & Paving Calculator</Typography>
              <StandardsBadge code="SABS 1200 ME" description="Subbase, basecourse, primetack coat & asphalt paving standards" />
            </Box>
            <Grid container spacing={4}>
              <Grid item xs={12} md={5}>
                <Card variant="outlined" sx={{ p: 2, borderRadius: '10px' }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Road / Pavement Parameters</Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <TextField label="Road Surface Area (m²)" type="number" value={roadArea} onChange={e => setRoadArea(Number(e.target.value))} size="small" fullWidth helperText="Width × Length of roadway" />
                    <TextField label="Basecourse Type" select value={roadType} onChange={e => setRoadType(e.target.value)} size="small" fullWidth>
                      <MenuItem value="gravel">Gravel Roadway (SABS G4/G5 gravel subbase)</MenuItem>
                      <MenuItem value="tar_gravel_base">Tarred Surface (with gravel basecourse)</MenuItem>
                      <MenuItem value="asphalt_surfacing">Asphalt Surfacing (SABS Class 1 asphalt)</MenuItem>
                    </TextField>
                    <TextField label="Basecourse Thickness (mm)" type="number" value={roadBaseThick} onChange={e => setRoadBaseThick(Number(e.target.value))} size="small" fullWidth helperText="Typical range: 100mm to 150mm" />
                  </Box>
                </Card>
              </Grid>
              <Grid item xs={12} md={7}>
                <Card variant="outlined" sx={{ bgcolor: '#fafafa', p: 3, height: '100%', borderRadius: '10px' }}>
                  <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 2 }}>Earthworks & Materials Takeoff</Typography>
                  <Grid container spacing={2} sx={{ mb: 3 }}>
                    <Grid item xs={6}>
                      <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}>
                        <Typography variant="body2" color="textSecondary">Basecourse Sub-base Aggregate</Typography>
                        <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#1b5e20' }}>{res.baseVol} m³</Typography>
                        <Typography variant="caption" color="textSecondary">{roadBaseThick}mm compacted thickness</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}>
                        <Typography variant="body2" color="textSecondary">Prime/Tack Coat Emulsion</Typography>
                        <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#0d47a1' }}>{res.primeCoat} L</Typography>
                        <Typography variant="caption" color="textSecondary">At average 0.9 Litres/m² rate</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}>
                        <Typography variant="body2" color="textSecondary">Sand Blinding / Crusher Dust</Typography>
                        <Typography variant="h5" sx={{ fontWeight: 'bold' }}>{res.sandBlinding} m³</Typography>
                        <Typography variant="caption" color="textSecondary">For primer surface sealing</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}>
                        <Typography variant="body2" color="textSecondary">Subgrade Prep. Excavation</Typography>
                        <Typography variant="h5" sx={{ fontWeight: 'bold' }}>{res.subgradeVol} m³</Typography>
                        <Typography variant="caption" color="textSecondary">Excavation volume in-situ</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}>
                        <Typography variant="body2" color="textSecondary">Labor Hours</Typography>
                        <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#e65100' }}>{res.labourHours} hrs</Typography>
                        <Typography variant="caption" color="textSecondary">Based on civil grading rates</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ p: 2, bg: 'white', borderRadius: '8px', textAlign: 'center' }}>
                        <Typography variant="body2" color="textSecondary">Labor Cost</Typography>
                        <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#e65100' }}>{currency} {Number(res.labourCost).toLocaleString()}</Typography>
                        <Typography variant="caption" color="textSecondary">At {currency} {labourRate}/hr</Typography>
                      </Box>
                    </Grid>
                  </Grid>

                  <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, color: '#1a237e' }}>Est. Cost Breakdown</Typography>
                  <Box sx={{ p: 2, bg: '#e8eaf6', borderRadius: '8px' }}>
                    <Typography variant="body2">Estimated Road Work materials & prep. cost: <strong>{currency} {(roadArea * roadWorkM2Cost).toFixed(2)}</strong></Typography>
                    <Typography variant="body2" sx={{ mt: 0.5 }}>Estimated Labor subtotal: <strong>{currency} {res.labourCost}</strong></Typography>
                    <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: '#1a237e', mt: 1 }}>
                      Total Pavement Subtotal: {currency} {(roadArea * roadWorkM2Cost + Number(res.labourCost)).toFixed(2)}
                    </Typography>
                  </Box>

                  <ProfessionalNote>
                    Subgrade compaction should achieve 95% AASHTO maximum dry density before importing SABS sub-base gravel courses.
                  </ProfessionalNote>
                </Card>
              </Grid>
            </Grid>
          </Box>
        );
      })()}

         {/* ----- TAB 26: MATERIALS REFERENCE (with safe guards) ----- */}
      {activeTab === 26 && (
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Zambian Civil Estimates Standards Table Reference</Typography>
            <StandardsBadge code="PDF Standards" description="Core constants extracted directly from Civil Estimate guidelines" />
          </Box>
          <Card variant="outlined" sx={{ p: 3, borderRadius: '10px', bgcolor: '#fafafa' }}>
            <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2, color: 'primary.main' }}>Material & Labour Estimation Constants</Typography>
            
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, color: 'secondary.main' }}>1. Concrete Mix Designs (per m³ wet concrete)</Typography>
                <TableContainer component={Paper} variant="outlined" sx={{ mb: 3 }}>
                  <Table size="small">
                    <TableHead sx={{ bgcolor: '#eee' }}>
                      <TableRow>
                        <TableCell><strong>Mix Ratio</strong></TableCell>
                        <TableCell><strong>Cement (Bags)</strong></TableCell>
                        <TableCell><strong>Sand (m³)</strong></TableCell>
                        <TableCell><strong>Stone (m³)</strong></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {concreteMixes && Object.entries(concreteMixes).map(([ratio, c]) => {
                        if (!c) return null;
                        return (
                          <TableRow key={ratio}>
                            <TableCell><strong>{ratio}</strong> ({c.description?.split('–')[0] || ''})</TableCell>
                            <TableCell>{c.cement ? (c.cement / 50).toFixed(1) : '0'} Bags</TableCell>
                            <TableCell>{c.sand ? (c.sand / 1600).toFixed(3) : '0'} m³</TableCell>
                            <TableCell>{c.stone ? (c.stone / 1500).toFixed(3) : '0'} m³</TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>

                <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, color: 'secondary.main' }}>2. Blockmaking & Laying Constants (per block size)</Typography>
                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableHead sx={{ bgcolor: '#eee' }}>
                      <TableRow>
                        <TableCell><strong>Block Size</strong></TableCell>
                        <TableCell><strong>Cement (Bags/10 blocks)</strong></TableCell>
                        <TableCell><strong>Sand (m³/10 blocks)</strong></TableCell>
                        <TableCell><strong>Lay Labour (hrs/block)</strong></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {blockwork && Object.entries(blockwork).map(([size, item]) => {
                        if (!item) return null;
                        return (
                          <TableRow key={size}>
                            <TableCell><strong>{size} Block</strong></TableCell>
                            <TableCell>{item.mortar?.cement ? (item.mortar.cement * 10).toFixed(2) : '0'}</TableCell>
                            <TableCell>{item.mortar?.sand ? (item.mortar.sand * 10).toFixed(3) : '0'}</TableCell>
                            <TableCell>{item.labour?.bricklayer || 0}</TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Grid>

              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, color: 'secondary.main' }}>3. Brickwork Constants (per m² wall area)</Typography>
                <TableContainer component={Paper} variant="outlined" sx={{ mb: 3 }}>
                  <Table size="small">
                    <TableHead sx={{ bgcolor: '#eee' }}>
                      <TableRow>
                        <TableCell><strong>Wall Style</strong></TableCell>
                        <TableCell><strong>Bricks count/m²</strong></TableCell>
                        <TableCell><strong>Cement Bags/m²</strong></TableCell>
                        <TableCell><strong>Sand m³/m²</strong></TableCell>
                        <TableCell><strong>Labour hrs/m²</strong></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {brickwork && brickwork['100mm'] && (
                        <TableRow>
                          <TableCell><strong>Single Skin</strong> (100mm)</TableCell>
                          <TableCell>{brickwork['100mm'].bricksPerM2 || 0}</TableCell>
                          <TableCell>{brickwork['100mm'].mortar?.cement || 0}</TableCell>
                          <TableCell>{brickwork['100mm'].mortar?.sand || 0}</TableCell>
                          <TableCell>{brickwork['100mm'].labour?.laborHours || 0}</TableCell>
                        </TableRow>
                      )}
                      {brickwork && brickwork['200mm'] && (
                        <TableRow>
                          <TableCell><strong>Double Skin</strong> (200mm)</TableCell>
                          <TableCell>{brickwork['200mm'].bricksPerM2 || 0}</TableCell>
                          <TableCell>{brickwork['200mm'].mortar?.cement || 0}</TableCell>
                          <TableCell>{brickwork['200mm'].mortar?.sand || 0}</TableCell>
                          <TableCell>{brickwork['200mm'].labour?.laborHours || 0}</TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>

                <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, color: 'secondary.main' }}>4. Plaster & Screed Constants (per m² area)</Typography>
                <TableContainer component={Paper} variant="outlined" sx={{ mb: 3 }}>
                  <Table size="small">
                    <TableHead sx={{ bgcolor: '#eee' }}>
                      <TableRow>
                        <TableCell><strong>Item / Thickness / Ratio</strong></TableCell>
                        <TableCell><strong>Cement Bags/m²</strong></TableCell>
                        <TableCell><strong>Sand m³/m²</strong></TableCell>
                        <TableCell><strong>Labour hrs/m²</strong></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {plaster && plaster['13mm_1:3'] && (
                        <TableRow>
                          <TableCell><strong>13mm Plaster 1:3</strong></TableCell>
                          <TableCell>{plaster['13mm_1:3'].cement || 0}</TableCell>
                          <TableCell>{plaster['13mm_1:3'].sand || 0}</TableCell>
                          <TableCell>{plaster['13mm_1:3'].labour?.laborHours || 0.6}</TableCell>
                        </TableRow>
                      )}
                      {plaster && plaster['13mm_1:4'] && (
                        <TableRow>
                          <TableCell><strong>13mm Plaster 1:4</strong></TableCell>
                          <TableCell>{plaster['13mm_1:4'].cement || 0}</TableCell>
                          <TableCell>{plaster['13mm_1:4'].sand || 0}</TableCell>
                          <TableCell>{plaster['13mm_1:4'].labour?.laborHours || 0.6}</TableCell>
                        </TableRow>
                      )}
                      {plaster && plaster['screed_30mm_1:3'] && (
                        <TableRow>
                          <TableCell><strong>30mm Screed 1:3</strong></TableCell>
                          <TableCell>{plaster['screed_30mm_1:3'].cement || 0}</TableCell>
                          <TableCell>{plaster['screed_30mm_1:3'].sand || 0}</TableCell>
                          <TableCell>{plaster['screed_30mm_1:3'].labour?.laborHours || 1.0}</TableCell>
                        </TableRow>
                      )}
                      {plaster && plaster['screed_38mm_1:3'] && (
                        <TableRow>
                          <TableCell><strong>38mm Screed 1:3</strong></TableCell>
                          <TableCell>{plaster['screed_38mm_1:3'].cement || 0}</TableCell>
                          <TableCell>{plaster['screed_38mm_1:3'].sand || 0}</TableCell>
                          <TableCell>{plaster['screed_38mm_1:3'].labour?.laborHours || 1.0}</TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>

                <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, color: 'secondary.main' }}>5. Ancillary Constants</Typography>
                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableBody>
                      <TableRow>
                        <TableCell><strong>Soil Bulking - Clay</strong></TableCell>
                        <TableCell>20% increase from wet volume</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell><strong>Soil Bulking - Soft/Hard Rock</strong></TableCell>
                        <TableCell>40% - 50% increase from wet volume</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell><strong>BRC Steel Fabric</strong></TableCell>
                        <TableCell>8% waste factor allowance</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell><strong>Wire Nails</strong></TableCell>
                        <TableCell>Average 0.35kg per m² of timber formwork</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </TableContainer>
              </Grid>
            </Grid>
          </Card>
        </Box>
      )}

      {/* ----- TAB 27: WIRE & FASTENERS ----- */}
      {activeTab === 27 && (() => {
        const wireRes = calcWire();
        return (
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Wire & Fasteners Reference (SABS / ZABS)</Typography>
              <StandardsBadge code="SABS 920 / BS 4449" description="Tying wire, nails, and galvanised wire products" />
            </Box>
            <Grid container spacing={4}>
              <Grid item xs={12} md={6}>
                <Card variant="outlined" sx={{ p: 2, borderRadius: '10px', height: '100%' }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Tying Wire Calculator</Typography>
                  <Typography variant="caption" color="textSecondary" sx={{ display: 'block', mb: 2 }}>
                    Based on the PDF standard: <strong>5 kg of tying wire per tonne of steel reinforcement</strong>.
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <TextField
                      label="Steel Reinforcement Quantity (Tonnes)"
                      type="number"
                      value={wireSteelTonnes}
                      onChange={e => setWireSteelTonnes(Number(e.target.value))}
                      size="small"
                      fullWidth
                      helperText="Total structural steel weight in tonnes"
                    />
                    <TextField
                      label="Tying Wire Cost (ZMW per kg)"
                      type="number"
                      value={wireKgCost}
                      onChange={e => setWireKgCost(Number(e.target.value))}
                      size="small"
                      fullWidth
                      helperText="Current market price per kg"
                    />
                    <Box sx={{ mt: 2, p: 2, bg: 'white', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                      <Typography variant="body2" color="textSecondary">Calculated Tying Wire</Typography>
                      <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#1a237e' }}>{wireRes.tyingWireKg} kg</Typography>
                      <Typography variant="caption" color="textSecondary">Estimated cost: {currency} {Number(wireRes.totalCost).toLocaleString(undefined, { minimumFractionDigits: 2 })}</Typography>
                    </Box>
                  </Box>
                  <ProfessionalNote>
                    Tying wire is typically 1.6mm (16 SWG) annealed iron wire. Allow 5‑8% for wastage and offcuts.
                  </ProfessionalNote>
                </Card>
              </Grid>
              <Grid item xs={12} md={6}>
                <Card variant="outlined" sx={{ p: 2, borderRadius: '10px', height: '100%' }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Nails Reference Table (PDF C. NAILS PER KG)</Typography>
                  <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 300 }}>
                    <Table size="small" stickyHeader>
                      <TableHead sx={{ bgcolor: '#f5f5f5' }}>
                        <TableRow>
                          <TableCell><strong>Nail Size</strong></TableCell>
                          <TableCell align="right"><strong>Pieces per kg</strong></TableCell>
                          <TableCell><strong>Typical Use</strong></TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {nailsReference && nailsReference.map((item, idx) => (
                          <TableRow key={idx}>
                            <TableCell>{item.size}</TableCell>
                            <TableCell align="right">{item.pcsPerKg}</TableCell>
                            <TableCell>{item.use}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                  <ProfessionalNote>
                    For formwork, average nail consumption is ~0.35 kg per m² of timber formwork. Roofing nails are typically 110 pieces per kg.
                  </ProfessionalNote>
                </Card>
              </Grid>
            </Grid>
            {/* Galvanised Wire Reference (optional) */}
            <Card variant="outlined" sx={{ p: 2, mt: 3, borderRadius: '10px' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>Galvanised Pipe Weights (for wire size reference)</Typography>
              <Typography variant="caption" color="textSecondary" sx={{ display: 'block', mb: 2 }}>
                Common galvanised pipe dimensions and weights – useful for comparing wire gauge thicknesses.
              </Typography>
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead sx={{ bgcolor: '#f5f5f5' }}>
                    <TableRow>
                      <TableCell><strong>Pipe Size</strong></TableCell>
                      <TableCell align="right"><strong>Weight per Meter (kg/m)</strong></TableCell>
                      <TableCell><strong>Wall Thickness</strong></TableCell>
                      <TableCell><strong>Application</strong></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {galvanisedPipes && galvanisedPipes.map((p, idx) => (
                      <TableRow key={idx}>
                        <TableCell>{p.size}</TableCell>
                        <TableCell align="right">{p.weightPerMeter}</TableCell>
                        <TableCell>{p.wallThickness}</TableCell>
                        <TableCell>{p.desc}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
              <ProfessionalNote>
                Galvanised wire for fencing or binding is often available in gauges (BWG/SWG). Refer to local suppliers for specific diameters and tensile strengths.
              </ProfessionalNote>
            </Card>
          </Box>
        );
      })()}

      {/* ----- TAB 28: REFERENCE DIAGRAMS ----- */}
      {activeTab === 28 && (
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
              🖼️ Reference Diagrams & Tables
            </Typography>
            <StandardsBadge code="ZABS / SABS" description="Extracted images from the Zambian Civil Estimate PDF" />
          </Box>
          <Card variant="outlined" sx={{ p: 3, borderRadius: '10px', bgcolor: '#fafafa' }}>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
              Below are the key reference diagrams and tables extracted from the Zambian Civil Estimate document.
            </Typography>

            <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mt: 2, mb: 1 }}>Plaster Thickness Diagrams</Typography>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <Box sx={{ textAlign: 'center' }}>
                <img src="/images/plaster-12mm.png" alt="12mm plaster" width="200" style={{ border: '1px solid #e2e8f0', borderRadius: '8px' }} />
                <Typography variant="caption" sx={{ display: 'block', mt: 0.5 }}>12mm Plaster</Typography>
              </Box>
              <Box sx={{ textAlign: 'center' }}>
                <img src="/images/plaster-15mm.png" alt="15mm plaster" width="200" style={{ border: '1px solid #e2e8f0', borderRadius: '8px' }} />
                <Typography variant="caption" sx={{ display: 'block', mt: 0.5 }}>15mm Plaster</Typography>
              </Box>
              <Box sx={{ textAlign: 'center' }}>
                <img src="/images/plaster-20mm.png" alt="20mm plaster" width="200" style={{ border: '1px solid #e2e8f0', borderRadius: '8px' }} />
                <Typography variant="caption" sx={{ display: 'block', mt: 0.5 }}>20mm Plaster</Typography>
              </Box>
            </Box>

            <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mt: 3, mb: 1 }}>Mortar Table</Typography>
            <Box sx={{ textAlign: 'center' }}>
              <img src="/images/mortar-table.png" alt="Mortar table" width="500" style={{ border: '1px solid #e2e8f0', borderRadius: '8px', maxWidth: '100%' }} />
            </Box>

            <ProfessionalNote>
              These diagrams and tables are extracted from the official Zambian Civil Estimate PDF and can be used for reference while performing takeoff calculations.
            </ProfessionalNote>
          </Card>
        </Box>
      )}
    </Paper>
  );
}