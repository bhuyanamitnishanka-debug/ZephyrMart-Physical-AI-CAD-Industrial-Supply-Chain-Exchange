import { useState } from 'react';
import { FileSpreadsheet, FileText, Send, Cpu, Download, ExternalLink } from 'lucide-react';
import { AgentMessage, AgentStatus, AiProviderConfig } from '../types/zephyr';
import { Translations } from '../data/i18n';

interface AgentConsoleProps {
  agents: AgentStatus[];
  messages: AgentMessage[];
  aiConfig: AiProviderConfig;
  isBusy: boolean;
  t: Translations['agents'];
  onSendCommand: (text: string) => void;
  onExport: (format: 'doc' | 'csv' | 'txt') => void;
  onDownloadManifests: () => void;
  onOpenSettings: () => void;
}

const QUICK_CHIPS = [
  'Switch to SolidWorks mode',
  'Simulate Micro-Turbojet in AR/VR',
  'Open Investment Casting course',
  'CATIA thermal heatmap',
  'Switch language to Odia',
  'Export BOM CSV',
];

export function AgentConsole({
  agents,
  messages,
  aiConfig,
  isBusy,
  t,
  onSendCommand,
  onExport,
  onDownloadManifests,
  onOpenSettings,
}: AgentConsoleProps) {
  const [tab, setTab] = useState<'chat' | 'agents' | 'exports'>('chat');
  const [draft, setDraft] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || isBusy) return;
    onSendCommand(draft.trim());
    setDraft('');
  };

  return (
    <section
      id="open-agents-panel"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      {/* Tab Bar */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-900 text-white">
        <div className="flex items-center gap-1" role="tablist">
          {(
            [
              ['chat', t.tabChat],
              ['agents', t.tabAgents],
              ['exports', t.tabExports],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === id
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          className="text-[11px] font-mono-num text-cyan-300 hover:text-cyan-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {aiConfig.mode === 'byok' && aiConfig.apiKey ? t.byokBadge : t.localBadge}
        </button>
      </div>

      {/* Chat Console Tab */}
      {tab === 'chat' && (
        <div className="p-3 space-y-3">
          <div className="h-[196px] overflow-y-auto space-y-2 pr-1">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-lg px-3 py-2 text-xs leading-relaxed ${
                  m.sender === 'user'
                    ? 'bg-slate-900 text-white ml-8'
                    : m.isError
                      ? 'bg-rose-50 text-rose-800 border border-rose-200 mr-4'
                      : 'bg-slate-50 text-slate-800 border border-slate-200 mr-4'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[10px] opacity-75 mb-0.5">
                  <span className="font-semibold">{m.agentLabel}</span>
                  <span className="font-mono-num">{m.timestamp}</span>
                </div>
                <p>{m.text}</p>
                {m.toolsUsed && m.toolsUsed.length > 0 && (
                  <div className="mt-1 font-mono-num text-[10px] text-teal-700">
                    Tools: {m.toolsUsed.join(' · ')}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Quick Action Chips */}
          <div>
            <div className="text-[11px] text-slate-500 mb-1.5">{t.quickActions}</div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => onSendCommand(chip)}
                  className="text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-md px-2 py-1 transition-colors cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          {/* Input */}
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={t.placeholder}
              className="flex-1 min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            <button
              type="submit"
              disabled={isBusy || !draft.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              {t.send}
            </button>
          </form>
        </div>
      )}

      {/* 5 Collaborating Agents Tab */}
      {tab === 'agents' && (
        <div className="divide-y divide-slate-100">
          {agents.map((ag) => (
            <div key={ag.id} className="px-4 py-2.5 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <Cpu className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900">{ag.label}</div>
                  <div className="text-[11px] text-slate-500">{ag.role}</div>
                  <div className="text-[11px] text-slate-600 mt-0.5 truncate">{ag.lastAction}</div>
                </div>
              </div>
              <span
                className={`text-[11px] font-mono-num shrink-0 ${
                  ag.state === 'done'
                    ? 'text-teal-700 font-semibold'
                    : ag.state === 'active'
                      ? 'text-amber-700 font-semibold'
                      : 'text-slate-500'
                }`}
              >
                {ag.state === 'done' ? 'Executed' : ag.state === 'active' ? 'Running' : 'Ready'}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Specs & Open Agentic Web Exports Tab */}
      {tab === 'exports' && (
        <div className="p-4 space-y-4">
          <div>
            <h4 className="text-xs font-semibold text-slate-900 mb-2">{t.exportHeading}</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onExport('doc')}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2.5 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-slate-600" />
                {t.exportDoc}
              </button>
              <button
                type="button"
                onClick={() => onExport('csv')}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2.5 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-teal-700" />
                {t.exportCsv}
              </button>
              <button
                type="button"
                onClick={() => onExport('txt')}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2.5 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-slate-600" />
                {t.exportTxt}
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <h4 className="text-xs font-semibold text-slate-900 mb-2">
              Open Agentic Web Published Files
            </h4>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono-num">
              {[
                ['agent-manifest.json', './agent-manifest.json'],
                ['zephyrmart.network.json', './zephyrmart.network.json'],
                ['agent-mcp.json', './agent-mcp.json'],
                ['action-bridge.html', './bridge/action-bridge.html'],
              ].map(([label, href]) => (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-between gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-slate-700 hover:bg-slate-50 hover:text-teal-700 transition-colors"
                >
                  <span className="truncate">{label}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              ))}
            </div>
            <button
              type="button"
              onClick={onDownloadManifests}
              className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-3 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download Companion .json Manifests
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
