export type UserRole = 'borrower' | 'lender' | 'admin';

export type BorrowerTrack = 'salaried' | 'student' | 'sme' | 'startup';

export type RiskGrade = 'A' | 'B' | 'C' | 'D';

export type LenderRiskTier = 'conservative' | 'balanced' | 'growth';

export type KiborTenor = '3M' | '6M' | '12M';

export interface KiborConfig {
  tenor: KiborTenor;
  ratePct: number; // SBP Dec 11, 2026 6M KIBOR = 12.59%
  fixingDate: string;
  servicingFeePct: number; // 2.0% p.a. reducing balance lender servicing fee
  blendedOriginationFeePct: number; // 2.5% blended default
}

export interface TrackSpec {
  id: BorrowerTrack;
  label: string;
  shortLabel: string;
  urduLabel: string;
  audience: string;
  need: string;
  minAmountPKR: number;
  maxAmountPKR: number;
  defaultAmountPKR: number;
  defaultTenureMonths: number;
  defaultIncomePKR: number;
  disbursementMode: 'Direct Raast Account' | 'Direct-to-Vendor / University Escrow' | 'Milestone Supplier Escrow';
  cgiEligible: boolean;
  defaultDocs: string[];
}

export interface GradePolicy {
  grade: RiskGrade;
  label: string;
  segmentSummary: string;
  minScore: number;
  spreadPct: number; // Over 6M KIBOR 12.59% -> 18%, 22%, 26%
  originationFeePct: number; // 2.0%, 2.5%, 3.5%
  reserveContributionPct: number; // Shield-Lock Layer 1: 1.0%, 2.0%, 3.5%
  defaultProbPct: number;
  maxDstiPct: number;
}

export interface LenderTierPolicy {
  id: LenderRiskTier;
  label: string;
  urduLabel: string;
  description: string;
  allowedGrades: Exclude<RiskGrade, 'D'>[];
  maxSingleLoanExposurePct: number; // 5% to 10%
  gradeCCapPct: number;
}

export interface BorrowerApplicationInput {
  track: BorrowerTrack;
  monthlyIncomePKR: number; // For student: verified guardian income
  existingMonthlyDebtPKR: number;
  tenureMonths: number; // 3 to 24
  requestedAmountPKR: number;
  // Track-specific fields
  employerOrOrgName: string;
  jobOrBusinessMonths: number;
  coSignerName?: string;
  coSignerCnic?: string;
  vendorOrUniversityName?: string;
  b2bContractValuePKR?: number;
  // Verification & bureau signals
  kycVerified: boolean;
  ecibOverdueDays: number;
  ecibActiveLoans: number;
  ecibScore: number; // 550-850 simulated CIR score
  docUploaded: boolean;
  onTimeStreakDiscountPct?: number; // Earned from on-time repayment streaks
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
  totalScore: number;
  grade: RiskGrade;
  gradeLabel: string;
  eligible: boolean;
  track: BorrowerTrack;
  maxApprovedLimitPKR: number;
  requestedAmountPKR: number;
  effectiveLoanPKR: number;
  kiborRatePct: number;
  spreadPct: number;
  streakDiscountPct: number;
  grossAprPct: number;
  netLenderYieldPct: number;
  originationFeePct: number;
  originationFeePKR: number;
  smeVerificationFeePKR: number;
  netDisbursedPKR: number;
  monthlyInstallmentPKR: number;
  totalRepayablePKR: number;
  totalGrossInterestPKR: number;
  lenderServicingFeePKR: number;
  netInterestToLendersPKR: number;
  shieldLockReservePKR: number;
  cgiGuaranteePct: number;
  currentDstiPct: number;
  projectedDstiPct: number;
  maxAllowedDstiPct: number;
  factors: FactorScore[];
  rejectionReasons: string[];
  disbursementMode: string;
}

export interface AmortizationRow {
  month: number;
  openingBalancePKR: number;
  installmentPKR: number;
  principalPKR: number;
  markupPKR: number;
  servicingFeePKR: number;
  netLenderPayoutPKR: number;
  closingBalancePKR: number;
  cumulativePrincipalPKR: number;
  cumulativeMarkupPKR: number;
}

export interface LoanListing {
  id: string;
  borrowerName: string;
  borrowerCity: string;
  track: BorrowerTrack;
  purpose: string;
  amountPKR: number;
  fundedPKR: number;
  tenureMonths: number;
  grade: Exclude<RiskGrade, 'D'>;
  trustScore: number;
  kiborRatePct: number;
  spreadPct: number;
  grossAprPct: number;
  netLenderYieldPct: number;
  originationFeePct: number;
  lendersCount: number;
  fundingWindowDaysLeft: number; // 7-day funding window
  shieldLockLayers: {
    reservePct: number;
    directEscrowTarget?: string;
    cgiGuaranteePct: number;
  };
  healthStatus: 'Current' | 'Grace Period' | 'Reserve Covered';
  createdAt: string;
  isUserCreated?: boolean;
}

export interface LenderInvestment {
  id: string;
  loanId: string;
  borrowerName: string;
  track: BorrowerTrack;
  purpose: string;
  grade: Exclude<RiskGrade, 'D'>;
  slicePKR: number;
  grossAprPct: number;
  netYieldPct: number;
  tenureMonths: number;
  monthlyCashflowPKR: number;
  projectedProfitPKR: number;
  profitEarnedToDatePKR: number;
  healthStatus: 'Current' | 'Grace Period' | 'Reserve Covered';
  nextPayoutDate: string;
  investedAt: string;
}

export interface BorrowerActiveLoan {
  id: string;
  purpose: string;
  track: BorrowerTrack;
  grade: Exclude<RiskGrade, 'D'>;
  principalPKR: number;
  remainingPrincipalPKR: number;
  tenureMonths: number;
  paidInstallments: number;
  monthlyInstallmentPKR: number;
  grossAprPct: number;
  nextDueDate: string;
  streakCount: number;
  status: 'Current' | 'Settled';
}

export interface SecondaryNoteListing {
  id: string;
  loanId: string;
  sellerName: string;
  borrowerCity: string;
  track: BorrowerTrack;
  grade: 'A' | 'B';
  faceValuePKR: number;
  askingPricePKR: number;
  remainingMonths: number;
  netYieldPct: number;
  listedAt: string;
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

export interface UnitEconomicsResult {
  loanSizePKR: number;
  tenureMonths: number;
  originationRevenuePKR: number;
  servicingRevenuePKR: number;
  verificationEscrowRevenuePKR: number;
  grossRevenuePKR: number;
  shieldLockReserveCostPKR: number;
  kycBureauRaastCostPKR: number;
  cacUnderwritingCostPKR: number;
  netContributionPKR: number;
  annualFixedOpexPKR: number;
  breakEvenLoansPerYear: number;
  breakEvenVolumePKR: number;
}

export const MIN_LENDER_SLICE_PKR = 5_000;
export const SME_VERIFICATION_FEE_PKR = 2_000;
export const MAX_DSTI_THRESHOLD_PCT = 35; // SECP-aligned 30%–35% cap
export const MAX_PLATFORM_LOAN_PKR = 1_000_000;

export const DEFAULT_KIBOR_TENORS: Record<KiborTenor, number> = {
  '3M': 12.18,
  '6M': 12.59, // SBP Daily Fixing — Dec 11, 2026
  '12M': 12.92,
};

export const TRACK_SPECS: Record<BorrowerTrack, TrackSpec> = {
  salaried: {
    id: 'salaried',
    label: 'Salaried Individuals',
    shortLabel: 'Salaried',
    urduLabel: 'تنخواہ دار افراد',
    audience: 'Private/public employees earning Rs80,000–Rs180,000/month with 6+ months job tenure',
    need: 'Rs100,000–Rs400,000 unsecured personal, medical, or family loans repaid via salary-aligned installments',
    minAmountPKR: 100_000,
    maxAmountPKR: 400_000,
    defaultAmountPKR: 250_000,
    defaultTenureMonths: 12,
    defaultIncomePKR: 145_000,
    disbursementMode: 'Direct Raast Account',
    cgiEligible: false,
    defaultDocs: ['3-Month Salary Slip', '6-Month Bank Statement', 'Employment Confirmation Letter'],
  },
  student: {
    id: 'student',
    label: 'University Students',
    shortLabel: 'Student',
    urduLabel: 'یونیورسٹی طلباء',
    audience: 'Undergraduate/graduate students at HEC-recognized universities with a verified guardian co-signer',
    need: 'Rs50,000–Rs150,000 semester tuition, certification, or laptop financing with structured repayment',
    minAmountPKR: 50_000,
    maxAmountPKR: 150_000,
    defaultAmountPKR: 100_000,
    defaultTenureMonths: 12,
    defaultIncomePKR: 120_000, // Guardian income
    disbursementMode: 'Direct-to-Vendor / University Escrow',
    cgiEligible: false,
    defaultDocs: ['HEC University Enrollment Card', 'Guardian Co-Signer CNIC', 'Guardian Income Proof'],
  },
  sme: {
    id: 'sme',
    label: 'Small Businesses (MSMEs)',
    shortLabel: 'Small Business',
    urduLabel: 'چھوٹے کاروبار',
    audience: 'Retailers, wholesalers, clinics, and workshops with 1+ year of bank/POS transaction history',
    need: 'Rs250,000–Rs800,000 inventory restocking or seasonal working-capital loans repaid from sales',
    minAmountPKR: 250_000,
    maxAmountPKR: 800_000,
    defaultAmountPKR: 300_000,
    defaultTenureMonths: 12,
    defaultIncomePKR: 220_000,
    disbursementMode: 'Direct-to-Vendor / University Escrow',
    cgiEligible: true,
    defaultDocs: ['12-Month Bank / POS Inflow Statement', 'NTN / Business Registration', 'Supplier Invoice'],
  },
  startup: {
    id: 'startup',
    label: 'Early-Stage Startups',
    shortLabel: 'Startup',
    urduLabel: 'اسٹارٹ اپس',
    audience: 'Registered young tech/commerce ventures with verified B2B contracts or traction milestones',
    need: 'Rs300,000–Rs1,000,000 milestone-based operational or fulfillment capital without property mortgage',
    minAmountPKR: 300_000,
    maxAmountPKR: 1_000_000,
    defaultAmountPKR: 500_000,
    defaultTenureMonths: 18,
    defaultIncomePKR: 320_000,
    disbursementMode: 'Milestone Supplier Escrow',
    cgiEligible: true,
    defaultDocs: ['SECP Incorporation Certificate', 'Verified B2B Contract / PO', '12-Month Cash-Flow Ledger'],
  },
};

export const GRADE_POLICIES: Record<RiskGrade, GradePolicy> = {
  A: {
    grade: 'A',
    label: 'Grade A · Low Risk',
    segmentSummary: 'Confirmed salaried (2+ yrs) & established SMEs',
    minScore: 78,
    spreadPct: 5.41, // 12.59 + 5.41 = 18.00% APR (16.00% net lender yield)
    originationFeePct: 2.0,
    reserveContributionPct: 1.0,
    defaultProbPct: 1.1,
    maxDstiPct: 35,
  },
  B: {
    grade: 'B',
    label: 'Grade B · Moderate Risk',
    segmentSummary: 'Salaried (6+ mos), small shops, co-signed students',
    minScore: 62,
    spreadPct: 9.41, // 12.59 + 9.41 = 22.00% APR (20.00% net lender yield)
    originationFeePct: 2.5,
    reserveContributionPct: 2.0,
    defaultProbPct: 2.8,
    maxDstiPct: 33,
  },
  C: {
    grade: 'C',
    label: 'Grade C · Growth Risk',
    segmentSummary: 'Early-stage startups & newer micro-businesses',
    minScore: 48,
    spreadPct: 13.41, // 12.59 + 13.41 = 26.00% APR (24.00% net lender yield)
    originationFeePct: 3.5,
    reserveContributionPct: 3.5,
    defaultProbPct: 5.4,
    maxDstiPct: 30,
  },
  D: {
    grade: 'D',
    label: 'Grade D · Declined / Manual Review',
    segmentSummary: 'Outside automated DSTI or eCIB risk policy',
    minScore: 0,
    spreadPct: 0,
    originationFeePct: 0,
    reserveContributionPct: 0,
    defaultProbPct: 14.0,
    maxDstiPct: 0,
  },
};

export const LENDER_TIER_POLICIES: Record<LenderRiskTier, LenderTierPolicy> = {
  conservative: {
    id: 'conservative',
    label: 'Conservative',
    urduLabel: 'محفوظ',
    description: 'Matched primarily to Grade A salaried and established SME loans. Maximum 5% single-loan exposure cap.',
    allowedGrades: ['A'],
    maxSingleLoanExposurePct: 5,
    gradeCCapPct: 0,
  },
  balanced: {
    id: 'balanced',
    label: 'Balanced',
    urduLabel: 'متوازن',
    description: 'Diversified across Grade A and Grade B borrowers. Maximum 7.5% single-loan exposure cap.',
    allowedGrades: ['A', 'B'],
    maxSingleLoanExposurePct: 7.5,
    gradeCCapPct: 0,
  },
  growth: {
    id: 'growth',
    label: 'Growth',
    urduLabel: 'ترقی پسند',
    description: 'Full marketplace access including capped Grade C startup listings. Maximum 10% single-loan exposure cap.',
    allowedGrades: ['A', 'B', 'C'],
    maxSingleLoanExposurePct: 10,
    gradeCCapPct: 25,
  },
};

export function formatPKR(amount: number, prefix: 'Rs' | 'PKR' = 'Rs'): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return prefix === 'Rs' ? `Rs${safe.toLocaleString('en-US')}` : `PKR ${safe.toLocaleString('en-US')}`;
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

/**
 * Generates exact reducing-balance amortization schedule.
 * Lender servicing fee (2.0% p.a.) is deducted proportionally on the reducing balance each month,
 * matching the PDF worked illustration (Rs300,000, 12m, Grade B 22%: Rs36,936 gross interest, Rs3,358 fee, Rs33,578 net).
 */
export function generateAmortizationSchedule(
  principalPKR: number,
  annualRatePct: number,
  tenureMonths: number,
  servicingFeePct = 2.0
): AmortizationRow[] {
  if (principalPKR <= 0 || tenureMonths <= 0) return [];
  const monthlyRate = annualRatePct / 100 / 12;
  const monthlyFeeRate = servicingFeePct / 100 / 12;
  const baseEmi = calculateMonthlyInstallment(principalPKR, annualRatePct, tenureMonths);

  const rows: AmortizationRow[] = [];
  let balance = principalPKR;
  let cumPrincipal = 0;
  let cumMarkup = 0;

  for (let month = 1; month <= tenureMonths; month++) {
    const opening = balance;
    const markup = opening * monthlyRate;
    const fee = Math.min(markup, opening * monthlyFeeRate);
    let principal = baseEmi - markup;
    let installment = baseEmi;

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
      servicingFeePKR: Math.round(fee),
      netLenderPayoutPKR: Math.round(installment - fee),
      closingBalancePKR: Math.round(balance),
      cumulativePrincipalPKR: Math.round(cumPrincipal),
      cumulativeMarkupPKR: Math.round(cumMarkup),
    });
  }

  return rows;
}

export function calculateQuickPreview(
  amountPKR: number,
  tenureMonths: number,
  grade: Exclude<RiskGrade, 'D'>,
  kiborRatePct: number,
  servicingFeePct = 2.0
) {
  const policy = GRADE_POLICIES[grade];
  const grossAprPct = Number((kiborRatePct + policy.spreadPct).toFixed(2));
  const netLenderYieldPct = Number((grossAprPct - servicingFeePct).toFixed(2));
  const monthlyInstallmentPKR = Math.round(calculateMonthlyInstallment(amountPKR, grossAprPct, tenureMonths));
  const originationFeePKR = Math.round((amountPKR * policy.originationFeePct) / 100);
  const netDisbursedPKR = amountPKR - originationFeePKR;
  const totalRepayablePKR = monthlyInstallmentPKR * tenureMonths;
  const totalGrossInterestPKR = Math.max(0, totalRepayablePKR - amountPKR);
  const lenderServicingFeePKR = Math.round(totalGrossInterestPKR * (servicingFeePct / grossAprPct));
  const netInterestToLendersPKR = Math.max(0, totalGrossInterestPKR - lenderServicingFeePKR);
  const monthlyLenderPayoutPKR = Math.round((amountPKR + netInterestToLendersPKR) / tenureMonths);

  return {
    grade,
    grossAprPct,
    netLenderYieldPct,
    spreadPct: policy.spreadPct,
    originationFeePct: policy.originationFeePct,
    originationFeePKR,
    netDisbursedPKR,
    monthlyInstallmentPKR,
    totalRepayablePKR,
    totalGrossInterestPKR,
    lenderServicingFeePKR,
    netInterestToLendersPKR,
    monthlyLenderPayoutPKR,
    reserveContributionPKR: Math.round((amountPKR * policy.reserveContributionPct) / 100 + originationFeePKR * 0.15),
  };
}

export function evaluateBorrowerApplication(
  input: BorrowerApplicationInput,
  kiborRatePct: number,
  servicingFeePct = 2.0
): RiskAssessment {
  const spec = TRACK_SPECS[input.track];
  const safeIncome = Math.max(0, input.monthlyIncomePKR);
  const safeDebt = Math.max(0, input.existingMonthlyDebtPKR);
  const clampedReq = Math.min(spec.maxAmountPKR, Math.max(spec.minAmountPKR, Math.round(input.requestedAmountPKR)));
  const safeTenure = Math.min(24, Math.max(3, Math.round(input.tenureMonths)));

  // 1. eCIB & Credit Bureau Score (30%)
  const ecibRaw =
    input.ecibOverdueDays > 30
      ? 15
      : Math.max(0, Math.min(100, Math.round(((input.ecibScore - 520) / 300) * 100) - input.ecibOverdueDays));

  // 2. Debt-Service-to-Income Ratio (25%) — SECP 30–35% cap
  const currentDstiPct = safeIncome > 0 ? (safeDebt / safeIncome) * 100 : 100;
  const dstiRaw =
    safeIncome <= 0 ? 0 : Math.max(0, Math.min(100, Math.round(((45 - currentDstiPct) / 35) * 100)));

  // 3. Track Tenure & Cash-Flow Stability (20%)
  const tenureBaseline =
    input.track === 'salaried'
      ? Math.min(100, Math.round((input.jobOrBusinessMonths / 24) * 85) + 15)
      : input.track === 'sme'
        ? Math.min(100, Math.round((input.jobOrBusinessMonths / 24) * 80) + 10)
        : input.track === 'student'
          ? input.coSignerName && validateCNIC(input.coSignerCnic ?? '')
            ? 78
            : 45
          : Math.min(100, Math.round((input.jobOrBusinessMonths / 18) * 65) + ((input.b2bContractValuePKR ?? 0) >= 500_000 ? 22 : 8));

  // 4. Segment Documentation & KYC Completeness (15%)
  const verificationRaw = (input.kycVerified ? 55 : 15) + (input.docUploaded ? 45 : 0);

  // 5. Loan-to-Annual-Income / Contract Sizing Discipline (10%)
  const annualBase = safeIncome * 12;
  const sizingPct = annualBase > 0 ? (clampedReq / annualBase) * 100 : 100;
  const disciplineRaw =
    annualBase <= 0 ? 0 : Math.max(20, Math.min(100, Math.round(100 - Math.max(0, sizingPct - 15) * 1.4)));

  const factors: FactorScore[] = [
    {
      id: 'ecib',
      label: 'SBP eCIB & Credit Bureau History',
      weightPct: 30,
      rawScore: ecibRaw,
      weightedPoints: Number((ecibRaw * 0.3).toFixed(1)),
      detail: `CIR ${input.ecibScore} · ${input.ecibActiveLoans} active loan(s) · ${input.ecibOverdueDays} overdue days`,
    },
    {
      id: 'dsti',
      label: 'Debt-Service-to-Income (DSTI)',
      weightPct: 25,
      rawScore: dstiRaw,
      weightedPoints: Number((dstiRaw * 0.25).toFixed(1)),
      detail: `${currentDstiPct.toFixed(1)}% existing debt ratio (35% ceiling)`,
    },
    {
      id: 'stability',
      label:
        input.track === 'student'
          ? 'Guardian Co-Signer & Enrollment Strength'
          : input.track === 'startup'
            ? 'Venture Traction & B2B Contracts'
            : 'Tenure & Cash-Flow Stability',
      weightPct: 20,
      rawScore: tenureBaseline,
      weightedPoints: Number((tenureBaseline * 0.2).toFixed(1)),
      detail:
        input.track === 'student'
          ? input.coSignerName
            ? `Co-signer: ${input.coSignerName}`
            : 'Guardian co-signer required'
          : `${input.jobOrBusinessMonths} months verified track record`,
    },
    {
      id: 'kyc',
      label: 'NADRA e-KYC & Segment Documents',
      weightPct: 15,
      rawScore: verificationRaw,
      weightedPoints: Number((verificationRaw * 0.15).toFixed(1)),
      detail: `${input.kycVerified ? 'NADRA KYC verified' : 'KYC pending'} · ${input.docUploaded ? 'Docs uploaded' : 'Docs pending'}`,
    },
    {
      id: 'discipline',
      label: 'Loan Sizing Discipline',
      weightPct: 10,
      rawScore: disciplineRaw,
      weightedPoints: Number((disciplineRaw * 0.1).toFixed(1)),
      detail: `${sizingPct.toFixed(1)}% of annual verified cash flow`,
    },
  ];

  const totalScore = Number(factors.reduce((s, f) => s + f.weightedPoints, 0).toFixed(1));

  // Grade assignment (startups cap at Grade B/C realistically; students usually B/C)
  let grade: RiskGrade = 'D';
  if (totalScore >= GRADE_POLICIES.A.minScore && input.track !== 'startup') grade = 'A';
  else if (totalScore >= GRADE_POLICIES.B.minScore) grade = 'B';
  else if (totalScore >= GRADE_POLICIES.C.minScore) grade = 'C';

  const policy = GRADE_POLICIES[grade];
  const streakDiscountPct = grade === 'D' ? 0 : Math.min(1.0, input.onTimeStreakDiscountPct ?? 0);
  const spreadPct = grade === 'D' ? 0 : Math.max(3.5, Number((policy.spreadPct - streakDiscountPct).toFixed(2)));
  const grossAprPct = grade === 'D' ? 0 : Number((kiborRatePct + spreadPct).toFixed(2));
  const netLenderYieldPct = grade === 'D' ? 0 : Number(Math.max(0, grossAprPct - servicingFeePct).toFixed(2));

  // Enforce 30%–35% DSTI affordability cap
  const maxDstiPct = grade === 'D' ? 0 : policy.maxDstiPct;
  const maxMonthlyPayment = Math.max(0, safeIncome * (maxDstiPct / 100) - safeDebt);
  let affordableCap = 0;
  if (grade !== 'D' && maxMonthlyPayment > 0) {
    const r = grossAprPct / 100 / 12;
    const pv = r > 0 ? (1 - Math.pow(1 + r, -safeTenure)) / r : safeTenure;
    affordableCap = Math.floor((maxMonthlyPayment * pv) / 5_000) * 5_000;
  }

  const maxApprovedLimitPKR = grade === 'D' ? 0 : Math.min(spec.maxAmountPKR, affordableCap);

  const rejectionReasons: string[] = [];
  if (input.ecibOverdueDays > 30) {
    rejectionReasons.push(`eCIB reports ${input.ecibOverdueDays} overdue days (maximum 30 days allowed).`);
  }
  if (currentDstiPct > MAX_DSTI_THRESHOLD_PCT) {
    rejectionReasons.push(`Existing DSTI (${currentDstiPct.toFixed(1)}%) exceeds Zariya's ${MAX_DSTI_THRESHOLD_PCT}% SECP-aligned ceiling.`);
  }
  if (input.track === 'student' && (!input.coSignerName?.trim() || !validateCNIC(input.coSignerCnic ?? ''))) {
    rejectionReasons.push('University student track requires a verified guardian co-signer name and valid 13-digit CNIC.');
  }
  if (grade === 'D') {
    rejectionReasons.push(`Composite underwriting score (${totalScore}/100) is below the automated approval floor (48).`);
  }
  if (grade !== 'D' && maxApprovedLimitPKR < spec.minAmountPKR) {
    rejectionReasons.push(
      `Disposable cash flow supports up to ${formatPKR(maxApprovedLimitPKR)}, below the ${spec.shortLabel} minimum of ${formatPKR(spec.minAmountPKR)}.`
    );
  }

  const eligible =
    grade !== 'D' &&
    input.ecibOverdueDays <= 30 &&
    currentDstiPct <= MAX_DSTI_THRESHOLD_PCT &&
    maxApprovedLimitPKR >= spec.minAmountPKR &&
    (input.track !== 'student' || (Boolean(input.coSignerName?.trim()) && validateCNIC(input.coSignerCnic ?? '')));

  const effectiveLoanPKR = eligible ? Math.min(clampedReq, maxApprovedLimitPKR) : 0;
  const monthlyInstallmentPKR = eligible
    ? Math.round(calculateMonthlyInstallment(effectiveLoanPKR, grossAprPct, safeTenure))
    : 0;

  const totalRepayablePKR = monthlyInstallmentPKR * safeTenure;
  const totalGrossInterestPKR = eligible ? Math.max(0, totalRepayablePKR - effectiveLoanPKR) : 0;
  const lenderServicingFeePKR =
    eligible && grossAprPct > 0 ? Math.round(totalGrossInterestPKR * (servicingFeePct / grossAprPct)) : 0;
  const netInterestToLendersPKR = Math.max(0, totalGrossInterestPKR - lenderServicingFeePKR);
  const originationFeePct = policy.originationFeePct;
  const originationFeePKR = eligible ? Math.round((effectiveLoanPKR * originationFeePct) / 100) : 0;
  const smeVerificationFeePKR = eligible && (input.track === 'sme' || input.track === 'startup') ? SME_VERIFICATION_FEE_PKR : 0;
  const netDisbursedPKR = eligible ? effectiveLoanPKR - originationFeePKR : 0;
  const shieldLockReservePKR = eligible
    ? Math.round((effectiveLoanPKR * policy.reserveContributionPct) / 100 + originationFeePKR * 0.15)
    : 0;
  const cgiGuaranteePct = eligible && spec.cgiEligible ? (grade === 'A' ? 50 : grade === 'B' ? 45 : 40) : 0;
  const projectedDstiPct =
    safeIncome > 0 ? Number((((safeDebt + monthlyInstallmentPKR) / safeIncome) * 100).toFixed(1)) : 100;

  return {
    totalScore,
    grade,
    gradeLabel: policy.label,
    eligible,
    track: input.track,
    maxApprovedLimitPKR,
    requestedAmountPKR: clampedReq,
    effectiveLoanPKR,
    kiborRatePct,
    spreadPct,
    streakDiscountPct,
    grossAprPct,
    netLenderYieldPct,
    originationFeePct,
    originationFeePKR,
    smeVerificationFeePKR,
    netDisbursedPKR,
    monthlyInstallmentPKR,
    totalRepayablePKR,
    totalGrossInterestPKR,
    lenderServicingFeePKR,
    netInterestToLendersPKR,
    shieldLockReservePKR,
    cgiGuaranteePct,
    currentDstiPct: Number(currentDstiPct.toFixed(1)),
    projectedDstiPct,
    maxAllowedDstiPct: maxDstiPct,
    factors,
    rejectionReasons,
    disbursementMode: spec.disbursementMode,
  };
}

export function calculateLenderSliceReturn(
  slicePKR: number,
  grossAprPct: number,
  tenureMonths: number,
  kiborRatePct: number,
  servicingFeePct = 2.0
): SliceProjection {
  const safeSlice = Math.max(0, Math.round(slicePKR));
  const monthlyEmi = Math.round(calculateMonthlyInstallment(safeSlice, grossAprPct, tenureMonths));
  const totalGrossRepaid = monthlyEmi * tenureMonths;
  const grossProfitPKR = Math.max(0, totalGrossRepaid - safeSlice);
  const servicingFeePKR = grossAprPct > 0 ? Math.round(grossProfitPKR * (servicingFeePct / grossAprPct)) : 0;
  const netProfitPKR = Math.max(0, grossProfitPKR - servicingFeePKR);
  const totalReturnPKR = safeSlice + netProfitPKR;
  const monthlyCashflowPKR = tenureMonths > 0 ? Math.round(totalReturnPKR / tenureMonths) : 0;
  const netAnnualYieldPct = safeSlice > 0 ? Number((grossAprPct - servicingFeePct).toFixed(2)) : 0;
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

/**
 * Auto-Split Portfolio allocator respecting lender risk tier and SECP exposure cap.
 */
export function buildAutoSplitPlan(
  totalAmountPKR: number,
  loans: LoanListing[],
  riskTier: LenderRiskTier,
  existingDeployedPKR: number
): { loan: LoanListing; slicePKR: number }[] {
  const policy = LENDER_TIER_POLICIES[riskTier];
  const eligible = loans.filter(
    (l) => policy.allowedGrades.includes(l.grade) && l.amountPKR - l.fundedPKR >= MIN_LENDER_SLICE_PKR
  );
  if (eligible.length === 0 || totalAmountPKR < MIN_LENDER_SLICE_PKR) return [];

  const totalPortfolioBase = Math.max(totalAmountPKR, totalAmountPKR + existingDeployedPKR);
  const maxPerLoanByCap = Math.max(
    MIN_LENDER_SLICE_PKR,
    Math.floor(((totalPortfolioBase * policy.maxSingleLoanExposurePct) / 100) / 1_000) * 1_000
  );

  // Equal-weight round-robin allocation rounded to Rs5,000 slices (or exact Rs1,000 floor)
  let remainingBudget = totalAmountPKR;
  const allocations = new Map<string, number>();

  for (let round = 0; round < 20 && remainingBudget >= MIN_LENDER_SLICE_PKR; round++) {
    let allocatedAny = false;
    for (const loan of eligible) {
      if (remainingBudget < MIN_LENDER_SLICE_PKR) break;
      const loanLeft = loan.amountPKR - loan.fundedPKR - (allocations.get(loan.id) ?? 0);
      const currentAllocated = allocations.get(loan.id) ?? 0;
      const canAdd = Math.min(
        remainingBudget,
        loanLeft,
        Math.max(0, (round === 0 && totalAmountPKR <= 50_000 ? 15_000 : maxPerLoanByCap) - currentAllocated)
      );
      const slice = Math.floor(Math.min(canAdd, Math.max(MIN_LENDER_SLICE_PKR, Math.floor(totalAmountPKR / eligible.length / 5_000) * 5_000)) / 1_000) * 1_000;
      const finalSlice = slice >= MIN_LENDER_SLICE_PKR ? slice : canAdd >= MIN_LENDER_SLICE_PKR ? MIN_LENDER_SLICE_PKR : 0;

      if (finalSlice >= MIN_LENDER_SLICE_PKR) {
        allocations.set(loan.id, currentAllocated + finalSlice);
        remainingBudget -= finalSlice;
        allocatedAny = true;
      }
    }
    if (!allocatedAny) break;
  }

  return eligible
    .filter((l) => (allocations.get(l.id) ?? 0) > 0)
    .map((l) => ({ loan: l, slicePKR: allocations.get(l.id)! }));
}

export function calculateUnitEconomics(
  loanSizePKR = 250_000,
  tenureMonths = 12,
  annualFixedOpexPKR = 28_000_000,
  originationPct = 2.5,
  servicingPct = 2.0
): UnitEconomicsResult {
  const grossApr = 22.0; // Blended Grade B equivalent
  const originationRevenuePKR = Math.round((loanSizePKR * originationPct) / 100);
  // Scaled to PDF benchmark: Rs2,795 on Rs250,000, 12m at 2.0% p.a.
  const monthlyEmi = Math.round(calculateMonthlyInstallment(loanSizePKR, grossApr, tenureMonths));
  const totalInterest = Math.max(0, monthlyEmi * tenureMonths - loanSizePKR);
  const servicingRevenuePKR = Math.round(totalInterest * (servicingPct / grossApr));
  const verificationEscrowRevenuePKR = Math.round(SME_VERIFICATION_FEE_PKR * 0.35);
  const grossRevenuePKR = originationRevenuePKR + servicingRevenuePKR + verificationEscrowRevenuePKR;

  const shieldLockReserveCostPKR = Math.round(loanSizePKR * 0.01 + originationRevenuePKR * 0.15);
  const kycBureauRaastCostPKR = Math.round(1450 * (tenureMonths / 12));
  const cacUnderwritingCostPKR = Math.round(1357 * (loanSizePKR / 250_000));
  const netContributionPKR = Math.max(
    1,
    grossRevenuePKR - shieldLockReserveCostPKR - kycBureauRaastCostPKR - cacUnderwritingCostPKR
  );
  const breakEvenLoansPerYear = Math.ceil(annualFixedOpexPKR / netContributionPKR);
  const breakEvenVolumePKR = breakEvenLoansPerYear * loanSizePKR;

  return {
    loanSizePKR,
    tenureMonths,
    originationRevenuePKR,
    servicingRevenuePKR,
    verificationEscrowRevenuePKR,
    grossRevenuePKR,
    shieldLockReserveCostPKR,
    kycBureauRaastCostPKR,
    cacUnderwritingCostPKR,
    netContributionPKR,
    annualFixedOpexPKR,
    breakEvenLoansPerYear,
    breakEvenVolumePKR,
  };
}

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
  trials = 500,
  seed = 2026
): MonteCarloSummary {
  if (investments.length === 0) {
    return { trials, expectedYieldPct: 0, p10YieldPct: 0, p50YieldPct: 0, p90YieldPct: 0, bins: [] };
  }
  const totalCapital = investments.reduce((sum, inv) => sum + inv.slicePKR, 0);
  const rng = createSeededRng(seed);
  const yields: number[] = [];

  for (let t = 0; t < trials; t++) {
    let annualNetPKR = 0;
    for (const inv of investments) {
      const pd = GRADE_POLICIES[inv.grade].defaultProbPct / 100;
      const defaulted = rng() < pd;
      if (defaulted) {
        // Shield-Lock 3-layer safeguard covers 55–75% via Dynamic Reserve + CGI
        const safeguardRecovery = 0.55 + rng() * 0.2;
        annualNetPKR -= inv.slicePKR * (1 - safeguardRecovery);
      } else {
        annualNetPKR += inv.slicePKR * (inv.netYieldPct / 100);
      }
    }
    yields.push((annualNetPKR / totalCapital) * 100);
  }

  yields.sort((a, b) => a - b);
  const expectedYieldPct = Number((yields.reduce((s, v) => s + v, 0) / yields.length).toFixed(2));
  const p10YieldPct = Number(yields[Math.floor(trials * 0.1)].toFixed(2));
  const p50YieldPct = Number(yields[Math.floor(trials * 0.5)].toFixed(2));
  const p90YieldPct = Number(yields[Math.floor(trials * 0.9)].toFixed(2));

  const minVal = Math.max(-15, Math.floor(yields[0] - 1));
  const maxVal = Math.min(32, Math.ceil(yields[yields.length - 1] + 1));
  const binCount = 8;
  const span = Math.max(2, maxVal - minVal);
  const step = span / binCount;

  const bins: MonteCarloBin[] = Array.from({ length: binCount }, (_, idx) => {
    const low = minVal + idx * step;
    const high = low + step;
    return { label: `${low.toFixed(0)}%`, minReturnPct: Number(low.toFixed(1)), maxReturnPct: Number(high.toFixed(1)), count: 0 };
  });

  for (const y of yields) {
    const rawIdx = Math.floor((y - minVal) / step);
    const idx = Math.max(0, Math.min(binCount - 1, rawIdx));
    bins[idx].count += 1;
  }

  return { trials, expectedYieldPct, p10YieldPct, p50YieldPct, p90YieldPct, bins };
}
