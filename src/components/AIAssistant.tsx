import React, { useState, useRef, useEffect } from 'react';
import { 
  Sparkles, 
  Send, 
  Bot, 
  User, 
  Trash2, 
  ArrowRight,
  Compass,
  GitFork,
  Layers,
  FileSpreadsheet
} from 'lucide-react';
import { DrawPayload } from '../drawing/types';
import { UniversalDrawBlock } from '../drawing/UniversalDrawBlock';
import { parseAssistantResponse } from '../drawing/parser';
import { MarkdownView } from './MarkdownView';
import { RESIDENTIAL_SITE_PLAN, FOUNDATION_PLAN, TENDER_WORKFLOW_MERMAID } from '../drawing/templates';

interface Message {
  role: 'user' | 'assistant';
  text: string;
  drawing?: DrawPayload;
  timestamp: string;
}

export default function AIAssistant() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      text: "Hello! I am the **PURVEYOLS Enterprise ERP Intelligent AI Assistant**.\n\nEquipped with our **Universal CAD & Vector Drawing Engine**, I can now draft technical site plans, foundation layouts, architectural floor plans, tender workflow diagrams, and construction details directly in this workspace.\n\nWhat would you like to explore or draft today?",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const suggestions = [
    { label: "Draw an example of a site plan with setbacks", icon: <Compass className="h-3.5 w-3.5 text-sky-500" /> },
    { label: "Draw foundation & pad footing layout", icon: <Layers className="h-3.5 w-3.5 text-indigo-500" /> },
    { label: "Draw flowchart of tender approval process", icon: <GitFork className="h-3.5 w-3.5 text-emerald-500" /> },
    { label: "What is our current unified treasury cash balance?", icon: <FileSpreadsheet className="h-3.5 w-3.5 text-amber-500" /> }
  ];

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim() || loading) return;

    const userMsg: Message = {
      role: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      // Map history to the structure the server expects
      const history = messages.map(m => ({
        role: m.role,
        text: m.text
      }));

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: textToSend, history })
      });

      if (!res.ok) throw new Error('Central AI Gateway timed out or failed.');
      const data = await res.json();

      const rawText = data.text || "I was unable to retrieve a response. Please verify your system configuration.";
      const { text, drawing } = parseAssistantResponse(rawText, textToSend, data.drawing);

      setMessages(prev => [...prev, {
        role: 'assistant',
        text,
        drawing,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } catch (err: any) {
      // Graceful offline fallback: if user asked for a site plan or drawing and server is unreachable, deliver the offline CAD drawing
      const lower = textToSend.toLowerCase();
      if (lower.includes('site plan') || lower.includes('draw') && lower.includes('plan')) {
        setMessages(prev => [...prev, {
          role: 'assistant',
          text: `### Technical Residential Site Plan (Offline CAD Engine Active)\n\nHere is the technical, code-compliant **Residential Site Plan & Setback Layout** for PURVEYOLS Contractors. You can zoom, inspect, or export this drawing in **AutoCAD DXF**, **Vector PDF**, **High-Res PNG**, or **SVG** format using the toolbar above.`,
          drawing: { engine: 'drawing', spec: RESIDENTIAL_SITE_PLAN },
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]);
      } else if (lower.includes('foundation')) {
        setMessages(prev => [...prev, {
          role: 'assistant',
          text: `### Reinforced Concrete Foundation & Pad Footing Layout\n\nHere is the structural engineering foundation schedule and pad footing layout with grid references. Exportable in **AutoCAD DXF**, **PDF**, or **PNG** via the controls below.`,
          drawing: { engine: 'drawing', spec: FOUNDATION_PLAN },
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]);
      } else if (lower.includes('flowchart') || lower.includes('tender')) {
        setMessages(prev => [...prev, {
          role: 'assistant',
          text: `### Tender Procurement & Award Workflow Diagram\n\nHere is the complete stage-gate execution flowchart from tender announcement to final retention release.`,
          drawing: { engine: 'mermaid', code: TENDER_WORKFLOW_MERMAID, title: 'Tender Process Flowchart' },
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]);
      } else {
        setMessages(prev => [...prev, {
          role: 'assistant',
          text: `⚠️ **System Note**: ${err.message || 'Failed to communicate with the Gemini cognitive engine.'} Standalone local ERP cache remains secure.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]);
      }
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([
      {
        role: 'assistant',
        text: "Conversation cleared. Ready for your ERP queries or technical drawing specifications.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  return (
    <div className="flex flex-col min-h-[500px] h-[calc(100vh-180px)] sm:h-[calc(100vh-150px)] max-h-[850px] w-full max-w-full bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden animate-fade-in">
      {/* Header */}
      <div className="p-4 md:p-5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex justify-between items-center shrink-0">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-gradient-to-tr from-sky-500 via-sky-600 to-indigo-600 text-white rounded-xl shadow-sm">
            <Sparkles className="h-5 w-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-slate-900 dark:text-white text-sm md:text-base">
                ERP Cognitive AI Copilot
              </h2>
              <span className="hidden sm:inline-flex px-2 py-0.5 rounded text-[10px] font-extrabold bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                CAD & Vector Engine Active
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium">
              Real-time Gemini 3.5 Flash + AutoCAD DXF / Vector SVG / Mermaid Rendering
            </p>
          </div>
        </div>
        <button
          onClick={clearChat}
          className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg transition-colors cursor-pointer"
          title="Clear Conversation"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* Main viewport */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-5">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex items-start space-x-3.5 max-w-[95%] sm:max-w-[90%] md:max-w-[85%] ${
              m.role === 'user' ? 'ml-auto flex-row-reverse space-x-reverse' : ''
            }`}
          >
            <div
              className={`p-2.5 rounded-xl shrink-0 ${
                m.role === 'user'
                  ? 'bg-sky-500 text-slate-950 shadow-sm'
                  : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 shadow-xs'
              }`}
            >
              {m.role === 'user' ? <User className="h-4.5 w-4.5" /> : <Bot className="h-4.5 w-4.5 text-sky-500" />}
            </div>

            <div className="space-y-2 flex-1 min-w-0">
              <div
                className={`p-4 rounded-2xl text-xs md:text-sm shadow-xs ${
                  m.role === 'user'
                    ? 'bg-sky-500 text-slate-950 font-medium rounded-tr-none'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-tl-none'
                }`}
              >
                {m.role === 'user' ? (
                  <p className="whitespace-pre-line leading-relaxed">{m.text}</p>
                ) : (
                  <MarkdownView content={m.text} />
                )}

                {/* Vector CAD / Mermaid / SVG Drawing Renderer */}
                {m.drawing && (
                  <div className="mt-4 pt-3 border-t border-slate-150 dark:border-slate-800">
                    <UniversalDrawBlock payload={m.drawing} />
                  </div>
                )}
              </div>

              <span className={`text-[10px] text-slate-400 block font-semibold ${m.role === 'user' ? 'text-right' : ''}`}>
                {m.timestamp}
              </span>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-start space-x-3.5 max-w-[85%]">
            <div className="p-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sky-500 rounded-xl shadow-xs shrink-0">
              <Bot className="h-4.5 w-4.5 animate-bounce" />
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl rounded-tl-none p-4 shadow-xs">
              <div className="flex items-center space-x-2">
                <span className="text-xs font-semibold text-slate-500">Drafting technical response & vector linework...</span>
                <span className="h-2 w-2 bg-sky-500 rounded-full animate-bounce"></span>
                <span className="h-2 w-2 bg-sky-500 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                <span className="h-2 w-2 bg-sky-500 rounded-full animate-bounce [animation-delay:0.4s]"></span>
              </div>
            </div>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      {/* Suggestion Chips & Input */}
      <div className="p-4 md:p-5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0 space-y-3">
        {messages.length === 1 && !loading && (
          <div className="space-y-2">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Suggested Inquiries & Drawings</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {suggestions.map((s, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSend(s.label)}
                  className="flex items-center justify-between text-left px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-sky-600 dark:hover:text-sky-400 hover:border-sky-300 transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {s.icon}
                    <span className="font-semibold truncate">{s.label}</span>
                  </div>
                  <ArrowRight className="h-3 w-3 text-slate-400 group-hover:text-sky-500 transition-colors shrink-0 ml-2" />
                </button>
              ))}
            </div>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend(input);
          }}
          className="flex items-center space-x-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything, or type 'Draw a site plan', 'Draw foundation layout', 'Flowchart'..."
            disabled={loading}
            className="flex-1 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:border-slate-300 focus:border-sky-500 text-slate-800 dark:text-slate-100 rounded-xl px-4 py-3 text-xs md:text-sm font-semibold focus:outline-none focus:ring-1 focus:ring-sky-500 transition-all disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="p-3 bg-sky-500 hover:bg-sky-600 text-slate-950 font-bold rounded-xl transition-all cursor-pointer shadow-md disabled:opacity-40 disabled:cursor-not-allowed"
            title="Send"
          >
            <Send className="h-4.5 w-4.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
