import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  ComposedChart,
  Label,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Calendar, Flame, Lightbulb, Rocket, Zap } from 'lucide-react';
import type { SimulationInputs, SimulationRecord } from '../utils/financeV2';
import { formatAxisCrores, formatLakhs, formatToCrores } from '../utils/format';
import type { TaxSavingsReport } from './PrintReport';
import { cn, HEX } from '../utils/theme';
import { LegendItem } from './ui';

export type ViewMode = 'chart' | 'buckets' | 'decumulation' | 'audit' | 'rebalanceReport';

const toNum = (v: number | string | readonly (string | number)[] | undefined): number =>
  Array.isArray(v) ? Number(v[0] ?? 0) : Number(v ?? 0);

interface ChartsPanelProps {
  viewMode: ViewMode;
  inputs: SimulationInputs;
  effectiveInputs: SimulationInputs;
  strategyMode: 'manual' | 'optimized';
  simulationData: { records: SimulationRecord[]; outAge: number };
  decumRecords: SimulationRecord[];
  enableStress: boolean;
  taxSavingsReport: TaxSavingsReport;
}

export function ChartsPanel({
  viewMode,
  inputs,
  effectiveInputs,
  strategyMode,
  simulationData,
  decumRecords,
  enableStress,
  taxSavingsReport,
}: ChartsPanelProps) {
  return (
    <>
      <div className="flex-1 min-h-0">
        {viewMode === 'chart' && (
          <ResponsiveContainer width="100%" height="95%">
            <ComposedChart data={simulationData.records} margin={{ top: 10, right: 30, left: 30, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.08)" />
              <XAxis dataKey="Age" axisLine={false} tickLine={false} tick={{ fill: HEX.textDim, fontSize: 12 }}>
                <Label value="Age" offset={-10} position="insideBottom" fill={HEX.accent} fontSize={11} fontWeight={900} />
              </XAxis>
              <YAxis domain={[0, 'auto']} axisLine={false} tickLine={false} tick={{ fill: HEX.textDim, fontSize: 12 }} tickFormatter={formatAxisCrores}>
                <Label value="Crores" angle={-90} position="insideLeft" fill={HEX.accent} fontSize={11} fontWeight={900} offset={-5} />
              </YAxis>
              <Tooltip
                contentStyle={{ backgroundColor: '#0F1219', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '12px' }}
                itemStyle={{ color: '#fff' }}
                formatter={(val: number | string | readonly (string | number)[] | undefined, name: string | number | undefined) => {
                  const num = toNum(val);
                  if (name === 'Balance') return [formatToCrores(num), 'Portfolio Balance'];
                  if (name === 'Expense') return [formatToCrores(num), 'Expenses Burn'];
                  if (name === 'Shock') return [formatToCrores(num), 'Crisis Shock'];
                  return [formatToCrores(num), String(name ?? '')];
                }}
              />
              <Area type="monotone" dataKey="Balance" stroke={HEX.accent} strokeWidth={4} fillOpacity={0.06} fill={HEX.accent} />
              <Area type="monotone" dataKey="Expense" stroke={HEX.expense} strokeWidth={2} strokeDasharray="5 5" fill="none" />
              {enableStress && <Bar dataKey="Shock" fill={HEX.expense} radius={[4, 4, 0, 0]} barSize={10} />}
            </ComposedChart>
          </ResponsiveContainer>
        )}

        {viewMode === 'buckets' && inputs.altsEnabled && (
          <ResponsiveContainer width="100%" height="95%">
            <AreaChart data={simulationData.records} margin={{ top: 10, right: 30, left: 30, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="Age" axisLine={false} tickLine={false} tick={{ fill: HEX.textDim, fontSize: 12 }}>
                <Label value="Age" offset={-10} position="insideBottom" fill={HEX.accent} fontSize={11} fontWeight={900} />
              </XAxis>
              <YAxis domain={[0, 'auto']} axisLine={false} tickLine={false} tick={{ fill: HEX.textDim, fontSize: 12 }} tickFormatter={formatAxisCrores}>
                <Label value="Crores" angle={-90} position="insideLeft" fill={HEX.accent} fontSize={11} fontWeight={900} offset={-5} />
              </YAxis>
              <Tooltip
                contentStyle={{ backgroundColor: '#0F1219', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '12px' }}
                itemStyle={{ color: '#fff' }}
                formatter={(val: number | string | readonly (string | number)[] | undefined, name: string | number | undefined) => {
                  const names: Record<string, string> = {
                    Bucket1: 'Bucket 1 (Liquid LDI Debt)',
                    Bucket2: 'Bucket 2 (Transition Core 30/70)',
                    Bucket3: 'Bucket 3 (High-Octane Equity/Gold)',
                  };
                  const key = String(name ?? '');
                  return [formatToCrores(toNum(val)), names[key] ?? key];
                }}
              />
              <Area type="monotone" dataKey="Bucket1" stackId="1" stroke={HEX.debt} strokeWidth={2} fill={HEX.debt} fillOpacity={0.4} />
              <Area type="monotone" dataKey="Bucket2" stackId="1" stroke={HEX.alt} strokeWidth={2} fill={HEX.alt} fillOpacity={0.4} />
              <Area type="monotone" dataKey="Bucket3" stackId="1" stroke={HEX.eqSource} strokeWidth={2} fill={HEX.eqSource} fillOpacity={0.4} />
            </AreaChart>
          </ResponsiveContainer>
        )}

        {viewMode === 'decumulation' && (
          decumRecords.length > 0 ? (
            <ResponsiveContainer width="100%" height="95%">
              <ComposedChart data={decumRecords} margin={{ top: 10, right: 30, left: 30, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="Age" axisLine={false} tickLine={false} tick={{ fill: HEX.textDim, fontSize: 12 }}>
                  <Label value="Age" offset={-10} position="insideBottom" fill={HEX.accent} fontSize={11} fontWeight={900} />
                </XAxis>
                <YAxis axisLine={false} tickLine={false} tick={{ fill: HEX.textDim, fontSize: 12 }} tickFormatter={(v) => (v / 1e5).toFixed(1)}>
                  <Label value="₹ Lakhs" angle={-90} position="insideLeft" fill={HEX.accent} fontSize={11} fontWeight={900} offset={-5} />
                </YAxis>
                <Tooltip
                  contentStyle={{ backgroundColor: '#0F1219', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '12px' }}
                  itemStyle={{ color: '#fff' }}
                  formatter={(val: number | string | readonly (string | number)[] | undefined, name: string | number | undefined) => {
                    const labels: Record<string, string> = {
                      EqSourced: 'Equity Drawn (incl. LTCG harvest)',
                      DbSourced: 'Debt Drawn',
                      AltSourced: 'Alts Drawn',
                      LTCGTaxPaid: 'LTCG Tax Paid',
                      SlabTaxPaid: 'Slab Tax Paid',
                    };
                    const key = String(name ?? '');
                    return [formatLakhs(toNum(val)), labels[key] ?? key];
                  }}
                />
                <Area type="monotone" dataKey="EqSourced" stackId="src" stroke={HEX.eqSource} strokeWidth={1.5} fill={HEX.eqSource} fillOpacity={0.25} />
                <Area type="monotone" dataKey="DbSourced" stackId="src" stroke={HEX.dbSource} strokeWidth={1.5} fill={HEX.dbSource} fillOpacity={0.25} />
                <Area type="monotone" dataKey="AltSourced" stackId="src" stroke={HEX.altSource} strokeWidth={1.5} fill={HEX.altSource} fillOpacity={0.25} />
                <Bar dataKey="LTCGTaxPaid" fill={HEX.taxBar} radius={[3, 3, 0, 0]} barSize={8} />
                <Bar dataKey="SlabTaxPaid" fill="#CC2200" radius={[3, 3, 0, 0]} barSize={8} />
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-text-secondary font-black text-sm uppercase tracking-widest">
              No post-retirement data available
            </div>
          )
        )}

        {viewMode === 'audit' && (
          <div className="overflow-auto h-full custom-scrollbar">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead className="uppercase font-black tracking-[0.2em] sticky top-0 bg-[#0F1219] z-10">
                <tr className="text-[11px] border-b border-white/10">
                  <th colSpan={inputs.altsEnabled ? 11 : 8} className="px-3 py-1.5 text-text-secondary border-r border-white/10">Portfolio &amp; Cashflow</th>
                  <th colSpan={6} className="px-3 py-1.5 text-tax-bar">Expense Funds (post-retirement sourcing)</th>
                </tr>
                <tr className="border-b border-white/10">
                  <th className="px-3 py-3 text-text-secondary">Age (Yr)</th>
                  <th className="px-3 py-3 text-accent">Net Portfolio</th>
                  <th className="px-3 py-3 text-accent">Equity</th>
                  <th className="px-3 py-3 text-debt">Debt</th>
                  <th className="px-3 py-3 text-alt">Other</th>
                  {inputs.altsEnabled && (
                    <>
                      <th className="px-3 py-3 text-debt font-mono">Bucket 1 (LDI)</th>
                      <th className="px-3 py-3 text-alt font-mono">Bucket 2 (Trans)</th>
                      <th className="px-3 py-3 text-eq-source font-mono">Bucket 3 (Octane)</th>
                    </>
                  )}
                  <th className="px-3 py-3 text-optimized">Income</th>
                  <th className="px-3 py-3 text-text-secondary">Expenses</th>
                  <th className="px-3 py-3 text-negative border-r border-white/10">Crisis</th>
                  <th className="px-3 py-3 text-text-secondary">rEq Used</th>
                  <th className="px-3 py-3 text-eq-source">Eq Sourced</th>
                  <th className="px-3 py-3 text-db-source">Db Sourced</th>
                  <th className="px-3 py-3 text-alt">Alt Sourced</th>
                  <th className="px-3 py-3 text-optimized border-l border-white/10">LTCG Exempt</th>
                  <th className="px-3 py-3 text-tax-bar">LTCG Tax</th>
                  <th className="px-3 py-3 text-negative">Slab Tax</th>
                </tr>
              </thead>
              <tbody className="font-bold">
                {simulationData.records.map((row) => {
                  const isPost = row.Age >= inputs.retirementAge;
                  return (
                    <tr key={row.Age} className={cn('border-b border-white/5 hover:bg-white/[0.02] transition-colors', isPost && 'bg-white/[0.005]')}>
                      <td className="px-3 py-2.5 font-black whitespace-nowrap">
                        {row.Age} <span className="text-text-secondary ml-1 font-normal">({row.Year})</span>
                        {isPost && <span className="ml-1 text-[11px] text-accent">RET</span>}
                      </td>
                      <td className="px-3 py-2.5 font-black text-accent font-mono">{formatToCrores(row.Balance)}</td>
                      <td className="px-3 py-2.5 text-accent/90 font-mono font-normal">{formatToCrores(row.Equity)}</td>
                      <td className="px-3 py-2.5 text-debt font-mono font-normal cursor-help" title={`Fixed Deposits (FD): ${formatToCrores(row.DebtFD)}\nDebt Mutual Funds: ${formatToCrores(row.DebtMF)}`}>{formatToCrores(row.Debt)}</td>
                      <td className="px-3 py-2.5 text-alt font-mono font-normal">{formatToCrores(row.Other)}</td>
                      {inputs.altsEnabled && (
                        <>
                          <td className="px-3 py-2.5 text-debt font-mono font-normal">{formatToCrores(row.Bucket1 ?? 0)}</td>
                          <td className="px-3 py-2.5 text-alt font-mono font-normal">{formatToCrores(row.Bucket2 ?? 0)}</td>
                          <td className="px-3 py-2.5 text-eq-source font-mono font-normal">{formatToCrores(row.Bucket3 ?? 0)}</td>
                        </>
                      )}
                      <td className="px-3 py-2.5 text-optimized font-mono font-normal">
                        {!isPost && row.IncomeAdded > 0 ? formatLakhs(row.IncomeAdded) : <span className="text-text-secondary">–</span>}
                      </td>
                      <td className="px-3 py-2.5 text-white/75 font-mono font-normal">{formatToCrores(row.Expense)}</td>
                      <td className="px-3 py-2.5 text-negative font-black font-mono border-r border-white/10">{row.Shock > 0 ? formatToCrores(row.Shock) : <span className="text-text-secondary">–</span>}</td>
                      <td className="px-3 py-2.5 text-text-secondary font-mono font-normal">{(row.rEqUsed !== undefined ? (row.rEqUsed * 100).toFixed(1) : '12.0')}%</td>
                      <td className="px-3 py-2.5 text-eq-source font-mono font-normal">{isPost ? formatLakhs(row.EqSourced) : <span className="text-text-secondary">–</span>}</td>
                      <td className="px-3 py-2.5 text-db-source font-mono font-normal">{isPost ? formatLakhs(row.DbSourced) : <span className="text-text-secondary">–</span>}</td>
                      <td className="px-3 py-2.5 text-alt font-mono font-normal">{isPost ? formatLakhs(row.AltSourced) : <span className="text-text-secondary">–</span>}</td>
                      <td className="px-3 py-2.5 text-optimized font-mono font-normal border-l border-white/10">{isPost ? formatLakhs(row.LTCGExempted) : <span className="text-text-secondary">–</span>}</td>
                      <td className="px-3 py-2.5 font-mono font-normal">{row.LTCGTaxPaid > 0 ? <span className="text-tax-bar">{formatLakhs(row.LTCGTaxPaid)}</span> : <span className="text-text-secondary">–</span>}</td>
                      <td className="px-3 py-2.5 font-mono font-normal">{row.SlabTaxPaid > 0 ? <span className="text-negative">{formatLakhs(row.SlabTaxPaid)}</span> : <span className="text-text-secondary">–</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {viewMode === 'rebalanceReport' && (
          <div className="overflow-auto h-full custom-scrollbar space-y-6 max-w-4xl mx-auto py-4">
            <div className="p-8 bg-white/[0.02] border border-white/10 rounded-2xl space-y-6">
              <div className="text-base font-black uppercase tracking-widest text-optimized border-b border-white/10 pb-3 flex items-center gap-2">
                <Zap className="w-5 h-5 text-optimized" /> Milestone Rebalancing Strategy &amp; Tax Report
              </div>

              <div className="space-y-4">
                <div className="p-4 bg-white/[0.02] border border-white/10 rounded-xl space-y-3 text-xs leading-relaxed text-white/80">
                  <span className="text-[11px] font-black uppercase tracking-widest text-optimized flex items-center gap-1.5">
                    <Lightbulb className="w-3.5 h-3.5" /> Net Wealth Optimization vs. Absolute Tax Minimization
                  </span>
                  <p>
                    Milestone rebalancing shifts capital from volatile Equities into stable Debt assets as you age to preserve capital. Spreading this transition over a <strong>staged glide path (up to 7 years)</strong> lets the portfolio harvest the annual ₹1.25L tax-free LTCG exemption multiple times.
                  </p>
                  <p className="border-t border-white/10 pt-3">
                    <strong>Why is absolute tax sometimes higher for the Staged Glide Path?</strong> Keeping more capital compounding in Equities longer generates larger lifetime gains and a higher net ending portfolio.
                  </p>
                </div>
                <p className="italic text-accent font-black text-xs">
                  Post-retirement rebalance transfers are routed 100% into tax-efficient Debt Mutual Funds, and withdrawals draw from Fixed Deposits first.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-6">
                <div className="bg-white/[0.02] border border-white/10 p-5 rounded-xl space-y-3">
                  <div className="text-[11px] font-black uppercase tracking-widest text-text-secondary">Lump-Sum (1-Yr) Transition</div>
                  <div className="text-sm font-bold text-white/80">Lifetime Tax Outgo: <span className="text-red-300 font-black font-mono text-base">{formatLakhs(taxSavingsReport.lumpSumTax)}</span></div>
                  <div className="text-sm font-bold text-white/80">Portfolio Solvency: <span className="font-black text-base">Age {taxSavingsReport.lumpSumSolvency}</span></div>
                  <div className="text-sm font-bold text-white/80">Ending Portfolio Value ({inputs.endAge}): <span className="font-black font-mono text-base text-accent">{formatToCrores(taxSavingsReport.lumpSumFinalBalance)}</span></div>
                </div>
                <div className="bg-optimized/5 border border-optimized/25 p-5 rounded-xl space-y-3">
                  <div className="text-[11px] font-black uppercase tracking-widest text-optimized flex items-center gap-1">
                    {strategyMode === 'optimized' && <Zap className="w-3.5 h-3.5" />}
                    {strategyMode === 'optimized' ? 'Optimized Glide Path' : 'Active Glide Path'} ({effectiveInputs.rebalanceYears}-Yr)
                  </div>
                  <div className="text-sm font-bold text-white">Lifetime Tax Outgo: <span className="text-optimized font-black font-mono text-base">{formatLakhs(taxSavingsReport.activeTax)}</span></div>
                  <div className="text-sm font-bold text-white">Portfolio Solvency: <span className="text-optimized font-black text-base">Age {taxSavingsReport.activeSolvency}</span></div>
                  <div className="text-sm font-bold text-white">Ending Portfolio Value ({inputs.endAge}): <span className="text-optimized font-black font-mono text-base">{formatToCrores(taxSavingsReport.activeFinalBalance)}</span></div>
                </div>
              </div>

              <div className="space-y-3 mt-6 border-t border-white/10 pt-6">
                {taxSavingsReport.savedTax > 0 && (
                  <div className="flex justify-between items-center text-sm bg-optimized/10 p-4 rounded-xl border border-optimized/25 font-black">
                    <span className="text-optimized uppercase tracking-widest text-xs flex items-center gap-1.5"><Flame className="w-4 h-4" /> Net Lifetime Taxes Saved:</span>
                    <span className="text-optimized font-mono text-lg">{formatLakhs(taxSavingsReport.savedTax)}</span>
                  </div>
                )}
                {taxSavingsReport.solvencyGain > 0 ? (
                  <div className="flex justify-between items-center text-sm bg-accent/10 p-4 rounded-xl border border-accent/25 font-black text-accent">
                    <span className="uppercase tracking-widest text-xs flex items-center gap-1.5"><Rocket className="w-4 h-4" /> Portfolio Lifespan Extended:</span>
                    <span className="font-mono text-lg">+{taxSavingsReport.solvencyGain} Years of Capital Solvency</span>
                  </div>
                ) : (
                  <div className="p-3 bg-white/5 rounded-xl border border-white/10 text-[11px] text-center font-bold text-text-secondary uppercase tracking-widest">
                    Staged rebalancing matches the baseline longevity path while lowering immediate tax drag.
                  </div>
                )}
              </div>

              <div className="space-y-3 mt-6 border-t border-white/10 pt-6">
                <div className="text-xs font-black uppercase tracking-widest text-optimized flex items-center gap-1.5 pl-1">
                  <Calendar className="w-4 h-4" /> Year-by-Year Staged Rebalancing Ledger
                </div>
                {simulationData.records.some((r) => r.RebalancedEqSold > 0) ? (
                  <div className="overflow-x-auto rounded-xl border border-white/10 bg-white/[0.01] max-h-[300px] custom-scrollbar">
                    <table className="w-full text-left border-collapse text-[11px] font-mono">
                      <thead>
                        <tr className="bg-white/5 uppercase font-sans font-black text-white/80 text-[11px] tracking-wider border-b border-white/10 sticky top-0 backdrop-blur-xl">
                          <th className="px-4 py-3">Age (Year)</th>
                          <th className="px-4 py-3">Type</th>
                          <th className="px-4 py-3 text-negative">Equity Sold</th>
                          <th className="px-4 py-3 text-optimized">Debt MF Reinvested</th>
                          <th className="px-4 py-3 text-tax-bar">LTCG Tax Paid</th>
                          <th className="px-4 py-3 text-accent">Net Portfolio</th>
                        </tr>
                      </thead>
                      <tbody>
                        {simulationData.records.filter((r) => r.RebalancedEqSold > 0).map((row) => {
                          const W = effectiveInputs.rebalanceYears;
                          let type = 'Milestone Staged Glide';
                          if (row.Age >= effectiveInputs.retirementAge - W + 1 && row.Age <= effectiveInputs.retirementAge) {
                            type = `Phase 1 Transition (Age ${row.Age} / ${effectiveInputs.retirementAge})`;
                          } else if (row.Age >= 70 - W + 1 && row.Age <= 70) {
                            type = `Phase 2 Transition (Age ${row.Age} / 70)`;
                          } else if (row.Age >= 80 - W + 1 && row.Age <= 80) {
                            type = `Phase 3 Transition (Age ${row.Age} / 80)`;
                          }
                          return (
                            <tr key={row.Age} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                              <td className="px-4 py-2.5 font-bold font-sans text-white/90">{row.Age} ({row.Year})</td>
                              <td className="px-4 py-2.5 font-bold font-sans text-text-secondary uppercase tracking-wider">{type}</td>
                              <td className="px-4 py-2.5 font-bold text-negative">{formatLakhs(row.RebalancedEqSold)}</td>
                              <td className="px-4 py-2.5 font-bold text-optimized">{formatLakhs(row.RebalancedDbReinvested)}</td>
                              <td className="px-4 py-2.5 font-bold text-tax-bar">{row.RebalancedTaxPaid > 0 ? formatLakhs(row.RebalancedTaxPaid) : <span className="text-green-300">₹0 (Shielded)</span>}</td>
                              <td className="px-4 py-2.5 text-accent font-bold">{formatToCrores(row.Balance)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-6 bg-white/[0.01] rounded-xl border border-white/10 border-dashed text-[11px] text-center font-bold text-text-secondary uppercase tracking-widest leading-relaxed">
                    No rebalancing transfers required under the chosen strategy.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {viewMode === 'chart' && (
        <div className="flex justify-center gap-12 mt-4 border-t border-white/10 pt-4 shrink-0">
          <LegendItem color={HEX.accent} label="Portfolio Balance" />
          <LegendItem color={HEX.expense} label="Expense Burn" dashed />
          {enableStress && <LegendItem color={HEX.expense} label="Crisis Shock" isBar />}
        </div>
      )}
      {viewMode === 'decumulation' && (
        <div className="flex justify-center gap-8 mt-4 border-t border-white/10 pt-4 shrink-0 flex-wrap">
          <LegendItem color={HEX.eqSource} label="Equity Sourced (incl. LTCG harvest)" />
          <LegendItem color={HEX.dbSource} label="Debt Sourced" />
          <LegendItem color={HEX.altSource} label="Alts Sourced" />
          <LegendItem color={HEX.taxBar} label="LTCG Tax Paid" isBar />
          <LegendItem color="#CC2200" label="Slab Tax Paid" isBar />
        </div>
      )}
    </>
  );
}
