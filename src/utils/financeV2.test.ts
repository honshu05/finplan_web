/// <reference types="node" />
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TAX_CONFIG,
  calcEquityLTCGDetail,
  calculateGranularTax,
  getHistoricalYearBounds,
  optimizeRebalancingTargets,
  runSimulation,
} from './financeV2.ts';
import type { HistoricalDataRecord, SimulationInputs } from './financeV2.ts';

function makeBaseInputs(overrides: Partial<SimulationInputs> = {}): SimulationInputs {
  return {
    currentAge: 40,
    retirementAge: 55,
    endAge: 85,
    domesticEquity: 120, // ₹ Lakhs
    intlEquity: 30,
    fdAssets: 40,
    debtMfAssets: 40,
    goldAssets: 20,
    silverAssets: 5,
    annualSavings: 12,
    incomeGrowthRate: 7,
    monthlyExpenses: 1.0,
    medicalInsurance: 0.5,
    rebalanceYears: 5,
    phase1Alloc: { equity: 60, debt: 30 },
    phase2Alloc: { equity: 40, debt: 50 },
    phase3Alloc: { equity: 20, debt: 70 },
    macroRegime: 'india',
    runMode: 'forecast',
    altsEnabled: false,
    ...overrides,
  };
}

test('runSimulation forecast is deterministic with explicit baseYear and produces finite non-negative balances', () => {
  const inputs = makeBaseInputs();
  const baseYear = 2026;
  const runA = runSimulation(12, inputs, 999, 0, false, undefined, baseYear);
  const runB = runSimulation(12, inputs, 999, 0, false, undefined, baseYear);

  assert.equal(runA.records.length, inputs.endAge - inputs.currentAge + 1);
  assert.equal(runA.records[0].Year, baseYear);
  assert.equal(runA.records[runA.records.length - 1].Year, baseYear + (inputs.endAge - inputs.currentAge));
  assert.deepEqual(runA, runB);

  for (const rec of runA.records) {
    assert.ok(Number.isFinite(rec.Balance), `Balance not finite at age ${rec.Age}`);
    assert.ok(rec.Balance >= 0, `Balance negative at age ${rec.Age}`);
    assert.ok(rec.Equity >= 0 && rec.DebtFD >= 0 && rec.DebtMF >= 0 && rec.Other >= 0);
  }
  assert.ok(runA.outAge >= inputs.retirementAge && runA.outAge <= inputs.endAge);
});

test('runSimulation handles zero/minimal assets edge case without NaN or negative balances', () => {
  const inputs = makeBaseInputs({
    currentAge: 60,
    retirementAge: 60,
    endAge: 70,
    domesticEquity: 0,
    intlEquity: 0,
    fdAssets: 0,
    debtMfAssets: 0,
    goldAssets: 0,
    silverAssets: 0,
    annualSavings: 0,
    monthlyExpenses: 0.5,
  });

  const result = runSimulation(10, inputs, 999, 0, false, undefined, 2026);
  assert.equal(result.records.length, 11);
  for (const rec of result.records) {
    assert.ok(Number.isFinite(rec.Balance));
    assert.ok(rec.Balance >= 0);
    assert.ok(Number.isFinite(rec.Expense));
  }
  assert.equal(result.outAge, 60);
});

test('tax calculations respect FY 2025-26 exemption boundaries and monotonicity', () => {
  // Income after ₹75k standard deduction <= ₹12L → zero tax via Section 87A
  assert.equal(calculateGranularTax(0), 0);
  assert.equal(calculateGranularTax(TAX_CONFIG.standardDeduction + TAX_CONFIG.rebate87ALimit), 0);

  const incomes = [1_300_000, 1_600_000, 2_000_000, 3_000_000, 6_000_000, 12_000_000, 25_000_000, 60_000_000];
  let prevTax = 0;
  for (const inc of incomes) {
    const tax = calculateGranularTax(inc);
    assert.ok(tax > prevTax, `Expected tax(${inc}) > ${prevTax}, got ${tax}`);
    prevTax = tax;
  }

  // LTCG exemption boundary: gain = 70% of withdrawal
  const exactExemptWithdrawal = TAX_CONFIG.ltcg.exemptionLimit / TAX_CONFIG.ltcg.assumedGainRatio;
  const atBoundary = calcEquityLTCGDetail(exactExemptWithdrawal);
  assert.equal(atBoundary.ltcgTax, 0);
  assert.ok(Math.abs(atBoundary.ltcgExempted - TAX_CONFIG.ltcg.exemptionLimit) < 1e-6);

  const aboveBoundary = calcEquityLTCGDetail(exactExemptWithdrawal + 100_000);
  assert.ok(aboveBoundary.ltcgTax > 0);
  assert.equal(aboveBoundary.ltcgExempted, TAX_CONFIG.ltcg.exemptionLimit);
});

test('rebalancing enabled vs disabled produces valid records and triggers glide sales when enabled', () => {
  const inputs = makeBaseInputs({
    currentAge: 50,
    retirementAge: 55,
    endAge: 85,
    domesticEquity: 200,
    intlEquity: 50,
    fdAssets: 10,
    debtMfAssets: 10,
    goldAssets: 5,
    silverAssets: 0,
    phase1Alloc: { equity: 40, debt: 50 },
  });

  const disabled = runSimulation(12, inputs, 999, 0, false, undefined, 2026);
  const enabled = runSimulation(12, inputs, 999, 0, true, undefined, 2026);

  assert.equal(disabled.records.length, enabled.records.length);
  const disabledSold = disabled.records.reduce((s, r) => s + r.RebalancedEqSold, 0);
  const enabledSold = enabled.records.reduce((s, r) => s + r.RebalancedEqSold, 0);

  assert.equal(disabledSold, 0);
  assert.ok(enabledSold > 0, 'Expected glide-path rebalancing to sell equity');
  for (const rec of enabled.records) {
    assert.ok(Number.isFinite(rec.Balance) && rec.Balance >= 0);
  }
});

test('historical mode derives year bounds dynamically from mock CSV records', () => {
  const mockCsv: HistoricalDataRecord[] = [
    { Year: 2000, Sensex: 5000, USD_INR: 45, Gold: 4500, Property: 100, Sensex_Rebased: 100, USD_INR_Rebased: 100, Gold_Rebased: 100, Property_Rebased: 100 },
    { Year: 2001, Sensex: 5500, USD_INR: 47, Gold: 4800, Property: 105, Sensex_Rebased: 110, USD_INR_Rebased: 104, Gold_Rebased: 107, Property_Rebased: 105 },
    { Year: 2002, Sensex: 6600, USD_INR: 48, Gold: 5200, Property: 112, Sensex_Rebased: 132, USD_INR_Rebased: 107, Gold_Rebased: 116, Property_Rebased: 112 },
  ];

  assert.deepEqual(getHistoricalYearBounds([]), {
    minYear: TAX_CONFIG.defaultHistoricalStartYear,
    maxYear: TAX_CONFIG.defaultHistoricalEndYear,
  });
  assert.deepEqual(getHistoricalYearBounds(mockCsv), { minYear: 2000, maxYear: 2002 });

  const inputs = makeBaseInputs({
    currentAge: 55,
    retirementAge: 55,
    endAge: 60,
    runMode: 'historical',
    historicalStartYear: 2001,
  });

  const result = runSimulation(12, inputs, 999, 0, false, mockCsv, 2026);
  assert.equal(result.records.length, 6);
  // Year 2001 vs 2000 Sensex return = (5500/5000) - 1 = 0.10
  assert.ok(Math.abs((result.records[0].rEqUsed ?? 0) - 0.10) < 1e-9);
  // Year 2002 vs 2001 Sensex return = (6600/5500) - 1 = 0.20
  assert.ok(Math.abs((result.records[1].rEqUsed ?? 0) - 0.20) < 1e-9);
  for (const rec of result.records) {
    assert.ok(Number.isFinite(rec.Balance) && rec.Balance >= 0);
  }
});

test('optimizeRebalancingTargets returns valid phase allocations and rebalance window', () => {
  const inputs = makeBaseInputs({
    currentAge: 50,
    retirementAge: 55,
    endAge: 85,
  });

  const strategy = optimizeRebalancingTargets(
    inputs,
    { mktReturn: 10, illFreq: 10, illAmt: 5 },
    false
  );

  for (const phase of [strategy.phase1Alloc, strategy.phase2Alloc, strategy.phase3Alloc]) {
    assert.ok(phase.equity >= 0 && phase.debt >= 0);
    assert.ok(phase.equity + phase.debt <= 100, `Invalid allocation: ${JSON.stringify(phase)}`);
  }
  assert.ok([3, 5, 7, inputs.rebalanceYears].includes(strategy.rebalanceYears));
  assert.ok(strategy.solvencyAge >= inputs.retirementAge && strategy.solvencyAge <= inputs.endAge);
  assert.equal(typeof strategy.improved, 'boolean');
});
