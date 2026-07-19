import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, Bot, User, Trash2, ArrowRight } from 'lucide-react';

interface Message {
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export default function AIAssistant() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      text: "Hello! I am the **PURVEYOLS Enterprise ERP Intelligent AI Assistant**. \n\nI can help you monitor project delivery, look up BOQ lines, evaluate active tenders, analyze central treasury reserves, and retrieve construction site safety files. \n\nWhat would you like to explore today?",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const suggestions = [
    "What is our current unified treasury cash balance?",
    "Give me a summary of our active construction projects",
    "How many tenders do we have, and what are their statuses?",
    "List all system resources and registered worker trades"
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

      setMessages(prev => [...prev, {
        role: 'assistant',
        text: data.text || "I was unable to retrieve a response. Please verify your system configuration.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } catch (err: any) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        text: `⚠️ **System Error**: ${err.message || 'Failed to communicate with the Gemini cognitive engine.'}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([
      {
        role: 'assistant',
        text: "Conversation cleared. How can I assist you with the PURVEYOLS database now?",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-120px)] bg-slate-50 rounded-2xl border border-slate-100 shadow-sm overflow-hidden animate-fade-in">
      {/* Header */}
      <div className="p-5 border-b border-slate-150 bg-white flex justify-between items-center shrink-0">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-gradient-to-tr from-sky-500 to-indigo-500 text-white rounded-xl shadow-sm">
            <Sparkles className="h-5 w-5 animate-pulse" />
          </div>
          <div>
            <h2 className="font-bold text-slate-900 text-sm md:text-base flex items-center gap-1.5">
              ERP Cognitive AI Copilot
            </h2>
            <p className="text-[11px] text-slate-400 font-medium">Real-time database integration via Gemini 3.5 Flash</p>
          </div>
        </div>
        <button
          onClick={clearChat}
          className="p-2 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-lg transition-colors cursor-pointer"
          title="Clear Conversation"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* Main viewport */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex items-start space-x-3.5 max-w-[85%] ${
              m.role === 'user' ? 'ml-auto flex-row-reverse space-x-reverse' : ''
            }`}
          >
            <div
              className={`p-2.5 rounded-xl shrink-0 ${
                m.role === 'user'
                  ? 'bg-sky-500 text-slate-900 shadow-sm'
                  : 'bg-white border border-slate-150 text-slate-800 shadow-xs'
              }`}
            >
              {m.role === 'user' ? <User className="h-4.5 w-4.5" /> : <Bot className="h-4.5 w-4.5 text-indigo-500" />}
            </div>

            <div className="space-y-1">
              <div
                className={`p-4 rounded-2xl text-xs md:text-sm leading-relaxed whitespace-pre-line shadow-xs ${
                  m.role === 'user'
                    ? 'bg-sky-500 text-slate-900 font-medium rounded-tr-none'
                    : 'bg-white border border-slate-150 text-slate-700 rounded-tl-none'
                }`}
              >
                {m.text}
              </div>
              <span className={`text-[10px] text-slate-400 block font-semibold ${m.role === 'user' ? 'text-right' : ''}`}>
                {m.timestamp}
              </span>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-start space-x-3.5 max-w-[85%]">
            <div className="p-2.5 bg-white border border-slate-150 text-indigo-500 rounded-xl shadow-xs shrink-0">
              <Bot className="h-4.5 w-4.5 animate-bounce" />
            </div>
            <div className="bg-white border border-slate-150 rounded-2xl rounded-tl-none p-4 shadow-xs">
              <div className="flex items-center space-x-1.5">
                <span className="h-2 w-2 bg-slate-400 rounded-full animate-bounce"></span>
                <span className="h-2 w-2 bg-slate-400 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                <span className="h-2 w-2 bg-slate-400 rounded-full animate-bounce [animation-delay:0.4s]"></span>
              </div>
            </div>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      {/* Suggestion Chips & Input */}
      <div className="p-5 border-t border-slate-150 bg-white shrink-0 space-y-4">
        {messages.length === 1 && !loading && (
          <div className="space-y-2">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Suggested Inquiries</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {suggestions.map((s, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSend(s)}
                  className="flex items-center justify-between text-left px-3.5 py-2.5 border border-slate-150 rounded-xl text-xs text-slate-600 hover:bg-slate-50 hover:text-sky-600 hover:border-sky-200 transition-all cursor-pointer group"
                >
                  <span className="font-semibold">{s}</span>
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
            placeholder="Query treasury ledgers, active works, field logs..."
            disabled={loading}
            className="flex-1 bg-slate-50 border border-slate-200 hover:border-slate-300 focus:border-sky-500 text-slate-800 rounded-xl px-4 py-3 text-xs md:text-sm font-semibold focus:outline-none focus:ring-1 focus:ring-sky-500 transition-all disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="p-3 bg-sky-500 hover:bg-sky-600 text-slate-900 rounded-xl transition-all cursor-pointer shadow-md disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Send className="h-4.5 w-4.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
