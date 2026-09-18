import React from 'react';
import { SymbolName } from './types';

export const SYMBOL_PATHS: Record<SymbolName, (s: number) => React.ReactElement> = {
  'north': (s: number) => (
    <g>
      <circle cx={0} cy={0} r={s} fill="#ffffff" stroke="#0f172a" strokeWidth={1.2} />
      <path d={`M0,${-s * 0.75} L${s * 0.25},${s * 0.35} L0,${s * 0.12} L${-s * 0.25},${s * 0.35} Z`} fill="#0f172a" />
      <text x={0} y={-s - 5} textAnchor="middle" fontSize={s * 0.7} fontWeight="800" fill="#0f172a">N</text>
    </g>
  ),
  'iron-pin': (s: number) => (
    <g>
      <circle cx={0} cy={0} r={s * 0.45} fill="#ffffff" stroke="#0f172a" strokeWidth={1.4} />
      <circle cx={0} cy={0} r={s * 0.16} fill="#0f172a" />
    </g>
  ),
  'tree': (s: number) => (
    <g>
      <circle cx={0} cy={0} r={s} fill="#dcfce7" stroke="#16a34a" strokeWidth={1.2} />
      <circle cx={0} cy={0} r={s * 0.35} fill="none" stroke="#16a34a" strokeWidth={0.8} />
      <line x1={-s * 0.2} y1={0} x2={s * 0.2} y2={0} stroke="#16a34a" strokeWidth={0.8} />
      <line x1={0} y1={-s * 0.2} x2={0} y2={s * 0.2} stroke="#16a34a" strokeWidth={0.8} />
    </g>
  ),
  'door': (s: number) => (
    <g>
      <line x1={0} y1={0} x2={s} y2={0} stroke="#0f172a" strokeWidth={1.4} />
      <path d={`M${s},0 A${s},${s} 0 0 1 0,${s}`} fill="none" stroke="#0f172a" strokeWidth={0.9} strokeDasharray="3 2" />
    </g>
  ),
  'window': (s: number) => (
    <g>
      <rect x={-s / 2} y={-3} width={s} height={6} fill="#ffffff" stroke="#0f172a" strokeWidth={1.2} />
      <line x1={-s / 2} y1={0} x2={s / 2} y2={0} stroke="#0284c7" strokeWidth={0.8} />
    </g>
  ),
  'column': (s: number) => (
    <g>
      <rect x={-s / 2} y={-s / 2} width={s} height={s} fill="#0f172a" stroke="#0f172a" strokeWidth={1} />
      <line x1={-s / 2} y1={-s / 2} x2={s / 2} y2={s / 2} stroke="#ffffff" strokeWidth={0.6} />
      <line x1={-s / 2} y1={s / 2} x2={s / 2} y2={-s / 2} stroke="#ffffff" strokeWidth={0.6} />
    </g>
  ),
  'beam': (s: number) => (
    <g>
      <rect x={-s} y={-s / 4} width={s * 2} height={s / 2} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1} />
      <line x1={-s} y1={0} x2={s} y2={0} stroke="#dc2626" strokeWidth={0.8} strokeDasharray="4 2" />
    </g>
  ),
  'manhole': (s: number) => (
    <g>
      <circle cx={0} cy={0} r={s} fill="#ffffff" stroke="#7c3aed" strokeWidth={1.5} />
      <circle cx={0} cy={0} r={s * 0.75} fill="none" stroke="#7c3aed" strokeWidth={0.8} strokeDasharray="2 2" />
      <text x={0} y={s * 0.35} textAnchor="middle" fontSize={s * 0.8} fill="#7c3aed" fontWeight="800">MH</text>
    </g>
  ),
  'water-meter': (s: number) => (
    <g>
      <rect x={-s / 2} y={-s / 2} width={s} height={s} fill="#ffffff" stroke="#0284c7" strokeWidth={1.5} rx={2} />
      <text x={0} y={s * 0.35} textAnchor="middle" fontSize={s * 0.8} fill="#0284c7" fontWeight="800">W</text>
    </g>
  ),
  'sewer-meter': (s: number) => (
    <g>
      <rect x={-s / 2} y={-s / 2} width={s} height={s} fill="#ffffff" stroke="#7c3aed" strokeWidth={1.5} rx={2} />
      <text x={0} y={s * 0.35} textAnchor="middle" fontSize={s * 0.8} fill="#7c3aed" fontWeight="800">S</text>
    </g>
  ),
  'light': (s: number) => (
    <g>
      <circle cx={0} cy={0} r={s} fill="#ffffff" stroke="#eab308" strokeWidth={1.2} />
      <line x1={-s * 0.7} y1={-s * 0.7} x2={s * 0.7} y2={s * 0.7} stroke="#eab308" strokeWidth={1} />
      <line x1={-s * 0.7} y1={s * 0.7} x2={s * 0.7} y2={-s * 0.7} stroke="#eab308" strokeWidth={1} />
    </g>
  ),
  'level': (s: number) => (
    <g>
      <path d={`M0,0 L${s * 0.8},${-s * 0.8} L${-s * 0.8},${-s * 0.8} Z`} fill="#0f172a" />
      <line x1={-s} y1={0} x2={s * 1.4} y2={0} stroke="#0f172a" strokeWidth={1.2} />
    </g>
  ),
  'section-cut': (s: number) => (
    <g>
      <circle cx={0} cy={0} r={s} fill="#ffffff" stroke="#dc2626" strokeWidth={1.5} />
      <line x1={-s} y1={0} x2={s} y2={0} stroke="#dc2626" strokeWidth={1} />
      <path d={`M0,${-s} L${s * 0.6},${-s * 1.5} L${-s * 0.6},${-s * 1.5} Z`} fill="#dc2626" />
      <text x={0} y={-s * 0.15} textAnchor="middle" fontSize={s * 0.7} fill="#dc2626" fontWeight="800">A</text>
      <text x={0} y={s * 0.7} textAnchor="middle" fontSize={s * 0.6} fill="#0f172a" fontWeight="700">1</text>
    </g>
  ),
  'rebar': (s: number) => (
    <g>
      <circle cx={0} cy={0} r={s * 0.5} fill="#dc2626" stroke="#0f172a" strokeWidth={0.8} />
      <circle cx={0} cy={0} r={s * 0.2} fill="#ffffff" />
    </g>
  )
};
