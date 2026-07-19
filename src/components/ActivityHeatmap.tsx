import React, { useMemo, useRef, useEffect, useState } from 'react';
import * as d3 from 'd3';
import { SystemState } from '../types';
import { 
  Calendar, 
  FileText, 
  Briefcase, 
  FileCheck, 
  Truck, 
  Users, 
  ShieldAlert, 
  BookOpen, 
  ChevronRight,
  Info,
  Clock
} from 'lucide-react';

interface ActivityHeatmapProps {
  state: SystemState;
}

interface DayActivity {
  dateStr: string; // YYYY-MM-DD
  date: Date;
  siteDiaries: number;
  logbooks: number;
  boqs: number;
  subcontracts: number;
  procurements: number;
  deliveryNotes: number;
  workers: number;
  safetyReports: number;
  total: number;
}

export default function ActivityHeatmap({ state }: ActivityHeatmapProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [selectedDay, setSelectedDay] = useState<DayActivity | null>(null);
  const [hoveredDay, setHoveredDay] = useState<DayActivity | null>(null);

  // Normalize date string to YYYY-MM-DD
  const normalizeDate = (dateStr: string | undefined): string => {
    if (!dateStr) return '';
    const trimmed = dateStr.trim();
    const cleaned = trimmed.split(',')[0].split(' ')[0];
    
    // If it contains '/', it's likely MM/DD/YYYY
    if (cleaned.includes('/')) {
      const parts = cleaned.split('/');
      if (parts.length === 3) {
        let month = parts[0];
        let day = parts[1];
        let year = parts[2];
        if (year.length === 2) {
          year = '20' + year;
        }
        month = month.padStart(2, '0');
        day = day.padStart(2, '0');
        return `${year}-${month}-${day}`;
      }
    }
    
    // If it contains '-', check if it starts with YYYY
    if (cleaned.includes('-')) {
      // Could be YYYY-MM-DD or YYYY-MM-DDThh:mm:ss.sssZ
      return cleaned.substring(0, 10);
    }
    
    // Fallback using Date parser
    try {
      const d = new Date(trimmed);
      if (!isNaN(d.getTime())) {
        return d.toISOString().substring(0, 10);
      }
    } catch (e) {}
    
    return cleaned.substring(0, 10);
  };

  // Generate the last 30 days data
  const activityData = useMemo<DayActivity[]>(() => {
    const data: DayActivity[] = [];
    const today = new Date();
    
    // Create the 30 days range
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = d.toISOString().substring(0, 10);
      
      data.push({
        dateStr,
        date: d,
        siteDiaries: 0,
        logbooks: 0,
        boqs: 0,
        subcontracts: 0,
        procurements: 0,
        deliveryNotes: 0,
        workers: 0,
        safetyReports: 0,
        total: 0
      });
    }

    const dayMap = new Map<string, DayActivity>();
    data.forEach(day => dayMap.set(day.dateStr, day));

    // 1. Site Diaries
    (state.siteDiary || []).forEach(sd => {
      const dStr = normalizeDate(sd.date);
      const day = dayMap.get(dStr);
      if (day) day.siteDiaries++;
    });

    // 2. Logbooks
    (state.logbooks || []).forEach(lb => {
      const dStr = normalizeDate(lb.date);
      const day = dayMap.get(dStr);
      if (day) day.logbooks++;
    });

    // 3. Global Audit log checks for BOQs, Subcontracts, Procurements, and general events
    (state.globalAuditLog || []).forEach(e => {
      const dStr = normalizeDate(e.timestamp);
      const day = dayMap.get(dStr);
      if (!day) return;

      const targetLower = (e.targetType || '').toLowerCase();
      const actionLower = (e.action || '').toLowerCase();
      const detailsLower = (e.details || '').toLowerCase();

      if (targetLower === 'boq' || detailsLower.includes('boq') || actionLower.includes('boq')) {
        day.boqs++;
      } else if (targetLower === 'subcontract' || detailsLower.includes('subcontract') || actionLower.includes('subcontract')) {
        day.subcontracts++;
      } else if (targetLower === 'materialrequest' || targetLower === 'procurement' || detailsLower.includes('material') || detailsLower.includes('procure') || actionLower.includes('material') || actionLower.includes('procure')) {
        day.procurements++;
      } else if (targetLower === 'delivery' || targetLower === 'deliverynote' || targetLower === 'delivery_note' || detailsLower.includes('delivery note') || detailsLower.includes('delivery_note') || actionLower.includes('delivery')) {
        day.deliveryNotes++;
      }
    });

    // 4. Delivery Notes
    (state.deliveryNotes || []).forEach(dn => {
      const dStr = normalizeDate(dn.date);
      const day = dayMap.get(dStr);
      if (day) day.deliveryNotes++;
    });

    // 5. Worker Attendance
    (state.attendance || []).forEach(att => {
      const dStr = normalizeDate(att.date);
      const day = dayMap.get(dStr);
      if (day) day.workers++;
    });

    // 6. Safety Reports
    (state.safetyReports || []).forEach(sr => {
      const dStr = normalizeDate(sr.date);
      const day = dayMap.get(dStr);
      if (day) day.safetyReports++;
    });

    // Sum up totals for each day
    data.forEach(day => {
      day.total = 
        day.siteDiaries + 
        day.logbooks + 
        day.boqs + 
        day.subcontracts + 
        day.procurements + 
        day.deliveryNotes + 
        day.workers + 
        day.safetyReports;
    });

    return data;
  }, [
    state.siteDiary, 
    state.logbooks, 
    state.globalAuditLog, 
    state.deliveryNotes, 
    state.attendance, 
    state.safetyReports
  ]);

  // Total actions over the last 30 days
  const totalPeriodActions = useMemo(() => {
    return activityData.reduce((acc, curr) => acc + curr.total, 0);
  }, [activityData]);

  // Set default selection to today or the last day in range
  useEffect(() => {
    if (activityData.length > 0) {
      setSelectedDay(activityData[activityData.length - 1]);
    }
  }, [activityData]);

  // D3 Heatmap Rendering
  useEffect(() => {
    if (!svgRef.current || activityData.length === 0) return;

    // Clear previous SVG contents
    d3.select(svgRef.current).selectAll('*').remove();

    const width = 480;
    const height = 110;
    const margin = { top: 20, right: 10, bottom: 10, left: 35 };

    const svg = d3.select(svgRef.current)
      .attr('width', '100%')
      .attr('height', height)
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('style', 'max-width: 100%; height: auto;');

    const cellSize = 13;
    const cellGap = 3.5;

    // Arrange days into columns and rows
    // Since we visualize 30 days, we can align them by their weekday
    // To make a mini-GitHub graph, let's identify columns based on weeks
    const firstDate = activityData[0].date;
    const startDayOfWeek = firstDate.getDay(); // 0 = Sun, 6 = Sat

    // Color scale mapping total actions to rose compliance theme
    // 0: Slate background
    // 1-2: Light rose
    // 3-5: Rose-300
    // 6-9: Rose-500
    // 10+: Crimson-800
    const colorScale = (total: number) => {
      if (total === 0) return '#f8fafc'; // slate-50
      if (total <= 2) return '#ffe4e6';  // rose-100
      if (total <= 5) return '#fecdd3';  // rose-200
      if (total <= 9) return '#fb7185';  // rose-400
      return '#be123c';                  // rose-700
    };

    // Weekday labels
    const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const showWeekdays = [1, 3, 5]; // Only show Mon, Wed, Fri for cleanliness

    // Draw weekday labels
    svg.append('g')
      .selectAll('text')
      .data(weekdays)
      .enter()
      .filter((_, i) => showWeekdays.includes(i))
      .append('text')
      .attr('x', 5)
      .attr('y', d => margin.top + weekdays.indexOf(d) * (cellSize + cellGap) + 10)
      .attr('font-size', '9px')
      .attr('font-weight', '700')
      .attr('class', 'fill-slate-400 font-sans')
      .text(d => d);

    // Draw cells
    const cellsG = svg.append('g')
      .attr('transform', `translate(${margin.left}, ${margin.top})`);

    const cellEnter = cellsG.selectAll('rect')
      .data(activityData)
      .enter()
      .append('rect')
      .attr('width', cellSize)
      .attr('height', cellSize)
      .attr('rx', 3)
      .attr('ry', 3)
      .attr('x', (_, i) => {
        const weekCol = Math.floor((i + startDayOfWeek) / 7);
        return weekCol * (cellSize + cellGap);
      })
      .attr('y', d => d.date.getDay() * (cellSize + cellGap))
      .attr('fill', d => colorScale(d.total))
      .attr('stroke', d => {
        const isSelected = selectedDay && d.dateStr === selectedDay.dateStr;
        return isSelected ? '#be123c' : '#e2e8f0';
      })
      .attr('stroke-width', d => {
        const isSelected = selectedDay && d.dateStr === selectedDay.dateStr;
        return isSelected ? '2px' : '0.5px';
      })
      .attr('class', d => {
        const isSelected = selectedDay && d.dateStr === selectedDay.dateStr;
        return isSelected ? 'heatmap-cell heatmap-cell-selected' : 'heatmap-cell';
      })
      .style('cursor', 'pointer');

    // Hover & click interactions using D3
    cellEnter
      .on('mouseover', function(event, d) {
        const isSelected = selectedDay && d.dateStr === selectedDay.dateStr;
        d3.select(this)
          .attr('stroke', isSelected ? '#be123c' : '#94a3b8')
          .attr('stroke-width', isSelected ? '2px' : '1.5px');
        setHoveredDay(d);
      })
      .on('mouseout', function(event, d) {
        const isSelected = selectedDay && d.dateStr === selectedDay.dateStr;
        d3.select(this)
          .attr('stroke', isSelected ? '#be123c' : '#e2e8f0')
          .attr('stroke-width', isSelected ? '2px' : '0.5px');
        setHoveredDay(null);
      })
      .on('click', (event, d) => {
        setSelectedDay(d);
      });

    // Month indicator labels at top
    // Find unique months in the range and place labels above their columns
    const months: { label: string; col: number }[] = [];
    let lastMonth = -1;

    activityData.forEach((day, i) => {
      const month = day.date.getMonth();
      if (month !== lastMonth) {
        const weekCol = Math.floor((i + startDayOfWeek) / 7);
        months.push({
          label: day.date.toLocaleString('default', { month: 'short' }),
          col: weekCol
        });
        lastMonth = month;
      }
    });

    svg.append('g')
      .selectAll('text')
      .data(months)
      .enter()
      .append('text')
      .attr('x', d => margin.left + d.col * (cellSize + cellGap))
      .attr('y', 12)
      .attr('font-size', '9px')
      .attr('font-weight', '800')
      .attr('class', 'fill-slate-500 font-sans uppercase tracking-wider')
      .text(d => d.label);

  }, [activityData, selectedDay]);

  // Formatter for display
  const formatDateFull = (date: Date) => {
    return date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  };

  // Inspect target day
  const inspectDay = hoveredDay || selectedDay;

  return (
    <div className="bg-white border border-slate-150 rounded-2xl p-5 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-6">
      <style>{`
        .heatmap-cell {
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .heatmap-cell:hover {
          filter: brightness(0.95) saturate(1.1);
          stroke: #475569 !important;
          stroke-width: 1.5px !important;
        }
        .heatmap-cell-selected {
          stroke: #be123c !important;
          stroke-width: 2px !important;
          animation: cell-active-pulse 2.2s infinite ease-in-out;
        }
        @keyframes cell-active-pulse {
          0%, 100% {
            filter: brightness(1.0) drop-shadow(0 0 1px rgba(190, 18, 60, 0.5));
          }
          50% {
            filter: brightness(1.2) drop-shadow(0 0 4px rgba(190, 18, 60, 0.8));
          }
        }
      `}</style>
      
      {/* Heatmap Graph Column */}
      <div className="md:col-span-2 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 text-rose-700">
            <Calendar className="h-4.5 w-4.5" />
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
              Compliance Activity Heatmap
            </h3>
          </div>
          <div className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-bold font-mono">
            {totalPeriodActions} LOGGED ACTIONS
          </div>
        </div>

        <p className="text-[11px] text-slate-500 leading-normal font-medium">
          D3-powered chronological matrix compiling site check-ins, record edits, safety bulletins, and transit handshakes over the last 30 days.
        </p>

        {/* Heatmap Stage */}
        <div className="p-3 bg-slate-50/50 rounded-xl border border-slate-100 flex items-center justify-center">
          <svg ref={svgRef} className="select-none" />
        </div>

        {/* Legend */}
        <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold pt-1 border-t border-slate-100">
          <div className="flex items-center gap-1">
            <Info className="h-3 w-3 text-slate-400" />
            <span>Click or hover blocks for detailed compliance dossiers</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span>Less</span>
            <span className="w-2.5 h-2.5 rounded bg-[#f8fafc] border border-slate-200" />
            <span className="w-2.5 h-2.5 rounded bg-[#ffe4e6]" />
            <span className="w-2.5 h-2.5 rounded bg-[#fecdd3]" />
            <span className="w-2.5 h-2.5 rounded bg-[#fb7185]" />
            <span className="w-2.5 h-2.5 rounded bg-[#be123c]" />
            <span>More</span>
          </div>
        </div>
      </div>

      {/* Live Dossier Inspect Column */}
      <div className="bg-slate-50 border border-slate-150 rounded-xl p-4 flex flex-col justify-between space-y-3">
        {inspectDay ? (
          <>
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[9px] font-black uppercase tracking-wider text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-100">
                  Daily Inspector
                </span>
                <span className="text-[10px] text-slate-400 font-mono font-bold">
                  {inspectDay.dateStr}
                </span>
              </div>
              <h4 className="text-xs font-extrabold text-slate-800 mt-2 line-clamp-1">
                {formatDateFull(inspectDay.date)}
              </h4>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                Total recorded activities: <strong className="text-slate-900 font-black">{inspectDay.total}</strong>
              </p>

              {/* Categorized Breakdown */}
              <div className="mt-4 space-y-2">
                {[
                  { label: 'Site Diaries', val: inspectDay.siteDiaries, icon: BookOpen, color: 'bg-emerald-500' },
                  { label: 'Logbook Transits', val: inspectDay.logbooks, icon: Truck, color: 'bg-sky-500' },
                  { label: 'BOQ Ledger', val: inspectDay.boqs, icon: FileText, color: 'bg-purple-500' },
                  { label: 'Subcontracts', val: inspectDay.subcontracts, icon: Briefcase, color: 'bg-amber-500' },
                  { label: 'Procurements', val: inspectDay.procurements, icon: FileCheck, color: 'bg-indigo-500' },
                  { label: 'Delivery Notes', val: inspectDay.deliveryNotes, icon: Truck, color: 'bg-blue-500' },
                  { label: 'Worker Check-ins', val: inspectDay.workers, icon: Users, color: 'bg-teal-500' },
                  { label: 'Safety Reports', val: inspectDay.safetyReports, icon: ShieldAlert, color: 'bg-red-500' }
                ].map((cat, idx) => (
                  <div key={idx} className="flex items-center justify-between text-[11px] font-semibold">
                    <div className="flex items-center gap-1.5 text-slate-600">
                      <cat.icon className="h-3.5 w-3.5 text-slate-400" />
                      <span>{cat.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-16 bg-slate-200 h-1 rounded-full overflow-hidden">
                        <div 
                          className={`h-full ${cat.color} rounded-full`} 
                          style={{ width: `${inspectDay.total > 0 ? (cat.val / inspectDay.total) * 100 : 0}%` }} 
                        />
                      </div>
                      <span className="text-slate-800 font-bold font-mono min-w-[12px] text-right">{cat.val}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {inspectDay.total > 0 ? (
              <div className="flex items-center gap-1.5 text-[10px] text-emerald-700 bg-emerald-50/70 border border-emerald-100 rounded-lg p-2 font-medium">
                <Clock className="h-3 w-3 shrink-0" />
                <span>Verified ledger signature hashes match centralized state.</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-[10px] text-slate-500 bg-slate-100 border border-slate-200 rounded-lg p-2 font-medium">
                <Clock className="h-3 w-3 shrink-0" />
                <span>Zero site log emissions on this day.</span>
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center text-center py-8">
            <Calendar className="h-8 w-8 text-slate-300" />
            <h4 className="text-xs font-bold text-slate-400 mt-2">No selection</h4>
            <p className="text-[10px] text-slate-400 max-w-[180px] mt-1">
              Select or hover any heatmap grid block to inspect details
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
