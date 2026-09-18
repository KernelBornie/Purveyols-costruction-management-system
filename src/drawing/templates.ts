import { DrawingSpec } from './types';

export const RESIDENTIAL_SITE_PLAN: DrawingSpec = {
  type: 'site-plan',
  title: 'Proposed Residential Site Plan & Setback Compliance',
  subtitle: 'Stand No. 4471 / Block 12, Oakwood Drive, Northmead, Lusaka',
  units: 'imperial',
  extents: { width: 100, height: 160 },
  sheet: {
    size: 'A3',
    orientation: 'landscape',
    number: 'C-101',
    revision: 'A',
  },
  scale: { label: '1" = 20\'-0" (1:240)', ratio: 240 },
  entities: [
    // Street / Right-of-Way at bottom
    { kind: 'rect', x: 0, y: 140, w: 100, h: 20, fill: '#f1f5f9', stroke: '#0f172a', width: 1.2 },
    { kind: 'text', x: 50, y: 152, text: 'OAKWOOD ROAD (60\'-0" PUBLIC RIGHT-OF-WAY)', size: 9, anchor: 'middle', bold: true, color: '#334155' },

    // Property Boundary (50ft x 120ft Lot)
    { kind: 'rect', x: 25, y: 20, w: 50, h: 120, fill: '#ffffff', stroke: '#0f172a', width: 2.2 },
    
    // Boundary Iron Pins
    { kind: 'symbol', name: 'iron-pin', x: 25, y: 20, s: 12, label: 'IP (NW)' },
    { kind: 'symbol', name: 'iron-pin', x: 75, y: 20, s: 12, label: 'IP (NE)' },
    { kind: 'symbol', name: 'iron-pin', x: 75, y: 140, s: 12, label: 'IP (SE)' },
    { kind: 'symbol', name: 'iron-pin', x: 25, y: 140, s: 12, label: 'IP (SW)' },

    // Setback Envelope (Front: 25ft, Rear: 20ft, Sides: 7.5ft)
    { kind: 'rect', x: 32.5, y: 40, w: 35, h: 75, stroke: '#dc2626', width: 1.4, dash: '6 4' },
    { kind: 'text', x: 50, y: 37, text: 'MUNICIPAL BUILDABLE ENVELOPE', size: 7.5, anchor: 'middle', bold: true, color: '#dc2626' },

    // Proposed Residence Footprint (30ft x 48ft)
    { kind: 'hatch', pts: [[35, 52], [65, 52], [65, 100], [35, 100]], pattern: 'masonry', stroke: '#0f172a', width: 2 },
    { kind: 'rect', x: 35, y: 52, w: 30, h: 48, fill: 'none', stroke: '#0f172a', width: 2 },

    // Roof Overhang (2ft perimeter)
    { kind: 'rect', x: 33, y: 50, w: 34, h: 52, stroke: '#64748b', width: 1, dash: '4 3' },

    // Internal Rooms / Layout
    { kind: 'text', x: 50, y: 64, text: 'PROPOSED 1-STORY RESIDENCE', size: 8.5, anchor: 'middle', bold: true, color: '#0f172a' },
    { kind: 'text', x: 50, y: 72, text: 'F.F.E. = +102.50 FT (A.M.S.L.)', size: 7.5, anchor: 'middle', color: '#475569' },
    { kind: 'text', x: 50, y: 80, text: 'AREA = 1,440 SQ. FT. (133.8 M²)', size: 7.5, anchor: 'middle', color: '#475569' },

    // Main Entry Porch
    { kind: 'rect', x: 45, y: 100, w: 10, h: 6, fill: '#cbd5e1', stroke: '#0f172a', width: 1.2 },
    { kind: 'text', x: 50, y: 104, text: 'COVERED ENTRY', size: 6, anchor: 'middle', bold: true },

    // Concrete Driveway (12ft wide)
    { kind: 'hatch', pts: [[56, 106], [68, 106], [68, 140], [56, 140]], pattern: 'asphalt', stroke: '#64748b', width: 1 },
    { kind: 'rect', x: 56, y: 106, w: 12, h: 34, stroke: '#64748b', width: 1 },
    { kind: 'text', x: 62, y: 124, text: 'CONCRETE DRIVEWAY', size: 7, anchor: 'middle', rotate: 90, color: '#475569' },

    // Municipal Drop Curb
    { kind: 'rect', x: 55, y: 139, w: 14, h: 2, fill: '#0f172a' },
    { kind: 'text', x: 62, y: 144, text: '14\'-0" CURB CUT', size: 6.5, anchor: 'middle', color: '#0f172a', bold: true },

    // Water Utility Lateral
    { kind: 'polyline', pts: [[20, 140], [30, 140], [30, 100], [35, 100]], stroke: '#0284c7', width: 1.6 },
    { kind: 'symbol', name: 'water-meter', x: 30, y: 130, s: 10, label: 'WATER METER' },

    // Sanitary Sewer Lateral
    { kind: 'polyline', pts: [[70, 140], [70, 80], [65, 80]], stroke: '#7c3aed', width: 1.6, dash: '8 4' },
    { kind: 'symbol', name: 'sewer-meter', x: 70, y: 128, s: 10, label: 'SEWER CLEANOUT' },

    // Landscaping & Mature Site Trees
    { kind: 'symbol', name: 'tree', x: 30, y: 30, s: 18, label: '300mm Pine' },
    { kind: 'symbol', name: 'tree', x: 70, y: 32, s: 22, label: '450mm Acacia' },
    { kind: 'symbol', name: 'tree', x: 30, y: 125, s: 14, label: 'Ornamental' },

    // Surface Stormwater Drainage Arrows
    { kind: 'leader', pts: [[40, 115], [36, 128]], text: 'SWALE (2% SLOPE)' },
    { kind: 'leader', pts: [[60, 48], [60, 36]], text: 'DRAIN TO REAR BUFFER' },

    // Lot Dimensions
    { kind: 'dim', from: [25, 17], to: [75, 17], offset: 5, label: 'WIDTH: 50\'-0"' },
    { kind: 'dim', from: [22, 20], to: [22, 140], offset: 5, label: 'DEPTH: 120\'-0"' },

    // Setback Dimensions
    { kind: 'dim', from: [25, 45], to: [32.5, 45], offset: 4, label: '7.5\' SIDE' },
    { kind: 'dim', from: [67.5, 45], to: [75, 45], offset: 4, label: '7.5\' SIDE' },
    { kind: 'dim', from: [78, 20], to: [78, 40], offset: 4, label: '20.0\' REAR' },
    { kind: 'dim', from: [78, 115], to: [78, 140], offset: 4, label: '25.0\' FRONT' },

    // Building Footprint Dimensions
    { kind: 'dim', from: [35, 103], to: [65, 103], offset: 5, label: '30\'-0"' },
    { kind: 'dim', from: [32, 52], to: [32, 100], offset: 5, label: '48\'-0"' },
  ],
  legend: [
    { swatch: 'line', color: '#0f172a', label: 'Legal Property Boundary (Solid Heavy)' },
    { swatch: 'dash', color: '#dc2626', label: 'Zoning Setback Boundary (Dashed Red)' },
    { swatch: 'hatch', color: '#94a3b8', label: 'Proposed Building Footprint (Masonry)' },
    { swatch: 'hatch', color: '#cbd5e1', label: 'Driveway / Hardscape (Asphalt/Concrete)' },
    { swatch: 'line', color: '#0284c7', label: 'Potable Water Lateral (Municipal)' },
    { swatch: 'dash', color: '#7c3aed', label: 'Sanitary Sewer Lateral (Cleanout)' },
    { swatch: 'circle', color: '#16a34a', label: 'Existing Tree to be Preserved' },
  ],
  tables: [
    {
      title: 'ZONING & BUILDING RATIO SCHEDULE',
      columns: ['METRIC', 'PERMITTED', 'PROPOSED', 'STATUS'],
      rows: [
        ['Total Lot Area', 'Min 5,000 sf', '6,000 sq. ft.', 'COMPLIANT'],
        ['Building Footprint', 'Max 2,100 sf', '1,440 sq. ft.', 'COMPLIANT'],
        ['Lot Coverage Ratio', 'Max 35.0%', '24.0%', 'COMPLIANT'],
        ['Front Yard Setback', 'Min 25\'-0"', '40\'-0" Provided', 'COMPLIANT'],
        ['Rear Yard Setback', 'Min 20\'-0"', '32\'-0" Provided', 'COMPLIANT'],
        ['Side Yard Setback', 'Min 7\'-6"', '10\'-0" Provided', 'COMPLIANT'],
        ['Building Max Height', 'Max 35\'-0"', '18\'-6" (1-Story)', 'COMPLIANT'],
      ],
    },
  ],
  titleBlock: {
    project: 'Proposed Northmead Residential Residence',
    client: 'PURVEYOLS Contractors & Development Ltd',
    address: 'Plot No. 8, Buchi Road, Northmead, Lusaka, Zambia',
    drawnBy: 'Eng. K. Bornie, PE',
    checkedBy: 'Eng. C. Mwamba, R.Eng',
    date: '18 September 2026',
    sheetNo: 'C-101',
    revision: 'A',
  },
};

export const FOUNDATION_PLAN: DrawingSpec = {
  type: 'foundation',
  title: 'Reinforced Concrete Foundation & Pad Footing Layout',
  subtitle: 'Structural Grid A-D x 1-4 with Isolated Column Bases',
  units: 'metric',
  extents: { width: 32, height: 26 },
  sheet: {
    size: 'A3',
    orientation: 'landscape',
    number: 'S-201',
    revision: 'B',
  },
  scale: { label: '1:100 @ A3', ratio: 100 },
  entities: [
    // Structural Grid (4x3 Bays)
    { kind: 'grid', x0: 4, y0: 4, dx: 7, dy: 6, nx: 3, ny: 2, labelsX: ['1', '2', '3', '4'], labelsY: ['A', 'B', 'C'] },

    // Foundation Wall Strip Footing (Continuous)
    { kind: 'rect', x: 3.5, y: 3.5, w: 22, h: 13, fill: 'none', stroke: '#64748b', width: 2 },

    // Pad Footings at Grid Intersections (F1: 1.5m x 1.5m x 0.4m)
    ...[
      [4, 4], [11, 4], [18, 4], [25, 4],
      [4, 10], [11, 10], [18, 10], [25, 10],
      [4, 16], [11, 16], [18, 16], [25, 16]
    ].map(([x, y]) => ({
      kind: 'hatch' as const,
      pts: [[x - 0.75, y - 0.75], [x + 0.75, y - 0.75], [x + 0.75, y + 0.75], [x - 0.75, y + 0.75]] as [number, number][],
      pattern: 'concrete' as const,
      stroke: '#0f172a',
      width: 1.2
    })),

    // RC Columns at Centers (300mm x 300mm)
    ...[
      [4, 4], [11, 4], [18, 4], [25, 4],
      [4, 10], [11, 10], [18, 10], [25, 10],
      [4, 16], [11, 16], [18, 16], [25, 16]
    ].map(([x, y]) => ({
      kind: 'symbol' as const,
      name: 'column' as const,
      x,
      y,
      s: 1.5,
      label: 'C1'
    })),

    // Ground Beams (GB1: 250 x 450mm)
    { kind: 'polyline', pts: [[4, 4], [25, 4]], stroke: '#0284c7', width: 2, dash: '8 2' },
    { kind: 'polyline', pts: [[4, 10], [25, 10]], stroke: '#0284c7', width: 2, dash: '8 2' },
    { kind: 'polyline', pts: [[4, 16], [25, 16]], stroke: '#0284c7', width: 2, dash: '8 2' },
    { kind: 'polyline', pts: [[4, 4], [4, 16]], stroke: '#0284c7', width: 2, dash: '8 2' },
    { kind: 'polyline', pts: [[11, 4], [11, 16]], stroke: '#0284c7', width: 2, dash: '8 2' },
    { kind: 'polyline', pts: [[18, 4], [18, 16]], stroke: '#0284c7', width: 2, dash: '8 2' },
    { kind: 'polyline', pts: [[25, 4], [25, 16]], stroke: '#0284c7', width: 2, dash: '8 2' },

    // Annotations & Leaders
    { kind: 'leader', pts: [[11, 4], [8, 1.5]], text: 'PAD FOOTING F1 (1500x1500x400 C25/30)' },
    { kind: 'leader', pts: [[18, 10], [21, 8]], text: 'COLUMN C1 (300x300 RC WITH 4Y16)' },
    { kind: 'leader', pts: [[14.5, 4], [14.5, 1.5]], text: 'GROUND BEAM GB1 (250x450mm)' },

    // Grid Dimensions
    { kind: 'dim', from: [4, 2], to: [11, 2], offset: 1, label: '7000 mm' },
    { kind: 'dim', from: [11, 2], to: [18, 2], offset: 1, label: '7000 mm' },
    { kind: 'dim', from: [18, 2], to: [25, 2], offset: 1, label: '7000 mm' },
    { kind: 'dim', from: [4, 0.5], to: [25, 0.5], offset: 1, label: '21000 mm OVERALL' },

    { kind: 'dim', from: [2, 4], to: [2, 10], offset: 1, label: '6000 mm' },
    { kind: 'dim', from: [2, 10], to: [2, 16], offset: 1, label: '6000 mm' },
    { kind: 'dim', from: [0.5, 4], to: [0.5, 16], offset: 1, label: '12000 mm OVERALL' },
  ],
  legend: [
    { swatch: 'hatch', color: '#475569', label: 'Concrete Pad Footing F1 (Class 25/30)' },
    { swatch: 'symbol', color: '#0f172a', label: 'Reinforced Concrete Column C1 (300x300)' },
    { swatch: 'dash', color: '#0284c7', label: 'Ground Tie Beam GB1 (250x450)' },
    { swatch: 'dash', color: '#dc2626', label: 'Grid Reference Lines' },
  ],
  tables: [
    {
      title: 'FOUNDATION SCHEDULE',
      columns: ['MARK', 'TYPE', 'SIZE (LxWxD)', 'REBAR (B/W)'],
      rows: [
        ['F1', 'Pad Footing', '1500x1500x400 mm', 'Y12@150 c/c B/W'],
        ['C1', 'Column Stub', '300x300 mm', '4Y16 + R8@175 links'],
        ['GB1', 'Ground Beam', '250x450 mm', '2Y16T + 2Y16B, R8@150'],
        ['SLAB', 'Hardcore Bed', '150mm Thk C20', 'BRC Mesh A142'],
      ],
    },
  ],
  titleBlock: {
    project: 'Industrial Logistics Center & Warehouse',
    client: 'PURVEYOLS Contractors & Logistics',
    address: 'Kafue Industrial Park, Stand 104, Lusaka',
    drawnBy: 'Eng. K. Bornie, PE',
    checkedBy: 'Eng. M. Banda, R.Eng',
    date: '18 September 2026',
    sheetNo: 'S-201',
    revision: 'B',
  },
};

export const TENDER_WORKFLOW_MERMAID = `
flowchart TD
    Start([Tender Advertised]) --> Stage1[Tender Evaluation & Site Visit]
    Stage1 --> Stage2{Feasibility & BOQ Analysis}
    Stage2 -->|Viable| Stage3[Quantity Surveyor BOQ Takeoff]
    Stage2 -->|Unviable| Reject([Archive & Decline])
    
    Stage3 --> Stage4[Treasury Cashflow & Bond Verification]
    Stage4 --> Stage5[Prepare Tender Dossier & Bid Security]
    Stage5 --> Stage6[Submit Sealed Bid via Public Procurement]
    
    Stage6 --> Decision{Tender Awarded?}
    Decision -->|Won| Award[Contract Execution & Performance Bond]
    Decision -->|Lost| Debrief[Post-Mortem Analysis]
    
    Award --> Mobilize[Mobilize Site Equipment & Workforce]
    Mobilize --> Execution[Project Delivery & IPC Claims]
    Execution --> Handover([Practical Completion & Snagging])
`;
