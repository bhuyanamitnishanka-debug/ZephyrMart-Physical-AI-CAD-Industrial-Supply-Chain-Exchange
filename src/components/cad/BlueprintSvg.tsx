import { MachineId } from '../../types/zephyr';

interface BlueprintSvgProps {
  machineId: MachineId;
  diameterMm?: number;
  heightMm?: number;
  thicknessMm?: number;
  className?: string;
}

export function BlueprintSvg({
  machineId,
  diameterMm,
  heightMm,
  thicknessMm,
  className = 'w-full h-full',
}: BlueprintSvgProps) {
  return (
    <svg
      viewBox="0 0 400 300"
      className={className}
      role="img"
      aria-label={`Engineering blueprint diagram for ${machineId}`}
    >
      <defs>
        <pattern id={`bp-grid-${machineId}`} width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(148,163,184,0.16)" strokeWidth="0.8" />
        </pattern>
      </defs>
      <rect width="400" height="300" fill="#0b1220" />
      <rect width="400" height="300" fill={`url(#bp-grid-${machineId})`} />

      {/* Center axes */}
      <line x1="200" y1="24" x2="200" y2="276" stroke="#06b6d4" strokeWidth="0.8" strokeDasharray="6 4" opacity="0.45" />
      <line x1="40" y1="150" x2="360" y2="150" stroke="#06b6d4" strokeWidth="0.8" strokeDasharray="6 4" opacity="0.45" />

      {machineId === 'furnace' ? (
        <g fill="none" stroke="#38bdf8" strokeWidth="2">
          {/* Base frame */}
          <rect x="78" y="218" width="244" height="18" rx="2" stroke="#94a3b8" />
          {/* Crucible chamber */}
          <rect x="104" y="92" width="84" height="126" rx="4" fill="rgba(14,165,233,0.12)" />
          <rect x="128" y="76" width="36" height="114" rx="2" stroke="#f59e0b" fill="rgba(245,158,11,0.18)" />
          {/* Helical copper coils */}
          {[104, 122, 140, 158, 176, 194].map((y) => (
            <path key={y} d={`M 92 ${y} Q 146 ${y + 10} 200 ${y}`} stroke="#e2a068" strokeWidth="4" strokeLinecap="round" />
          ))}
          {/* IGBT cabinet */}
          <rect x="228" y="84" width="82" height="134" rx="3" stroke="#94a3b8" fill="rgba(15,23,42,0.75)" />
          <rect x="242" y="102" width="54" height="28" rx="2" stroke="#2dd4bf" fill="rgba(45,212,191,0.14)" />
          <line x1="200" y1="146" x2="228" y2="146" stroke="#e2a068" strokeWidth="2.5" />
          <line x1="200" y1="168" x2="228" y2="168" stroke="#e2a068" strokeWidth="2.5" />
        </g>
      ) : machineId === 'turbine_blade' ? (
        <g fill="none" stroke="#38bdf8" strokeWidth="2">
          {/* Fir-tree root */}
          <path
            d="M 152 248 L 248 248 L 234 230 L 252 214 L 236 196 L 258 182 L 142 182 L 164 196 L 148 214 L 166 230 Z"
            stroke="#94a3b8"
            fill="rgba(148,163,184,0.14)"
          />
          {/* Platform shroud */}
          <rect x="116" y="168" width="168" height="14" rx="2" stroke="#cbd5e1" fill="rgba(203,213,225,0.14)" />
          {/* Twisted airfoil profile */}
          <path
            d="M 158 168 C 148 118, 174 62, 224 46 C 242 82, 232 132, 212 168 Z"
            stroke="#38bdf8"
            fill="rgba(14,165,233,0.14)"
          />
          {/* Internal cooling channels */}
          <line x1="186" y1="168" x2="200" y2="70" stroke="#2dd4bf" strokeDasharray="4 3" strokeWidth="2" />
          <line x1="202" y1="168" x2="218" y2="62" stroke="#2dd4bf" strokeDasharray="4 3" strokeWidth="2" />
          {/* Tip shroud */}
          <rect x="198" y="38" width="54" height="10" rx="2" stroke="#f59e0b" fill="rgba(245,158,11,0.18)" />
        </g>
      ) : (
        <g fill="none" stroke="#38bdf8" strokeWidth="2">
          {/* Custom flanged parametric part */}
          <circle cx="200" cy="150" r="88" stroke="#64748b" fill="rgba(14,165,233,0.08)" />
          <circle cx="200" cy="150" r="72" strokeDasharray="4 4" stroke="#38bdf8" opacity="0.6" />
          <circle cx="200" cy="150" r="46" stroke="#e2e8f0" fill="rgba(15,23,42,0.7)" />
          <circle cx="200" cy="150" r="24" stroke="#2dd4bf" />
          {Array.from({ length: 8 }).map((_, idx) => {
            const angle = (idx / 8) * Math.PI * 2;
            const cx = 200 + Math.cos(angle) * 72;
            const cy = 150 + Math.sin(angle) * 72;
            return <circle key={idx} cx={cx} cy={cy} r="6.5" stroke="#cbd5e1" fill="#0f172a" />;
          })}
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <line
              key={deg}
              x1={200 + Math.cos((deg * Math.PI) / 180) * 46}
              y1={150 + Math.sin((deg * Math.PI) / 180) * 46}
              x2={200 + Math.cos((deg * Math.PI) / 180) * 62}
              y2={150 + Math.sin((deg * Math.PI) / 180) * 62}
              stroke="#38bdf8"
              strokeWidth="2.2"
            />
          ))}
        </g>
      )}

      {/* Dimension callouts */}
      <g fill="#94a3b8" fontFamily="IBM Plex Mono, monospace" fontSize="11">
        <text x="16" y="26">
          {machineId.toUpperCase()} · ORTHOGRAPHIC CAD
        </text>
        {diameterMm && (
          <text x="16" y="280">
            Ø {diameterMm} mm · H {heightMm ?? 0} mm · T {thicknessMm ?? 0} mm
          </text>
        )}
      </g>
    </svg>
  );
}
