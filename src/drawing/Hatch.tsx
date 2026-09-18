export interface HatchConfig {
  size: number;
  angle: number;
  color: string;
  spacing: number;
  type?: 'lines' | 'dots' | 'cross';
}

export const HATCH: Record<string, HatchConfig> = {
  concrete: { size: 12, angle: 45, color: '#475569', spacing: 6, type: 'lines' },
  masonry: { size: 10, angle: 135, color: '#334155', spacing: 5, type: 'lines' },
  earth: { size: 14, angle: 45, color: '#a16207', spacing: 8, type: 'lines' },
  gravel: { size: 12, angle: 0, color: '#64748b', spacing: 10, type: 'dots' },
  steel: { size: 8, angle: 45, color: '#1d4ed8', spacing: 4, type: 'lines' },
  water: { size: 12, angle: 0, color: '#0284c7', spacing: 8, type: 'lines' },
  asphalt: { size: 14, angle: 0, color: '#94a3b8', spacing: 12, type: 'dots' },
};
