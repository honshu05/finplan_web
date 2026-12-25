import { Area, Bar, CartesianGrid, ComposedChart, Label, XAxis, YAxis } from 'recharts';
import type { SimulationInputs, SimulationRecord } from '../utils/financeV2';
import { formatAxisCrores, formatLakhs, formatToCrores } from '../utils/format';

export interface TaxSavingsReport {
  savedTax: number;
  lumpSumTax: number;
  activeTax: number;
  lumpSumSolvency: number;
  activeSolvency: number;
  solvencyGain: number;
  lumpSumFinalBalance: number;
  activeFinalBalance: number;
}

interface PrintReportProps {
  inputs: SimulationInputs;
  effectiveInputs: SimulationInputs;
  strategyMode: 'manual' | 'optimized';
  totalCurrent: number;
  isSolventAtEnd: boolean;
  simulationData: { records: SimulationRecord[]; outAge: number };
  decumRecords: SimulationRecord[];
  totalTaxDrag: number;
  enableStress: boolean;
  enableRebalance: boolean;
  taxSavingsReport: TaxSavingsReport;
}

export function PrintReport({
  inputs,
  effectiveInputs,
  strategyMode,
  totalCurrent,
  isSolventAtEnd,
  simulationData,
  decumRecords,
  totalTaxDrag,
  enableStress,
  enableRebalance,
  taxSavingsReport,
}: PrintReportProps) {
  return (
    <div className="hidden print:block text-black p-8 space-y-10 bg-white w-full h-auto overflow-visible">
      <div className="text-center border-b-[2px] border-black pb-4 relative">
        <h1 className="text-xl font-black uppercase tracking-widest">FinPlan Suite V2.0 Intelligence Audit</h1>
        <p className="text-[11px] font-bold opacity-70 uppercase tracking-[0.2em] mt-1">
          FY 2025-26 · Tax-Aware Decumulation Ledger · {strategyMode === 'optimized' ? 'Optimized Strategy' : 'Manual Strategy'}
        </p>
        <div className="flex justify-between items-center text-[11px] font-black uppercase tracking-widest mt-2 text-black/60">
          <span>Earthscapes Digital</span>
          <span>Free for personal use only</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6 border border-black/10 p-5 rounded-xl bg-gray-50/50 text-xs">
        <div className="space-y-1">
          <span className="text-[11px] font-black uppercase tracking-widest text-black/60">Projection Parameters</span>
          <ul className="space-y-0.5 font-bold">
            <li>Current Age: {inputs.currentAge} Years</li>
            <li>Retirement Horizon: {inputs.retirementAge} Years</li>
            <li>Life Expectancy Target: {inputs.endAge} Years</li>
            <li>Initial Capital: ₹ {totalCurrent.toFixed(1)} Lakhs</li>
            <li>Strategy: {strategyMode === 'optimized' ? 'Optimized' : 'Manual'}</li>
          </ul>
        </div>
        <div className="space-y-1 text-right flex flex-col justify-center">
          <span className="text-[11px] font-black uppercase tracking-widest text-black/60 font-mono">Lifespan Duration Status</span>
          <div className="text-xl font-black text-black">
            {isSolventAtEnd ? `SECURED (${inputs.endAge}+ YRS)` : `LIQUIDATED AGE ${simulationData.outAge}`}
          </div>
          <div className="text-[11px] font-black text-black/60 mt-2">
            Cumulative Post-Retirement Tax Drag: {formatToCrores(totalTaxDrag)}
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <h2 className="text-xs font-black uppercase tracking-widest">1. Capital Longevity Path</h2>
        <div className="h-[260px] w-full border border-black/10 p-3 rounded-xl bg-white flex items-center justify-center">
          <ComposedChart width={720} height={240} data={simulationData.records} margin={{ bottom: 15, left: 5, right: 5, top: 5 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.1)" />
            <XAxis dataKey="Age" axisLine={false} tickLine={false} tick={{ fill: '#000', fontSize: 10 }}>
              <Label value="Age" offset={-10} position="insideBottom" fill="#000" fontSize={10} fontWeight={900} />
            </XAxis>
            <YAxis domain={[0, 'auto']} axisLine={false} tickLine={false} tick={{ fill: '#000', fontSize: 10 }} tickFormatter={formatAxisCrores}>
              <Label value="₹ Crores" angle={-90} position="insideLeft" fill="#000" fontSize={9} fontWeight={900} offset={-2} />
            </YAxis>
            <Area type="monotone" dataKey="Balance" stroke="#000" strokeWidth={2} fillOpacity={0.05} fill="#000" />
            <Area type="monotone" dataKey="Expense" stroke="#CC2200" strokeWidth={1.5} strokeDasharray="4 4" fill="none" />
            {enableStress && <Bar dataKey="Shock" fill="#ff0000" radius={[1, 1, 0, 0]} barSize={6} />}
          </ComposedChart>
        </div>
        <div className="flex gap-6 text-[11px] font-black uppercase tracking-widest text-black/70 pl-2">
          <div className="flex items-center gap-1.5"><div className="w-5 h-0.5 bg-black inline-block" /> Portfolio Balance (Crores)</div>
          <div className="flex items-center gap-1.5"><div className="w-5 h-0" style={{ borderTop: '1.5px dashed #CC2200' }} /> Core Expense Burn</div>
          {enableStress && <div className="flex items-center gap-1.5"><div className="w-3 h-3 bg-red-600 rounded-sm inline-block" /> Crisis Shock Event</div>}
        </div>
      </div>

      {decumRecords.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-xs font-black uppercase tracking-widest">2. Post-Retirement Decumulation Flows</h2>
          <div className="h-[220px] w-full border border-black/10 p-3 rounded-xl bg-white flex items-center justify-center">
            <ComposedChart width={720} height={200} data={decumRecords} margin={{ bottom: 15, left: 5, right: 5, top: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.08)" />
              <XAxis dataKey="Age" axisLine={false} tickLine={false} tick={{ fill: '#000', fontSize: 10 }}>
                <Label value="Age" offset={-10} position="insideBottom" fill="#000" fontSize={10} fontWeight={900} />
              </XAxis>
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#000', fontSize: 10 }} tickFormatter={(v) => (v / 1e5).toFixed(1)}>
                <Label value="₹ Lakhs" angle={-90} position="insideLeft" fill="#000" fontSize={9} fontWeight={900} offset={-2} />
              </YAxis>
              <Area type="monotone" dataKey="EqSourced" stackId="src" stroke="#0080AA" strokeWidth={1} fill="#CCF0FF" fillOpacity={0.9} />
              <Area type="monotone" dataKey="DbSourced" stackId="src" stroke="#4A3080" strokeWidth={1} fill="#C8BFFF" fillOpacity={0.9} />
              <Area type="monotone" dataKey="AltSourced" stackId="src" stroke="#1A7040" strokeWidth={1} fill="#B2EDCC" fillOpacity={0.9} />
              <Bar dataKey="LTCGTaxPaid" fill="#CC3300" radius={[2, 2, 0, 0]} barSize={5} />
              <Bar dataKey="SlabTaxPaid" fill="#880000" radius={[2, 2, 0, 0]} barSize={5} />
            </ComposedChart>
          </div>
          <div className="flex flex-wrap gap-5 text-[11px] font-black uppercase tracking-widest text-black/70 pl-2">
            <div className="flex items-center gap-1.5"><div className="w-4 h-3 rounded-sm" style={{ backgroundColor: '#CCF0FF', border: '1px solid #0080AA' }} /> Equity Drawn (incl. LTCG harvest)</div>
            <div className="flex items-center gap-1.5"><div className="w-4 h-3 rounded-sm" style={{ backgroundColor: '#C8BFFF', border: '1px solid #4A3080' }} /> Debt Drawn</div>
            <div className="flex items-center gap-1.5"><div className="w-4 h-3 rounded-sm" style={{ backgroundColor: '#B2EDCC', border: '1px solid #1A7040' }} /> Alts / Bullion Drawn</div>
            <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-sm" style={{ backgroundColor: '#CC3300' }} /> LTCG Tax Paid</div>
            <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-sm" style={{ backgroundColor: '#880000' }} /> Slab Tax Paid</div>
          </div>
        </div>
      )}

      {enableRebalance && (
        <div className="space-y-3 p-4 border border-black/10 rounded-xl bg-gray-50/50">
          <h2 className="text-[11px] font-black uppercase tracking-widest text-black/80 border-b border-black/10 pb-1">
            Rebalancing Strategy &amp; Tax Efficiency Report
          </h2>
          <p className="text-[11px] font-semibold text-black/70 leading-relaxed">
            This report analyzes the tax drag and solvency benefits of transitioning milestones gradually over a {effectiveInputs.rebalanceYears}-year staged glide path instead of in a single lump-sum year.
          </p>
          <div className="grid grid-cols-2 gap-4 text-[11px] font-mono">
            <div className="border border-black/10 p-2.5 rounded-lg space-y-1 bg-white">
              <div className="font-sans font-black uppercase tracking-wider text-black/60">Lump-Sum (1-Yr) Transition</div>
              <div>Lifetime Tax Outgo: <strong>{formatLakhs(taxSavingsReport.lumpSumTax)}</strong></div>
              <div>Portfolio Solvency Lifespan: <strong>Age {taxSavingsReport.lumpSumSolvency}</strong></div>
              <div>Final Portfolio Value ({inputs.endAge}): <strong>{formatToCrores(taxSavingsReport.lumpSumFinalBalance)}</strong></div>
            </div>
            <div className="border border-black/10 p-2.5 rounded-lg space-y-1 bg-white">
              <div className="font-sans font-black uppercase tracking-wider text-green-700">
                {strategyMode === 'optimized' ? 'Optimized Glide Path' : 'Staged Glide Path'} ({effectiveInputs.rebalanceYears}-Yr)
              </div>
              <div>Lifetime Tax Outgo: <strong>{formatLakhs(taxSavingsReport.activeTax)}</strong></div>
              <div>Portfolio Solvency Lifespan: <strong>Age {taxSavingsReport.activeSolvency}</strong></div>
              <div>Final Portfolio Value ({inputs.endAge}): <strong>{formatToCrores(taxSavingsReport.activeFinalBalance)}</strong></div>
            </div>
          </div>

          <div className="flex gap-4">
            {taxSavingsReport.savedTax > 0 && (
              <div className="flex-1 text-[11px] font-black bg-green-50 text-green-800 p-2 rounded-lg border border-green-200/50 flex justify-between">
                <span>Net Lifetime Taxes Saved:</span>
                <span>{formatLakhs(taxSavingsReport.savedTax)}</span>
              </div>
            )}
            {taxSavingsReport.solvencyGain > 0 && (
              <div className="flex-1 text-[11px] font-black bg-blue-50 text-blue-800 p-2 rounded-lg border border-blue-200/50 flex justify-between">
                <span>Extra Capital Solvency Lifespan:</span>
                <span>+{taxSavingsReport.solvencyGain} Years</span>
              </div>
            )}
          </div>
        </div>
      )}

      <div style={{ pageBreakBefore: 'always' }} />

      <div className="space-y-3 overflow-visible h-auto">
        <h2 className="text-xs font-black uppercase tracking-widest">3. Cashflow &amp; Tax Ledger (All Columns)</h2>
        <table className="w-full text-left border-collapse border border-black/10 text-[11px] overflow-visible h-auto">
          <thead>
            <tr className="bg-gray-50 font-black uppercase">
              <th colSpan={8} className="p-1 border-r border-black/10 text-black/60">Portfolio &amp; Cashflow</th>
              <th colSpan={6} className="p-1 text-[#8B3000]">Expense Funds (post-retirement sourcing)</th>
            </tr>
            <tr className="bg-gray-100 uppercase font-black border-b border-black/10 text-black/75">
              <th className="p-1 border-r border-black/5">Age</th>
              <th className="p-1 border-r border-black/5">Net Portfolio</th>
              <th className="p-1 border-r border-black/5 text-[#007AA0]">Equity</th>
              <th className="p-1 border-r border-black/5 text-[#4A3080]">Debt</th>
              <th className="p-1 border-r border-black/5 text-[#1A7040]">Other</th>
              <th className="p-1 border-r border-black/5 text-[#007040]">Income</th>
              <th className="p-1 border-r border-black/5">Expenses</th>
              <th className="p-1 border-r border-black/10">Crisis</th>
              <th className="p-1 border-r border-black/5 text-[#007AA0]">Eq Sourced</th>
              <th className="p-1 border-r border-black/5 text-[#4A3080]">Db Sourced</th>
              <th className="p-1 border-r border-black/5 text-[#1A7040]">Alt Sourced</th>
              <th className="p-1 border-r border-black/5 text-[#005020]">LTCG Exempt</th>
              <th className="p-1 border-r border-black/5 text-[#CC3300]">LTCG Tax</th>
              <th className="p-1 text-[#660000]">Slab Tax</th>
            </tr>
          </thead>
          <tbody className="font-semibold text-black">
            {simulationData.records.map((row) => {
              const isPost = row.Age >= inputs.retirementAge;
              return (
                <tr key={row.Age} className={`border-b border-black/5 ${isPost ? 'bg-gray-50/50' : ''}`}>
                  <td className="p-1 border-r border-black/5 font-black whitespace-nowrap">{row.Age} ({row.Year}){isPost ? ' R' : ''}</td>
                  <td className="p-1 border-r border-black/5 font-mono font-black">{formatToCrores(row.Balance)}</td>
                  <td className="p-1 border-r border-black/5 font-mono">{formatToCrores(row.Equity)}</td>
                  <td className="p-1 border-r border-black/5 font-mono">{formatToCrores(row.Debt)}</td>
                  <td className="p-1 border-r border-black/5 font-mono">{formatToCrores(row.Other)}</td>
                  <td className="p-1 border-r border-black/5 font-mono text-[#007040]">{!isPost && row.IncomeAdded > 0 ? formatLakhs(row.IncomeAdded) : '–'}</td>
                  <td className="p-1 border-r border-black/5 font-mono">{formatToCrores(row.Expense)}</td>
                  <td className="p-1 border-r border-black/10 font-mono text-red-600">{row.Shock > 0 ? formatToCrores(row.Shock) : '–'}</td>
                  <td className="p-1 border-r border-black/5 font-mono">{isPost ? formatLakhs(row.EqSourced) : '–'}</td>
                  <td className="p-1 border-r border-black/5 font-mono">{isPost ? formatLakhs(row.DbSourced) : '–'}</td>
                  <td className="p-1 border-r border-black/5 font-mono">{isPost ? formatLakhs(row.AltSourced) : '–'}</td>
                  <td className="p-1 border-r border-black/5 font-mono text-green-700">{isPost ? formatLakhs(row.LTCGExempted) : '–'}</td>
                  <td className="p-1 border-r border-black/5 font-mono text-red-600">{row.LTCGTaxPaid > 0 ? formatLakhs(row.LTCGTaxPaid) : '–'}</td>
                  <td className="p-1 font-mono text-red-800">{row.SlabTaxPaid > 0 ? formatLakhs(row.SlabTaxPaid) : '–'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
