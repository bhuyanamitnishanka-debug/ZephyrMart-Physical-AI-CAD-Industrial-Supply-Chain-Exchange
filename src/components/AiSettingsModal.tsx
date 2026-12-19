import { ExternalLink, ShieldCheck, X } from 'lucide-react';
import { AiProviderConfig, AiProviderPreset } from '../types/zephyr';

interface AiSettingsModalProps {
  open: boolean;
  config: AiProviderConfig;
  onChange: (next: AiProviderConfig) => void;
  onClose: () => void;
}

const PRESETS: Record<AiProviderPreset, { label: string; baseUrl: string; model: string }> = {
  otari: {
    label: 'Mozilla Otari',
    baseUrl: 'https://api.otari.ai/api/v1',
    model: 'alibaba/qwen3.8-flash',
  },
  openrouter: {
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'openai/gpt-4o-mini',
  },
  gemini: {
    label: 'Gemini (OpenAI-compat)',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    model: 'gemini-2.5-flash',
  },
  custom: {
    label: 'Custom OpenAI-compatible',
    baseUrl: '',
    model: '',
  },
};

export function AiSettingsModal({ open, config, onChange, onClose }: AiSettingsModalProps) {
  if (!open) return null;

  const selectPreset = (preset: AiProviderPreset) => {
    const info = PRESETS[preset];
    onChange({
      ...config,
      preset,
      baseUrl: info.baseUrl || config.baseUrl,
      model: info.model || config.model,
    });
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-settings-title"
    >
      <div className="absolute inset-0 bg-slate-950/60" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 bg-slate-900 text-white">
          <h2 id="ai-settings-title" className="font-display text-base font-semibold">
            AI Model Settings (Open Agentic Web)
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white cursor-pointer"
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm">
          {/* Mode selector */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => onChange({ ...config, mode: 'local' })}
              className={`rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
                config.mode === 'local'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Instant Local Demo Mode
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...config, mode: 'byok' })}
              className={`rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
                config.mode === 'byok'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bring Your Own Key (BYOK)
            </button>
          </div>

          {config.mode === 'local' ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700 leading-relaxed flex gap-2.5">
              <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
              <div>
                Instant Local Demo Mode executes every voice command, 3D CAD parameter update, material BOM calculation, OfBusiness credit quote, Delhivery freight estimate, and order workflow directly inside your browser with zero API key needed.
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Provider Preset
                </label>
                <select
                  value={config.preset}
                  onChange={(e) => selectPreset(e.target.value as AiProviderPreset)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  {(Object.keys(PRESETS) as AiProviderPreset[]).map((key) => (
                    <option key={key} value={key}>
                      {PRESETS[key].label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Provider Base URL
                </label>
                <input
                  type="url"
                  value={config.baseUrl}
                  onChange={(e) => onChange({ ...config, baseUrl: e.target.value })}
                  placeholder="https://api.otari.ai/api/v1"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono-num text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Model ID
                  </label>
                  <input
                    type="text"
                    value={config.model}
                    onChange={(e) => onChange({ ...config, model: e.target.value })}
                    placeholder="alibaba/qwen3.8-flash"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono-num text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Visitor API Key
                  </label>
                  <input
                    type="password"
                    value={config.apiKey}
                    onChange={(e) => onChange({ ...config, apiKey: e.target.value })}
                    placeholder="Stored only in this browser"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono-num text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
              </div>

              <p className="text-[11px] text-slate-500 leading-relaxed">
                Stored only in browser localStorage and transmitted exclusively to the provider URL you configure above. Never sent to ZephyrMart servers or partner agent sites.
              </p>
            </div>
          )}

          <div className="pt-3 border-t border-slate-100">
            <div className="text-xs font-semibold text-slate-900 mb-2">
              Open Agentic Web Manifests (Spec v0.3)
            </div>
            <div className="flex flex-wrap gap-3 text-xs font-mono-num">
              <a
                href="./agent-manifest.json"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-teal-700 hover:underline"
              >
                agent-manifest.json <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href="./zephyrmart.network.json"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-teal-700 hover:underline"
              >
                zephyrmart.network.json <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href="./agent-mcp.json"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-teal-700 hover:underline"
              >
                agent-mcp.json <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>

        <div className="flex justify-end px-5 py-3 bg-slate-50 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            Save &amp; Close
          </button>
        </div>
      </div>
    </div>
  );
}
