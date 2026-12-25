// ============================================================
// FinPlan Suite – Core Financial Engine V2.0 (Dynamic ALTS Engine)
// Pure deterministic TypeScript – NO AI, NO LLMs, NO stochastic
// ============================================================

import type { HistoricalDataRecord, OptimizedStrategy, PhaseAllocation, SimulationInputs, SimulationRecord } from './financeTypes.ts';
import { TAX_CONFIG, calcEquityLTCGDetail, calculateEquityLTCG, calculateGranularTax, getHistoricalYearBounds } from './taxConfig.ts';

export type { HistoricalDataRecord, OptimizedStrategy, PhaseAllocation, SimulationInputs, SimulationRecord } from './financeTypes.ts';
export { TAX_CONFIG, calcEquityLTCGDetail, calculateEquityLTCG, calculateGranularTax, getHistoricalYearBounds } from './taxConfig.ts';

type MacroRegime = 'india' | 'china' | 'japan';

// ── Demographic-Adjusted Macro Scenario Defaults ────────────
const medInflFor = (r: MacroRegime) => (r === 'japan' ? 0.08 : r === 'china' ? 0.10 : 0.15);
const histFixedFor = (r: MacroRegime) =>
  r === 'japan' ? { rDebt: 0.005, inflation: 0.005, medInflation: 0.08 } :
  r === 'china' ? { rDebt: 0.06,  inflation: 0.04,  medInflation: 0.10 } :
                  { rDebt: 0.082, inflation: 0.07,  medInflation: 0.15 };

export function getDemographicAdjustedRates(age: number, retirementAge: number, regime: MacroRegime) {
  const yrs = age - retirementAge;
  if (regime === 'china') {
    return yrs <= 5
      ? { rEq: 0.095, rDebt: 0.060, inflation: 0.05, rGold: 0.06, rProperty: 0.05 }
      : { rEq: 0.065, rDebt: 0.045, inflation: 0.03, rGold: 0.04, rProperty: 0.03 };
  }
  if (regime === 'japan') {
    return { rEq: 0.020, rDebt: 0.005, inflation: 0.005, rGold: 0.02, rProperty: 0.01 };
  }
  if (yrs <= 10) return { rEq: 0.115, rDebt: 0.082, inflation: 0.07, rGold: 0.075, rProperty: 0.07 };
  if (yrs <= 25) return { rEq: 0.095, rDebt: 0.065, inflation: 0.05, rGold: 0.06,  rProperty: 0.05 };
  return                { rEq: 0.080, rDebt: 0.050, inflation: 0.04, rGold: 0.05,  rProperty: 0.04 };
}

// ── Core Simulation Engine (V2.0 Upgraded) ──────────────────
export function runSimulation(
  mktVal: number,
  inputs: SimulationInputs,
  illF: number = 999,
  illA: number = 0,
  activeLogic: boolean = false,
  historicalData?: HistoricalDataRecord[],
  baseYear: number = new Date().getFullYear()
) {
  const records: SimulationRecord[] = [];
  let bEq = (inputs.domesticEquity + inputs.intlEquity) * 1e5;
  let bDebtFD = inputs.fdAssets !== undefined ? inputs.fdAssets * 1e5 : 2.5e5;
  let bDebtMF = inputs.debtMfAssets !== undefined ? inputs.debtMfAssets * 1e5 : 2.5e5;
  let principalDbMF = bDebtMF;
  let bOther = (inputs.goldAssets + inputs.silverAssets) * 1e5;

  let runOutAge: number | null = null;
  let startEqPctP1: number | null = null;
  let startEqPctP2: number | null = null;
  let startEqPctP3: number | null = null;

  const regime: MacroRegime = inputs.macroRegime || 'india';
  const numYearsSim = inputs.endAge - inputs.currentAge + 1;
  const useHistorical = inputs.runMode === 'historical' && !!historicalData && historicalData.length > 0;
  const { minYear: histMinYear, maxYear: histMaxYear } = getHistoricalYearBounds(historicalData);
  const histSpan = histMaxYear - histMinYear + 1;

  // Pre-calculate inflated expenses & NPV LDI target debt folio (in reverse)
  const expenses: number[] = [];
  for (let age = inputs.currentAge; age <= inputs.endAge; age++) {
    const y = age - inputs.currentAge;
    const inflRate = useHistorical
      ? histFixedFor(regime).inflation
      : getDemographicAdjustedRates(age, inputs.retirementAge, regime).inflation;
    const medInflRate = useHistorical ? histFixedFor(regime).medInflation : medInflFor(regime);
    const cCore = (inputs.monthlyExpenses * 12 * 1e5) * Math.pow(1 + inflRate, y);
    const cMed = (inputs.medicalInsurance * 1e5) * Math.pow(1 + medInflRate, y);
    const illHit = (y > 0 && y % illF === 0) ? (illA * 1e5) * Math.pow(1 + medInflRate, y) : 0;
    expenses.push(cCore + cMed + illHit);
  }

  const targetLDI: number[] = new Array(numYearsSim).fill(0);
  const baseDebtYield = regime === 'japan' ? 0.005 : (regime === 'china' ? 0.06 : 0.082);
  const rDebtPostTax = baseDebtYield * 0.75; // conservative post-tax yield (~25% tax drag)

  for (let i = numYearsSim - 1; i >= 0; i--) {
    const emergencyBuffer = (expenses[i] / 12) * 6; // Mandatory 6-month emergency reserve
    let npvFuture = 0;
    const maxYears = Math.min(5, numYearsSim - 1 - i);
    for (let k = 1; k <= maxYears; k++) {
      npvFuture += expenses[i + k] / Math.pow(1 + rDebtPostTax, k);
    }
    targetLDI[i] = npvFuture + emergencyBuffer;
  }

  // Main simulation loop
  for (let age = inputs.currentAge; age <= inputs.endAge; age++) {
    const y = age - inputs.currentAge;
    const isRet = age >= inputs.retirementAge;
    const totalAssets = bEq + bDebtFD + bDebtMF + bOther;

    let ltcgTaxPaid = 0, ltcgExempted = 0;
    let rebalEqSold = 0, rebalDbReinvested = 0, rebalTaxPaid = 0;
    let recB1 = 0, recB2 = 0, recB3 = 0;

    // ── Macro Rates Determination ─────────────────────────────
    let rEq = mktVal / 100;
    let rDebt = baseDebtYield;
    let rOther = 0.075;
    let inflationRate = 0.07;
    let medicalInflationRate = 0.15;

    if (useHistorical && historicalData) {
      const startYear = inputs.historicalStartYear || TAX_CONFIG.defaultHistoricalFallbackStart;
      const wrapYear = (yr: number) => {
        let yVal = yr;
        while (yVal > histMaxYear) yVal -= histSpan;
        while (yVal < histMinYear) yVal += histSpan;
        return yVal;
      };
      const rec = historicalData.find(d => d.Year === wrapYear(startYear + y));
      const prevRec = historicalData.find(d => d.Year === wrapYear(startYear + y - 1));
      if (rec && prevRec) {
        rEq = prevRec.Sensex > 0 ? (rec.Sensex / prevRec.Sensex) - 1 : 0.12;
        rOther = prevRec.Gold > 0 ? (rec.Gold / prevRec.Gold) - 1 : 0.075;
        const fixed = histFixedFor(regime);
        rDebt = fixed.rDebt;
        inflationRate = fixed.inflation;
        medicalInflationRate = fixed.medInflation;
      }
    } else {
      const rates = getDemographicAdjustedRates(age, inputs.retirementAge, regime);
      rEq = rates.rEq;
      rDebt = rates.rDebt;
      rOther = rates.rGold;
      inflationRate = rates.inflation;
      medicalInflationRate = medInflFor(regime);
    }

    // ── V2.0 Dynamic 3-Bucket ALTS Allocation Engine ─────────
    if (inputs.altsEnabled && totalAssets > 0) {
      const targetDebtVal = targetLDI[y];
      let targetBucket2Size = 0;
      const endB2 = Math.min(y + 15, numYearsSim - 1);
      for (let k = y + 6; k <= endB2; k++) {
        targetBucket2Size += expenses[k] / Math.pow(1 + rDebtPostTax, k - y);
      }

      if (totalAssets <= targetDebtVal) {
        recB1 = totalAssets;
      } else if (totalAssets <= targetDebtVal + targetBucket2Size) {
        recB1 = targetDebtVal;
        recB2 = totalAssets - targetDebtVal;
      } else {
        recB1 = targetDebtVal;
        recB2 = targetBucket2Size;
        recB3 = totalAssets - targetDebtVal - targetBucket2Size;
      }

      // Strong market harvesting (>12% equity return) or initial setup
      if (y === 0 || rEq > 0.12) {
        const targetDebtTotal = recB1 + recB2 * 0.30;
        const targetEqTotal = recB2 * 0.70 + recB3 * 0.80;
        const targetGoldTotal = recB3 * 0.20;
        const targetFD = Math.min(targetDebtTotal, expenses[y] / 2);
        const targetMF = targetDebtTotal - targetFD;

        if (bEq > targetEqTotal && y > 0) {
          const soldEq = bEq - targetEqTotal;
          const tax = soldEq * TAX_CONFIG.ltcg.assumedGainRatio * TAX_CONFIG.ltcg.baseRate;
          const netProceeds = soldEq - tax;
          bEq = targetEqTotal;
          bDebtMF += netProceeds;
          principalDbMF += netProceeds;
          bDebtFD = targetFD;
          bOther = targetGoldTotal;
          rebalEqSold = soldEq;
          rebalDbReinvested = netProceeds;
          rebalTaxPaid = tax;
          ltcgTaxPaid += tax;
        } else {
          bEq = targetEqTotal;
          bDebtFD = targetFD;
          bDebtMF = targetMF;
          bOther = targetGoldTotal;
        }
      }
    } else if (activeLogic && totalAssets > 0) {
      // ── V0.4 Traditional Glide Path Rebalancing Mode ────────
      const W = Math.max(1, inputs.rebalanceYears ?? 5);
      const doGlide = (mAge: number, phase: PhaseAllocation, getS: () => number | null, setS: (v: number) => void) => {
        const wStart = mAge - W + 1;
        if (age < wStart || age > mAge) return;
        if (getS() === null) setS((bEq / totalAssets) * 100);
        const startPct = getS() ?? (bEq / totalAssets) * 100;
        if (startPct <= phase.equity) return;
        const targetPct = startPct - (startPct - phase.equity) * ((age - wStart + 1) / W);
        if ((bEq / totalAssets) * 100 <= targetPct) return;
        const soldEq = bEq - totalAssets * (targetPct / 100);
        if (soldEq > 0) {
          const tax = calculateEquityLTCG(soldEq);
          const netProceeds = soldEq - tax;
          bEq -= soldEq;
          bDebtMF += netProceeds;
          principalDbMF += netProceeds;
          rebalEqSold = soldEq;
          rebalDbReinvested = netProceeds;
          rebalTaxPaid = tax;
          ltcgTaxPaid += tax;
        }
      };
      doGlide(inputs.retirementAge, inputs.phase1Alloc, () => startEqPctP1, v => { startEqPctP1 = v; });
      doGlide(70, inputs.phase2Alloc, () => startEqPctP2, v => { startEqPctP2 = v; });
      doGlide(80, inputs.phase3Alloc, () => startEqPctP3, v => { startEqPctP3 = v; });
    }

    // ── Apply Growth/Returns ──────────────────────────────────
    const interestDbFD = bDebtFD * rDebt;
    bEq += bEq * rEq;
    bDebtFD += interestDbFD;
    bDebtMF += bDebtMF * rDebt;
    bOther += bOther * rOther;

    const yearlyExpense = expenses[y];
    const illHit = (y > 0 && y % illF === 0) ? (illA * 1e5) * Math.pow(1 + medicalInflationRate, y) : 0;

    // ── Sourcing & Decumulation ──────────────────────────────
    let eqSourced = 0, dbSourced = 0, altSourced = 0, slabTaxPaid = 0, incomeAdded = 0;

    if (!isRet) {
      const growthRate = (inputs.incomeGrowthRate ?? 7) / 100;
      const inflatedIncome = (inputs.annualSavings * 1e5) * Math.pow(1 + growthRate, y);
      incomeAdded = inflatedIncome;

      const totalPreInc = bEq + bDebtFD + bDebtMF + bOther;
      if (totalPreInc > 0) {
        bEq += inflatedIncome * (bEq / totalPreInc);
        const newDebt = inflatedIncome * ((bDebtFD + bDebtMF) / totalPreInc);
        const debtTotal = bDebtFD + bDebtMF;
        if (debtTotal > 0) {
          bDebtFD += newDebt * (bDebtFD / debtTotal);
          const newMf = newDebt * (bDebtMF / debtTotal);
          bDebtMF += newMf;
          principalDbMF += newMf;
        } else {
          bDebtFD += newDebt * 0.5;
          bDebtMF += newDebt * 0.5;
          principalDbMF += newDebt * 0.5;
        }
        bOther += inflatedIncome * (bOther / totalPreInc);
      } else {
        bEq += inflatedIncome;
      }

      const annualTax = calculateGranularTax(inflatedIncome + interestDbFD);
      slabTaxPaid = annualTax;
      let totalOutflow = yearlyExpense + annualTax;
      if (bDebtFD >= totalOutflow) {
        bDebtFD -= totalOutflow;
        dbSourced = totalOutflow;
      } else {
        dbSourced = bDebtFD;
        totalOutflow -= bDebtFD;
        bDebtFD = 0;
        if (bDebtMF >= totalOutflow) {
          bDebtMF -= totalOutflow;
          dbSourced += totalOutflow;
          const prop = bDebtMF > 0 ? principalDbMF / bDebtMF : 1;
          principalDbMF -= totalOutflow * Math.min(1, Math.max(0, prop));
        } else {
          dbSourced += bDebtMF;
          principalDbMF = 0;
          totalOutflow -= bDebtMF;
          bDebtMF = 0;
          if (bOther >= totalOutflow) {
            bOther -= totalOutflow;
            altSourced = totalOutflow;
          } else {
            altSourced = bOther;
            totalOutflow -= bOther;
            bOther = 0;
            const { ltcgTax, ltcgExempted: ex } = calcEquityLTCGDetail(totalOutflow);
            bEq -= totalOutflow + ltcgTax;
            eqSourced = totalOutflow;
            ltcgTaxPaid += ltcgTax;
            ltcgExempted += ex;
          }
        }
      }
    } else {
      // Step 1 – Harvest up to ₹1.25L LTCG exemption from Equity every year
      const harvestTarget = TAX_CONFIG.ltcg.exemptionLimit / TAX_CONFIG.ltcg.assumedGainRatio;
      let harvestSale = 0;
      if (bEq >= harvestTarget) {
        harvestSale = harvestTarget;
        bEq -= harvestSale;
        bDebtMF += harvestSale;
        principalDbMF += harvestSale;
        ltcgExempted += harvestSale * TAX_CONFIG.ltcg.assumedGainRatio;
      }
      eqSourced += harvestSale;

      // Step 2 – Solve for Debt Sourcing and Slab Tax via convergence loop
      let currentSlabTax = calculateGranularTax(interestDbFD);
      let prevTax = -1, dbFdSourced = 0, dbMfSourced = 0, dbMfGainsTaxable = 0, dbMfPrincipalDrawn = 0;
      for (let iter = 0; iter < 5; iter++) {
        if (Math.abs(currentSlabTax - prevTax) < 1) break;
        prevTax = currentSlabTax;
        const totalNeeded = yearlyExpense + currentSlabTax;
        if (bDebtFD >= totalNeeded) {
          dbFdSourced = totalNeeded;
          dbMfSourced = 0;
          dbMfGainsTaxable = 0;
          dbMfPrincipalDrawn = 0;
        } else {
          dbFdSourced = bDebtFD;
          dbMfSourced = Math.min(bDebtMF, totalNeeded - bDebtFD);
          const prop = bDebtMF > 0 ? principalDbMF / bDebtMF : 1;
          dbMfPrincipalDrawn = dbMfSourced * Math.min(1, Math.max(0, prop));
          dbMfGainsTaxable = Math.max(0, dbMfSourced - dbMfPrincipalDrawn);
        }
        currentSlabTax = calculateGranularTax(interestDbFD + dbMfGainsTaxable);
      }
      slabTaxPaid = currentSlabTax;
      dbSourced = dbFdSourced + dbMfSourced;
      bDebtFD -= dbFdSourced;
      bDebtMF -= dbMfSourced;
      principalDbMF -= dbMfPrincipalDrawn;

      // Step 3 – Draw any remaining shortfall from Alts then Equity
      let remainingNeeded = yearlyExpense + slabTaxPaid - dbSourced;
      if (remainingNeeded > 0) {
        if (bOther >= remainingNeeded) {
          bOther -= remainingNeeded;
          altSourced = remainingNeeded;
        } else {
          altSourced = bOther;
          remainingNeeded -= bOther;
          bOther = 0;
          const { ltcgTax, ltcgExempted: ex } = calcEquityLTCGDetail(remainingNeeded);
          bEq -= remainingNeeded + ltcgTax;
          eqSourced += remainingNeeded;
          ltcgTaxPaid += ltcgTax;
          ltcgExempted += ex;
        }
      }
    }

    // ── Guard against negative balances ──────────────────────
    if (bEq < 0 || bDebtFD < 0 || bDebtMF < 0 || bOther < 0) {
      bEq = Math.max(0, bEq);
      bDebtFD = Math.max(0, bDebtFD);
      bDebtMF = Math.max(0, bDebtMF);
      bOther = Math.max(0, bOther);
      if (runOutAge === null && age >= inputs.retirementAge) runOutAge = age;
    }

    records.push({
      Year: baseYear + y,
      Age: age,
      Expense: yearlyExpense,
      Balance: bEq + bDebtFD + bDebtMF + bOther,
      Equity: bEq,
      Debt: bDebtFD + bDebtMF,
      DebtFD: bDebtFD,
      DebtMF: bDebtMF,
      Other: bOther,
      Shock: illHit,
      IncomeAdded: incomeAdded,
      EqSourced: eqSourced,
      DbSourced: dbSourced,
      AltSourced: altSourced,
      LTCGExempted: ltcgExempted,
      LTCGTaxPaid: ltcgTaxPaid,
      SlabTaxPaid: slabTaxPaid,
      RebalancedEqSold: rebalEqSold,
      RebalancedDbReinvested: rebalDbReinvested,
      RebalancedTaxPaid: rebalTaxPaid,
      Bucket1: recB1,
      Bucket2: recB2,
      Bucket3: recB3,
      rEqUsed: rEq,
      inflationUsed: inflationRate,
    });
  }

  return { records, outAge: runOutAge ?? inputs.endAge };
}

// ── V0.4 Deterministic Solvency Optimizer ───────────────────
export function optimizeRebalancingTargets(
  inputs: SimulationInputs,
  stressParams: { mktReturn: number; illFreq: number; illAmt: number },
  enableStress: boolean
): OptimizedStrategy {
  const mktVal = enableStress ? stressParams.mktReturn : 12;
  const illF = enableStress ? stressParams.illFreq : 999;
  const illA = enableStress ? stressParams.illAmt : 0;

  const baseResult = runSimulation(mktVal, inputs, illF, illA, true);
  const baseTax = baseResult.records.reduce((sum, r) => sum + r.LTCGTaxPaid + r.SlabTaxPaid, 0);

  let bestSolvency = baseResult.outAge;
  let bestTax = baseTax;
  let bestPhase1 = inputs.phase1Alloc;
  let bestPhase2 = inputs.phase2Alloc;
  let bestPhase3 = inputs.phase3Alloc;
  let bestRebalanceYears = inputs.rebalanceYears ?? 5;

  const STEPS = [10, 20, 30, 40, 50, 60, 70, 80];
  const WINDOWS = [3, 5, 7];

  for (const w of WINDOWS) {
    for (const eqP1 of STEPS) {
      const dbP1 = Math.min(90 - eqP1, 80);
      for (const eqP2 of STEPS) {
        if (eqP2 > eqP1) continue;
        const dbP2 = Math.min(90 - eqP2, 80);
        for (const eqP3 of STEPS) {
          if (eqP3 > eqP2) continue;
          const dbP3 = Math.min(90 - eqP3, 80);
          const result = runSimulation(mktVal, {
            ...inputs,
            rebalanceYears: w,
            phase1Alloc: { equity: eqP1, debt: dbP1 },
            phase2Alloc: { equity: eqP2, debt: dbP2 },
            phase3Alloc: { equity: eqP3, debt: dbP3 },
          }, illF, illA, true);
          const totalTax = result.records.reduce((sum, r) => sum + r.LTCGTaxPaid + r.SlabTaxPaid, 0);
          if (result.outAge > bestSolvency || (result.outAge === bestSolvency && totalTax < bestTax)) {
            bestSolvency = result.outAge;
            bestTax = totalTax;
            bestPhase1 = { equity: eqP1, debt: dbP1 };
            bestPhase2 = { equity: eqP2, debt: dbP2 };
            bestPhase3 = { equity: eqP3, debt: dbP3 };
            bestRebalanceYears = w;
          }
        }
      }
    }
  }

  return {
    phase1Alloc: bestPhase1,
    phase2Alloc: bestPhase2,
    phase3Alloc: bestPhase3,
    rebalanceYears: bestRebalanceYears,
    solvencyAge: bestSolvency,
    improved: bestSolvency > baseResult.outAge || (bestSolvency === baseResult.outAge && bestTax < baseTax),
  };
}
