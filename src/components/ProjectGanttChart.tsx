import React, { useState, useRef, useEffect } from 'react';
import { 
  Calendar, 
  Users, 
  Clock, 
  Plus, 
  Trash2, 
  Link2, 
  Printer, 
  Download, 
  AlertTriangle, 
  CheckCircle, 
  Wrench, 
  UserPlus, 
  RefreshCw,
  Bell
} from 'lucide-react';
import { Project, ProjectTask } from '../types';

interface ProjectGanttChartProps {
  project: Project;
  currentUser: any;
  onUpdateProject: (id: string, updated: Partial<Project>) => void;
  onRefreshState?: () => void;
}

const ProjectGanttChart = React.memo(({
  project,
  currentUser,
  onUpdateProject,
  onRefreshState
}: ProjectGanttChartProps) => {
  const [tasks, setTasks] = useState<ProjectTask[]>([]);
  const [showResourceOverlay, setShowResourceOverlay] = useState(false);
  const [autoCascade, setAutoCascade] = useState(true);
  const [selectedTask, setSelectedTask] = useState<ProjectTask | null>(null);
  
  // Dragging state
  const [dragState, setDragState] = useState<{
    taskId: string;
    action: 'move' | 'resize-left' | 'resize-right';
    startX: number;
    startLeft: string; // original startDate
    startDue: string; // original dueDate
  } | null>(null);

  // Gantt dimensions and container ref
  const ganttRef = useRef<HTMLDivElement>(null);

  // Seed realistic sample construction tasks if none exist
  useEffect(() => {
    if (project.tasks && project.tasks.length > 0) {
      // Ensure all tasks have a startDate, assign standard construction dates if missing
      const sanitized = project.tasks.map((t, idx) => {
        let sDate = t.startDate;
        let dDate = t.dueDate || new Date().toISOString().slice(0, 10);
        if (!sDate) {
          // calculate an estimated start date based on index
          const base = new Date(project.startDate || '2026-07-01');
          base.setDate(base.getDate() + idx * 5);
          sDate = base.toISOString().slice(0, 10);
          
          const due = new Date(base);
          due.setDate(due.getDate() + 4);
          dDate = due.toISOString().slice(0, 10);
        }
        return {
          ...t,
          startDate: sDate,
          dueDate: dDate,
          resources: t.resources || (idx % 2 === 0 ? ['Labor Crew A', 'Excavator'] : ['Labor Crew B', 'Cement Mixer']),
          dependencyId: t.dependencyId || undefined
        };
      });
      setTasks(sanitized);
    } else {
      // Seed default construction workflow tasks
      const baseDate = new Date(project.startDate || '2026-07-01');
      
      const seedTasks: ProjectTask[] = [
        {
          id: `task-1-${Date.now()}`,
          title: 'Site Mobilization & Fencing',
          description: 'Secure the site perimeter, establish temp offices, and mobilize initial plant machinery.',
          priority: 'high',
          status: 'completed',
          startDate: formatDateOffset(baseDate, 0),
          dueDate: formatDateOffset(baseDate, 5),
          resources: ['Field Engineers', 'Security Crew', 'Fencing Sheets'],
        },
        {
          id: `task-2-${Date.now()}`,
          title: 'Foundation Excavation & Trenching',
          description: 'Excavate structural columns and utilities trenches according to geological drawings.',
          priority: 'critical',
          status: 'in_progress',
          startDate: formatDateOffset(baseDate, 6),
          dueDate: formatDateOffset(baseDate, 12),
          dependencyId: '', // Will link to site mobilization below
          resources: ['Excavator Operator', 'Labor Crew A', 'Survey team'],
        },
        {
          id: `task-3-${Date.now()}`,
          title: 'Concrete Reinforcement & Pouring',
          description: 'Install steel rebar mesh and pour Grade 32.5 structural concrete foundations.',
          priority: 'critical',
          status: 'todo',
          startDate: formatDateOffset(baseDate, 13),
          dueDate: formatDateOffset(baseDate, 20),
          dependencyId: '', // Will link to trenching
          resources: ['Concrete Mixer', 'Cement Supply', 'Labor Crew A'],
        },
        {
          id: `task-4-${Date.now()}`,
          title: 'Structural Steel Framing',
          description: 'Erect primary and secondary structural steel portal frames and purlins.',
          priority: 'high',
          status: 'todo',
          startDate: formatDateOffset(baseDate, 21),
          dueDate: formatDateOffset(baseDate, 32),
          dependencyId: '', // Will link to Concrete
          resources: ['Crane Riggers', 'Steel Beams', 'Labor Crew B'],
        },
        {
          id: `task-5-${Date.now()}`,
          title: 'Roof Cladding & Drainage',
          description: 'Install IBR roofing sheets, flashings, rainwater gutters, and downpipes.',
          priority: 'medium',
          status: 'todo',
          startDate: formatDateOffset(baseDate, 33),
          dueDate: formatDateOffset(baseDate, 42),
          dependencyId: '', // Will link to Framing
          resources: ['Roofing sheets', 'Safety Supervisor', 'Labor Crew B'],
        }
      ];

      // Link them sequentially
      seedTasks[1].dependencyId = seedTasks[0].id;
      seedTasks[2].dependencyId = seedTasks[1].id;
      seedTasks[3].dependencyId = seedTasks[2].id;
      seedTasks[4].dependencyId = seedTasks[3].id;

      setTasks(seedTasks);
      saveTasksToProject(seedTasks);
    }
  }, [project.id]);

  function formatDateOffset(base: Date, days: number): string {
    const d = new Date(base);
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }

  // Calculate timelines dynamically based on the project's actual start and end dates
  const minTime = React.useMemo(() => {
    const pStart = project.startDate ? new Date(project.startDate).getTime() : Date.now();
    const pad = 7 * 24 * 60 * 60 * 1000; // 7 days padding before start
    return pStart - pad;
  }, [project.startDate]);

  const maxTime = React.useMemo(() => {
    const pEnd = project.endDate ? new Date(project.endDate).getTime() : Date.now() + 60 * 24 * 60 * 60 * 1000;
    const pad = 14 * 24 * 60 * 60 * 1000; // 14 days padding after end
    return pEnd + pad;
  }, [project.endDate]);

  const totalDays = Math.round((maxTime - minTime) / (24 * 60 * 60 * 1000));

  // Timeline columns mapping helper
  const dateToPercent = (dateStr: string) => {
    const time = new Date(dateStr).getTime();
    if (isNaN(time)) return 0;
    const pct = ((time - minTime) / (maxTime - minTime)) * 100;
    return Math.max(0, Math.min(100, pct));
  };

  // Convert timeline offset back to Date string
  const percentToDateStr = (pct: number) => {
    const time = minTime + (pct / 100) * (maxTime - minTime);
    return new Date(time).toISOString().slice(0, 10);
  };

  // Save tasks state back to master database
  const saveTasksToProject = (updatedTasks: ProjectTask[]) => {
    // Automatically update project end date to match the maximum due date of tasks
    let maxTaskDueDate = project.endDate;
    const activeDueTimes = updatedTasks
      .map(t => t.dueDate ? new Date(t.dueDate).getTime() : 0)
      .filter(t => t > 0);
    
    if (activeDueTimes.length > 0) {
      const latestDue = new Date(Math.max(...activeDueTimes));
      maxTaskDueDate = latestDue.toISOString().slice(0, 10);
    }

    const updatedProject = {
      ...project,
      tasks: updatedTasks,
      endDate: maxTaskDueDate
    };

    onUpdateProject(project.id, updatedProject);
    if (onRefreshState) {
      onRefreshState();
    }
  };

  // Cascading delays solver (finish-to-start relationships)
  const cascadeDelay = (allTasks: ProjectTask[], changedId: string, daysOffset: number): ProjectTask[] => {
    if (daysOffset === 0) return allTasks;

    let queue = [changedId];
    let list = [...allTasks];
    let visited = new Set<string>();

    while (queue.length > 0) {
      const currentId = queue.shift()!;
      if (visited.has(currentId)) continue;
      visited.add(currentId);

      const currentTask = list.find(t => t.id === currentId);
      if (!currentTask) continue;

      // Find children who depend on this current task
      const children = list.filter(t => t.dependencyId === currentId);
      children.forEach(child => {
        // Since current task finished at currentTask.dueDate, the child must start at least the next day!
        const parentEnd = new Date(currentTask.dueDate!);
        const childStart = new Date(child.startDate!);

        // If parent finishes after child starts, there is a conflict. Slide child's timeline forward.
        if (parentEnd.getTime() >= childStart.getTime()) {
          const gap = Math.round((parentEnd.getTime() - childStart.getTime()) / (24 * 60 * 60 * 1000)) + 1;
          
          // shift child start and due dates by 'gap' days
          const nStart = new Date(child.startDate!);
          nStart.setDate(nStart.getDate() + gap);
          
          const nDue = new Date(child.dueDate!);
          nDue.setDate(nDue.getDate() + gap);

          const childIdx = list.findIndex(t => t.id === child.id);
          list[childIdx] = {
            ...child,
            startDate: nStart.toISOString().slice(0, 10),
            dueDate: nDue.toISOString().slice(0, 10)
          };

          // Add to queue to cascade further
          queue.push(child.id);
        }
      });
    }

    return list;
  };

  // Form handlers
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newStart, setNewStart] = useState('');
  const [newDue, setNewDue] = useState('');
  const [newPriority, setNewPriority] = useState<'low' | 'medium' | 'high' | 'critical'>('medium');
  const [newResources, setNewResources] = useState('');
  const [newDependency, setNewDependency] = useState('');

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle) return;

    const start = newStart || new Date().toISOString().slice(0, 10);
    const due = newDue || new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    const newTask: ProjectTask = {
      id: `task-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title: newTitle,
      description: newDesc,
      priority: newPriority,
      status: 'todo',
      startDate: start,
      dueDate: due,
      resources: newResources.split(',').map(r => r.trim()).filter(r => r.length > 0),
      dependencyId: newDependency || undefined
    };

    const updatedList = [...tasks, newTask];
    setTasks(updatedList);
    saveTasksToProject(updatedList);

    // Reset inputs
    setNewTitle('');
    setNewDesc('');
    setNewStart('');
    setNewDue('');
    setNewPriority('medium');
    setNewResources('');
    setNewDependency('');
  };

  const handleDeleteTask = (taskId: string) => {
    if (!window.confirm('Remove this task from the project schedule?')) return;
    const filtered = tasks.map(t => {
      if (t.dependencyId === taskId) {
        return { ...t, dependencyId: undefined }; // break dependencies
      }
      return t;
    }).filter(t => t.id !== taskId);
    
    setTasks(filtered);
    saveTasksToProject(filtered);
    if (selectedTask?.id === taskId) {
      setSelectedTask(null);
    }
  };

  // Drag-and-drop / Rescheduling dragging handlers
  const handleGanttMouseDown = (
    e: React.MouseEvent, 
    taskId: string, 
    action: 'move' | 'resize-left' | 'resize-right'
  ) => {
    e.stopPropagation();
    e.preventDefault();
    
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    setDragState({
      taskId,
      action,
      startX: e.clientX,
      startLeft: task.startDate || new Date().toISOString().slice(0, 10),
      startDue: task.dueDate || new Date().toISOString().slice(0, 10)
    });
  };

  useEffect(() => {
    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (!dragState || !ganttRef.current) return;

      const deltaX = e.clientX - dragState.startX;
      const ganttWidth = ganttRef.current.getBoundingClientRect().width;
      
      // Calculate how many days delta represents
      const pctDelta = (deltaX / ganttWidth) * 100;
      const dayDelta = Math.round((pctDelta / 100) * totalDays);

      if (dayDelta === 0) return;

      setTasks(prev => {
        return prev.map(t => {
          if (t.id === dragState.taskId) {
            const originalStart = new Date(dragState.startLeft);
            const originalDue = new Date(dragState.startDue);

            let nStart = dragState.startLeft;
            let nDue = dragState.startDue;

            if (dragState.action === 'move') {
              originalStart.setDate(originalStart.getDate() + dayDelta);
              originalDue.setDate(originalDue.getDate() + dayDelta);
              nStart = originalStart.toISOString().slice(0, 10);
              nDue = originalDue.toISOString().slice(0, 10);
            } else if (dragState.action === 'resize-left') {
              originalStart.setDate(originalStart.getDate() + dayDelta);
              nStart = originalStart.toISOString().slice(0, 10);
              // prevent starting after due date
              if (new Date(nStart).getTime() >= new Date(t.dueDate!).getTime()) {
                nStart = formatDateOffset(new Date(t.dueDate!), -1);
              }
            } else if (dragState.action === 'resize-right') {
              originalDue.setDate(originalDue.getDate() + dayDelta);
              nDue = originalDue.toISOString().slice(0, 10);
              // prevent ending before start date
              if (new Date(nDue).getTime() <= new Date(t.startDate!).getTime()) {
                nDue = formatDateOffset(new Date(t.startDate!), 1);
              }
            }

            return {
              ...t,
              startDate: nStart,
              dueDate: nDue
            };
          }
          return t;
        });
      });
    };

    const handleGlobalMouseUp = () => {
      if (!dragState) return;
      
      // Post dragging: Save tasks and solve cascading delays
      setTasks(prev => {
        let list = [...prev];
        const changedTask = list.find(t => t.id === dragState.taskId);
        
        if (changedTask && autoCascade) {
          // calculate days shifted
          const prevStart = new Date(dragState.startLeft).getTime();
          const nextStart = new Date(changedTask.startDate!).getTime();
          const shiftDays = Math.round((nextStart - prevStart) / (24 * 60 * 60 * 1000));
          
          list = cascadeDelay(list, dragState.taskId, shiftDays);
        }

        // Save
        setTimeout(() => saveTasksToProject(list), 50);
        return list;
      });

      setDragState(null);
    };

    if (dragState) {
      window.addEventListener('mousemove', handleGlobalMouseMove);
      window.addEventListener('mouseup', handleGlobalMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleGlobalMouseMove);
      window.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, [dragState, autoCascade]);

  // Resource Usage Aggregator
  const getResourceLanes = () => {
    const resourceMap: Record<string, { taskId: string; title: string; start: string; end: string; status: string }[]> = {};
    
    tasks.forEach(t => {
      if (!t.resources) return;
      t.resources.forEach(res => {
        if (!resourceMap[res]) {
          resourceMap[res] = [];
        }
        resourceMap[res].push({
          taskId: t.id,
          title: t.title,
          start: t.startDate || t.dueDate || '',
          end: t.dueDate || '',
          status: t.status
        });
      });
    });

    return Object.keys(resourceMap).map(name => {
      const allocations = resourceMap[name].sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
      
      // Detect conflicts (overlapping dates)
      let hasConflict = false;
      const conflictsList: string[] = [];

      for (let i = 0; i < allocations.length; i++) {
        for (let j = i + 1; j < allocations.length; j++) {
          const aStart = new Date(allocations[i].start).getTime();
          const aEnd = new Date(allocations[i].end).getTime();
          const bStart = new Date(allocations[j].start).getTime();
          const bEnd = new Date(allocations[j].end).getTime();

          // Overlap condition
          if (Math.max(aStart, bStart) <= Math.min(aEnd, bEnd)) {
            hasConflict = true;
            conflictsList.push(`"${allocations[i].title}" overlaps with "${allocations[j].title}"`);
          }
        }
      }

      return {
        name,
        allocations,
        hasConflict,
        conflictsList
      };
    });
  };

  // Milestone approaches warning check & Trigger Visual Notification in Dashboard
  const [notificationStatus, setNotificationStatus] = useState<string | null>(null);

  const handleAuditMilestones = async () => {
    setNotificationStatus('scanning');
    let generatedCount = 0;
    const now = new Date();
    const alertThresholdDays = 3;

    try {
      for (const t of tasks) {
        if (t.status === 'completed') continue;

        const due = new Date(t.dueDate || '');
        if (isNaN(due.getTime())) continue;

        const diffTime = due.getTime() - now.getTime();
        const diffDays = Math.ceil(diffTime / (24 * 60 * 60 * 1000));

        let title = '';
        let message = '';
        let type: 'info' | 'warning' | 'success' | 'danger' = 'info';

        // Critical milestone is past due
        if (diffDays < 0) {
          title = `CRITICAL MILESTONE OVERDUE: ${t.title}`;
          message = `Task "${t.title}" for project "${project.title}" is past its milestone deadline of ${t.dueDate}. Immediate onsite intervention recommended.`;
          type = 'warning';
        } 
        // Critical milestone is approaching within threshold
        else if (diffDays <= alertThresholdDays && (t.priority === 'critical' || t.priority === 'high')) {
          title = `UPCOMING MILESTONE ALERT: ${t.title}`;
          message = `High-priority task "${t.title}" in project "${project.title}" is approaching its due date (${t.dueDate}) in ${diffDays} days. Ensure resources are balanced.`;
          type = 'info';
        }

        if (title && message) {
          // Trigger system alert via /api/notifications
          await fetch('/api/notifications', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, message, type })
          });
          generatedCount++;
        }
      }

      setNotificationStatus(`complete-${generatedCount}`);
      if (onRefreshState) {
        onRefreshState(); // Update parent notifications count
      }
      setTimeout(() => setNotificationStatus(null), 5000);
    } catch (err) {
      console.error('Failed to trigger dashboard notifications', err);
      setNotificationStatus('error');
    }
  };

  // Trigger print-oriented layout or export schedule as printable SVG/HTML report
  const handleExportPDF = () => {
    // Elegant printing strategy: we apply inline printing styling and call window.print().
    // We will create a clean, dedicated window specifically formatted to look premium as a PDF report!
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Pop-up blocked! Please allow pop-ups to generate the PDF report.');
      return;
    }

    const resourceLanes = getResourceLanes();
    const activeDependencies = tasks.filter(t => t.dependencyId);

    printWindow.document.write(`
      <html>
        <head>
          <title>${project.title} - Operational GANTT Timeline Report</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <style>
            @media print {
              body { margin: 1.5cm; }
              .no-print { display: none; }
            }
            body { font-family: 'Inter', system-ui, sans-serif; background-color: white; color: #1e293b; }
          </style>
        </head>
        <body class="p-8">
          <div class="flex justify-between items-center border-b-2 border-slate-900 pb-4 mb-8">
            <div>
              <span class="text-xs font-bold uppercase tracking-wider text-sky-600">Purveyols EPC Operational Dossier</span>
              <h1 class="text-2xl font-black text-slate-900">${project.title}</h1>
              <p class="text-xs text-slate-500">Client: ${project.client} | Valued at: ZMW ${project.contractValue.toLocaleString()}</p>
            </div>
            <div class="text-right">
              <span class="block text-xs text-slate-400">Exported On</span>
              <span class="font-mono text-sm font-bold text-slate-800">${new Date().toLocaleDateString()}</span>
            </div>
          </div>

          <div class="mb-8">
            <h2 class="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">Project Progress Overview</h2>
            <div class="grid grid-cols-4 gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100">
              <div class="text-center">
                <span class="block text-[10px] text-slate-400 uppercase font-bold">Total Tasks</span>
                <span class="text-lg font-black">${tasks.length}</span>
              </div>
              <div class="text-center">
                <span class="block text-[10px] text-slate-400 uppercase font-bold">Completed</span>
                <span class="text-lg font-black text-emerald-600">${tasks.filter(t => t.status === 'completed').length}</span>
              </div>
              <div class="text-center">
                <span class="block text-[10px] text-slate-400 uppercase font-bold">In Progress</span>
                <span class="text-lg font-black text-sky-600">${tasks.filter(t => t.status === 'in_progress').length}</span>
              </div>
              <div class="text-center">
                <span class="block text-[10px] text-slate-400 uppercase font-bold">Project End Date</span>
                <span class="text-lg font-black text-indigo-600">${project.endDate}</span>
              </div>
            </div>
          </div>

          <div class="mb-10">
            <h2 class="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Milestone Gantt Schedule</h2>
            <table class="w-full border border-slate-200 text-xs text-left">
              <thead>
                <tr class="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold">
                  <th class="p-3">Task Title</th>
                  <th class="p-3">Start Date</th>
                  <th class="p-3">Due Date</th>
                  <th class="p-3">Priority</th>
                  <th class="p-3">Status</th>
                  <th class="p-3">Resources</th>
                </tr>
              </thead>
              <tbody>
                ${tasks.map(t => `
                  <tr class="border-b border-slate-200 hover:bg-slate-50">
                    <td class="p-3 font-semibold text-slate-800">${t.title}</td>
                    <td class="p-3 font-mono">${t.startDate || 'N/A'}</td>
                    <td class="p-3 font-mono">${t.dueDate || 'N/A'}</td>
                    <td class="p-3 uppercase font-extrabold text-[10px]">${t.priority}</td>
                    <td class="p-3 uppercase font-bold text-[10px]">${t.status}</td>
                    <td class="p-3 text-slate-500">${t.resources?.join(', ') || 'None Assigned'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          <div class="mb-8">
            <h2 class="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">Resource Load & Workload Allocation</h2>
            <div class="space-y-3">
              ${resourceLanes.map(lane => `
                <div class="p-3 border border-slate-150 rounded-xl">
                  <div class="flex justify-between items-center mb-1">
                    <span class="font-bold text-slate-800">${lane.name}</span>
                    <span class="text-[10px] px-2 py-0.5 rounded font-bold ${lane.hasConflict ? 'bg-amber-100 text-amber-800 animate-pulse' : 'bg-emerald-100 text-emerald-800'}">
                      ${lane.hasConflict ? '⚠️ Overallocated (Overlap detected)' : 'Normal Allocation'}
                    </span>
                  </div>
                  <p class="text-[10px] text-slate-500">Assigned Tasks: ${lane.allocations.map(a => a.title).join(', ')}</p>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="mt-12 text-center no-print">
            <button onclick="window.print()" class="px-6 py-2.5 bg-sky-500 hover:bg-sky-600 text-slate-950 font-bold rounded-xl shadow-lg cursor-pointer transition-colors text-sm">
              Print Timeline to PDF
            </button>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="flex justify-between items-center bg-slate-50/50 p-4 rounded-2xl border border-slate-100 flex-wrap gap-3">
        <div className="flex items-center space-x-3">
          <Calendar className="h-5 w-5 text-indigo-500" />
          <div>
            <h3 className="font-bold text-sm text-slate-900">Task Timeline & Milestone Gantt Engine</h3>
            <p className="text-[11px] text-slate-500 font-sans">
              Finish-to-start relationships, automatic delay resolution, and live workload allocation.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Active Cascade Toggle */}
          <button
            onClick={() => setAutoCascade(!autoCascade)}
            className={`py-1.5 px-3 rounded-lg text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer ${
              autoCascade 
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}
          >
            <RefreshCw className={`h-3 w-3 ${autoCascade ? 'animate-spin' : ''}`} />
            <span>Cascade Delays: {autoCascade ? 'ON' : 'OFF'}</span>
          </button>

          {/* Audit Schedule Button */}
          <button
            onClick={handleAuditMilestones}
            className={`py-1.5 px-3 rounded-lg text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer ${
              notificationStatus === 'scanning'
                ? 'bg-amber-100 text-amber-800'
                : notificationStatus && notificationStatus.startsWith('complete')
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Bell className="h-3 w-3" />
            <span>
              {notificationStatus === 'scanning'
                ? 'Scanning Schedule...'
                : notificationStatus && notificationStatus.startsWith('complete')
                ? `Dispatched ${notificationStatus.split('-')[1]} Alert(s)`
                : 'Audit Milestones'}
            </span>
          </button>

          {/* Export PDF Button */}
          <button
            onClick={handleExportPDF}
            className="py-1.5 px-3 bg-sky-500 hover:bg-sky-600 text-slate-950 font-bold text-xs rounded-lg cursor-pointer transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* Main Gantt Grid Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Schedule Side Panel (Form + List) */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <h4 className="font-bold text-xs text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-2">
              Schedule Task Items
            </h4>

            <form onSubmit={handleCreateTask} className="space-y-3">
              <div>
                <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Task Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Concrete Reinforcement"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500 font-semibold"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Start Date</label>
                  <input
                    type="date"
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500 font-mono"
                    value={newStart}
                    onChange={(e) => setNewStart(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Due Date</label>
                  <input
                    type="date"
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500 font-mono"
                    value={newDue}
                    onChange={(e) => setNewDue(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Pre-requisite (Dependency)</label>
                <select
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
                  value={newDependency}
                  onChange={(e) => setNewDependency(e.target.value)}
                >
                  <option value="">No Dependency (Immediate)</option>
                  {tasks.map(t => (
                    <option key={t.id} value={t.id}>{t.title}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Resources (Comma separated)</label>
                <input
                  type="text"
                  placeholder="e.g., Cement Mixer, Labor Crew A"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
                  value={newResources}
                  onChange={(e) => setNewResources(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Priority</label>
                  <select
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500 font-bold"
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value as any)}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">🚨 Critical</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs py-2 px-3 rounded-lg shadow-sm cursor-pointer transition-colors flex items-center justify-center gap-1"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Add Milestone</span>
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* Inline Active Tasks Overview */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm max-h-80 overflow-y-auto space-y-2.5">
            <h4 className="font-bold text-xs text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-2">
              Milestone Sequence
            </h4>
            {tasks.map((t) => {
              const depTask = tasks.find(pt => pt.id === t.dependencyId);
              return (
                <div 
                  key={t.id} 
                  onClick={() => setSelectedTask(t)}
                  className={`p-2 rounded-lg border text-xs cursor-pointer transition-all ${
                    selectedTask?.id === t.id 
                      ? 'bg-sky-50 border-sky-300' 
                      : 'border-slate-100 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex justify-between items-start gap-1 font-semibold text-slate-800">
                    <span className="truncate">{t.title}</span>
                    <span className={`text-[8px] px-1 rounded uppercase shrink-0 font-extrabold ${
                      t.priority === 'critical' ? 'bg-rose-100 text-rose-800' :
                      t.priority === 'high' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                    }`}>{t.priority}</span>
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1 font-mono">
                    {t.startDate} ➔ {t.dueDate}
                  </div>
                  {depTask && (
                    <div className="text-[9px] text-indigo-500 mt-1 flex items-center gap-1 font-bold">
                      <Link2 className="h-2.5 w-2.5" />
                      <span>Depends: {depTask.title.substring(0, 16)}...</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Interactive Schedule Timeline Canvas */}
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-4 relative">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3 flex-wrap gap-3">
              <div className="flex items-center gap-4">
                <h4 className="font-bold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-sky-500" />
                  Interactive Work Schedule Timeline
                </h4>

                {/* Legend Indicator */}
                <div className="hidden sm:flex items-center gap-2 text-[10px] font-bold text-slate-500">
                  <span className="h-2.5 w-2.5 rounded bg-rose-500 inline-block"></span> Critical
                  <span className="h-2.5 w-2.5 rounded bg-sky-500 inline-block"></span> Active
                  <span className="h-2.5 w-2.5 rounded bg-slate-400 inline-block"></span> Normal
                </div>
              </div>

              {/* Workload Overlay Toggle */}
              <button
                onClick={() => setShowResourceOverlay(!showResourceOverlay)}
                className={`py-1 px-2.5 rounded-lg text-[10px] font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                  showResourceOverlay 
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-xs' 
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Users className="h-3 w-3 inline-block mr-1" />
                <span>Workload Overlay: {showResourceOverlay ? 'VISIBLE' : 'HIDDEN'}</span>
              </button>
            </div>

            {/* Gantt Interactive Canvas Wrapper */}
            <div ref={ganttRef} className="relative select-none border border-slate-100 rounded-lg overflow-x-auto">
              <div className="min-w-[700px] p-2 space-y-4 relative bg-slate-50/20">
                {/* SVG Overlay for Dependency Arrows */}
                <svg className="absolute inset-0 pointer-events-none w-full h-full z-10">
                  <defs>
                    <marker id="arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 2 L 8 5 L 0 8 z" fill="#6366f1" />
                    </marker>
                    <marker id="arrow-conflict" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 2 L 8 5 L 0 8 z" fill="#f43f5e" />
                    </marker>
                  </defs>

                  {/* Render Lines */}
                  {tasks.map(child => {
                    if (!child.dependencyId) return null;
                    const parent = tasks.find(p => p.id === child.dependencyId);
                    if (!parent) return null;

                    // Compute relative grid coordinates
                    const parentEndPct = dateToPercent(parent.dueDate || '');
                    const childStartPct = dateToPercent(child.startDate || '');
                    
                    const parentIndex = tasks.findIndex(t => t.id === parent.id);
                    const childIndex = tasks.findIndex(t => t.id === child.id);

                    if (parentIndex === -1 || childIndex === -1) return null;

                    // Map indexes to vertical positions: Row height ~ 60px, header ~ 30px
                    const parentY = 32 + parentIndex * 60 + 20;
                    const childY = 32 + childIndex * 60 + 20;

                    const startX = `${parentEndPct}%`;
                    const endX = `${childStartPct}%`;

                    // Check if parent's finish date conflicts with child's start date
                    const isConflict = new Date(parent.dueDate!).getTime() >= new Date(child.startDate!).getTime();
                    const strokeColor = isConflict ? '#f43f5e' : '#6366f1';
                    const markerId = isConflict ? 'url(#arrow-conflict)' : 'url(#arrow)';

                    // Drawing beautiful bezier elbow connectors
                    return (
                      <g key={`${parent.id}-${child.id}`} className="transition-all duration-300">
                        <path
                          d={`M ${parseFloat(startX) * 7.0} ${parentY} C ${parseFloat(startX) * 7.0 + 30} ${parentY}, ${parseFloat(endX) * 7.0 - 30} ${childY}, ${parseFloat(endX) * 7.0} ${childY}`}
                          fill="none"
                          stroke={strokeColor}
                          strokeWidth="2"
                          strokeDasharray={isConflict ? "3,3" : "none"}
                          markerEnd={markerId}
                          className="opacity-70 group-hover:opacity-100"
                        />
                        {/* Conflict Warning Indicator Bubble */}
                        {isConflict && (
                          <foreignObject 
                            x={(parseFloat(startX) * 7.0 + parseFloat(endX) * 7.0) / 2 - 8} 
                            y={(parentY + childY) / 2 - 8} 
                            width="16" 
                            height="16"
                          >
                            <div className="bg-rose-500 text-white rounded-full flex items-center justify-center h-4 w-4 text-[9px] font-black shadow animate-bounce">
                              !
                            </div>
                          </foreignObject>
                        )}
                      </g>
                    );
                  })}
                </svg>

                {/* Timeline Axis Headers */}
                <div className="grid grid-cols-6 border-b border-slate-200 pb-2 text-[10px] text-slate-400 font-bold uppercase tracking-widest bg-slate-50 p-2 rounded">
                  {Array.from({ length: 6 }).map((_, idx) => {
                    const tickTime = minTime + (idx * (maxTime - minTime)) / 5;
                    const date = new Date(tickTime);
                    return (
                      <div key={idx} className={idx === 5 ? 'text-right' : 'text-left font-mono font-bold'}>
                        {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </div>
                    );
                  })}
                </div>

                {/* Task Tracks Lanes */}
                <div className="space-y-4 min-h-[300px] relative">
                  {tasks.map((task) => {
                    const startPct = dateToPercent(task.startDate || '');
                    const endPct = dateToPercent(task.dueDate || '');
                    const widthPct = Math.max(2, endPct - startPct);

                    // Dynamic styling based on status and priorities
                    const isOverdue = task.status !== 'completed' && new Date(task.dueDate!).getTime() < Date.now();
                    const barBg = 
                      task.priority === 'critical' 
                        ? 'bg-rose-500 border-rose-600 shadow-rose-500/10' 
                        : task.status === 'completed'
                        ? 'bg-emerald-500 border-emerald-600 shadow-emerald-500/10'
                        : 'bg-indigo-500 border-indigo-600 shadow-indigo-500/10';

                    return (
                      <div key={task.id} className="h-11 flex items-center relative group/lane">
                        {/* Interactive Drag & Drop Schedule Block */}
                        <div
                          style={{ left: `${startPct}%`, width: `${widthPct}%` }}
                          className={`absolute h-8 rounded-xl border-2 ${barBg} text-white font-sans text-xs flex items-center justify-between px-3 z-20 shadow transition-shadow hover:shadow-md cursor-grab active:cursor-grabbing`}
                          onMouseDown={(e) => handleGanttMouseDown(e, task.id, 'move')}
                        >
                          {/* Left Resize Handle */}
                          <div 
                            className="absolute left-0 top-0 bottom-0 w-2.5 hover:bg-white/40 cursor-w-resize rounded-l-xl flex items-center justify-center text-[8px] font-bold select-none text-white/50"
                            onMouseDown={(e) => handleGanttMouseDown(e, task.id, 'resize-left')}
                          >
                            ⁞
                          </div>

                          {/* Task Bar Label */}
                          <span className="truncate font-extrabold font-sans text-[10px] select-none text-white drop-shadow-sm px-1 leading-none uppercase tracking-wide">
                            {task.title}
                          </span>

                          {/* Right Resize Handle */}
                          <div 
                            className="absolute right-0 top-0 bottom-0 w-2.5 hover:bg-white/40 cursor-e-resize rounded-r-xl flex items-center justify-center text-[8px] font-bold select-none text-white/50"
                            onMouseDown={(e) => handleGanttMouseDown(e, task.id, 'resize-right')}
                          >
                            ⁞
                          </div>

                          {/* On-Bar Resources Tag */}
                          {widthPct > 20 && task.resources && task.resources.length > 0 && (
                            <span className="hidden sm:inline-block text-[8px] font-mono font-black text-slate-100/90 truncate ml-2 uppercase">
                              👷 {task.resources[0]}
                            </span>
                          )}

                          {/* Simple bar visual overlay conflict warning */}
                          {isOverdue && (
                            <span className="absolute -top-2 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 border border-white text-white font-black text-[9px] shadow-sm animate-pulse">
                              !
                            </span>
                          )}
                        </div>

                        {/* Faded Background Bar lane */}
                        <div className="w-full h-8 bg-slate-100/50 rounded-xl border border-dashed border-slate-200/60 pointer-events-none"></div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Live Interactive Selected Task Details Footer */}
            {selectedTask && (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-start justify-between gap-4 animate-fade-in">
                <div className="space-y-1">
                  <h5 className="font-extrabold text-xs text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Wrench className="h-3.5 w-3.5 text-indigo-500" />
                    <span>{selectedTask.title}</span>
                  </h5>
                  <p className="text-slate-600 text-[11px] leading-relaxed max-w-xl">
                    {selectedTask.description || 'No formal description compiled for this specific construction milestone.'}
                  </p>
                  
                  {/* Resources Assigned Info */}
                  {selectedTask.resources && selectedTask.resources.length > 0 && (
                    <div className="pt-1.5 flex items-center gap-2 flex-wrap">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Allocated Assets:</span>
                      {selectedTask.resources.map((res, i) => (
                        <span key={i} className="bg-white border border-slate-200 text-slate-700 text-[9px] font-bold px-2 py-0.5 rounded-full shadow-2xs">
                          {res}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Dependency detail */}
                  {selectedTask.dependencyId && (() => {
                    const dep = tasks.find(pt => pt.id === selectedTask.dependencyId);
                    return dep ? (
                      <p className="text-[10px] text-indigo-600 font-bold flex items-center gap-1">
                        <Link2 className="h-3 w-3" />
                        <span>Cannot start until "{dep.title}" finishes.</span>
                      </p>
                    ) : null;
                  })()}
                </div>

                <div className="flex flex-col gap-2 shrink-0">
                  <select
                    value={selectedTask.status}
                    onChange={(e) => {
                      const updated = tasks.map(t => t.id === selectedTask.id ? { ...t, status: e.target.value as any } : t);
                      setTasks(updated);
                      setSelectedTask({ ...selectedTask, status: e.target.value as any });
                      saveTasksToProject(updated);
                    }}
                    className="border border-slate-200 rounded-lg p-1.5 text-[10px] font-black bg-white text-slate-800 uppercase focus:outline-none cursor-pointer"
                  >
                    <option value="todo">TODO</option>
                    <option value="in_progress">IN PROGRESS</option>
                    <option value="completed">DONE</option>
                  </select>

                  <button
                    onClick={() => handleDeleteTask(selectedTask.id)}
                    className="p-1.5 hover:bg-rose-50 border border-slate-200 text-rose-600 font-bold hover:border-rose-300 text-[10px] rounded-lg cursor-pointer transition-colors flex items-center justify-center gap-1"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Delete Task</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* RESOURCE WORKLOAD OVERLAY (TASK 2) */}
          {showResourceOverlay && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-4 animate-fade-in">
              <div className="border-b border-slate-100 pb-2">
                <h4 className="font-bold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-indigo-500" />
                  Resource Workload Allocation Analysis
                </h4>
                <p className="text-[11px] text-slate-400">
                  Detailed timeline segments showing allocated workers or materials. Overlapping allocations are highlighted to help balance workload.
                </p>
              </div>

              <div className="space-y-3.5">
                {getResourceLanes().length > 0 ? (
                  getResourceLanes().map((lane) => (
                    <div 
                      key={lane.name} 
                      className={`p-3.5 rounded-xl border transition-all ${
                        lane.hasConflict 
                          ? 'bg-rose-50/50 border-rose-200 shadow-sm' 
                          : 'bg-slate-50/30 border-slate-100'
                      }`}
                    >
                      <div className="flex justify-between items-center mb-2.5 flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-xs text-slate-800">{lane.name}</span>
                          <span className={`text-[8px] px-2 py-0.5 rounded font-black uppercase border ${
                            lane.hasConflict 
                              ? 'bg-rose-100 text-rose-800 border-rose-200 animate-pulse' 
                              : 'bg-emerald-50 text-emerald-800 border-emerald-100'
                          }`}>
                            {lane.hasConflict ? '⚠️ Over-Allocated' : 'Balanced Load'}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {lane.allocations.length} Active Segment(s)
                        </span>
                      </div>

                      {/* Display allocations as smaller bars */}
                      <div className="space-y-1.5">
                        {lane.allocations.map((alloc, idx) => {
                          const startPct = dateToPercent(alloc.start);
                          const endPct = dateToPercent(alloc.end);
                          const widthPct = Math.max(3, endPct - startPct);

                          return (
                            <div key={idx} className="space-y-0.5">
                              <div className="flex justify-between text-[9px] text-slate-500 font-sans px-1">
                                <span className="font-semibold truncate">{alloc.title}</span>
                                <span className="font-mono">{alloc.start} to {alloc.end}</span>
                              </div>
                              <div className="h-2.5 bg-slate-100 rounded-full relative overflow-hidden">
                                <div
                                  style={{ left: `${startPct}%`, width: `${widthPct}%` }}
                                  className={`absolute h-full rounded-full ${
                                    lane.hasConflict ? 'bg-rose-500' : 'bg-emerald-500'
                                  }`}
                                ></div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Overlap Explanations */}
                      {lane.hasConflict && lane.conflictsList.length > 0 && (
                        <div className="mt-2.5 p-2 bg-rose-100/60 border border-rose-200 rounded-lg text-[10px] text-rose-800 space-y-1">
                          <span className="font-bold block uppercase tracking-wider text-[8px]">Over-Allocation Details:</span>
                          {lane.conflictsList.map((c, i) => (
                            <p key={i} className="flex items-center gap-1">
                              <AlertTriangle className="h-3 w-3 shrink-0" />
                              <span>{c}</span>
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6 text-slate-400 text-xs">
                    No resource assignments logged yet. Assign resources when scheduling milestones.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

ProjectGanttChart.displayName = 'ProjectGanttChart';
export default ProjectGanttChart;
