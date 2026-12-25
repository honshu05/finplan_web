import {
  Activity,
  Clock,
  DollarSign,
  ShieldAlert,
  Sliders,
  TrendingUp,
  Zap,
} from 'lucide-react';
import type { OptimizedStrategy, SimulationInputs } from '../utils/financeV2';
import { cn, HEX } from '../utils/theme';
import { CollapsiblePanel, HorizontalInputLarge, ToggleSwitch } from './ui';

interface SidebarProps {
  inputs: SimulationInputs;
  effectiveInputs: SimulationInputs;
  onChange: (next: SimulationInputs) => void;
  activePanel: string | null;
  togglePanel: (panelKey: string) => void;
  currentEqPct: number;
  currentDbPct: number;
  currentOtPct: number;
  enableRebalance: boolean;
  onToggleRebalance: (v: boolean) => void;
  strategyMode: 'manual' | 'optimized';
  onStrategyModeChange: (mode: 'manual' | 'optimized') => void;
  optimizedResult: OptimizedStrategy | null;
  isOptimizing: boolean;
  onOptimize: () => void;
  onOpenRebalanceModal: () => void;
  enableStress: boolean;
  onToggleStress: (v: boolean) => void;
  stressParams: { mktReturn: number; illFreq: number; illAmt: number };
  onStressParamsChange: (next: { mktReturn: number; illFreq: number; illAmt: number }) => void;
}

export function Sidebar({
  inputs,
  effectiveInputs,
  onChange,
  activePanel,
  togglePanel,
  currentEqPct,
  currentDbPct,
  currentOtPct,
  enableRebalance,
  onToggleRebalance,
  strategyMode,
  onStrategyModeChange,
  optimizedResult,
  isOptimizing,
  onOptimize,
  onOpenRebalanceModal,
  enableStress,
  onToggleStress,
  stressParams,
  onStressParamsChange,
}: SidebarProps) {
  return (
    <aside className="print-hidden w-[380px] border-r border-white/10 bg-[#030508] flex flex-col h-full overflow-y-auto custom-scrollbar shrink-0 z-40 p-6 space-y-4">
      <div className="flex items-center gap-2 text-accent font-black tracking-widest uppercase text-[11px] border-b border-white/10 pb-3">
        <Sliders className="w-4 h-4" /> Modeling Console
      </div>

      <CollapsiblePanel title="Macro Stories & ALTS V2.0" panelKey="macro" activePanel={activePanel} toggle={togglePanel} icon={Activity}>
        <div className="space-y-4 text-xs">
          <div className="space-y-1">
            <span className="text-[11px] font-black uppercase tracking-widest text-text-secondary block mb-1">Select Country Story</span>
            <div className="flex gap-1.5 bg-white/[0.03] p-1 border border-white/10 rounded-xl">
              {(['india', 'china', 'japan'] as const).map((reg) => (
                <button
                  key={reg}
                  type="button"
                  onClick={() => onChange({ ...inputs, macroRegime: reg })}
                  className={cn(
                    'flex-1 py-2 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all border cursor-pointer text-center',
                    inputs.macroRegime === reg ? 'bg-accent/15 border-accent/40 text-accent shadow-md' : 'bg-transparent border-transparent text-text-secondary hover:text-white'
                  )}
                >
                  {reg}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-black uppercase tracking-widest text-text-secondary block mb-1">Simulation Mode</span>
            <div className="flex gap-1.5 bg-white/[0.03] p-1 border border-white/10 rounded-xl">
              {(['forecast', 'historical'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onChange({ ...inputs, runMode: mode })}
                  className={cn(
                    'flex-1 py-2 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all border cursor-pointer text-center',
                    inputs.runMode === mode ? 'bg-accent/15 border-accent/40 text-accent shadow-md' : 'bg-transparent border-transparent text-text-secondary hover:text-white'
                  )}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {inputs.runMode === 'historical' && (
            <div className="space-y-2 p-3 bg-white/[0.01] rounded-xl border border-white/10">
              <HorizontalInputLarge label="Historical Start" min={1980} max={2000} step={1} value={inputs.historicalStartYear ?? 1986} onChange={(v) => onChange({ ...inputs, historicalStartYear: v })} />
              <div className="text-[11px] font-bold text-accent font-mono text-center uppercase tracking-wide">Rebased to Index Inception</div>
            </div>
          )}

          <div className="p-3 bg-white/[0.02] rounded-xl border border-white/10 flex items-center justify-between gap-2">
            <div className="space-y-0.5">
              <span className="text-[11px] font-black uppercase tracking-wider text-white/90 block">3-Bucket ALTS Engine</span>
              <span className="text-[11px] font-bold text-text-secondary uppercase tracking-wider block">Dynamic Cash Refilling</span>
            </div>
            <ToggleSwitch label="Toggle 3-bucket ALTS engine" checked={!!inputs.altsEnabled} onChange={(v) => onChange({ ...inputs, altsEnabled: v })} />
          </div>
        </div>
      </CollapsiblePanel>

      <CollapsiblePanel title="Demographics & Horizon" panelKey="demographics" activePanel={activePanel} toggle={togglePanel} icon={Clock}>
        <div className="space-y-1 text-xs">
          <HorizontalInputLarge label="Current Age" value={inputs.currentAge} onChange={(v) => onChange({ ...inputs, currentAge: v })} />
          <HorizontalInputLarge label="Retirement Age" value={inputs.retirementAge} onChange={(v) => onChange({ ...inputs, retirementAge: v })} />
          <HorizontalInputLarge label="Life Expectancy" value={inputs.endAge} onChange={(v) => onChange({ ...inputs, endAge: v })} />
        </div>
      </CollapsiblePanel>

      <CollapsiblePanel title="Initial Capital Assets" panelKey="assets" activePanel={activePanel} toggle={togglePanel} icon={DollarSign}>
        <div className="space-y-1 text-xs">
          <HorizontalInputLarge label="Domestic Equity" value={inputs.domesticEquity} onChange={(v) => onChange({ ...inputs, domesticEquity: v })} />
          <HorizontalInputLarge label="Intl Equity" value={inputs.intlEquity} onChange={(v) => onChange({ ...inputs, intlEquity: v })} />
          <HorizontalInputLarge label="Fixed Deposits (FD)" value={inputs.fdAssets} onChange={(v) => onChange({ ...inputs, fdAssets: v })} />
          <HorizontalInputLarge label="Debt Mutual Funds" value={inputs.debtMfAssets} onChange={(v) => onChange({ ...inputs, debtMfAssets: v })} />
          <HorizontalInputLarge label="Gold & Metals" value={inputs.goldAssets} onChange={(v) => onChange({ ...inputs, goldAssets: v })} />
          <HorizontalInputLarge label="Alternatives" value={inputs.silverAssets} onChange={(v) => onChange({ ...inputs, silverAssets: v })} />
          <div className="mt-4 space-y-2 border-t border-white/10 pt-3">
            <span className="text-[11px] font-black tracking-wider text-text-secondary uppercase">Initial Distribution</span>
            <div className="flex h-2.5 w-full rounded-full overflow-hidden bg-white/5 shadow-inner p-0.5">
              <div style={{ width: `${currentEqPct}%`, backgroundColor: HEX.accent }} className="transition-all duration-500" />
              <div style={{ width: `${currentDbPct}%`, backgroundColor: HEX.debt }} className="transition-all duration-500" />
              <div style={{ width: `${currentOtPct}%`, backgroundColor: HEX.alt }} className="transition-all duration-500" />
            </div>
            <div className="flex justify-between text-[11px] font-black uppercase px-1 font-mono">
              <span className="text-accent">Eq: {currentEqPct.toFixed(0)}%</span>
              <span className="text-debt">Db: {currentDbPct.toFixed(0)}%</span>
              <span className="text-alt">Alts: {currentOtPct.toFixed(0)}%</span>
            </div>
          </div>
        </div>
      </CollapsiblePanel>

      <CollapsiblePanel title="Income & Expenses" panelKey="cashflow" activePanel={activePanel} toggle={togglePanel} icon={TrendingUp}>
        <div className="space-y-1 text-xs">
          <HorizontalInputLarge label="Annual Income" value={inputs.annualSavings} onChange={(v) => onChange({ ...inputs, annualSavings: v })} />
          <HorizontalInputLarge label="Income Growth % /yr" value={inputs.incomeGrowthRate} step={0.5} onChange={(v) => onChange({ ...inputs, incomeGrowthRate: v })} />
          <HorizontalInputLarge label="Annual Expense" value={parseFloat((inputs.monthlyExpenses * 12).toFixed(1))} step={0.5} onChange={(v) => onChange({ ...inputs, monthlyExpenses: v / 12 })} />
          <HorizontalInputLarge label="Medical Insurance" value={inputs.medicalInsurance} step={0.1} onChange={(v) => onChange({ ...inputs, medicalInsurance: v })} />
        </div>
      </CollapsiblePanel>

      <CollapsiblePanel
        title="Age Rebalancing"
        panelKey="rebalance"
        activePanel={activePanel}
        toggle={togglePanel}
        icon={Sliders}
        toggleSwitch={<ToggleSwitch label="Toggle staged rebalancing" checked={enableRebalance} onChange={onToggleRebalance} />}
      >
        {enableRebalance ? (
          <div className="space-y-4 mt-1">
            <div className="p-3 bg-white/[0.02] rounded-xl border border-white/10 space-y-3">
              <span className="text-[11px] font-black uppercase tracking-widest text-text-secondary">Strategy Mode</span>
              <div className="flex gap-2">
                <button
                  onClick={() => onStrategyModeChange('manual')}
                  className={cn(
                    'flex-1 py-2 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all border cursor-pointer',
                    strategyMode === 'manual' ? 'bg-white/10 border-white/25 text-white' : 'bg-transparent border-white/10 text-text-secondary hover:text-white'
                  )}
                >
                  Manual
                </button>
                <button
                  onClick={strategyMode === 'optimized' ? undefined : onOptimize}
                  disabled={isOptimizing}
                  className={cn(
                    'flex-1 py-2 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all border cursor-pointer flex items-center justify-center gap-1',
                    strategyMode === 'optimized' ? 'bg-optimized/15 border-optimized/40 text-optimized' : 'bg-transparent border-white/10 text-text-secondary hover:text-optimized'
                  )}
                >
                  <Zap className="w-3 h-3" /> {isOptimizing ? 'Running...' : 'Optimized'}
                </button>
              </div>
              {strategyMode === 'optimized' && optimizedResult && (
                <div className="p-2.5 bg-optimized/5 rounded-lg border border-optimized/25 space-y-1.5 text-[11px]">
                  <div className="text-optimized font-black uppercase tracking-wider flex items-center gap-1">
                    <Zap className="w-3 h-3" /> Optimal Targets Found
                  </div>
                  <div className="grid grid-cols-3 gap-1 font-mono text-white/80">
                    <div>P1: {optimizedResult.phase1Alloc.equity}%/{optimizedResult.phase1Alloc.debt}%</div>
                    <div>P2: {optimizedResult.phase2Alloc.equity}%/{optimizedResult.phase2Alloc.debt}%</div>
                    <div>P3: {optimizedResult.phase3Alloc.equity}%/{optimizedResult.phase3Alloc.debt}%</div>
                  </div>
                  <div className="text-optimized font-mono">
                    Solvency: Age {optimizedResult.solvencyAge} | Glide: {optimizedResult.rebalanceYears === 1 ? '1-Yr' : `${optimizedResult.rebalanceYears}-Yr`}
                  </div>
                </div>
              )}
            </div>
            <div className="p-3 bg-white/[0.02] rounded-xl border border-white/10 space-y-2">
              <HorizontalInputLarge label={strategyMode === 'optimized' ? 'Rebalance Glide (Optimized)' : 'Rebalance Glide (Manual)'} min={1} max={7} step={1} value={effectiveInputs.rebalanceYears} disabled={strategyMode === 'optimized'} onChange={(v) => onChange({ ...inputs, rebalanceYears: v })} />
              <div className="flex justify-between text-[11px] font-bold uppercase tracking-wider text-text-secondary font-mono px-0.5">
                <span>{effectiveInputs.rebalanceYears === 1 ? '1-Yr (Lump Sum)' : `${effectiveInputs.rebalanceYears}-Yr Glide`}</span>
                {strategyMode === 'optimized' && <span className="text-optimized">Optimized</span>}
              </div>
            </div>
            <button
              onClick={onOpenRebalanceModal}
              className="w-full py-2.5 bg-accent/10 hover:bg-accent/20 border border-accent/25 text-accent rounded-xl text-[11px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" /> Configure Manual Targets
            </button>
          </div>
        ) : (
          <div className="text-[11px] uppercase font-black text-center text-text-secondary mt-2 border border-dashed border-white/10 p-4 rounded-xl">Rebalancing Disabled</div>
        )}
      </CollapsiblePanel>

      <CollapsiblePanel
        title="Crisis Stress Simulator"
        panelKey="crisis"
        activePanel={activePanel}
        toggle={togglePanel}
        icon={ShieldAlert}
        toggleSwitch={<ToggleSwitch label="Toggle stress testing" checked={enableStress} onChange={onToggleStress} />}
      >
        {enableStress ? (
          <div className="space-y-4 mt-2 text-xs">
            <HorizontalInputLarge label="Market Performance %" value={stressParams.mktReturn} min={-10} max={25} step={0.5} onChange={(v) => onStressParamsChange({ ...stressParams, mktReturn: v })} />
            <HorizontalInputLarge label="Shock Frequency (Yrs)" value={stressParams.illFreq} min={1} max={30} onChange={(v) => onStressParamsChange({ ...stressParams, illFreq: v })} />
            <HorizontalInputLarge label="Emergency Draw (Lakhs)" value={stressParams.illAmt} min={1} max={1000} onChange={(v) => onStressParamsChange({ ...stressParams, illAmt: v })} />
          </div>
        ) : (
          <div className="text-[11px] uppercase font-black text-center text-text-secondary mt-2 border border-dashed border-white/10 p-4 rounded-xl">Stress Test Disabled</div>
        )}
      </CollapsiblePanel>

      <div className="pt-4 border-t border-white/10 text-[11px] font-black uppercase tracking-[0.15em] text-text-secondary space-y-1 text-center select-none shrink-0">
        <div>Earthscapes Digital</div>
        <div>Free for personal use only</div>
      </div>
    </aside>
  );
}
