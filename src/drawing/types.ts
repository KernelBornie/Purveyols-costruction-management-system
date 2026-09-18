export type Pt = [number, number];

export type SymbolName =
  | 'north'
  | 'iron-pin'
  | 'tree'
  | 'door'
  | 'window'
  | 'column'
  | 'beam'
  | 'manhole'
  | 'water-meter'
  | 'sewer-meter'
  | 'light'
  | 'level'
  | 'section-cut'
  | 'rebar';

export type Entity =
  | { kind: 'polyline'; pts: Pt[]; closed?: boolean; stroke?: string; width?: number; dash?: string; fill?: string }
  | { kind: 'rect'; x: number; y: number; w: number; h: number; stroke?: string; width?: number; dash?: string; fill?: string }
  | { kind: 'circle'; cx: number; cy: number; r: number; stroke?: string; width?: number; fill?: string; dash?: string }
  | { kind: 'arc'; cx: number; cy: number; r: number; a0: number; a1: number; stroke?: string; width?: number }
  | { kind: 'hatch'; pts: Pt[]; pattern: 'concrete' | 'earth' | 'steel' | 'masonry' | 'gravel' | 'water' | 'asphalt'; stroke?: string; width?: number }
  | { kind: 'text'; x: number; y: number; text: string; size?: number; anchor?: 'start' | 'middle' | 'end'; rotate?: number; bold?: boolean; color?: string }
  | { kind: 'dim'; from: Pt; to: Pt; offset?: number; label?: string; size?: number }
  | { kind: 'symbol'; name: SymbolName; x: number; y: number; s?: number; rotate?: number; label?: string }
  | { kind: 'leader'; pts: Pt[]; text: string; size?: number }
  | { kind: 'grid'; x0: number; y0: number; dx: number; dy: number; nx: number; ny: number; labelsX?: string[]; labelsY?: string[] };

export interface DrawingSpec {
  type: 'site-plan' | 'floor-plan' | 'elevation' | 'section' | 'foundation' | 'structural' | 'roof-plan' | 'drainage' | 'detail';
  title: string;
  subtitle?: string;
  units: 'metric' | 'imperial';
  /** Drawing extent in model units (meters or feet) */
  extents: { width: number; height: number };
  sheet: {
    size: 'A4' | 'A3' | 'A1' | 'ARCH-D' | 'ANSI-B';
    orientation: 'portrait' | 'landscape';
    number?: string;
    revision?: string;
  };
  scale: { label: string; ratio: number };
  entities: Entity[];
  legend?: { swatch: 'line' | 'dash' | 'hatch' | 'circle' | 'symbol'; color?: string; label: string }[];
  tables?: { title: string; columns: string[]; rows: string[][] }[];
  titleBlock: {
    project: string;
    client: string;
    address: string;
    drawnBy: string;
    checkedBy: string;
    date: string;
    sheetNo: string;
    revision: string;
  };
}

export type DrawPayload =
  | { engine: 'drawing'; spec: DrawingSpec }
  | { engine: 'mermaid'; code: string; title?: string }
  | { engine: 'svg'; code: string; title?: string }
  | { engine: 'function'; spec: { title?: string; xDomain: [number, number]; yDomain?: [number, number]; functions: { fn: string; color?: string; label?: string }[] } };
