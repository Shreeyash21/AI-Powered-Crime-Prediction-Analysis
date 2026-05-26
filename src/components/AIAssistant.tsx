/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage } from '../types';
import { Sparkles, Send, ShieldCheck, User, Bot, Download, FileText, HelpCircle, FileCheck2, RefreshCw } from 'lucide-react';

interface AIAssistantProps {
  onSendMessage: (messages: ChatMessage[]) => Promise<string>;
  onGenerateReport: () => Promise<string>;
}

// Pure, React 19-safe lightweight custom markdown viewer to render headings, lists, panels
function CustomMarkdownView({ content }: { content: string }) {
  const lines = content.split('\n');
  return (
    <div className="space-y-3.5 text-slate-700 leading-relaxed text-xs">
      {lines.map((line, idx) => {
        // Headers level 3
        if (line.startsWith('### ')) {
          return <h4 key={idx} className="text-xs font-bold text-slate-900 border-b border-slate-100 pb-1 pt-2">{line.replace('### ', '')}</h4>;
        }
        // Headers level 2
        if (line.startsWith('## ')) {
          return <h3 key={idx} className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-1 pt-3 flex items-center gap-1.5"><FileCheck2 className="h-4 w-4 text-indigo-600" />{line.replace('## ', '')}</h3>;
        }
        // Headers level 1
        if (line.startsWith('# ')) {
          return <h2 key={idx} className="text-base font-bold text-slate-900 border-b border-slate-200 pb-1 pt-4 first:pt-0 uppercase tracking-wide">{line.replace('# ', '')}</h2>;
        }
        // Bullets list items
        if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-3">
              <span className="text-indigo-500 font-bold font-sans select-none mt-0.5">•</span>
              <span>{line.replace(/^[\s\-\*]+/, '')}</span>
            </div>
          );
        }
        // Bold formatting parse simulation
        if (line.includes('**')) {
          const parts = line.split('**');
          return (
            <p key={idx} className="leading-relaxed">
              {parts.map((p, pIdx) => (pIdx % 2 === 1 ? <strong key={pIdx} className="font-bold text-slate-900">{p}</strong> : p))}
            </p>
          );
        }
        // Blank lines spacing
        if (!line.trim()) {
          return <div key={idx} className="h-1" />;
        }
        // General text paragraphs
        return <p key={idx} className="leading-relaxed">{line}</p>;
      })}
    </div>
  );
}

const DEFAULT_QUESTIONS = [
  "Which precinct suffers the highest high-severity crime counts?",
  "Analyze current seasonal crime trends in District A.",
  "Give advice on law enforcement unit distribution splits."
];

export default function AIAssistant({ onSendMessage, onGenerateReport }: AIAssistantProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      content: "Hello. I am your Municipal Safety Advisor counselor. I can run multi-variate trend analytics, output strategic safety directives, or locate anomalies inside current historical sets.",
      timestamp: new Date().toLocaleTimeString()
    }
  ]);
  const [inputVal, setInputVal] = useState('');
  const [loadingChat, setLoadingChat] = useState(false);
  
  const [report, setReport] = useState<string>('');
  const [loadingReport, setLoadingReport] = useState(false);
  const [activeTab, setActiveTab] = useState<'advisor' | 'report'>('advisor');

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendChat = async (textToSend?: string) => {
    const text = (textToSend || inputVal).trim();
    if (!text || loadingChat) return;

    if (!textToSend) setInputVal('');

    const newMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString()
    };

    const updatedMessages = [...messages, newMsg];
    setMessages(updatedMessages);
    setLoadingChat(true);

    try {
      const reply = await onSendMessage(updatedMessages);
      setMessages(p => [...p, {
        id: `model-${Date.now()}`,
        role: 'model',
        content: reply,
        timestamp: new Date().toLocaleTimeString()
      }]);
    } catch (err: any) {
      setMessages(p => [...p, {
        id: `err-${Date.now()}`,
        role: 'model',
        content: `Error: Unable to connect with Gemini model. ${err.message || 'Check connection details.'}`,
        timestamp: new Date().toLocaleTimeString()
      }]);
    } finally {
      setLoadingChat(false);
    }
  };

  const executeStrategicReport = async () => {
    setLoadingReport(true);
    try {
      const strategicReport = await onGenerateReport();
      setReport(strategicReport);
    } catch (err: any) {
      setReport(`An error occurred while compiling the strategic intelligence report: ${err.message || 'Check GEMINI_API_KEY settings.'}`);
    } finally {
      setLoadingReport(false);
    }
  };

  return (
    <div id="ai-intelligence-assistant" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      {/* Left Column Tabs control */}
      <div className="lg:col-span-3 space-y-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-2">
          <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block font-bold">Intelligence Modules</span>
          
          <button
            onClick={() => setActiveTab('advisor')}
            className={`w-full py-2.5 px-3 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-all outline-none ${
              activeTab === 'advisor'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-transparent text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Bot className="h-4.5 w-4.5" />
            AI Safety Advisor Chat
          </button>

          <button
            onClick={() => setActiveTab('report')}
            className={`w-full py-2.5 px-3 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-all outline-none ${
              activeTab === 'report'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-transparent text-slate-700 hover:bg-slate-50'
            }`}
          >
            <FileText className="h-4.5 w-4.5" />
            Strategic Intel Report
          </button>
        </div>

        {activeTab === 'advisor' && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
            <span className="text-[11px] font-semibold text-slate-700 flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5 text-indigo-500 animate-pulse" />
              Suggested Analytics Inquiries
            </span>
            <div className="space-y-2">
              {DEFAULT_QUESTIONS.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendChat(q)}
                  className="w-full text-left bg-white hover:bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-[11px] leading-tight text-slate-600 transition-all font-medium active:scale-98"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Main active tab workspace */}
      <div className="lg:col-span-9 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between min-h-[460px]">
        
        {/* Advisor Chat Panel */}
        {activeTab === 'advisor' ? (
          <div className="flex flex-col h-full flex-1">
            <div className="border-b border-slate-200 px-5 py-4 bg-slate-50/50 flex justify-between items-center">
              <div>
                <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-indigo-600" />
                  AI Safety Intelligence Advisor
                </h3>
                <p className="text-[11px] text-slate-400">
                  Ask predictive spatial safety advice or demand historical dataset correlations.
                </p>
              </div>
              <span className="text-[10px] font-mono font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded uppercase tracking-wider">
                Geospatial-Flash Unit
              </span>
            </div>

            {/* Chats messages stream */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4 max-h-[380px] min-h-[250px] bg-slate-50/20">
              {messages.map(msg => (
                <div
                  key={msg.id}
                  className={`flex gap-3 max-w-[85%] ${msg.role === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
                >
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${
                    msg.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-600'
                  }`}>
                    {msg.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                  </div>
                  
                  <div className="space-y-1">
                    <div className={`rounded-xl px-3.5 py-2.5 text-xs ${
                      msg.role === 'user'
                        ? 'bg-indigo-600 text-white shadow-xs rounded-tr-none'
                        : 'bg-white border border-slate-200 text-slate-800 shadow-2xs rounded-tl-none'
                    }`}>
                      <CustomMarkdownView content={msg.content} />
                    </div>
                    <div className={`text-[9px] text-slate-400 font-mono ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                      {msg.timestamp}
                    </div>
                  </div>
                </div>
              ))}
              
              {loadingChat && (
                <div className="flex gap-3 max-w-[80%] mr-auto items-center">
                  <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                    <Bot className="h-4 w-4 animate-spin-slow" />
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-2xs">
                    <div className="flex gap-1">
                      <div className="h-2 w-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.3s]" />
                      <div className="h-2 w-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.15s]" />
                      <div className="h-2 w-2 rounded-full bg-indigo-500 animate-bounce" />
                    </div>
                  </div>
                </div>
              )}
              
              <div ref={chatEndRef} />
            </div>

            {/* Interactive Inputs */}
            <div className="p-4 border-t border-slate-200 bg-white flex gap-3">
              <input
                type="text"
                placeholder="Ask model about hotspot coordinates, municipal precincts, Safest times..."
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleSendChat(); }}
                disabled={loadingChat}
                className="flex-1 text-xs px-4 py-2.5 rounded-lg border border-slate-200 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
              <button
                onClick={() => handleSendChat()}
                disabled={loadingChat}
                className="bg-indigo-600 hover:bg-indigo-700 text-white p-2.5 rounded-lg transition-all active:scale-95 disabled:bg-indigo-400 shadow-sm"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          
          /* Strategic Report Compile Panel */
          <div className="flex flex-col h-full flex-1">
            <div className="border-b border-slate-200 px-5 py-4 bg-slate-50/50 flex justify-between items-center">
              <div>
                <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                  <FileText className="h-5 w-5 text-indigo-600" />
                  Strategic Intelligence Report Compiler
                </h3>
                <p className="text-[11px] text-slate-400">
                  Compiles a detailed safety directive containing spatio-anomalies and deployment models.
                </p>
              </div>
              
              <button
                onClick={executeStrategicReport}
                disabled={loadingReport}
                className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-1.5 px-3 rounded-lg flex items-center gap-1.5 transition-all shadow-xs disabled:bg-indigo-400"
              >
                {loadingReport ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    Synthesizing Insights...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    Compile Safety Brief
                  </>
                )}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 max-h-[380px] min-h-[250px] bg-slate-50/50">
              {loadingReport ? (
                <div className="flex flex-col justify-center items-center h-full space-y-3 py-16">
                  <div className="relative">
                    <div className="h-10 w-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
                    <Bot className="h-5 w-5 text-indigo-600 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                  </div>
                  <div className="text-center space-y-1">
                    <span className="text-xs font-semibold text-slate-700 block">AI Data Preprocessing Pipeline Active</span>
                    <span className="text-[10px] text-slate-400 block max-w-xs leading-normal">
                      Slicing current metrics with Gemini 3.5-flash to frame officer allocation metrics.
                    </span>
                  </div>
                </div>
              ) : report ? (
                <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4 animate-fade-in text-slate-800 leading-relaxed text-xs">
                  <CustomMarkdownView content={report} />
                </div>
              ) : (
                <div className="flex flex-col justify-center items-center h-full text-center py-16 space-y-3">
                  <div className="h-12 w-12 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-600">
                    <FileText className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-slate-700 block">Report Synthesizer Unit Idle</span>
                    <span className="text-[10px] text-slate-400 block max-w-xs leading-normal">
                      Click the high-priority "Compile Safety Brief" action above. The system will process overall crime densities and generate structured law enforcement briefs.
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

        )}

      </div>

    </div>
  );
}
