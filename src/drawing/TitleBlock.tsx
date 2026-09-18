import React from 'react';
import { DrawingSpec } from './types';
import { HATCH } from './Hatch';
import { SYMBOL_PATHS } from './symbols';

interface TitleBlockProps {
  x: number;
  y: number;
  w: number;
  h: number;
  spec: DrawingSpec;
}

export function TitleBlock({ x, y, w, h, spec }: TitleBlockProps) {
  const tb = spec.titleBlock;
  const L = (yy: number) => <line x1={x} y1={yy} x2={x + w} y2={yy} stroke="#0f172a" strokeWidth={0.7} />;
  
  // Normalized row ratios
  const rows = [0.22, 0.16, 0.16, 0.16, 0.15, 0.15];
  let acc = y;
  const ys = rows.map(r => (acc += r * h));

  return (
    <g className="title-block">
      {/* Background Frame */}
      <rect x={x} y={y} width={w} height={h} fill="#ffffff" stroke="#0f172a" strokeWidth={1.4} />
      {ys.slice(0, -1).map((yy, i) => <React.Fragment key={i}>{L(yy)}</React.Fragment>)}

      {/* Row 1: Company Branding */}
      <text x={x + 12} y={y + 20} fontSize={18} fontWeight={900} fill="#0f172a" letterSpacing="0.5">
        PURVEYOLS
      </text>
      <text x={x + 12} y={y + 34} fontSize={7.5} fill="#475569" fontWeight={500}>
        Building and Civil Contractors · Plot No. 8, Buchi Road, Northmead, Lusaka, Zambia
      </text>

      {/* Row 2: Project Info */}
      <text x={x + 12} y={ys[0] + 16} fontSize={9.5} fontWeight={700} fill="#0f172a">
        PROJECT: {tb.project}
      </text>
      <text x={x + 12} y={ys[0] + 28} fontSize={7.5} fill="#475569">
        LOCATION: {tb.address}
      </text>

      {/* Row 3: Sheet Title */}
      <text x={x + 12} y={ys[1] + 17} fontSize={11} fontWeight={800} fill="#0284c7">
        {spec.title.toUpperCase()}
      </text>
      <text x={x + 12} y={ys[1] + 29} fontSize={7.5} fill="#64748b">
        {spec.subtitle || `${spec.type.toUpperCase().replace('-', ' ')}`}
      </text>

      {/* Row 4: Client */}
      <text x={x + 12} y={ys[2] + 18} fontSize={8.5} fill="#0f172a">
        <tspan fontWeight={700}>CLIENT: </tspan>
        {tb.client}
      </text>

      {/* Row 5: Authorizations (3 columns) */}
      <line x1={x + w / 3} y1={ys[2]} x2={x + w / 3} y2={ys[3]} stroke="#0f172a" strokeWidth={0.5} />
      <line x1={x + (2 * w) / 3} y1={ys[2]} x2={x + (2 * w) / 3} y2={ys[3]} stroke="#0f172a" strokeWidth={0.5} />
      
      <text x={x + 12} y={ys[3] - 14} fontSize={6.5} fill="#64748b" fontWeight={700}>DRAWN BY</text>
      <text x={x + 12} y={ys[3] - 4} fontSize={8.5} fontWeight={600} fill="#0f172a">{tb.drawnBy}</text>
      
      <text x={x + w / 3 + 12} y={ys[3] - 14} fontSize={6.5} fill="#64748b" fontWeight={700}>CHECKED BY</text>
      <text x={x + w / 3 + 12} y={ys[3] - 4} fontSize={8.5} fontWeight={600} fill="#0f172a">{tb.checkedBy}</text>
      
      <text x={x + (2 * w) / 3 + 12} y={ys[3] - 14} fontSize={6.5} fill="#64748b" fontWeight={700}>DATE</text>
      <text x={x + (2 * w) / 3 + 12} y={ys[3] - 4} fontSize={8.5} fontWeight={600} fill="#0f172a">{tb.date}</text>

      {/* Row 6: Scale, Sheet No, Rev (3 columns) */}
      <line x1={x + w / 3} y1={ys[3]} x2={x + w / 3} y2={y + h} stroke="#0f172a" strokeWidth={0.5} />
      <line x1={x + (2 * w) / 3} y1={ys[3]} x2={x + (2 * w) / 3} y2={y + h} stroke="#0f172a" strokeWidth={0.5} />
      
      <text x={x + 12} y={y + h - 16} fontSize={6.5} fill="#64748b" fontWeight={700}>SCALE</text>
      <text x={x + 12} y={y + h - 4} fontSize={10} fontWeight={800} fill="#0f172a">{spec.scale.label}</text>
      
      <text x={x + w / 3 + 12} y={y + h - 16} fontSize={6.5} fill="#64748b" fontWeight={700}>SHEET NO</text>
      <text x={x + w / 3 + 12} y={y + h - 4} fontSize={10} fontWeight={800} fill="#0284c7">{tb.sheetNo}</text>
      
      <text x={x + (2 * w) / 3 + 12} y={y + h - 16} fontSize={6.5} fill="#64748b" fontWeight={700}>REVISION</text>
      <text x={x + (2 * w) / 3 + 12} y={y + h - 4} fontSize={10} fontWeight={800} fill="#0f172a">{tb.revision}</text>
    </g>
  );
}

export function GraphicScale({ x, y, spec, k }: { x: number; y: number; spec: DrawingSpec; k: number }) {
  const isMetric = spec.units === 'metric';
  const unitLabel = isMetric ? 'METERS' : 'FEET';
  const stepModel = isMetric ? 5 : 10;
  const barWidth = stepModel * k;

  return (
    <g transform={`translate(${x},${y})`}>
      <text x={0} y={-8} fontSize={8} fontWeight={700} fill="#0f172a">
        GRAPHIC SCALE ({unitLabel})
      </text>
      <g>
        <rect x={0} y={0} width={barWidth} height={8} fill="#0f172a" />
        <rect x={barWidth} y={0} width={barWidth} height={8} fill="#ffffff" stroke="#0f172a" strokeWidth={0.6} />
        <rect x={barWidth * 2} y={0} width={barWidth} height={8} fill="#0f172a" />
        <rect x={barWidth * 3} y={0} width={barWidth} height={8} fill="#ffffff" stroke="#0f172a" strokeWidth={0.6} />
        <rect x={0} y={0} width={barWidth * 4} height={8} fill="none" stroke="#0f172a" strokeWidth={0.8} />

        <text x={0} y={18} fontSize={7} textAnchor="middle" fill="#0f172a">0</text>
        <text x={barWidth} y={18} fontSize={7} textAnchor="middle" fill="#0f172a">{stepModel}</text>
        <text x={barWidth * 2} y={18} fontSize={7} textAnchor="middle" fill="#0f172a">{stepModel * 2}</text>
        <text x={barWidth * 3} y={18} fontSize={7} textAnchor="middle" fill="#0f172a">{stepModel * 3}</text>
        <text x={barWidth * 4} y={18} fontSize={7} textAnchor="middle" fill="#0f172a">{stepModel * 4}</text>
      </g>
    </g>
  );
}

export function LegendBox({ x, y, w, items }: { x: number; y: number; w: number; items: NonNullable<DrawingSpec['legend']> }) {
  if (!items || items.length === 0) return null;
  const rowH = 22;
  const boxH = 30 + items.length * rowH;

  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={0} y={0} width={w} height={boxH} fill="#ffffff" stroke="#0f172a" strokeWidth={1.2} />
      <rect x={0} y={0} width={w} height={24} fill="#0f172a" />
      <text x={10} y={16} fontSize={9.5} fontWeight={800} fill="#ffffff">
        DRAWING LEGEND / SYMBOLS
      </text>

      {items.map((item, idx) => {
        const rowY = 32 + idx * rowH;
        return (
          <g key={idx} transform={`translate(0,${rowY})`}>
            {/* Legend Swatch */}
            {item.swatch === 'line' && (
              <line x1={12} y1={10} x2={48} y2={10} stroke={item.color || '#0f172a'} strokeWidth={2} />
            )}
            {item.swatch === 'dash' && (
              <line x1={12} y1={10} x2={48} y2={10} stroke={item.color || '#dc2626'} strokeWidth={1.4} strokeDasharray="6 4" />
            )}
            {item.swatch === 'hatch' && (
              <rect x={12} y={2} width={36} height={14} fill={item.color || '#94a3b8'} stroke="#0f172a" strokeWidth={0.8} />
            )}
            {item.swatch === 'circle' && (
              <circle cx={30} cy={10} r={6} fill={item.color || '#16a34a'} stroke="#0f172a" strokeWidth={0.8} />
            )}
            {item.swatch === 'symbol' && (
              <g transform="translate(30, 10)">
                <circle cx={0} cy={0} r={5} fill="#ffffff" stroke="#0284c7" strokeWidth={1.2} />
                <circle cx={0} cy={0} r={2} fill="#0284c7" />
              </g>
            )}

            <text x={58} y={13} fontSize={8} fill="#1e293b" fontWeight={500}>
              {item.label}
            </text>
          </g>
        );
      })}
    </g>
  );
}

export function DataTable({ x, y, w, table }: { x: number; y: number; w: number; table: { title: string; columns: string[]; rows: string[][] } }) {
  const rowH = 20;
  const headerH = 24;
  const colCount = table.columns.length || 1;
  const colW = w / colCount;
  const totalH = headerH + 20 + table.rows.length * rowH;

  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={0} y={0} width={w} height={totalH} fill="#ffffff" stroke="#0f172a" strokeWidth={1.2} />
      <rect x={0} y={0} width={w} height={headerH} fill="#0f172a" />
      <text x={10} y={16} fontSize={9} fontWeight={800} fill="#ffffff">
        {table.title.toUpperCase()}
      </text>

      {/* Column Headers */}
      <rect x={0} y={headerH} width={w} height={20} fill="#f1f5f9" stroke="#cbd5e1" strokeWidth={0.5} />
      {table.columns.map((col, idx) => (
        <text key={idx} x={idx * colW + 8} y={headerH + 14} fontSize={7.5} fontWeight={700} fill="#334155">
          {col}
        </text>
      ))}

      {/* Rows */}
      {table.rows.map((row, rIdx) => {
        const ry = headerH + 20 + rIdx * rowH;
        return (
          <g key={rIdx}>
            <line x1={0} y1={ry + rowH} x2={w} y2={ry + rowH} stroke="#e2e8f0" strokeWidth={0.5} />
            {row.map((cell, cIdx) => (
              <text key={cIdx} x={cIdx * colW + 8} y={ry + 14} fontSize={7.5} fill="#1e293b">
                {cell}
              </text>
            ))}
          </g>
        );
      })}
    </g>
  );
}
