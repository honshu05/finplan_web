import type { ComponentType, ReactNode } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { PhaseAllocation } from '../utils/financeV2';
import { cn, HEX } from '../utils/theme';

export function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
      className={cn(
        'relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border border-transparent px-0.5 transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-accent align-middle',
        checked ? 'bg-accent' : 'bg-white/25'
      )}
    >
      <span
        className={cn(
          'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out',
          checked ? 'translate-x-5' : 'translate-x-0'
        )}
      />
    </button>
  );
}

export function PhaseModalContent({
  title,
  age,
  alloc,
  onChange,
  triggerDesc,
  taxDesc,
}: {
  title: string;
  age: number;
  alloc: PhaseAllocation;
  onChange: (newAlloc: PhaseAllocation) => void;
  triggerDesc: string;
  taxDesc: string;
}) {
  const equity = alloc.equity;
  const debt = alloc.debt;
  const other = Math.max(0, 100 - (equity + debt));

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="space-y-1">
        <h4 className="text-sm font-black text-white">
          {title} <span className="text-accent">({age} Yrs)</span>
        </h4>
        <p className="text-[11px] text-white/75">{triggerDesc}</p>
      </div>

      <div className="space-y-2">
        <span className="text-[11px] font-black uppercase tracking-wider text-text-secondary">
          Target Asset Distribution
        </span>
        <div className="flex h-3 w-full rounded-full overflow-hidden bg-white/5 shadow-inner p-0.5 border border-white/5">
          <div style={{ width: `${equity}%`, backgroundColor: HEX.accent }} className="transition-all duration-500" />
          <div style={{ width: `${debt}%`, backgroundColor: HEX.debt }} className="transition-all duration-500" />
          <div style={{ width: `${other}%`, backgroundColor: HEX.alt }} className="transition-all duration-500" />
        </div>
        <div className="flex justify-between text-[11px] font-black uppercase px-1 font-mono">
          <span className="text-accent">Equity: {equity}%</span>
          <span className="text-debt">Debt: {debt}%</span>
          <span className="text-alt">Other/Alts: {other}%</span>
        </div>
      </div>

      <div className="space-y-4 bg-white/[0.02] p-4 rounded-xl border border-white/5">
        <div className="space-y-1.5">
          <div className="flex justify-between text-[11px] font-black uppercase tracking-wider">
            <span className="text-white/80 font-black">Equity Allocation</span>
            <span className="text-accent font-black">{equity}%</span>
          </div>
          <input
            type="range"
            aria-label="Equity allocation percentage"
            min="0"
            max="100"
            value={equity}
            onChange={(e) => {
              const eq = parseInt(e.target.value, 10) || 0;
              onChange({ equity: eq, debt: Math.min(debt, 100 - eq) });
            }}
            className="w-full accent-accent bg-white/5 rounded-lg h-2"
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex justify-between text-[11px] font-black uppercase tracking-wider">
            <span className="text-white/80 font-black">Debt Allocation (Max {100 - equity}%)</span>
            <span className="text-debt font-black">{debt}%</span>
          </div>
          <input
            type="range"
            aria-label="Debt allocation percentage"
            min="0"
            max={100 - equity}
            value={debt}
            onChange={(e) => {
              const db = parseInt(e.target.value, 10) || 0;
              onChange({ ...alloc, debt: db });
            }}
            className="w-full accent-debt bg-white/5 rounded-lg h-2"
          />
        </div>
      </div>

      <div className="p-3.5 bg-yellow-400/5 rounded-xl border border-yellow-400/20 text-[11px] leading-relaxed text-yellow-200">
        <strong className="text-yellow-300 font-black">Tax Note:</strong> {taxDesc}
      </div>
    </div>
  );
}

export function LegendItem({
  color,
  label,
  dashed,
  isBar,
}: {
  color: string;
  label: string;
  dashed?: boolean;
  isBar?: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      {isBar ? (
        <div className="w-3.5 h-3.5 rounded-sm" style={{ backgroundColor: color }} />
      ) : (
        <div
          className={cn('w-6 h-1.5 rounded-full', dashed && 'border-t-2 border-dashed')}
          style={{ backgroundColor: dashed ? 'transparent' : color, borderColor: color }}
        />
      )}
      <span className="text-[11px] uppercase font-black tracking-widest text-text-secondary font-mono">{label}</span>
    </div>
  );
}

export function HorizontalInputLarge({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  compact,
  disabled,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (val: number) => void;
  compact?: boolean;
  disabled?: boolean;
}) {
  return (
    <div className={cn('flex items-center justify-between gap-2', compact ? 'py-0.5' : 'py-1.5', disabled && 'opacity-50')}>
      <span className="text-[11px] font-black uppercase text-white/75 tracking-wider flex-1">{label}</span>
      <input
        type="number"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        className="w-20 bg-white/5 border border-white/15 rounded-lg px-2 py-1.5 text-[11px] font-black text-center focus:border-accent transition-all disabled:opacity-50 disabled:cursor-not-allowed"
      />
    </div>
  );
}

export function InputGroup({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (val: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-[11px] uppercase font-black text-accent tracking-[0.15em] block pl-1">{label}</label>
      <input
        type="number"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        className="bg-white/[0.03] border border-white/15 rounded-xl px-4 py-3 text-xs font-black focus:border-accent w-full focus:outline-none transition-all shadow-xl"
      />
    </div>
  );
}

export function CollapsiblePanel({
  title,
  children,
  panelKey,
  activePanel,
  toggle,
  icon: Icon,
  toggleSwitch,
}: {
  title: string;
  children: ReactNode;
  panelKey: string;
  activePanel: string | null;
  toggle: (panelKey: string) => void;
  icon?: ComponentType<{ className?: string }>;
  toggleSwitch?: ReactNode;
}) {
  const isOpen = activePanel === panelKey;
  return (
    <div className="border border-white/10 bg-white/[0.01] rounded-xl overflow-hidden shadow-md">
      <div className="flex items-center justify-between p-4 bg-white/[0.02] hover:bg-white/[0.04] transition-colors select-none gap-2">
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => toggle(panelKey)}
          className="flex items-center gap-3 flex-1 text-left bg-transparent border-0 p-0 py-1 min-h-7 cursor-pointer text-white"
        >
          {Icon && <Icon className="w-4 h-4 text-accent shrink-0" />}
          <span className="text-[11px] font-black uppercase tracking-wider text-white">{title}</span>
        </button>
        <div className="flex items-center gap-3 shrink-0">
          {toggleSwitch && toggleSwitch}
          <button
            type="button"
            aria-label={`${isOpen ? 'Collapse' : 'Expand'} ${title}`}
            aria-expanded={isOpen}
            onClick={() => toggle(panelKey)}
            className="p-1 bg-transparent border-0 cursor-pointer flex items-center justify-center min-w-7 min-h-7"
          >
            {isOpen ? (
              <ChevronUp className="w-3.5 h-3.5 text-white/70" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-white/70" />
            )}
          </button>
        </div>
      </div>
      {isOpen && (
        <div className="p-4 border-t border-white/10 bg-black/40 animate-in fade-in slide-in-from-top-1 duration-200">
          {children}
        </div>
      )}
    </div>
  );
}
