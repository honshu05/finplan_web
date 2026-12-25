import { useState, useMemo, useEffect, useCallback } from 'react';
import { Activity, BarChart3, List, Minus, Plus, Printer, TrendingUp, Zap } from 'lucide-react';
import { runSimulation, optimizeRebalancingTargets } from './utils/financeV2';
import type { SimulationInputs, OptimizedStrategy, HistoricalDataRecord } from './utils/financeV2';
import { formatToCrores } from './utils/format';
import { fetchTextWithTimeout } from './utils/csvLoader';
import { PrintReport } from './components/PrintReport';
import { DisclaimerModal, OnboardingModal, RebalanceModal } from './components/Modals';
import { ChartsPanel, type ViewMode } from './components/ChartsPanel';
import { Sidebar } from './components/Sidebar';
import { cn } from './utils/theme';

export default function App() {
  const [showYieldNotice, setShowYieldNotice] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(0.9);
  const [activePanel, setActivePanel] = useState<string | null>('macro');
  const [showRebalanceModal, setShowRebalanceModal] = useState(false);
  const [disclaimerAgreed, setDisclaimerAgreed] = useState(false);
  const [activePhaseTab, setActivePhaseTab] = useState<1 | 2 | 3>(1);

  const [rawStrategyMode, setStrategyMode] = useState<'manual' | 'optimized'>('manual');
  const [optimizedResult, setOptimizedResult] = useState<OptimizedStrategy | null>(null);
  const [optimizedKey, setOptimizedKey] = useState<string | null>(null);
  const [isOptimizing, setIsOptimizing] = useState(false);

  const togglePanel = (panelKey: string) => {
    setActivePanel((prev) => (prev === panelKey ? null : panelKey));
  };

  const [inputs, setInputs] = useState<SimulationInputs>({
    currentAge: 25,
    retirementAge: 60,
    endAge: 85,
    domesticEquity: 5,
    intlEquity: 0,
    fdAssets: 2.5,
    debtMfAssets: 2.5,
    goldAssets: 1,
    silverAssets: 1,
    annualSavings: 4,
    incomeGrowthRate: 7,
    monthlyExpenses: 0.25,
    medicalInsurance: 0.25,
    rebalanceYears: 5,
    phase1Alloc: { equity: 40, debt: 50 },
    phase2Alloc: { equity: 30, debt: 60 },
    phase3Alloc: { equity: 10, debt: 80 },
    macroRegime: 'india',
    runMode: 'forecast',
    historicalStartYear: 1986,
    altsEnabled: true,
  });

  const [indiaData, setIndiaData] = useState<HistoricalDataRecord[]>([]);
  const [chinaData, setChinaData] = useState<HistoricalDataRecord[]>([]);
  const [japanData, setJapanData] = useState<HistoricalDataRecord[]>([]);
  const [csvError, setCsvError] = useState<string | null>(null);

  const parseCSV = (csvText: string): HistoricalDataRecord[] => {
    const lines = csvText.split('\n');
    const records: HistoricalDataRecord[] = [];
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const parts = line.split(',');
      if (parts.length < 9) continue;
      records.push({
        Year: parseInt(parts[0], 10),
        Sensex: parseFloat(parts[1]),
        USD_INR: parseFloat(parts[2]),
        Gold: parseFloat(parts[3]),
        Property: parseFloat(parts[4]),
        Sensex_Rebased: parseFloat(parts[5]),
        USD_INR_Rebased: parseFloat(parts[6]),
        Gold_Rebased: parseFloat(parts[7]),
        Property_Rebased: parseFloat(parts[8]),
      });
    }
    return records;
  };

  useEffect(() => {
    const controller = new AbortController();
    const loadData = async () => {
      try {
        const base = import.meta.env.BASE_URL
          ? import.meta.env.BASE_URL.endsWith('/')
            ? import.meta.env.BASE_URL
            : `${import.meta.env.BASE_URL}/`
          : './';
        const [resIn, resCh, resJp] = await Promise.all([
          fetchTextWithTimeout(`${base}historical_asset_data_clean.csv`, { signal: controller.signal }),
          fetchTextWithTimeout(`${base}historical_asset_data_china.csv`, { signal: controller.signal }),
          fetchTextWithTimeout(`${base}historical_asset_data_japan.csv`, { signal: controller.signal }),
        ]);
        setIndiaData(parseCSV(resIn));
        setChinaData(parseCSV(resCh));
        setJapanData(parseCSV(resJp));
        setCsvError(null);
      } catch (err) {
        if (controller.signal.aborted) return;
        setCsvError(err instanceof Error ? err.message : 'Unable to load historical market data.');
      }
    };
    loadData();
    return () => controller.abort();
  }, []);

  const [stressParams, setStressParams] = useState({ mktReturn: 12, illFreq: 10, illAmt: 5 });
  const [enableRebalance, setEnableRebalance] = useState(true);
  const [enableStress, setEnableStress] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('chart');

  const inputKey = JSON.stringify([
    inputs.currentAge,
    inputs.retirementAge,
    inputs.endAge,
    inputs.domesticEquity,
    inputs.intlEquity,
    inputs.fdAssets,
    inputs.debtMfAssets,
    inputs.goldAssets,
    inputs.silverAssets,
    inputs.annualSavings,
    inputs.rebalanceYears,
    inputs.incomeGrowthRate,
    inputs.monthlyExpenses,
    inputs.medicalInsurance,
    inputs.macroRegime,
    inputs.runMode,
    inputs.historicalStartYear,
    inputs.altsEnabled,
    stressParams.mktReturn,
    stressParams.illFreq,
    stressParams.illAmt,
    enableStress,
  ]);
  const strategyMode: 'manual' | 'optimized' =
    rawStrategyMode === 'optimized' && optimizedResult && optimizedKey === inputKey ? 'optimized' : 'manual';

  const effectiveInputs: SimulationInputs = useMemo(() => {
    if (strategyMode === 'optimized' && optimizedResult) {
      return {
        ...inputs,
        phase1Alloc: optimizedResult.phase1Alloc,
        phase2Alloc: optimizedResult.phase2Alloc,
        phase3Alloc: optimizedResult.phase3Alloc,
        rebalanceYears: optimizedResult.rebalanceYears,
      };
    }
    return inputs;
  }, [inputs, strategyMode, optimizedResult]);

  const activeHistoricalData = useMemo(() => {
    if (effectiveInputs.macroRegime === 'china') return chinaData;
    if (effectiveInputs.macroRegime === 'japan') return japanData;
    return indiaData;
  }, [effectiveInputs.macroRegime, indiaData, chinaData, japanData]);

  const simulationData = useMemo(
    () =>
      runSimulation(
        enableStress ? stressParams.mktReturn : 12,
        effectiveInputs,
        enableStress ? stressParams.illFreq : 999,
        enableStress ? stressParams.illAmt : 0,
        enableRebalance,
        activeHistoricalData
      ),
    [effectiveInputs, stressParams, enableStress, enableRebalance, activeHistoricalData]
  );

  const isSolventAtEnd =
    simulationData.outAge >= inputs.endAge &&
    (simulationData.records[simulationData.records.length - 1]?.Balance ?? 0) > 0;

  const totalCurrent =
    inputs.domesticEquity +
    inputs.intlEquity +
    inputs.fdAssets +
    inputs.debtMfAssets +
    inputs.goldAssets +
    inputs.silverAssets;
  const currentEqPct = totalCurrent > 0 ? ((inputs.domesticEquity + inputs.intlEquity) / totalCurrent) * 100 : 0;
  const currentDbPct = totalCurrent > 0 ? ((inputs.fdAssets + inputs.debtMfAssets) / totalCurrent) * 100 : 0;
  const currentOtPct = totalCurrent > 0 ? ((inputs.goldAssets + inputs.silverAssets) / totalCurrent) * 100 : 0;

  const decumRecords = useMemo(
    () => simulationData.records.filter((r) => r.Age >= inputs.retirementAge),
    [simulationData.records, inputs.retirementAge]
  );

  const totalTaxDrag = useMemo(
    () => decumRecords.reduce((s, r) => s + r.LTCGTaxPaid + r.SlabTaxPaid, 0),
    [decumRecords]
  );

  const taxSavingsReport = useMemo(() => {
    const lsInputs = { ...effectiveInputs, rebalanceYears: 1 };
    const lsResult = runSimulation(
      enableStress ? stressParams.mktReturn : 12,
      lsInputs,
      enableStress ? stressParams.illFreq : 999,
      enableStress ? stressParams.illAmt : 0,
      enableRebalance,
      activeHistoricalData
    );
    const lsTax = lsResult.records.reduce((acc, r) => acc + r.LTCGTaxPaid + r.SlabTaxPaid, 0);
    const actTax = simulationData.records.reduce((acc, r) => acc + r.LTCGTaxPaid + r.SlabTaxPaid, 0);
    return {
      savedTax: Math.max(0, lsTax - actTax),
      lumpSumTax: lsTax,
      activeTax: actTax,
      lumpSumSolvency: lsResult.outAge,
      activeSolvency: simulationData.outAge,
      solvencyGain: Math.max(0, simulationData.outAge - lsResult.outAge),
      lumpSumFinalBalance: lsResult.records[lsResult.records.length - 1]?.Balance ?? 0,
      activeFinalBalance: simulationData.records[simulationData.records.length - 1]?.Balance ?? 0,
    };
  }, [effectiveInputs, stressParams, enableStress, enableRebalance, simulationData, activeHistoricalData]);

  const handleExportPDF = () => window.print();

  const handleOptimize = useCallback(() => {
    setIsOptimizing(true);
    setTimeout(() => {
      const result = optimizeRebalancingTargets(inputs, stressParams, enableStress);
      setOptimizedResult(result);
      setOptimizedKey(inputKey);
      setStrategyMode('optimized');
      setIsOptimizing(false);
    }, 30);
  }, [inputs, stressParams, enableStress, inputKey]);

  const terminalExpense = simulationData.records[simulationData.records.length - 1]?.Expense ?? 0;

  return (
    <div className="bg-background text-white min-h-screen font-sans select-none print:bg-white print:text-black print:min-h-0 print:h-auto overflow-x-hidden">
      <PrintReport
        inputs={inputs}
        effectiveInputs={effectiveInputs}
        strategyMode={strategyMode}
        totalCurrent={totalCurrent}
        isSolventAtEnd={isSolventAtEnd}
        simulationData={simulationData}
        decumRecords={decumRecords}
        totalTaxDrag={totalTaxDrag}
        enableStress={enableStress}
        enableRebalance={enableRebalance}
        taxSavingsReport={taxSavingsReport}
      />

      <div className="flex flex-col h-screen print:hidden overflow-hidden">
        <DisclaimerModal
          open={showYieldNotice}
          agreed={disclaimerAgreed}
          onAgreeChange={setDisclaimerAgreed}
          onClose={() => setShowYieldNotice(false)}
          onContinue={() => {
            setShowYieldNotice(false);
            setShowOnboarding(true);
          }}
        />
        <OnboardingModal open={showOnboarding} inputs={inputs} onChange={setInputs} onClose={() => setShowOnboarding(false)} />
        <RebalanceModal
          open={showRebalanceModal}
          inputs={inputs}
          activeTab={activePhaseTab}
          onTabChange={setActivePhaseTab}
          onChange={setInputs}
          onClose={() => setShowRebalanceModal(false)}
        />

        <header className="print-hidden h-[50px] border-b border-white/10 bg-[#030508] flex items-center justify-between px-8 z-50 shrink-0">
          <div className="flex items-center gap-4">
            <div className="w-7 h-7 bg-accent rounded-lg flex items-center justify-center border border-white/10 shadow-lg shadow-accent/10">
              <Activity className="text-background w-4 h-4" />
            </div>
            <h1 className="text-sm font-black tracking-tighter uppercase whitespace-nowrap">
              FinPlan <span className="text-accent underline decoration-accent/20">Suite V2.0</span>
            </h1>
            {strategyMode === 'optimized' && (
              <span className="text-[11px] font-black uppercase tracking-widest text-optimized bg-optimized/10 border border-optimized/30 px-2 py-0.5 rounded-full flex items-center gap-1">
                <Zap className="w-3 h-3" /> Optimized
              </span>
            )}
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-1 bg-white/5 rounded-lg p-0.5 border border-white/10">
              <button aria-label="Zoom out" onClick={() => setZoomLevel((p) => Math.max(0.7, p - 0.05))} className="p-1.5 min-w-7 min-h-7 flex items-center justify-center hover:bg-white/10 rounded-md transition-colors cursor-pointer bg-transparent border-0 text-white">
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-black w-11 text-center text-text-secondary font-mono">{(zoomLevel * 100).toFixed(0)}%</span>
              <button aria-label="Zoom in" onClick={() => setZoomLevel((p) => Math.min(1.3, p + 0.05))} className="p-1.5 min-w-7 min-h-7 flex items-center justify-center hover:bg-white/10 rounded-md transition-colors cursor-pointer bg-transparent border-0 text-white">
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
            <button onClick={handleExportPDF} className="bg-accent text-background px-6 py-2 rounded-lg text-xs font-black uppercase tracking-widest shadow-xl shadow-accent/20 transition-transform active:scale-95 flex items-center gap-2 cursor-pointer border-0">
              <Printer className="w-3.5 h-3.5" /> PRINT REPORT
            </button>
          </div>
        </header>

        {csvError && (
          <div role="alert" className="print-hidden mx-6 mt-3 px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-200 flex items-center justify-between gap-4">
            <span>Historical market data could not be loaded: {csvError}</span>
            <button type="button" onClick={() => window.location.reload()} className="px-3 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-xs font-bold cursor-pointer border-0 text-white">
              Retry
            </button>
          </div>
        )}

        <div className="flex flex-1 overflow-hidden" style={{ zoom: zoomLevel }}>
          <Sidebar
            inputs={inputs}
            effectiveInputs={effectiveInputs}
            onChange={setInputs}
            activePanel={activePanel}
            togglePanel={togglePanel}
            currentEqPct={currentEqPct}
            currentDbPct={currentDbPct}
            currentOtPct={currentOtPct}
            enableRebalance={enableRebalance}
            onToggleRebalance={setEnableRebalance}
            strategyMode={strategyMode}
            onStrategyModeChange={setStrategyMode}
            optimizedResult={optimizedResult}
            isOptimizing={isOptimizing}
            onOptimize={handleOptimize}
            onOpenRebalanceModal={() => setShowRebalanceModal(true)}
            enableStress={enableStress}
            onToggleStress={setEnableStress}
            stressParams={stressParams}
            onStressParamsChange={setStressParams}
          />

          <main className="flex-1 overflow-y-auto bg-background p-8 no-scrollbar relative min-w-0">
            <div className="max-w-[1700px] w-full mx-auto space-y-6 h-full flex flex-col">
              <div className="grid grid-cols-12 gap-6 shrink-0">
                <div className={cn('col-span-12 lg:col-span-5 border rounded-2xl p-6 flex items-center justify-between shadow-2xl backdrop-blur-md', isSolventAtEnd ? 'border-positive/25 bg-positive/5 text-positive' : 'border-negative/25 bg-negative/5 text-negative')}>
                  <div className="space-y-1">
                    <span className="text-[11px] font-black uppercase tracking-wider">Asset Longevity</span>
                    <h2 className="text-3xl font-black tracking-tighter">
                      {isSolventAtEnd ? `SECURED (${inputs.endAge}+ YRS)` : `LIQUIDATED AGE ${simulationData.outAge}`}
                    </h2>
                    {strategyMode === 'optimized' && optimizedResult && (
                      <span className="text-[11px] font-black text-optimized flex items-center gap-1 mt-1">
                        <Zap className="w-3 h-3" /> Optimized Strategy Active
                      </span>
                    )}
                  </div>
                  <Activity className="w-10 h-10 text-accent/60" />
                </div>
                <div className="col-span-6 lg:col-span-3 border border-white/10 bg-white/[0.01] rounded-2xl p-6 flex flex-col justify-center">
                  <span className="text-[11px] font-black uppercase tracking-wider text-text-secondary">Terminal Burn Rate</span>
                  <span className="text-xl font-black mt-2">₹ {(terminalExpense / 1e5).toFixed(1)} L / Yr</span>
                </div>
                <div className="col-span-6 lg:col-span-2 border border-white/10 bg-white/[0.01] rounded-2xl p-6 flex flex-col justify-center">
                  <span className="text-[11px] font-black uppercase tracking-wider text-text-secondary">Initial Capital</span>
                  <span className="text-xl font-black mt-2">₹ {totalCurrent.toFixed(1)} L</span>
                </div>
                <div className="col-span-12 lg:col-span-2 border border-tax-bar/25 bg-tax-bar/5 rounded-2xl p-6 flex flex-col justify-center">
                  <span className="text-[11px] font-black uppercase tracking-wider text-tax-bar">Post-Ret Tax Drag</span>
                  <span className="text-xl font-black mt-2 text-tax-bar">{formatToCrores(totalTaxDrag)}</span>
                </div>
              </div>

              <div className="flex-1 min-h-0 glass p-8 shadow-3xl border-white/10 flex flex-col">
                <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6 shrink-0 flex-wrap gap-3">
                  <span className="text-[12px] font-black uppercase tracking-[0.25em] text-accent">
                    {viewMode === 'rebalanceReport' ? 'Milestone Staged Rebalancing Strategy' : viewMode === 'decumulation' ? 'Post-Retirement Decumulation Flows' : viewMode === 'buckets' ? 'Dynamic 3-Bucket ALTS Segments' : 'Asset Lifespan Trace'}
                  </span>
                  <div className="flex items-center gap-1 bg-white/5 rounded-lg p-0.5 border border-white/10 flex-wrap">
                    <button onClick={() => setViewMode('chart')} className={cn('px-4 py-1.5 rounded-md text-[11px] font-black uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer border-0', viewMode === 'chart' ? 'bg-accent text-background shadow-lg' : 'bg-transparent text-text-secondary hover:text-white')}>
                      <BarChart3 className="w-3.5 h-3.5" /> Longevity Path
                    </button>
                    {inputs.altsEnabled && (
                      <button onClick={() => setViewMode('buckets')} className={cn('px-4 py-1.5 rounded-md text-[11px] font-black uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer border-0', viewMode === 'buckets' ? 'bg-debt text-white shadow-lg' : 'bg-transparent text-text-secondary hover:text-white')}>
                        <Activity className="w-3.5 h-3.5" /> Buckets
                      </button>
                    )}
                    <button onClick={() => setViewMode('decumulation')} className={cn('px-4 py-1.5 rounded-md text-[11px] font-black uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer border-0', viewMode === 'decumulation' ? 'bg-tax-bar text-background shadow-lg' : 'bg-transparent text-text-secondary hover:text-white')}>
                      <TrendingUp className="w-3.5 h-3.5" /> Decumulation
                    </button>
                    <button onClick={() => setViewMode('audit')} className={cn('px-4 py-1.5 rounded-md text-[11px] font-black uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer border-0', viewMode === 'audit' ? 'bg-accent text-background shadow-lg' : 'bg-transparent text-text-secondary hover:text-white')}>
                      <List className="w-3.5 h-3.5" /> Ledger
                    </button>
                    <button onClick={() => setViewMode('rebalanceReport')} className={cn('px-4 py-1.5 rounded-md text-[11px] font-black uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer border-0', viewMode === 'rebalanceReport' ? 'bg-optimized text-black shadow-lg font-black' : 'bg-transparent text-text-secondary hover:text-white')}>
                      <Zap className="w-3.5 h-3.5" /> Rebalancing Report
                    </button>
                  </div>
                </div>

                <ChartsPanel
                  viewMode={viewMode}
                  inputs={inputs}
                  effectiveInputs={effectiveInputs}
                  strategyMode={strategyMode}
                  simulationData={simulationData}
                  decumRecords={decumRecords}
                  enableStress={enableStress}
                  taxSavingsReport={taxSavingsReport}
                />
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
