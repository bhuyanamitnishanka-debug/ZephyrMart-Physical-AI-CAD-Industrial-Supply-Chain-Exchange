import { useState } from 'react';
import { BookOpen, Box, CheckCircle2, Circle, Download, ExternalLink, FileCode2, FileSpreadsheet, FileText } from 'lucide-react';
import {
  CourseDisciplineId,
  EngineeringCourse,
  Language,
  MachineId,
  MaterialId,
} from '../types/zephyr';
import { ENGINEERING_COURSES } from '../data/courses';
import {
  CLAY_COAT_ARCHITECTURE,
  MADHUCHISTAVIDHANA_META,
  PROCESS_STAGES_EN,
  PROCESS_STAGES_OR,
} from '../data/madhuchistavidhana';
import { LostWaxViewer } from './cad/LostWaxViewer';

interface EngineeringAcademyProps {
  lang: Language;
  activeCourseId: CourseDisciplineId;
  completedModuleIds: string[];
  onSelectCourse: (id: CourseDisciplineId) => void;
  onToggleModule: (moduleId: string) => void;
  onLoadLabInCad: (machineId: MachineId, materialId: MaterialId, courseTitle: string) => void;
  onExportSyllabus: (course: EngineeringCourse, format: 'doc' | 'csv' | 'txt') => void;
}

function DraftingSchematic({ disciplineId }: { disciplineId: CourseDisciplineId }) {
  return (
    <svg
      viewBox="0 0 360 150"
      className="w-full h-36 rounded-lg border border-slate-800 bg-[#070b14]"
      role="img"
      aria-label={`Manual drafting schematic for ${disciplineId}`}
    >
      <defs>
        <pattern id={`acad-grid-${disciplineId}`} width="18" height="18" patternUnits="userSpaceOnUse">
          <path d="M 18 0 L 0 0 0 18" fill="none" stroke="rgba(148,163,184,0.12)" strokeWidth="0.7" />
        </pattern>
      </defs>
      <rect width="360" height="150" fill={`url(#acad-grid-${disciplineId})`} />

      {disciplineId === 'industrial' && (
        <g fill="none" stroke="#38bdf8" strokeWidth="1.6">
          <rect x="28" y="26" width="84" height="44" />
          <rect x="136" y="26" width="84" height="44" />
          <rect x="244" y="26" width="84" height="44" />
          <path d="M 112 48 L 136 48 M 220 48 L 244 48 M 286 70 L 286 106 L 70 106 L 70 70" stroke="#2dd4bf" strokeDasharray="4 3" />
          <text x="42" y="52" fill="#cbd5e1" fontSize="9" fontFamily="IBM Plex Mono, monospace" stroke="none">CNC CELL</text>
          <text x="150" y="52" fill="#cbd5e1" fontSize="9" fontFamily="IBM Plex Mono, monospace" stroke="none">PRESS BAY</text>
          <text x="256" y="52" fill="#cbd5e1" fontSize="9" fontFamily="IBM Plex Mono, monospace" stroke="none">DISPATCH</text>
        </g>
      )}
      {disciplineId === 'layout_engineering' && (
        <g fill="none" stroke="#38bdf8" strokeWidth="1.5">
          {/* Site plot boundary */}
          <rect x="18" y="16" width="324" height="118" stroke="#64748b" strokeDasharray="5 3" />
          {/* Overhead crane runway rail */}
          <line x1="28" y1="26" x2="292" y2="26" stroke="#f59e0b" strokeDasharray="4 2" />
          <line x1="28" y1="68" x2="292" y2="68" stroke="#f59e0b" strokeDasharray="4 2" />
          {/* Equipment bays */}
          <rect x="34" y="32" width="68" height="30" />
          <rect x="122" y="32" width="68" height="30" />
          <rect x="210" y="32" width="68" height="30" />
          <rect x="34" y="92" width="82" height="28" stroke="#2dd4bf" />
          <rect x="196" y="92" width="82" height="28" stroke="#2dd4bf" />
          {/* Pipe-rack & egress corridor */}
          <line x1="28" y1="80" x2="290" y2="80" stroke="#2dd4bf" strokeWidth="2.2" />
          <line x1="102" y1="47" x2="122" y2="47" stroke="#f59e0b" strokeWidth="1.2" />
          <text x="41" y="50" fill="#cbd5e1" fontSize="7.5" fontFamily="IBM Plex Mono, monospace" stroke="none">FURNACE</text>
          <text x="134" y="50" fill="#cbd5e1" fontSize="7.5" fontFamily="IBM Plex Mono, monospace" stroke="none">PRESS</text>
          <text x="218" y="50" fill="#cbd5e1" fontSize="7.5" fontFamily="IBM Plex Mono, monospace" stroke="none">PUMP SKID</text>
          <text x="44" y="109" fill="#99f6e4" fontSize="7.5" fontFamily="IBM Plex Mono, monospace" stroke="none">BESS / HV</text>
          <text x="206" y="109" fill="#99f6e4" fontSize="7.5" fontFamily="IBM Plex Mono, monospace" stroke="none">DOCK / BAY</text>
          <text x="124" y="109" fill="#94a3b8" fontSize="7" fontFamily="IBM Plex Mono, monospace" stroke="none">1.8m CLEAR</text>
          {/* North arrow */}
          <line x1="318" y1="54" x2="318" y2="30" stroke="#cbd5e1" />
          <polygon points="318,24 313,34 323,34" fill="#38bdf8" stroke="none" />
          <text x="314" y="65" fill="#e2e8f0" fontSize="8" fontFamily="IBM Plex Mono, monospace" stroke="none">N</text>
        </g>
      )}
      {disciplineId === 'mechanical' && (
        <g fill="none" stroke="#38bdf8" strokeWidth="1.6">
          <circle cx="96" cy="75" r="38" />
          <circle cx="96" cy="75" r="18" stroke="#2dd4bf" />
          <line x1="44" y1="75" x2="148" y2="75" strokeDasharray="5 3" stroke="#64748b" />
          <rect x="190" y="37" width="110" height="76" />
          <line x1="190" y1="57" x2="300" y2="57" stroke="#f59e0b" strokeDasharray="4 3" />
          <line x1="190" y1="93" x2="300" y2="93" stroke="#f59e0b" strokeDasharray="4 3" />
          <text x="198" y="128" fill="#94a3b8" fontSize="9" fontFamily="IBM Plex Mono, monospace" stroke="none">SECTION A-A · IT7 GD&amp;T</text>
        </g>
      )}
      {disciplineId === 'electrical' && (
        <g fill="none" stroke="#38bdf8" strokeWidth="1.6">
          <line x1="36" y1="75" x2="324" y2="75" stroke="#f59e0b" strokeWidth="2.5" />
          {[76, 152, 228, 304].map((x, idx) => (
            <g key={x}>
              <line x1={x} y1="75" x2={x} y2="112" />
              <rect x={x - 18} y="112" width="36" height="22" stroke="#2dd4bf" />
              <text x={x - 12} y="126" fill="#cbd5e1" fontSize="8" fontFamily="IBM Plex Mono, monospace" stroke="none">B{idx + 1}</text>
            </g>
          ))}
          <rect x="130" y="24" width="100" height="28" stroke="#cbd5e1" />
          <line x1="180" y1="52" x2="180" y2="75" stroke="#f59e0b" />
          <text x="148" y="42" fill="#e2e8f0" fontSize="9" fontFamily="IBM Plex Mono, monospace" stroke="none">BMS / CB-400V</text>
        </g>
      )}
      {disciplineId === 'investment_casting' && (
        <g fill="none" stroke="#38bdf8" strokeWidth="1.6">
          <rect x="172" y="20" width="16" height="106" stroke="#f59e0b" />
          <line x1="172" y1="48" x2="112" y2="62" stroke="#f59e0b" />
          <line x1="188" y1="48" x2="248" y2="62" stroke="#f59e0b" />
          <path d="M 88 54 C 82 86, 108 112, 128 112 L 136 62 Z" stroke="#2dd4bf" />
          <path d="M 272 54 C 278 86, 252 112, 232 112 L 224 62 Z" stroke="#2dd4bf" />
          <text x="20" y="138" fill="#94a3b8" fontSize="9" fontFamily="IBM Plex Mono, monospace" stroke="none">WAX TREE · 1.8% SHRINKAGE</text>
        </g>
      )}
      {disciplineId === 'chemical' && (
        <g fill="none" stroke="#38bdf8" strokeWidth="1.6">
          <circle cx="88" cy="76" r="26" stroke="#2dd4bf" />
          <line x1="114" y1="76" x2="196" y2="76" />
          <polygon points="154,68 154,84 168,76" fill="rgba(56,189,248,0.25)" />
          <polygon points="182,68 182,84 168,76" fill="rgba(56,189,248,0.25)" />
          <rect x="196" y="42" width="76" height="72" rx="14" stroke="#cbd5e1" />
          <circle cx="298" cy="54" r="14" stroke="#f59e0b" />
          <line x1="272" y1="54" x2="284" y2="54" stroke="#f59e0b" />
          <text x="288" y="57" fill="#fde68a" fontSize="8" fontFamily="IBM Plex Mono, monospace" stroke="none">PT01</text>
          <text x="66" y="79" fill="#cbd5e1" fontSize="8" fontFamily="IBM Plex Mono, monospace" stroke="none">P-101</text>
        </g>
      )}
      {disciplineId === 'adhesive' && (
        <g fill="none" stroke="#38bdf8" strokeWidth="1.6">
          <rect x="44" y="54" width="160" height="18" stroke="#cbd5e1" />
          <rect x="156" y="78" width="160" height="18" stroke="#cbd5e1" />
          <rect x="156" y="72" width="48" height="6" fill="#f59e0b" stroke="none" />
          <line x1="22" y1="63" x2="44" y2="63" stroke="#2dd4bf" />
          <line x1="316" y1="87" x2="338" y2="87" stroke="#2dd4bf" />
          <text x="112" y="122" fill="#94a3b8" fontSize="9" fontFamily="IBM Plex Mono, monospace" stroke="none">SINGLE-LAP SHEAR · 0.35mm BONDLINE</text>
        </g>
      )}
      {disciplineId === 'additive_3d' && (
        <g fill="none" stroke="#38bdf8" strokeWidth="1.6">
          <polygon points="74,116 146,116 146,44 74,44" stroke="#64748b" strokeDasharray="3 3" />
          <path d="M 86 112 L 134 112 L 110 56 Z" stroke="#2dd4bf" fill="rgba(45,212,191,0.12)" />
          {[0, 1, 2, 3, 4].map((i) => (
            <line key={i} x1={196 + i * 24} y1={116} x2={220 + i * 24} y2={48} stroke="#f59e0b" />
          ))}
          <text x="192" y="136" fill="#94a3b8" fontSize="9" fontFamily="IBM Plex Mono, monospace" stroke="none">DFAM 45° · LATTICE INFILL</text>
        </g>
      )}
    </svg>
  );
}

export function EngineeringAcademy({
  lang,
  activeCourseId,
  completedModuleIds,
  onSelectCourse,
  onToggleModule,
  onLoadLabInCad,
  onExportSyllabus,
}: EngineeringAcademyProps) {
  const [expanded, setExpanded] = useState(true);
  const [essayLang, setEssayLang] = useState<'en' | 'or'>(lang === 'or' ? 'or' : 'en');
  const course = ENGINEERING_COURSES.find((c) => c.id === activeCourseId) ?? ENGINEERING_COURSES[0];
  const doneCount = course.modules.filter((m) => completedModuleIds.includes(m.id)).length;
  const pct = Math.round((doneCount / course.modules.length) * 100);
  const processStages = essayLang === 'or' ? PROCESS_STAGES_OR : PROCESS_STAGES_EN;

  return (
    <section
      id="academy"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-5 py-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-cyan-400" />
            Engineering Academy &amp; Manual Drafting Lab (8 Disciplines)
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Structured Udemy-style modules with orthographic blueprints, AutoCAD/SolidWorks labs, and downloadable syllabi.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="text-xs font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer whitespace-nowrap shrink-0"
        >
          {expanded ? 'Collapse Lab' : 'Expand Lab'}
        </button>
      </div>

      {expanded && (
        <div className="p-5 space-y-4">
          {/* 8 Engineering Branch Tabs */}
          <div className="flex flex-wrap gap-1.5">
            {ENGINEERING_COURSES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectCourse(c.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  c.id === course.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {c.shortLabel}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
            {/* Course Overview & Blueprint */}
            <div className="xl:col-span-2 space-y-3">
              <DraftingSchematic disciplineId={course.id} />
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  {course.title[lang]}
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {course.summary[lang]}
                </p>
                <div className="mt-2 text-[11px] font-mono-num text-slate-500">
                  {course.instructor} · {course.totalHours}h · {course.level} · {course.draftingStandard}
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onLoadLabInCad(course.linkedMachineId, course.linkedMaterialId, course.title.en)
                }
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Box className="w-3.5 h-3.5" />
                Load Lab Model in 3D CAD
              </button>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => onExportSyllabus(course, 'doc')}
                  className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2 py-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer"
                >
                  <FileText className="w-3 h-3" /> .doc
                </button>
                <button
                  type="button"
                  onClick={() => onExportSyllabus(course, 'csv')}
                  className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2 py-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3 h-3 text-teal-700" /> .csv
                </button>
                <button
                  type="button"
                  onClick={() => onExportSyllabus(course, 'txt')}
                  className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2 py-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer"
                >
                  <Download className="w-3 h-3" /> .txt
                </button>
              </div>
            </div>

            {/* Module Checklist */}
            <div className="xl:col-span-3 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900">
                  {course.cadToolFocus} — Curriculum
                </span>
                <span className="font-mono-num text-teal-700 font-semibold">
                  {doneCount}/{course.modules.length} done ({pct}%)
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-teal-600 transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {course.modules.map((mod, idx) => {
                  const done = completedModuleIds.includes(mod.id);
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => onToggleModule(mod.id)}
                      className={`w-full text-left px-3.5 py-3 flex items-start gap-2.5 transition-colors cursor-pointer ${
                        done ? 'bg-teal-50/60 hover:bg-teal-50' : 'bg-white hover:bg-slate-50'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-300 mt-0.5 shrink-0" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900">
                            {idx + 1}. {mod.title}
                          </span>
                          <span className="font-mono-num text-[11px] text-slate-500 shrink-0">
                            {mod.durationMin}m
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                          Lab: {mod.labTask}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Dedicated Madhuchistavidhana & Odisha Dhokra Lost-Wax Digital Twin Module */}
          {course.id === 'investment_casting' && (
            <div className="pt-5 border-t border-slate-200 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="font-mono-num text-[10px] font-semibold px-2 py-0.5 rounded bg-[#142238] text-[#FFC400]">
                      {MADHUCHISTAVIDHANA_META.processId}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">
                      {MADHUCHISTAVIDHANA_META.alloyRatio} · ~{MADHUCHISTAVIDHANA_META.pourTempC} °C Pour
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#142238]">
                    {MADHUCHISTAVIDHANA_META.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5 max-w-2xl">
                    {MADHUCHISTAVIDHANA_META.subtitle}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={MADHUCHISTAVIDHANA_META.jsonUrl}
                    download="madhuchistavidhana_cad.json"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFC400] hover:bg-[#eab308] px-3 py-2 text-xs font-bold text-[#142238] transition-colors whitespace-nowrap"
                  >
                    <FileCode2 className="w-3.5 h-3.5" />
                    Download AI/RAG JSON
                  </a>
                  <a
                    href={MADHUCHISTAVIDHANA_META.jsonUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-semibold text-[#142238] transition-colors whitespace-nowrap"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Inspect JSON
                  </a>
                </div>
              </div>

              {/* 2-Column Visual Showcase: 3D Exploded Viewer + Process Blueprint */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
                <div className="xl:col-span-7">
                  <LostWaxViewer />
                </div>
                <figure className="xl:col-span-5 flex flex-col rounded-xl overflow-hidden border border-slate-200 bg-[#0b132b]">
                  <img
                    src={MADHUCHISTAVIDHANA_META.blueprintImage}
                    alt="Madhuchistavidhana and Odisha Dhokra 6-stage investment casting CAD process schematic"
                    className="w-full h-full object-contain bg-[#0b132b] flex-1"
                  />
                  <figcaption className="px-3 py-2 bg-[#0e141c] border-t border-slate-700/80 text-[10px] font-mono-num text-slate-300">
                    DWG NO: IND-CAST-001-A · Reference Process Diagram (Core → Wax → 3-Tier Shell → Dewax → Pour → Breakout)
                  </figcaption>
                </figure>
              </div>

              {/* Wax & Resin Formulation Comparison Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
                  <div className="text-xs font-bold text-[#142238]">
                    Chola / Swamimalai Carvable Wax (Solid Casting)
                  </div>
                  <div className="font-mono-num text-[11px] text-[#9a7200] font-semibold">
                    Beeswax (4) : Dammar Resin / Kungiliyam (4) : Groundnut Oil (1)
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Resin and oil are melted together, stirred with beeswax, and strained through linen into cold water to form a rigid, undercut-capable solid carving block with zero draft angles.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-amber-50/40 p-4 space-y-1.5">
                  <div className="text-xs font-bold text-[#142238]">
                    Odisha Dhokra Extrudable &ldquo;Dhun&rdquo; Wax (Hollow Casting)
                  </div>
                  <div className="font-mono-num text-[11px] text-[#9a7200] font-semibold">
                    Sal Resin (Jhuna / Shorea robusta) + Mustard Oil · 1.0–2.5 mm filaments
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Practiced in Mayurbhanj and Dhenkanal over a sun-dried black-soil core rubbed with crushed lima bean leaves; wax threads are extruded through a perforated die press (<em>Pichki / Thassa</em>).
                  </p>
                </div>
              </div>

              {/* Three-Tier Refractory Clay Coat Architecture Table */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <div className="px-4 py-2.5 bg-[#142238] text-white text-xs font-semibold">
                  Three-Tier Refractory Clay Coat Architecture
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="bg-slate-100 text-[#142238] border-b border-slate-200">
                      <tr>
                        <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">Layer</th>
                        <th className="px-3.5 py-2.5 font-semibold">Chola / Swamimalai (Solid)</th>
                        <th className="px-3.5 py-2.5 font-semibold">Odisha Dhokra (Hollow)</th>
                        <th className="px-3.5 py-2.5 font-semibold">Engineering Function</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
                      {CLAY_COAT_ARCHITECTURE.map((row) => (
                        <tr key={row.layer} className="align-top">
                          <td className="px-3.5 py-2.5 font-semibold text-[#142238] whitespace-nowrap">
                            {row.layer}
                          </td>
                          <td className="px-3.5 py-2.5 leading-relaxed">{row.cholaSpec}</td>
                          <td className="px-3.5 py-2.5 leading-relaxed">{row.dhokraSpec}</td>
                          <td className="px-3.5 py-2.5 leading-relaxed">{row.functionText}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Bilingual Process Flow Essay (English / ଓଡ଼ିଆ) */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-display text-xs font-bold uppercase tracking-wide text-[#142238]">
                    End-to-End Casting Process Flow
                  </h4>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setEssayLang('en')}
                      className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                        essayLang === 'en' ? 'bg-[#142238] text-white' : 'text-slate-600 hover:text-[#142238]'
                      }`}
                    >
                      English
                    </button>
                    <button
                      type="button"
                      onClick={() => setEssayLang('or')}
                      className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                        essayLang === 'or' ? 'bg-[#142238] text-white' : 'text-slate-600 hover:text-[#142238]'
                      }`}
                    >
                      ଓଡ଼ିଆ
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {processStages.map((st) => (
                    <div key={st.step} className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1.5">
                      <div className="text-xs font-bold text-[#142238]">{st.title}</div>
                      <div className="text-[11px] font-mono-num text-[#9a7200] leading-snug">
                        {st.flow}
                      </div>
                      <p className="text-[11px] text-slate-600 leading-relaxed">{st.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
