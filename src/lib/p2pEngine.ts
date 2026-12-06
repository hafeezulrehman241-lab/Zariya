export type UserRole = 'borrower' | 'lender';

export type EmploymentType =
  | 'salaried_verified'
  | 'business_registered'
  | 'freelancer_remittance'
  | 'self_employed_informal';

export type RiskTier = 'A' | 'B' | 'C' | 'D';

export type KiborTenor = '3M' | '6M' | '12M';

export interface KiborConfig {
  tenor: KiborTenor;
  ratePct: number;
  servicingFeePct: number;
  originationFeePct: number;
}

export interface BorrowerRiskProfile {
  monthlyIncomePKR: number;
  existingMonthlyDebtPKR: number;
  employmentType: EmploymentType;
  cleanHistoryMonths: number; // 0 to 36 months of clean utility/wallet/repayment track record
  peerCircleVouches: number; // 0 to 3 verified community co-guarantors
  requestedAmountPKR: number;
  tenureMonths: number; // 3 to 24 months
}

export interface FactorScore {
  id: string;
  label: string;
  weightPct: number;
  rawScore: number; // 0..100
  weightedPoints: number;
  detail: string;
}

export interface RiskAssessment {
  totalScore: number; // 0..100 rounded to 1 decimal
  tier: RiskTier;
  tierLabel: string;
  eligible: boolean;
  maxApprovedLimitPKR: number;
  requestedAmountPKR: number;
  effectiveLoanPKR: number;
  kiborRatePct: number;
  baseRiskPremiumPct: number;
  peerCircleDiscountPct: number;
  netRiskPremiumPct: number;
  finalAprPct: number;
  monthlyInstallmentPKR: number;
  totalRepayablePKR: number;
  totalMarkupPKR: number;
  originationFeePKR: number;
  currentDtiPct: number;
  projectedDtiPct: number;
  factors: FactorScore[];
  rejectionReasons: string[];
}

export interface AmortizationRow {
  month: number;
  openingBalancePKR: number;
  installmentPKR: number;
  principalPKR: number;
  markupPKR: number;
  closingBalancePKR: number;
  cumulativePrincipalPKR: number;
  cumulativeMarkupPKR: number;
}

export interface LoanListing {
  id: string;
  borrowerName: string;
  borrowerCity: string;
  purpose: string;
  category: 'Solar & Energy' | 'Small Business' | 'Education & Skills' | 'Healthcare' | 'Agri & Equipment';
  amountPKR: number;
  fundedPKR: number;
  tenureMonths: number;
  tier: Exclude<RiskTier, 'D'>;
  trustScore: number;
  kiborRatePct: number;
  riskPremiumPct: number;
  aprPct: number;
  peerCircleVouches: number;
  lendersCount: number;
  createdAt: string;
  isUserCreated?: boolean;
}

export interface LenderInvestment {
  id: string;
  loanId: string;
  borrowerName: string;
  purpose: string;
  tier: Exclude<RiskTier, 'D'>;
  slicePKR: number;
  aprPct: number;
  tenureMonths: number;
  monthlyCashflowPKR: number;
  projectedProfitPKR: number;
  investedAt: string;
}

export interface SliceProjection {
  slicePKR: number;
  monthlyCashflowPKR: number;
  totalReturnPKR: number;
  grossProfitPKR: number;
  servicingFeePKR: number;
  netProfitPKR: number;
  netAnnualYieldPct: number;
  spreadOverKiborPct: number;
}

export interface MonteCarloBin {
  label: string;
  minReturnPct: number;
  maxReturnPct: number;
  count: number;
}

export interface MonteCarloSummary {
  trials: number;
  expectedYieldPct: number;
  p10YieldPct: number;
  p50YieldPct: number;
  p90YieldPct: number;
  bins: MonteCarloBin[];
}

export const MAX_LOAN_LIMIT_PKR = 500_000;
export const MIN_LOAN_LIMIT_PKR = 10_000;
export const MIN_LENDER_SLICE_PKR = 5_000;
export const MAX_DTI_THRESHOLD_PCT = 45;

export const DEFAULT_KIBOR_TENORS: Record<KiborTenor, number> = {
  '3M': 11.4,
  '6M': 11.75,
  '12M': 12.1,
};

export const TIER_POLICIES: Record<
  RiskTier,
  {
    label: string;
    minScore: number;
    maxLimitPKR: number;
    basePremiumPct: number;
    defaultProbPct: number;
  }
> = {
  A: {
    label: 'Tier A · Prime Peer',
    minScore: 80,
    maxLimitPKR: 500_000,
    basePremiumPct: 1.5,
    defaultProbPct: 1.2,
  },
  B: {
    label: 'Tier B · Strong Peer',
    minScore: 65,
    maxLimitPKR: 350_000,
    basePremiumPct: 3.25,
    defaultProbPct: 3.1,
  },
  C: {
    label: 'Tier C · Moderate Peer',
    minScore: 50,
    maxLimitPKR: 200_000,
    basePremiumPct: 5.5,
    defaultProbPct: 6.4,
  },
  D: {
    label: 'Tier D · Declined / Manual Review',
    minScore: 0,
    maxLimitPKR: 0,
    basePremiumPct: 0,
    defaultProbPct: 14.0,
  },
};

export const EMPLOYMENT_LABELS: Record<EmploymentType, string> = {
  salaried_verified: 'Salaried (Verified Payroll)',
  business_registered: 'Registered SME / Trader',
  freelancer_remittance: 'Export Freelancer (PRC / Remittance)',
  self_employed_informal: 'Self-Employed (Bank Statement)',
};

export function formatPKR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `PKR ${safe.toLocaleString('en-US')}`;
}

export function validateCNIC(cnic: string): boolean {
  return /^\d{5}-\d{7}-\d$/.test(cnic.trim());
}

export function formatCNICInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 13);
  if (digits.length <= 5) return digits;
  if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

export function calculateMonthlyInstallment(
  principalPKR: number,
  annualRatePct: number,
  tenureMonths: number
): number {
  if (principalPKR <= 0 || tenureMonths <= 0) return 0;
  const r = annualRatePct / 100 / 12;
  if (r <= 0) return principalPKR / tenureMonths;
  const factor = Math.pow(1 + r, tenureMonths);
  return (principalPKR * r * factor) / (factor - 1);
}

export function generateAmortizationSchedule(
  principalPKR: number,
  annualRatePct: number,
  tenureMonths: number
): AmortizationRow[] {
  if (principalPKR <= 0 || tenureMonths <= 0) return [];
  const monthlyRate = annualRatePct / 100 / 12;
  const baseEmi = calculateMonthlyInstallment(principalPKR, annualRatePct, tenureMonths);

  const rows: AmortizationRow[] = [];
  let balance = principalPKR;
  let cumPrincipal = 0;
  let cumMarkup = 0;

  for (let month = 1; month <= tenureMonths; month++) {
    const opening = balance;
    const markup = opening * monthlyRate;
    let principal = baseEmi - markup;
    let installment = baseEmi;

    // Final month reconciliation so closing balance settles cleanly at 0 PKR
    if (month === tenureMonths || principal > opening) {
      principal = opening;
      installment = principal + markup;
    }

    balance = Math.max(0, opening - principal);
    cumPrincipal += principal;
    cumMarkup += markup;

    rows.push({
      month,
      openingBalancePKR: Math.round(opening),
      installmentPKR: Math.round(installment),
      principalPKR: Math.round(principal),
      markupPKR: Math.round(markup),
      closingBalancePKR: Math.round(balance),
      cumulativePrincipalPKR: Math.round(cumPrincipal),
      cumulativeMarkupPKR: Math.round(cumMarkup),
    });
  }

  return rows;
}

export function evaluateCreditRisk(
  profile: BorrowerRiskProfile,
  kiborRatePct: number,
  originationFeePct = 0.5
): RiskAssessment {
  const safeIncome = Math.max(0, profile.monthlyIncomePKR);
  const safeDebt = Math.max(0, profile.existingMonthlyDebtPKR);
  const clampedRequest = Math.min(
    MAX_LOAN_LIMIT_PKR,
    Math.max(MIN_LOAN_LIMIT_PKR, Math.round(profile.requestedAmountPKR))
  );
  const safeTenure = Math.min(24, Math.max(3, Math.round(profile.tenureMonths)));
  const safeHistory = Math.min(36, Math.max(0, Math.round(profile.cleanHistoryMonths)));
  const safeVouches = Math.min(3, Math.max(0, Math.round(profile.peerCircleVouches)));

  // 1. Existing Debt-to-Income Ratio (Weight 30%)
  const currentDtiPct = safeIncome > 0 ? (safeDebt / safeIncome) * 100 : 100;
  const dtiRawScore =
    safeIncome <= 0
      ? 0
      : currentDtiPct <= 15
        ? 100
        : currentDtiPct >= 55
          ? 0
          : Math.round(((55 - currentDtiPct) / 40) * 100);

  // 2. Verified Monthly Income & Employment Stability (Weight 25%)
  const employmentBase: Record<EmploymentType, number> = {
    salaried_verified: 92,
    business_registered: 84,
    freelancer_remittance: 82,
    self_employed_informal: 64,
  };
  const incomeTierBonus =
    safeIncome >= 200_000
      ? 10
      : safeIncome >= 120_000
        ? 6
        : safeIncome >= 75_000
          ? 2
          : safeIncome >= 45_000
            ? -8
            : -28;
  const incomeStabilityRaw = Math.max(
    0,
    Math.min(100, employmentBase[profile.employmentType] + incomeTierBonus)
  );

  // 3. Repayment & Digital Footprint Track Record (Weight 20%)
  const historyRaw = Math.min(100, Math.round((safeHistory / 24) * 100));

  // 4. Community Peer Circle Vouching (Weight 15%) — Zariya differentiator
  const vouchScoreMap = [40, 68, 86, 100];
  const vouchRaw = vouchScoreMap[safeVouches] ?? 40;

  // 5. Loan-to-Annual-Income Discipline (Weight 10%)
  const annualIncome = safeIncome * 12;
  const loanToAnnualPct = annualIncome > 0 ? (clampedRequest / annualIncome) * 100 : 100;
  const disciplineRaw =
    annualIncome <= 0
      ? 0
      : loanToAnnualPct <= 15
        ? 100
        : loanToAnnualPct >= 60
          ? 15
          : Math.round(100 - ((loanToAnnualPct - 15) / 45) * 85);

  const factors: FactorScore[] = [
    {
      id: 'dti',
      label: 'Debt-to-Income Ratio',
      weightPct: 30,
      rawScore: dtiRawScore,
      weightedPoints: Number((dtiRawScore * 0.3).toFixed(1)),
      detail: `${currentDtiPct.toFixed(1)}% existing monthly obligations`,
    },
    {
      id: 'income',
      label: 'Income & Employment Stability',
      weightPct: 25,
      rawScore: incomeStabilityRaw,
      weightedPoints: Number((incomeStabilityRaw * 0.25).toFixed(1)),
      detail: `${formatPKR(safeIncome)}/mo · ${EMPLOYMENT_LABELS[profile.employmentType]}`,
    },
    {
      id: 'history',
      label: 'Digital Repayment Track Record',
      weightPct: 20,
      rawScore: historyRaw,
      weightedPoints: Number((historyRaw * 0.2).toFixed(1)),
      detail: `${safeHistory} months clean bill & wallet history`,
    },
    {
      id: 'vouch',
      label: 'Peer Circle Vouching',
      weightPct: 15,
      rawScore: vouchRaw,
      weightedPoints: Number((vouchRaw * 0.15).toFixed(1)),
      detail:
        safeVouches === 0
          ? 'No community co-guarantors'
          : `${safeVouches} verified Peer Circle voucher${safeVouches > 1 ? 's' : ''}`,
    },
    {
      id: 'discipline',
      label: 'Loan-to-Annual-Income Ratio',
      weightPct: 10,
      rawScore: disciplineRaw,
      weightedPoints: Number((disciplineRaw * 0.1).toFixed(1)),
      detail: `${loanToAnnualPct.toFixed(1)}% of annual income requested`,
    },
  ];

  const totalScore = Number(
    factors.reduce((sum, item) => sum + item.weightedPoints, 0).toFixed(1)
  );

  // Determine Risk Tier
  let tier: RiskTier = 'D';
  if (totalScore >= TIER_POLICIES.A.minScore) tier = 'A';
  else if (totalScore >= TIER_POLICIES.B.minScore) tier = 'B';
  else if (totalScore >= TIER_POLICIES.C.minScore) tier = 'C';

  const policy = TIER_POLICIES[tier];

  // Peer Circle discount reduces minimal risk premium by 0.25% per verified voucher (max 0.75%)
  const peerCircleDiscountPct =
    tier === 'D' ? 0 : Number(Math.min(0.75, safeVouches * 0.25).toFixed(2));
  const netRiskPremiumPct =
    tier === 'D'
      ? 0
      : Number(Math.max(0.75, policy.basePremiumPct - peerCircleDiscountPct).toFixed(2));
  const finalAprPct =
    tier === 'D' ? 0 : Number((kiborRatePct + netRiskPremiumPct).toFixed(2));

  // Affordability ceiling: proposed total monthly debt <= 45% of monthly income
  const maxAllowedMonthlyPayment = Math.max(
    0,
    safeIncome * (MAX_DTI_THRESHOLD_PCT / 100) - safeDebt
  );
  let affordabilityCapPKR = 0;
  if (tier !== 'D' && maxAllowedMonthlyPayment > 0) {
    const monthlyRate = finalAprPct / 100 / 12;
    const pvFactor =
      monthlyRate > 0
        ? (1 - Math.pow(1 + monthlyRate, -safeTenure)) / monthlyRate
        : safeTenure;
    const rawAffordable = maxAllowedMonthlyPayment * pvFactor;
    affordabilityCapPKR = Math.floor(rawAffordable / 5_000) * 5_000;
  }

  const maxApprovedLimitPKR =
    tier === 'D'
      ? 0
      : Math.min(MAX_LOAN_LIMIT_PKR, policy.maxLimitPKR, affordabilityCapPKR);

  const rejectionReasons: string[] = [];
  if (safeIncome < 40_000) {
    rejectionReasons.push('Minimum verified monthly income of PKR 40,000 is required.');
  }
  if (currentDtiPct > MAX_DTI_THRESHOLD_PCT) {
    rejectionReasons.push(
      `Existing debt-to-income (${currentDtiPct.toFixed(1)}%) exceeds the ${MAX_DTI_THRESHOLD_PCT}% safety cap.`
    );
  }
  if (tier === 'D') {
    rejectionReasons.push(
      `Zariya Trust Score (${totalScore}/100) is below the automated eligibility minimum of 50.`
    );
  }
  if (profile.requestedAmountPKR > MAX_LOAN_LIMIT_PKR) {
    rejectionReasons.push(
      `Requested amount exceeds Zariya's hard platform ceiling of ${formatPKR(MAX_LOAN_LIMIT_PKR)}.`
    );
  }
  if (tier !== 'D' && maxApprovedLimitPKR < MIN_LOAN_LIMIT_PKR) {
    rejectionReasons.push(
      'Remaining monthly debt capacity cannot support the PKR 10,000 minimum loan size.'
    );
  }

  const eligible =
    tier !== 'D' &&
    safeIncome >= 40_000 &&
    currentDtiPct <= MAX_DTI_THRESHOLD_PCT &&
    maxApprovedLimitPKR >= MIN_LOAN_LIMIT_PKR;

  const effectiveLoanPKR = eligible
    ? Math.min(clampedRequest, maxApprovedLimitPKR)
    : 0;

  const monthlyInstallmentPKR = eligible
    ? Math.round(calculateMonthlyInstallment(effectiveLoanPKR, finalAprPct, safeTenure))
    : 0;

  const schedule = eligible
    ? generateAmortizationSchedule(effectiveLoanPKR, finalAprPct, safeTenure)
    : [];
  const totalMarkupPKR = schedule.reduce((sum, r) => sum + r.markupPKR, 0);
  const totalRepayablePKR = effectiveLoanPKR + totalMarkupPKR;
  const originationFeePKR = eligible
    ? Math.round((effectiveLoanPKR * originationFeePct) / 100)
    : 0;

  const projectedDtiPct =
    safeIncome > 0
      ? Number((((safeDebt + monthlyInstallmentPKR) / safeIncome) * 100).toFixed(1))
      : 100;

  if (eligible && clampedRequest > maxApprovedLimitPKR) {
    rejectionReasons.push(
      `Requested ${formatPKR(clampedRequest)} exceeds your tier/affordability limit; auto-adjusted to ${formatPKR(maxApprovedLimitPKR)}.`
    );
  }

  return {
    totalScore,
    tier,
    tierLabel: policy.label,
    eligible,
    maxApprovedLimitPKR,
    requestedAmountPKR: clampedRequest,
    effectiveLoanPKR,
    kiborRatePct,
    baseRiskPremiumPct: policy.basePremiumPct,
    peerCircleDiscountPct,
    netRiskPremiumPct,
    finalAprPct,
    monthlyInstallmentPKR,
    totalRepayablePKR,
    totalMarkupPKR,
    originationFeePKR,
    currentDtiPct: Number(currentDtiPct.toFixed(1)),
    projectedDtiPct,
    factors,
    rejectionReasons,
  };
}

export function calculateLenderSliceReturn(
  slicePKR: number,
  annualRatePct: number,
  tenureMonths: number,
  kiborRatePct: number,
  servicingFeePct = 0.25
): SliceProjection {
  const safeSlice = Math.max(0, Math.round(slicePKR));
  const schedule = generateAmortizationSchedule(safeSlice, annualRatePct, tenureMonths);
  const grossProfitPKR = schedule.reduce((sum, r) => sum + r.markupPKR, 0);
  const servicingFeePKR = Math.round(
    safeSlice * (servicingFeePct / 100) * (tenureMonths / 12)
  );
  const netProfitPKR = Math.max(0, grossProfitPKR - servicingFeePKR);
  const totalReturnPKR = safeSlice + netProfitPKR;
  const monthlyCashflowPKR =
    tenureMonths > 0 ? Math.round(totalReturnPKR / tenureMonths) : 0;
  const netAnnualYieldPct =
    safeSlice > 0 && tenureMonths > 0
      ? Number(((annualRatePct - servicingFeePct)).toFixed(2))
      : 0;
  const spreadOverKiborPct = Number((netAnnualYieldPct - kiborRatePct).toFixed(2));

  return {
    slicePKR: safeSlice,
    monthlyCashflowPKR,
    totalReturnPKR,
    grossProfitPKR,
    servicingFeePKR,
    netProfitPKR,
    netAnnualYieldPct,
    spreadOverKiborPct,
  };
}

// Deterministic Mulberry32 PRNG so Monte Carlo charts are reproducible across renders & tests
function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function simulatePortfolioMonteCarlo(
  investments: LenderInvestment[],
  servicingFeePct = 0.25,
  trials = 500,
  seed = 2026
): MonteCarloSummary {
  if (investments.length === 0) {
    return {
      trials,
      expectedYieldPct: 0,
      p10YieldPct: 0,
      p50YieldPct: 0,
      p90YieldPct: 0,
      bins: [],
    };
  }

  const totalCapital = investments.reduce((sum, inv) => sum + inv.slicePKR, 0);
  const rng = createSeededRng(seed);
  const yields: number[] = [];

  for (let t = 0; t < trials; t++) {
    let annualNetPKR = 0;
    for (const inv of investments) {
      const pd = TIER_POLICIES[inv.tier].defaultProbPct / 100;
      const defaulted = rng() < pd;
      if (defaulted) {
        // Assume 45% recovery via Peer Circle & collections
        const recoveryRate = 0.45 + rng() * 0.2;
        annualNetPKR -= inv.slicePKR * (1 - recoveryRate);
      } else {
        const netRate = (inv.aprPct - servicingFeePct) / 100;
        annualNetPKR += inv.slicePKR * netRate;
      }
    }
    yields.push((annualNetPKR / totalCapital) * 100);
  }

  yields.sort((a, b) => a - b);
  const expectedYieldPct = Number(
    (yields.reduce((s, v) => s + v, 0) / yields.length).toFixed(2)
  );
  const p10YieldPct = Number(yields[Math.floor(trials * 0.1)].toFixed(2));
  const p50YieldPct = Number(yields[Math.floor(trials * 0.5)].toFixed(2));
  const p90YieldPct = Number(yields[Math.floor(trials * 0.9)].toFixed(2));

  // Build 8 histogram bins spanning min..max (clamped cleanly)
  const minVal = Math.max(-25, Math.floor(yields[0] - 1));
  const maxVal = Math.min(30, Math.ceil(yields[yields.length - 1] + 1));
  const binCount = 8;
  const span = Math.max(2, maxVal - minVal);
  const step = span / binCount;

  const bins: MonteCarloBin[] = Array.from({ length: binCount }, (_, idx) => {
    const low = minVal + idx * step;
    const high = low + step;
    return {
      label: `${low.toFixed(0)}%`,
      minReturnPct: Number(low.toFixed(1)),
      maxReturnPct: Number(high.toFixed(1)),
      count: 0,
    };
  });

  for (const y of yields) {
    const rawIdx = Math.floor((y - minVal) / step);
    const idx = Math.max(0, Math.min(binCount - 1, rawIdx));
    bins[idx].count += 1;
  }

  return {
    trials,
    expectedYieldPct,
    p10YieldPct,
    p50YieldPct,
    p90YieldPct,
    bins,
  };
}
