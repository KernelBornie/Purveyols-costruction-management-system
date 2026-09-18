import React, { useMemo, forwardRef } from 'react';
import { DrawingSpec, Entity, Pt } from './types';
import { SYMBOL_PATHS } from './symbols';
import { HATCH } from './Hatch';
import { TitleBlock, GraphicScale, LegendBox, DataTable } from './TitleBlock';

const SHEETS: Record<string, [number, number]> = {
  'A4': [794, 1123],
  'A3': [1123, 1587],
  'A1': [1684, 2384],
  'ANSI-B': [792, 1224],
  'ARCH-D': [2448, 3168],
};

const DEFAULT_STROKE = '#0f172a';

interface Props {
  spec: DrawingSpec;
  className?: string;
}

export const DrawingRenderer = forwardRef<SVGSVGElement, Props>(({ spec, className }, ref) => {
  const [sw, sh] = useMemo(() => {
    const sheetDim = SHEETS[spec.sheet?.size] || SHEETS['A3'];
    return spec.sheet?.orientation === 'portrait' ? [sheetDim[0], sheetDim[1]] : [sheetDim[1], sheetDim[0]];
  }, [spec.sheet]);

  // Margin and frame calculation
  const M = 28;
  const TB_W = Math.min(sw * 0.38, 480);
  const TB_H = Math.min(sh * 0.22, 210);

  const frameX = M + 10;
  const frameY = M + 10;
  const frameW = sw - (M + 10) * 2;
  const frameH = sh - (M + 10) * 2;

  // Drawing model space boundary
  const extW = Math.max(spec.extents?.width || 100, 10);
  const extH = Math.max(spec.extents?.height || 100, 10);

  // Leave room for legends, title block, and margin
  const availW = frameW - (spec.legend?.length ? 300 : 80);
  const availH = frameH - TB_H - 40;

  const k = Math.min(availW / extW, availH / extH) * 0.88;
  const ox = frameX + 40 + (availW - extW * k) / 2;
  const oy = frameY + 30 + (availH - extH * k) / 2;

  const P = (p: Pt) => `${p[0]},${p[1]}`;
  const poly = (pts: Pt[], closed?: boolean) => `M${pts.map(P).join(' L')}${closed ? ' Z' : ''}`;

  const renderDim = (e: Extract<Entity, { kind: 'dim' }>, i: number) => {
    const [x1, y1] = e.from;
    const [x2, y2] = e.to;
    const off = e.offset ?? 14;
    const isHoriz = Math.abs(y2 - y1) < Math.abs(x2 - x1);

    let a: Pt, b: Pt, ta: Pt, tb: Pt, lp: Pt;
    if (isHoriz) {
      const y = y1 + (y1 > extH / 2 ? off : -off);
      a = [x1, y];
      b = [x2, y];
      ta = [x1, y1];
      tb = [x2, y2];
      lp = [(x1 + x2) / 2, y - 4];
    } else {
      const x = x1 + (x1 > extW / 2 ? off : -off);
      a = [x, y1];
      b = [x, y2];
      ta = [x1, y1];
      tb = [x2, y2];
      lp = [x - 4, (y1 + y2) / 2];
    }

    return (
      <g key={i} className="dimension">
        {/* Extension Lines */}
        <line x1={ta[0]} y1={ta[1]} x2={a[0]} y2={a[1]} stroke="#94a3b8" strokeWidth={0.6 / k} />
        <line x1={tb[0]} y1={tb[1]} x2={b[0]} y2={b[1]} stroke="#94a3b8" strokeWidth={0.6 / k} />
        {/* Dimension Line */}
        <line
          x1={a[0]}
          y1={a[1]}
          x2={b[0]}
          y2={b[1]}
          stroke="#0f172a"
          strokeWidth={0.8 / k}
          markerStart="url(#tick)"
          markerEnd="url(#tick)"
        />
        {/* Dimension Text */}
        <text
          x={lp[0]}
          y={lp[1]}
          fontSize={Math.max(6.5, 9 / k)}
          textAnchor="middle"
          fill="#0f172a"
          fontWeight={700}
          transform={isHoriz ? undefined : `rotate(-90 ${lp[0]} ${lp[1]})`}
        >
          {e.label ?? ''}
        </text>
      </g>
    );
  };

  const renderEntity = (e: Entity, i: number) => {
    switch (e.kind) {
      case 'polyline':
        return (
          <path
            key={i}
            d={poly(e.pts, e.closed)}
            fill={e.fill ?? 'none'}
            stroke={e.stroke ?? DEFAULT_STROKE}
            strokeWidth={e.width ?? 1}
            strokeDasharray={e.dash}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        );
      case 'rect':
        return (
          <rect
            key={i}
            x={e.x}
            y={e.y}
            width={e.w}
            height={e.h}
            fill={e.fill ?? 'none'}
            stroke={e.stroke ?? DEFAULT_STROKE}
            strokeWidth={e.width ?? 1}
            strokeDasharray={e.dash}
          />
        );
      case 'circle':
        return (
          <circle
            key={i}
            cx={e.cx}
            cy={e.cy}
            r={e.r}
            fill={e.fill ?? 'none'}
            stroke={e.stroke ?? DEFAULT_STROKE}
            strokeWidth={e.width ?? 1}
            strokeDasharray={e.dash}
          />
        );
      case 'arc':
        return (
          <path
            key={i}
            d={`M ${e.cx + e.r * Math.cos((e.a0 * Math.PI) / 180)},${e.cy + e.r * Math.sin((e.a0 * Math.PI) / 180)} A ${e.r},${e.r} 0 ${Math.abs(e.a1 - e.a0) > 180 ? 1 : 0} ${e.a1 > e.a0 ? 1 : 0} ${e.cx + e.r * Math.cos((e.a1 * Math.PI) / 180)},${e.cy + e.r * Math.sin((e.a1 * Math.PI) / 180)}`}
            fill="none"
            stroke={e.stroke ?? DEFAULT_STROKE}
            strokeWidth={e.width ?? 1}
          />
        );
      case 'hatch': {
        const h = HATCH[e.pattern] || HATCH.concrete;
        const id = `hp-${e.pattern}`;
        return (
          <g key={i}>
            <defs>
              <pattern
                id={id}
                width={h.size}
                height={h.size}
                patternUnits="userSpaceOnUse"
                patternTransform={`rotate(${h.angle})`}
              >
                <line x1={0} y1={0} x2={0} y2={h.size} stroke={h.color} strokeWidth={0.9} strokeOpacity={0.85} />
              </pattern>
            </defs>
            <path
              d={poly(e.pts, true)}
              fill={`url(#${id})`}
              stroke={e.stroke || DEFAULT_STROKE}
              strokeWidth={e.width || 1}
            />
          </g>
        );
      }
      case 'text':
        return (
          <text
            key={i}
            x={e.x}
            y={e.y}
            fontSize={e.size ?? 8}
            textAnchor={e.anchor ?? 'start'}
            fontWeight={e.bold ? 800 : 500}
            fill={e.color ?? DEFAULT_STROKE}
            transform={e.rotate ? `rotate(${e.rotate} ${e.x} ${e.y})` : undefined}
          >
            {e.text}
          </text>
        );
      case 'dim':
        return renderDim(e, i);
      case 'symbol': {
        const symbolRenderer = SYMBOL_PATHS[e.name];
        const sSize = (e.s ?? 12) / k;
        return (
          <g key={i} transform={`translate(${e.x},${e.y}) rotate(${e.rotate ?? 0})`}>
            {symbolRenderer ? symbolRenderer(sSize) : <circle cx={0} cy={0} r={4} fill="#dc2626" />}
            {e.label && (
              <text x={0} y={sSize + 8} fontSize={Math.max(6, 8 / k)} textAnchor="middle" fill="#0f172a" fontWeight={700}>
                {e.label}
              </text>
            )}
          </g>
        );
      }
      case 'leader': {
        const pts = e.pts;
        const last = pts[pts.length - 1];
        return (
          <g key={i} className="leader">
            <polyline points={pts.map(P).join(' ')} fill="none" stroke="#0f172a" strokeWidth={0.8 / k} />
            <circle cx={pts[0][0]} cy={pts[0][1]} r={1.5 / k} fill="#0f172a" />
            <text x={last[0] + 4 / k} y={last[1] + 3 / k} fontSize={Math.max(6.5, 8 / k)} fill="#0f172a" fontWeight={600}>
              {e.text}
            </text>
          </g>
        );
      }
      case 'grid': {
        const xs = Array.from({ length: e.nx + 1 }, (_, j) => e.x0 + j * e.dx);
        const ys = Array.from({ length: e.ny + 1 }, (_, j) => e.y0 + j * e.dy);
        const bubbleR = Math.max(4, 7 / k);

        return (
          <g key={i} className="structural-grid">
            {xs.map((x, j) => (
              <g key={`gx-${j}`}>
                <line
                  x1={x}
                  y1={e.y0 - 5}
                  x2={x}
                  y2={e.y0 + e.ny * e.dy + 5}
                  stroke="#dc2626"
                  strokeWidth={0.6 / k}
                  strokeDasharray={`${8 / k} ${3 / k} ${2 / k} ${3 / k}`}
                />
                <circle cx={x} cy={e.y0 - 12 / k} r={bubbleR} fill="#ffffff" stroke="#dc2626" strokeWidth={0.9 / k} />
                <text
                  x={x}
                  y={e.y0 - 9 / k}
                  fontSize={Math.max(6, 7.5 / k)}
                  textAnchor="middle"
                  fill="#dc2626"
                  fontWeight={800}
                >
                  {e.labelsX?.[j] ?? j + 1}
                </text>
              </g>
            ))}
            {ys.map((y, j) => (
              <g key={`gy-${j}`}>
                <line
                  x1={e.x0 - 5}
                  y1={y}
                  x2={e.x0 + e.nx * e.dx + 5}
                  y2={y}
                  stroke="#dc2626"
                  strokeWidth={0.6 / k}
                  strokeDasharray={`${8 / k} ${3 / k} ${2 / k} ${3 / k}`}
                />
                <circle cx={e.x0 - 12 / k} cy={y} r={bubbleR} fill="#ffffff" stroke="#dc2626" strokeWidth={0.9 / k} />
                <text
                  x={e.x0 - 12 / k}
                  y={y + 3 / k}
                  fontSize={Math.max(6, 7.5 / k)}
                  textAnchor="middle"
                  fill="#dc2626"
                  fontWeight={800}
                >
                  {e.labelsY?.[j] ?? String.fromCharCode(65 + j)}
                </text>
              </g>
            ))}
          </g>
        );
      }
    }
  };

  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${sw} ${sh}`}
      width="100%"
      style={{ background: '#ffffff', display: 'block' }}
      className={className}
      fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    >
      <defs>
        <marker id="tick" markerWidth="9" markerHeight="9" refX="4.5" refY="4.5" orient="auto">
          <line x1="1.5" y1="7.5" x2="7.5" y2="1.5" stroke="#0f172a" strokeWidth="1" />
        </marker>
        <marker id="dimArrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
          <path d="M0,0 L7,3 L0,6 z" fill="#0f172a" />
        </marker>
      </defs>

      {/* Outer Border & Margins */}
      <rect x={M} y={M} width={sw - M * 2} height={sh - M * 2} fill="#ffffff" stroke="#0f172a" strokeWidth={1.6} />
      <rect x={M + 8} y={M + 8} width={sw - (M + 8) * 2} height={sh - (M + 8) * 2} fill="none" stroke="#0f172a" strokeWidth={0.6} />

      {/* Model Space Group */}
      <g transform={`translate(${ox},${oy}) scale(${k})`}>
        {spec.entities.map(renderEntity)}
      </g>

      {/* North Arrow in Top Right of Drawing Window */}
      <g transform={`translate(${frameX + frameW - (spec.legend?.length ? 310 : 60)}, ${frameY + 45})`}>
        {SYMBOL_PATHS.north(24)}
      </g>

      {/* Legend Box */}
      {spec.legend && spec.legend.length > 0 && (
        <LegendBox
          x={frameX + frameW - 270}
          y={frameY + 95}
          w={260}
          items={spec.legend}
        />
      )}

      {/* Data / Compliance Schedule Tables */}
      {spec.tables?.map((t, idx) => (
        <DataTable
          key={idx}
          x={frameX + frameW - 270}
          y={frameY + 110 + (spec.legend ? spec.legend.length * 22 + 40 : 0) + idx * 140}
          w={260}
          table={t}
        />
      ))}

      {/* Graphic Scale Bar */}
      <GraphicScale x={frameX + 20} y={sh - M - 35} spec={spec} k={k} />

      {/* Title Block in Bottom Right */}
      <TitleBlock
        x={frameX + frameW - TB_W}
        y={frameY + frameH - TB_H}
        w={TB_W}
        h={TB_H}
        spec={spec}
      />
    </svg>
  );
});

DrawingRenderer.displayName = 'DrawingRenderer';
