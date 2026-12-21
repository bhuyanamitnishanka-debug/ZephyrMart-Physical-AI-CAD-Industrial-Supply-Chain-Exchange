import {
  Bot,
  Box,
  Cog,
  Compass,
  FileText,
  FolderOpen,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  Package,
  Settings,
  ShoppingCart,
  Truck,
  X,
} from 'lucide-react';
import { WorkspaceTab } from '../types/zephyr';
import sidebarGlowImg from '../assets/images/zephyr_sidebar_glow_1797868588577.jpg';

interface SidebarNavProps {
  activeTab: WorkspaceTab;
  mobileOpen: boolean;
  counts: {
    machines: number;
    rfqUnits: number;
    orders: number;
    completedModules: number;
    totalModules: number;
  };
  onSelectTab: (tab: WorkspaceTab) => void;
  onSelectProject?: (machineId: 'turbojet' | 'hydro_dc' | 'robot_arm' | 'gearbox') => void;
  onCloseMobile: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
}

const NAV_ITEMS: Array<{ id: WorkspaceTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'marketplace', label: 'Industrial Marketplace', icon: ShoppingCart },
  { id: 'cad_studio', label: 'AI CAD Studio', icon: Box },
  { id: 'digital_twins', label: 'Digital Twins', icon: Compass },
  { id: 'academy', label: 'Engineering Academy', icon: GraduationCap },
  { id: 'supply_chain', label: 'Supply Chain & RFQ', icon: Truck },
  { id: 'ai_agents', label: 'AI Agent Center', icon: Bot },
];

export function SidebarNav({
  activeTab,
  mobileOpen,
  counts,
  onSelectTab,
  onSelectProject,
  onCloseMobile,
  onOpenSettings,
  onOpenHelp,
}: SidebarNavProps) {
  const sidebarBody = (
    <div
      className="sidebar-glow-bg relative flex h-full w-60 flex-col bg-[#142238] text-slate-200 select-none overflow-hidden"
      style={{
        backgroundImage: `linear-gradient(180deg, #142238 0%, rgba(20,34,56,0.92) 60%, rgba(14,25,42,0.72) 100%), url(${sidebarGlowImg})`,
      }}
    >
      {/* Brand header */}
      <div className="flex items-center justify-between gap-2 px-4 py-4 border-b border-white/10">
        <button
          type="button"
          onClick={() => {
            onSelectTab('overview');
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FFC400] text-[#142238] shrink-0">
            <Cog className="w-5 h-5" strokeWidth={2.4} />
          </span>
          <span className="min-w-0">
            <span className="block font-display text-[17px] font-bold tracking-tight text-white leading-none">
              Zephyr<span className="text-[#FFC400]">Mart</span>
            </span>
            <span className="block text-[10px] text-slate-400 mt-1 leading-tight truncate">
              Physical-AI CAD &amp; Exchange
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Primary navigation */}
      <nav className="px-3 py-4 space-y-1" aria-label="Primary workspaces">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                onSelectTab(id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#FFC400] text-[#142238] font-semibold shadow-sm'
                  : 'text-slate-200 hover:bg-white/8 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Live Workspace Shortcuts (actual local state counts) */}
      <div className="px-4 pt-3 pb-4 border-t border-white/10">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
          <FolderOpen className="w-3.5 h-3.5" />
          My Workspace
        </div>
        <div className="space-y-1 text-xs">
          <button
            type="button"
            onClick={() => {
              onSelectTab('cad_studio');
              onCloseMobile();
            }}
            className="w-full flex items-center justify-between px-2 py-1.5 rounded-md text-slate-300 hover:bg-white/8 hover:text-white cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Box className="w-3.5 h-3.5 text-slate-400" />
              CAD Models
            </span>
            <span className="font-mono-num text-slate-400">{counts.machines}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectTab('supply_chain');
              onCloseMobile();
            }}
            className="w-full flex items-center justify-between px-2 py-1.5 rounded-md text-slate-300 hover:bg-white/8 hover:text-white cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <FileText className="w-3.5 h-3.5 text-slate-400" />
              RFQ Cart
            </span>
            <span className="font-mono-num text-slate-400">{counts.rfqUnits}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectTab('supply_chain');
              onCloseMobile();
            }}
            className="w-full flex items-center justify-between px-2 py-1.5 rounded-md text-slate-300 hover:bg-white/8 hover:text-white cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Package className="w-3.5 h-3.5 text-slate-400" />
              Orders
            </span>
            <span className="font-mono-num text-slate-400">{counts.orders}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectTab('academy');
              onCloseMobile();
            }}
            className="w-full flex items-center justify-between px-2 py-1.5 rounded-md text-slate-300 hover:bg-white/8 hover:text-white cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
              Modules Done
            </span>
            <span className="font-mono-num text-slate-400">
              {counts.completedModules}/{counts.totalModules}
            </span>
          </button>
        </div>

        {onSelectProject && (
          <div className="mt-4 pt-3 border-t border-white/10">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 px-2">
              Quick Projects
            </div>
            <div className="space-y-0.5 text-xs">
              {(
                [
                  ['turbojet', 'Turbojet Assembly'],
                  ['hydro_dc', 'Hydro Data Center'],
                  ['robot_arm', '6-DOF Robot Arm'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    onSelectProject(id);
                    onCloseMobile();
                  }}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-slate-300 hover:bg-white/8 hover:text-white cursor-pointer text-left"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-[#FFC400]/80 shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom utilities */}
      <div className="mt-auto px-3 py-4 border-t border-white/10 space-y-1 bg-[#0e192a]/55 backdrop-blur-[2px]">
        <button
          type="button"
          onClick={() => {
            onOpenSettings();
            onCloseMobile();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
        >
          <Settings className="w-4 h-4 text-slate-300" />
          AI &amp; Model Settings
        </button>
        <button
          type="button"
          onClick={() => {
            onOpenHelp();
            onCloseMobile();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
        >
          <HelpCircle className="w-4 h-4 text-slate-300" />
          Demo Guide &amp; Disclaimers
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen z-30 border-r border-[#0e192a]">
        {sidebarBody}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full shadow-2xl">{sidebarBody}</div>
        </div>
      )}
    </>
  );
}
