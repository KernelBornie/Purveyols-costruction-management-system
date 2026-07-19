// src/data/zambianCivilConstants.ts

export interface ConcreteMix {
  cement: number; // kg per m³
  sand: number;   // kg per m³
  stone: number;  // kg per m³
  parts: number;
  description: string;
}

export const concreteMixes: Record<string, ConcreteMix> = {
  '1:1.5:3': {
    cement: 430,
    sand: 750,
    stone: 1600,
    parts: 5.5,
    description: 'C25 – high-strength structural concrete'
  },
  '1:2:4': {
    cement: 380, // kg per m³
    sand: 800,   // kg per m³
    stone: 1650, // kg per m³
    parts: 7,
    description: 'C20 – general structural concrete'
  },
  '1:3:6': {
    cement: 252.6,
    sand: 842.1,
    stone: 1736.8,
    parts: 10,
    description: 'C15 – mass concrete & foundations'
  },
  '1:1:2': {
    cement: 510,
    sand: 680,
    stone: 1550,
    parts: 4.0,
    description: 'C30 – pre-stressed & high-durability concrete'
  }
};

export interface BlockworkType {
  blockSize: string;
  blocksPerM2: number;
  mortar: { cement: number; sand: number }; // cement bags, sand m³ per m²
  labour: { bricklayer: number; helper: number; laborHours: number };
}

export const blockwork: Record<string, BlockworkType> = {
  '100mm': {
    blockSize: '350x150x100',
    blocksPerM2: 19,
    mortar: { cement: 0.12, sand: 0.012 }, // pkt, m³
    labour: { bricklayer: 0.6, helper: 0.6, laborHours: 1.2 }
  },
  '150mm': {
    blockSize: '350x150x150',
    blocksPerM2: 13,
    mortar: { cement: 0.12, sand: 0.02 },
    labour: { bricklayer: 1.33, helper: 1.33, laborHours: 2.66 }
  },
  '200mm': {
    blockSize: '350x150x200',
    blocksPerM2: 10,
    mortar: { cement: 0.12, sand: 0.02 },
    labour: { bricklayer: 1.33, helper: 1.33, laborHours: 2.66 }
  }
};

export interface BrickworkType {
  bricksPerM2: number;
  mortar: { cement: number; sand: number };
  labour: { mixing: number; bricklayer: number; helper: number; laborHours: number };
}

export const brickwork: Record<string, BrickworkType> = {
  '100mm': {
    bricksPerM2: 50,
    mortar: { cement: 0.15, sand: 0.023 },
    labour: { mixing: 0.17, bricklayer: 0.76, helper: 0.76, laborHours: 1.69 }
  },
  '200mm': {
    bricksPerM2: 100,
    mortar: { cement: 0.32, sand: 0.059 },
    labour: { mixing: 0.47, bricklayer: 1.06, helper: 1.06, laborHours: 2.59 }
  },
  'face_brick': {
    bricksPerM2: 65,
    mortar: { cement: 0.15, sand: 0.023 },
    labour: { mixing: 0.22, bricklayer: 1.5, helper: 1.0, laborHours: 2.72 }
  }
};

export interface PlasterType {
  cement: number; // bags per 10m²
  sand: number;   // m³ per 10m²
  thickness: number; // mm
  labour: { bricklayer: number; helper: number; laborHours: number }; // per 10m²
}

export const plaster: Record<string, PlasterType> = {
  '19mm_1:3': { cement: 0.26, sand: 0.028, thickness: 19, labour: { bricklayer: 0.42, helper: 0.42, laborHours: 0.84 } },
  '13mm_1:4': { cement: 0.15, sand: 0.02, thickness: 13, labour: { bricklayer: 0.3, helper: 0.3, laborHours: 0.6 } },
  '15mm_1:3': { cement: 0.21, sand: 0.022, thickness: 15, labour: { bricklayer: 0.35, helper: 0.35, laborHours: 0.7 } },
  '20mm_1:4': { cement: 0.23, sand: 0.031, thickness: 20, labour: { bricklayer: 0.45, helper: 0.45, laborHours: 0.9 } },
  'screed_30mm_1:3': { cement: 0.36, sand: 0.038, thickness: 30, labour: { bricklayer: 0.5, helper: 0.5, laborHours: 1.0 } },
  'screed_40mm_1:4': { cement: 0.44, sand: 0.058, thickness: 40, labour: { bricklayer: 0.6, helper: 0.6, laborHours: 1.2 } }
};

export const paintCoverageRates = {
  'emulsion': { rate: 8, description: 'Water-based emulsion on plaster (8 m²/L)' },
  'gloss': { rate: 12, description: 'Oil-based gloss paint on timber/steel (12 m²/L)' },
  'varnish': { rate: 14, description: 'Polyurethane wood varnish (14 m²/L)' },
  'primer': { rate: 10, description: 'Alkali-resistant primer/undercoat (10 m²/L)' }
};

export const soilMultipliers = {
  'Ordinary': { factor: 1.0, desc: 'Easy dig soil (sand/loam)' },
  'Heavy Clay': { factor: 1.25, desc: 'Stiff clay requiring extra force (+25% labour)' },
  'Compact Gravel': { factor: 1.5, desc: 'Gravels and small stones (+50% labour)' },
  'Soft Chalk': { factor: 2.5, desc: 'Soft limestone or dense chalk (+150% labour)' },
  'Hard Rock': { factor: 5.0, desc: 'Requires pneumatic chisels / heavy blasting (+400% labour)' }
};

export const steelWeights = {
  '8mm': { weight: 0.395, tyingWire: 0.02 },
  '10mm': { weight: 0.617, tyingWire: 0.02 },
  '12mm': { weight: 0.888, tyingWire: 0.02 },
  '16mm': { weight: 1.578, tyingWire: 0.02 },
  '20mm': { weight: 2.466, tyingWire: 0.02 },
  '25mm': { weight: 3.853, tyingWire: 0.02 }
};

export const brcFabrics = [
  { ref: 'Ref 193', weight: 3.02, rollSize: '2.4m x 48m', area: 115.2, desc: 'Light structural slab reinforcement (mesh size 200x200mm)' },
  { ref: 'Ref 245', weight: 4.31, rollSize: '2.4m x 48m', area: 115.2, desc: 'Medium duty driveway and slab mesh (mesh size 200x200mm)' },
  { ref: 'Ref 395', weight: 6.64, rollSize: '2.4m x 48m', area: 115.2, desc: 'Heavy structural industrial floor mesh (mesh size 200x200mm)' }
];

export const nailsReference = [
  { size: '50mm (2 inch)', pcsPerKg: 320, use: 'Ceiling brandering & light joinery' },
  { size: '75mm (3 inch)', pcsPerKg: 150, use: 'Roof truss assembly & structural timber' },
  { size: '100mm (4 inch)', pcsPerKg: 75, use: 'Heavy framing & purlin fixing' },
  { size: '125mm (5 inch)', pcsPerKg: 42, use: 'Heavy structural poles & rafters' }
];

export const galvanisedPipes = [
  { size: '15mm (1/2")', weightPerMeter: 1.45, wallThickness: '2.6mm', desc: 'Domestic water lines & small fittings' },
  { size: '20mm (3/4")', weightPerMeter: 1.90, wallThickness: '2.6mm', desc: 'Reticulation lines & standpipes' },
  { size: '25mm (1")', weightPerMeter: 2.97, wallThickness: '3.2mm', desc: 'Main distribution pipes & pump outlets' },
  { size: '32mm (1 1/4")', weightPerMeter: 3.84, wallThickness: '3.2mm', desc: 'Irrigation manifolds & borehole drop-pipes' },
  { size: '40mm (1 1/2")', weightPerMeter: 4.43, wallThickness: '3.2mm', desc: 'Booster pump headers & agricultural feeds' },
  { size: '50mm (2")', weightPerMeter: 6.17, wallThickness: '3.6mm', desc: 'Industrial main reticulation' }
];

export const roadWorksEquipment = {
  'grader': { outputRate: 800, unit: 'm²/shift', desc: 'CAT 140K Grader – leveling, sub-grade, and base course shaping' },
  'roller': { outputRate: 1200, unit: 'm²/shift', desc: '10-Tonne Vibratory Roller – compacting soil layers to 95-98% MDD' },
  'bowser': { outputRate: 25000, unit: 'L/shift', desc: 'Water Bowser (15,000L) – spraying for moisture optimization & dust control' },
  'fel': { outputRate: 250, unit: 'm³/shift', desc: 'Front End Loader (3m³) – stockpile handling & tipper loading' },
  'truck': { outputRate: 120, unit: 'm³/shift', desc: '15t Tipper Truck – gravel aggregate transportation' }
};

export const asphaltRates = {
  'primer': 2.0, // L/m²
  'stellalite_5_70': 18.0, // kg/m² cold asphalt surfacing
  'hot_mix_density': 2.4 // Tonnes/m³ hot-rolled asphalt
};

export const blockmakingOutputs = {
  'hollow_block_6inch': { output: 120, unit: 'pieces/day', description: '6-inch Hollow Concrete Block (350x150x150)' },
  'hollow_block_8inch': { output: 100, unit: 'pieces/day', description: '8-inch Hollow Concrete Block (350x150x200)' },
  'roof_tile': { output: 100, unit: 'pieces/day', description: 'Standard Interlocking Roof Tile' },
  'paving_flag': { output: 80, unit: 'pieces/day', description: 'Precast Concrete Paving Flag (450x450)' }
};

export const pointingRates = {
  'pointing_1:3': {
    cement: 0.023, // bags per m²
    sand: 0.0016,  // m³ per m²
    labour: { bricklayer: 0.83, helper: 0.33, totalHours: 1.16 } // per m²
  }
};

export const roughCastRates = {
  '1:2': { cement: 0.35, sand: 0.025, laborHours: 0.5 }, // cement bags/m², sand m³/m²
  '1:3': { cement: 0.25, sand: 0.027, laborHours: 0.5 },
  '1:4': { cement: 0.19, sand: 0.029, laborHours: 0.5 }
};
