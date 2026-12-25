import { AlertTriangle, Rocket, Scale, Shield, X } from 'lucide-react';
import type { PhaseAllocation, SimulationInputs } from '../utils/financeV2';
import { Modal } from './Modal';
import { cn } from '../utils/theme';
import { InputGroup, PhaseModalContent } from './ui';

interface DisclaimerModalProps {
  open: boolean;
  agreed: boolean;
  onAgreeChange: (v: boolean) => void;
  onClose: () => void;
  onContinue: () => void;
}

export function DisclaimerModal({
  open,
  agreed,
  onAgreeChange,
  onClose,
  onContinue,
}: DisclaimerModalProps) {
  return (
    <Modal open={open} onClose={onClose} titleId="disclaimer-title" className="z-[400] bg-black/95 p-6">
      <div className="max-w-xl w-full glass p-8 border-accent/20 relative">
        <div className="text-center space-y-6">
          <h2 id="disclaimer-title" className="text-xl font-black uppercase tracking-widest text-accent">
            FinPlan Suite V2.0
          </h2>
          <div className="space-y-6 text-left border-y border-white/10 py-6 my-6 max-h-[50vh] overflow-y-auto pr-4 custom-scrollbar">
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-accent mb-4">
              Conservative Future Expected Returns
            </p>

            <div className="grid grid-cols-2 lg:grid-cols-3 gap-6 font-sans mb-8">
              <div className="space-y-1">
                <span className="text-[11px] font-black uppercase tracking-widest text-accent">Equities</span>
                <div className="text-base font-black">12.0% yield</div>
              </div>
              <div className="space-y-1">
                <span className="text-[11px] font-black uppercase tracking-widest text-debt">Debt / Fixed</span>
                <div className="text-base font-black">8.2% yield</div>
              </div>
              <div className="space-y-1">
                <span className="text-[11px] font-black uppercase tracking-widest text-alt">Bullion</span>
                <div className="text-base font-black">7.5% yield</div>
              </div>
              <div className="space-y-1">
                <span className="text-[11px] font-black uppercase tracking-widest text-text-secondary">Inflation</span>
                <div className="text-base font-black">7.0% CAGR</div>
              </div>
              <div className="space-y-1">
                <span className="text-[11px] font-black uppercase tracking-widest text-negative">Med. Inflation</span>
                <div className="text-base font-black">15.0% CAGR</div>
              </div>
            </div>

            <div className="space-y-6 text-xs leading-relaxed text-white/80">
              <div className="p-4 bg-white/5 rounded-xl border border-white/10 italic">
                &ldquo;To build a plan that survives reality rather than one that looks good on a spreadsheet, you must transition from &lsquo;Historical Averages&rsquo; to &lsquo;Future Expected Returns.&rsquo;&rdquo;
              </div>
              <div className="space-y-4">
                <h3 className="font-black text-white uppercase tracking-widest text-[11px]">Planning Logic (Net of Tax/Fees)</h3>
                <ul className="space-y-2 list-disc pl-4">
                  <li><strong className="text-white">Annual Inflation (7.0%):</strong> RBI CPI standard.</li>
                  <li><strong className="text-white">Medical Inflation (15.0%):</strong> 14% base + age jumps. Reference: Mercer Marsh.</li>
                  <li><strong className="text-white">Equity CAGR (12.0%):</strong> Long-term Indian mature market standard.</li>
                  <li><strong className="text-white">Debt CAGR (8.2%):</strong> Conservative solvency limit yield.</li>
                </ul>
              </div>
              <div className="space-y-4">
                <h3 className="font-black text-white uppercase tracking-widest text-[11px]">Taxation (New Regime FY 2025-26)</h3>
                <div className="p-4 bg-white/5 rounded-xl border border-white/10 space-y-3">
                  <ul className="space-y-1.5 list-disc pl-4">
                    <li>₹75,000 Standard Deduction; Section 87A rebate: effective 0% tax for income ≤ ₹12L (new regime).</li>
                    <li>Budget 2025 Slabs: 0–4L (0%), 4–8L (5%), 8–12L (10%), 12–16L (15%), 16–20L (20%), 20–24L (25%), &gt;24L (30%).</li>
                    <li>LTCG: 12.5% after ₹1.25L annual exemption. 4% Cess + applicable surcharge on all.</li>
                    <li><strong className="text-optimized">Tax-Aware Waterfall:</strong> Harvests the ₹1.25L LTCG exemption every year post-retirement.</li>
                  </ul>
                </div>
              </div>

              <div className="space-y-4 pt-6 border-t border-white/10">
                <h3 className="font-black uppercase tracking-widest text-[11px] text-red-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" /> General Disclaimer &amp; Compliance Consent
                </h3>
                <div className="p-4 bg-red-500/5 rounded-xl border border-red-500/20 text-[11px] leading-relaxed text-white/80 space-y-2 font-mono">
                  <p><strong>1. Simulation Purposes Only:</strong> This application is a mathematical simulation tool designed purely for generic financial modeling based on user-supplied assumptions. It does not constitute financial, investment, legal, or tax advice.</p>
                  <p><strong>2. Assumption Limits &amp; Market Risk:</strong> All projections, return rates, and tax slab calculations are indicative. Past performance is no guarantee of future returns.</p>
                  <p><strong>3. Limitation of Liability:</strong> Under no circumstances shall Earthscapes Digital or the developers be liable for any losses arising from reliance on this simulation. Consult a SEBI-registered adviser before making investment decisions.</p>
                  <p><strong>4. Regulatory Notice:</strong> The operator is not a registered financial advisor under SEBI regulations or any equivalent authority.</p>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 text-left py-2 select-none">
              <label htmlFor="agreeDisclaimer" className="flex items-start gap-3 text-[11px] font-black uppercase tracking-wider text-white/85 cursor-pointer min-h-6">
                <input
                  type="checkbox"
                  id="agreeDisclaimer"
                  checked={agreed}
                  onChange={(e) => onAgreeChange(e.target.checked)}
                  className="w-5 h-5 min-w-5 min-h-5 rounded accent-accent mt-0.5 cursor-pointer bg-white/5 border border-white/20 shrink-0"
                />
                <span>I have read and agree to the General Disclaimer &amp; Compliance Consent terms. I understand this is a simulation tool only.</span>
              </label>
            </div>
          </div>

          <button
            disabled={!agreed}
            onClick={onContinue}
            className={cn(
              'w-full py-4 text-xs font-black rounded-2xl uppercase tracking-[0.2em] transition-all border-0',
              agreed
                ? 'bg-accent text-background shadow-lg shadow-accent/20 active:scale-95 hover:brightness-110 cursor-pointer'
                : 'bg-white/10 text-white/60 cursor-not-allowed'
            )}
          >
            Open FinPlan Suite V2.0
          </button>
        </div>
      </div>
    </Modal>
  );
}

interface OnboardingModalProps {
  open: boolean;
  inputs: SimulationInputs;
  onChange: (next: SimulationInputs) => void;
  onClose: () => void;
}

export function OnboardingModal({ open, inputs, onChange, onClose }: OnboardingModalProps) {
  return (
    <Modal open={open} onClose={onClose} titleId="onboarding-title" className="z-[300] bg-black/95 backdrop-blur-3xl p-6">
      <div className="max-w-4xl w-full glass-card border-accent/20 relative overflow-hidden flex flex-col max-h-[90vh]">
        <button
          aria-label="Close onboarding dialog"
          onClick={onClose}
          className="absolute top-6 right-6 text-text-secondary hover:text-white z-10 p-2 min-w-8 min-h-8 flex items-center justify-center cursor-pointer bg-transparent border-0"
        >
          <X className="w-5 h-5" />
        </button>
        <div className="flex-1 overflow-y-auto pt-4 px-12 pb-10 lg:pt-6 lg:px-16 no-scrollbar">
          <h2 id="onboarding-title" className="text-2xl font-black mb-8 text-white tracking-widest text-center uppercase border-b border-white/10 pb-4">
            Enter your baseline data here
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            <div className="space-y-4">
              <h4 className="text-[11px] font-black uppercase text-accent tracking-[0.3em] border-l-4 border-accent pl-5">
                Timeline Metrics
              </h4>
              <div className="grid grid-cols-2 gap-4">
                <InputGroup label="Current Age" value={inputs.currentAge} onChange={(v) => onChange({ ...inputs, currentAge: v })} />
                <InputGroup label="Retirement Age" value={inputs.retirementAge} onChange={(v) => onChange({ ...inputs, retirementAge: v })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <InputGroup label="Annual Expense (₹ Lakhs)" value={parseFloat((inputs.monthlyExpenses * 12).toFixed(1))} step={0.5} onChange={(v) => onChange({ ...inputs, monthlyExpenses: v / 12 })} />
                <InputGroup label="Med. Insurance (₹ Lakhs)" value={inputs.medicalInsurance} step={0.1} onChange={(v) => onChange({ ...inputs, medicalInsurance: v })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <InputGroup label="Annual Income (₹ Lakhs)" value={inputs.annualSavings} onChange={(v) => onChange({ ...inputs, annualSavings: v })} />
                <InputGroup label="Income Growth % /yr" value={inputs.incomeGrowthRate} step={0.5} onChange={(v) => onChange({ ...inputs, incomeGrowthRate: v })} />
              </div>
            </div>
            <div className="space-y-4">
              <h4 className="text-[11px] font-black uppercase text-accent tracking-[0.3em] border-l-4 border-accent pl-5">
                Portfolio (Rs Lacs)
              </h4>
              <div className="grid grid-cols-2 gap-4">
                <InputGroup label="Equity Value" value={inputs.domesticEquity} onChange={(v) => onChange({ ...inputs, domesticEquity: v })} />
                <InputGroup label="Fixed Deposits (FD)" value={inputs.fdAssets} onChange={(v) => onChange({ ...inputs, fdAssets: v })} />
                <InputGroup label="Debt Mutual Funds" value={inputs.debtMfAssets} onChange={(v) => onChange({ ...inputs, debtMfAssets: v })} />
                <InputGroup label="Bullion" value={inputs.goldAssets} onChange={(v) => onChange({ ...inputs, goldAssets: v })} />
                <InputGroup label="Alternatives" value={inputs.silverAssets} onChange={(v) => onChange({ ...inputs, silverAssets: v })} />
              </div>
              <InputGroup label="Life Expectancy" value={inputs.endAge} onChange={(v) => onChange({ ...inputs, endAge: v })} />
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-full py-4 bg-accent text-background text-base font-black rounded-2xl uppercase tracking-[0.25em] shadow-2xl transition-transform active:scale-95 cursor-pointer border-0"
          >
            Initialize Analysis
          </button>
        </div>
      </div>
    </Modal>
  );
}

interface RebalanceModalProps {
  open: boolean;
  inputs: SimulationInputs;
  activeTab: 1 | 2 | 3;
  onTabChange: (tab: 1 | 2 | 3) => void;
  onChange: (next: SimulationInputs) => void;
  onClose: () => void;
}

export function RebalanceModal({
  open,
  inputs,
  activeTab,
  onTabChange,
  onChange,
  onClose,
}: RebalanceModalProps) {
  return (
    <Modal open={open} onClose={onClose} titleId="rebalance-title" className="z-[350] bg-black/95 backdrop-blur-2xl p-6">
      <div className="max-w-2xl w-full glass p-8 border-accent/20 relative overflow-hidden flex flex-col max-h-[90vh] shadow-3xl">
        <button
          aria-label="Close rebalancing dialog"
          onClick={onClose}
          className="absolute top-6 right-6 text-white/70 hover:text-white transition-colors p-2 min-w-8 min-h-8 flex items-center justify-center cursor-pointer border-0 bg-transparent"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center space-y-2 mb-6 border-b border-white/10 pb-4 shrink-0">
          <h2 id="rebalance-title" className="text-xl font-black uppercase tracking-widest text-accent">
            Milestone Rebalancing Targets
          </h2>
          <p className="text-[11px] font-bold text-text-secondary uppercase tracking-[0.15em]">
            Manual allocations – locked when Optimized Strategy is active
          </p>
        </div>

        <div className="flex justify-center gap-3 border-b border-white/10 pb-4 mb-6 shrink-0">
          {([1, 2, 3] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => onTabChange(tab)}
              className={cn(
                'px-4 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer border-0',
                activeTab === tab
                  ? 'bg-accent text-background shadow-lg shadow-accent/20'
                  : 'bg-white/5 text-white/75 hover:text-white'
              )}
            >
              {tab === 1 && <><Shield className="w-3.5 h-3.5" /> Phase 1 (Retire)</>}
              {tab === 2 && <><Scale className="w-3.5 h-3.5" /> Phase 2 (Age 70)</>}
              {tab === 3 && <><Rocket className="w-3.5 h-3.5" /> Phase 3 (Age 80)</>}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-6 min-h-0">
          {activeTab === 1 && (
            <PhaseModalContent
              title="Phase 1: Retirement Transition"
              age={inputs.retirementAge}
              alloc={inputs.phase1Alloc}
              onChange={(newAlloc: PhaseAllocation) => onChange({ ...inputs, phase1Alloc: newAlloc })}
              triggerDesc={`Triggers at Age ${inputs.retirementAge} if Equity > 50%.`}
              taxDesc="Sells excess equities to reach targets, triggering 12.5% LTCG on liquidated amount."
            />
          )}
          {activeTab === 2 && (
            <PhaseModalContent
              title="Phase 2: Mid-Retirement Adjustment"
              age={70}
              alloc={inputs.phase2Alloc}
              onChange={(newAlloc: PhaseAllocation) => onChange({ ...inputs, phase2Alloc: newAlloc })}
              triggerDesc="Triggers at Age 70 if Equity > 30%."
              taxDesc="Sells excess equities to reach targets, triggering 12.5% LTCG on liquidated amount."
            />
          )}
          {activeTab === 3 && (
            <PhaseModalContent
              title="Phase 3: Late Retirement Preservation"
              age={80}
              alloc={inputs.phase3Alloc}
              onChange={(newAlloc: PhaseAllocation) => onChange({ ...inputs, phase3Alloc: newAlloc })}
              triggerDesc="Triggers at Age 80 if Equity > 10%."
              taxDesc="Sells excess equities to reach targets, triggering 12.5% LTCG on liquidated amount."
            />
          )}
        </div>

        <button
          onClick={onClose}
          className="w-full py-3.5 bg-accent text-background text-xs font-black rounded-xl uppercase tracking-widest shadow-2xl transition-transform active:scale-95 shrink-0 mt-6 cursor-pointer border-0"
        >
          Save &amp; Apply Strategy
        </button>
      </div>
    </Modal>
  );
}
