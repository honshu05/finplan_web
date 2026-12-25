// ============================================================
// FinPlan Suite – Tax Regime Configuration (FY 2025-26 New Regime)
// Single source of truth for slab rates, LTCG rules & year bounds
// ============================================================

export interface TaxSlab {
  above: number;
  maxWidth: number;
  rate: number;
}

export interface SurchargeTier {
  above: number;
  rate: number;
}

export const TAX_CONFIG = {
  regimeLabel: 'FY 2025-26 New Regime (Budget 2025)',
  standardDeduction: 75_000,   // ₹75,000 for salaried / pensioners
  rebate87ALimit: 1_200_000,   // Income ≤ ₹12L → effective tax = 0
  cessRate: 0.04,              // 4% Health & Education Cess

  slabs: [
    { above:   400_000, maxWidth:  400_000, rate: 0.05 }, // 4–8L:   5%
    { above:   800_000, maxWidth:  400_000, rate: 0.10 }, // 8–12L:  10%
    { above: 1_200_000, maxWidth:  400_000, rate: 0.15 }, // 12–16L: 15%
    { above: 1_600_000, maxWidth:  400_000, rate: 0.20 }, // 16–20L: 20%
    { above: 2_000_000, maxWidth:  400_000, rate: 0.25 }, // 20–24L: 25%
    { above: 2_400_000, maxWidth: Infinity, rate: 0.30 }, // >24L:   30%
  ] as readonly TaxSlab[],

  incomeSurcharges: [
    { above: 50_000_000, rate: 0.37 }, // >5Cr
    { above: 20_000_000, rate: 0.25 }, // >2Cr
    { above: 10_000_000, rate: 0.15 }, // >1Cr
    { above:  5_000_000, rate: 0.10 }, // >50L
  ] as readonly SurchargeTier[],

  ltcg: {
    assumedGainRatio: 0.7,     // Conservative: 70% of withdrawal is LTCG
    exemptionLimit: 125_000,   // ₹1.25L annual exemption
    baseRate: 0.125,           // 12.5% on taxable excess
    surcharges: [
      { above: 10_000_000, rate: 0.15 }, // >1Cr (also covers >2Cr, >5Cr)
      { above:  5_000_005, rate: 0.10 }, // >50L (preserves legacy threshold)
    ] as readonly SurchargeTier[],
  },

  defaultHistoricalStartYear: 1980,
  defaultHistoricalEndYear: 2026,
  defaultHistoricalFallbackStart: 1986,
} as const;

function lookupSurcharge(amount: number, tiers: readonly SurchargeTier[]): number {
  for (const tier of tiers) {
    if (amount > tier.above) return tier.rate;
  }
  return 0;
}

export function calculateGranularTax(taxableIncome: number): number {
  const income = Math.max(0, taxableIncome - TAX_CONFIG.standardDeduction);
  if (income <= TAX_CONFIG.rebate87ALimit) return 0;

  let tax = 0;
  for (const slab of TAX_CONFIG.slabs) {
    if (income > slab.above) {
      tax += Math.min(income - slab.above, slab.maxWidth) * slab.rate;
    }
  }

  const surchargeRate = lookupSurcharge(income, TAX_CONFIG.incomeSurcharges);
  return tax * (1 + surchargeRate) * (1 + TAX_CONFIG.cessRate);
}

/** Returns { ltcgTax, ltcgExempted } for a given equity withdrawal */
export function calcEquityLTCGDetail(withdrawalAmount: number): {
  ltcgTax: number;
  ltcgExempted: number;
} {
  const { assumedGainRatio, exemptionLimit, baseRate, surcharges } = TAX_CONFIG.ltcg;
  const gainPortion = withdrawalAmount * assumedGainRatio;
  const ltcgExempted = Math.min(gainPortion, exemptionLimit);
  const taxableGain = Math.max(0, gainPortion - exemptionLimit);

  const surchargeRate = lookupSurcharge(gainPortion, surcharges);
  const ltcgTax = taxableGain * baseRate * (1 + surchargeRate) * (1 + TAX_CONFIG.cessRate);
  return { ltcgTax, ltcgExempted };
}

/** Legacy wrapper kept for rebalancing events */
export function calculateEquityLTCG(withdrawalAmount: number): number {
  return calcEquityLTCGDetail(withdrawalAmount).ltcgTax;
}

/** Derive min/max historical years from loaded CSV records, falling back to config defaults */
export function getHistoricalYearBounds(historicalData?: Array<{ Year: number }>): {
  minYear: number;
  maxYear: number;
} {
  if (!historicalData || historicalData.length === 0) {
    return {
      minYear: TAX_CONFIG.defaultHistoricalStartYear,
      maxYear: TAX_CONFIG.defaultHistoricalEndYear,
    };
  }
  let minYear = historicalData[0].Year;
  let maxYear = historicalData[0].Year;
  for (let i = 1; i < historicalData.length; i++) {
    const yr = historicalData[i].Year;
    if (yr < minYear) minYear = yr;
    if (yr > maxYear) maxYear = yr;
  }
  return { minYear, maxYear };
}
