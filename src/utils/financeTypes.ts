// ============================================================
// FinPlan Suite – Shared Financial Engine Types
// ============================================================

export interface HistoricalDataRecord {
  Year: number;
  Sensex: number;
  USD_INR: number;
  Gold: number;
  Property: number;
  Sensex_Rebased: number;
  USD_INR_Rebased: number;
  Gold_Rebased: number;
  Property_Rebased: number;
}

export interface SimulationRecord {
  Year: number;
  Age: number;
  Expense: number;
  Balance: number;
  Equity: number;
  Debt: number;
  DebtFD: number;         // Fixed Deposit balance
  DebtMF: number;         // Debt Mutual Fund balance
  Other: number;          // Gold/Silver
  Shock: number;
  IncomeAdded: number;    // Annual income added (pre-retirement years only)

  // V0.4 – Tax-Aware Decumulation Ledger Fields
  EqSourced: number;      // Equity drawn this year (post-retirement)
  DbSourced: number;      // Debt drawn this year (post-retirement)
  AltSourced: number;     // Alts drawn this year (post-retirement)
  LTCGExempted: number;   // Gain shielded by ₹1.25L annual LTCG exemption
  LTCGTaxPaid: number;    // LTCG tax actually paid (12.5% on excess)
  SlabTaxPaid: number;    // Income/slab tax on interest this year

  // Rebalancing details
  RebalancedEqSold: number;
  RebalancedDbReinvested: number;
  RebalancedTaxPaid: number;

  // V2.0 – Dynamic ALTS Bucket Allocations & Audit Fields
  Bucket1?: number;       // Liquid LDI target debt folio
  Bucket2?: number;       // Pfau-Kitces transition core
  Bucket3?: number;       // High-Octane compounder
  rEqUsed?: number;       // Equity return used in this year
  inflationUsed?: number; // General inflation used in this year
}

export interface PhaseAllocation {
  equity: number;
  debt: number;
}

export interface SimulationInputs {
  currentAge: number;
  retirementAge: number;
  endAge: number;
  domesticEquity: number;
  intlEquity: number;
  fdAssets: number;             // Fixed Deposits in ₹ Lakhs
  debtMfAssets: number;         // Debt Mutual Funds in ₹ Lakhs
  goldAssets: number;
  silverAssets: number;
  annualSavings: number;        // Annual savings in ₹ Lakhs (pre-retirement)
  incomeGrowthRate: number;     // % per year
  monthlyExpenses: number;
  medicalInsurance: number;
  rebalanceYears: number;       // Transition staging window in years (1 to 7)
  phase1Alloc: PhaseAllocation;
  phase2Alloc: PhaseAllocation;
  phase3Alloc: PhaseAllocation;

  // V2.0 Inputs
  macroRegime?: 'india' | 'china' | 'japan';
  runMode?: 'forecast' | 'historical';
  historicalStartYear?: number;
  altsEnabled?: boolean;
}

export interface OptimizedStrategy {
  phase1Alloc: PhaseAllocation;
  phase2Alloc: PhaseAllocation;
  phase3Alloc: PhaseAllocation;
  rebalanceYears: number;       // Optimized rebalancing window
  solvencyAge: number;
  improved: boolean;            // true if better than manual
}
