import {
  BorrowerActiveLoan,
  BorrowerTrack,
  GRADE_POLICIES,
  KiborConfig,
  LenderInvestment,
  LenderRiskTier,
  LoanListing,
  SecondaryNoteListing,
  UserRole,
} from './p2pEngine';

export type UserCategory = BorrowerTrack | 'investor' | 'admin';

export interface AppUser {
  id: string;
  fullName: string;
  email: string; // e.g., Hafeez@zariya.pk
  cnic: string;
  city: string;
  role: UserRole;
  category?: UserCategory;
  walletPKR: number;
  riskTier?: LenderRiskTier;
  password?: string;
}

export function suggestZariyaHandle(fullName: string): string {
  const firstWord = fullName.trim().split(/\s+/)[0] ?? '';
  const cleaned = firstWord.replace(/[^a-zA-Z0-9]/g, '');
  if (!cleaned) return '';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
}

export function buildZariyaUsername(fullName: string): string {
  const handle = suggestZariyaHandle(fullName);
  return handle ? `${handle}@zariya.pk` : '';
}

export const PAKISTAN_CITIES = [
  'Lahore',
  'Karachi',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Sialkot',
  'Multan',
  'Peshawar',
] as const;

export const INITIAL_KIBOR_CONFIG: KiborConfig = {
  tenor: '6M',
  ratePct: 12.0, // Current KIBOR Benchmark Rate
  fixingDate: '22 Dec 2026',
  servicingFeePct: 2.0,
  blendedOriginationFeePct: 2.5,
};

export const DEMO_USERS: AppUser[] = [
  {
    id: 'usr-borrower-1',
    fullName: 'Ayesha Siddiqui',
    email: 'Ayesha@zariya.pk',
    cnic: '35202-4819203-2',
    city: 'Lahore',
    role: 'borrower',
    category: 'sme',
    walletPKR: 120_000,
    password: 'zariya123',
  },
  {
    id: 'usr-lender-1',
    fullName: 'Kamran Qureshi',
    email: 'Kamran@zariya.pk',
    cnic: '42101-7391042-1',
    city: 'Karachi',
    role: 'lender',
    category: 'investor',
    walletPKR: 450_000,
    riskTier: 'balanced',
    password: 'zariya123',
  },
  {
    id: 'usr-admin-1',
    fullName: 'Zariya Risk & Escrow Desk',
    email: 'Admin@zariya.pk',
    cnic: '61101-2049182-5',
    city: 'Islamabad',
    role: 'admin',
    category: 'admin',
    walletPKR: 0,
    password: 'zariya123',
  },
];

function buildLoanPricing(grade: 'A' | 'B' | 'C', kiborRatePct: number, servicingFeePct = 2.0) {
  const policy = GRADE_POLICIES[grade];
  const grossAprPct = Number((kiborRatePct + policy.spreadPct).toFixed(2));
  return {
    spreadPct: policy.spreadPct,
    grossAprPct,
    netLenderYieldPct: Number((grossAprPct - servicingFeePct).toFixed(2)),
    originationFeePct: policy.originationFeePct,
    reservePct: policy.reserveContributionPct,
  };
}

export function buildSeedLoans(kiborRatePct: number, servicingFeePct = 2.0): LoanListing[] {
  const pA = buildLoanPricing('A', kiborRatePct, servicingFeePct);
  const pB = buildLoanPricing('B', kiborRatePct, servicingFeePct);
  const pC = buildLoanPricing('C', kiborRatePct, servicingFeePct);

  return [
    {
      id: 'ZR-2041',
      borrowerName: 'Bilal Mehmood',
      borrowerCity: 'Lahore',
      track: 'salaried',
      purpose: '3kW Hybrid Solar Inverter & Family Medical Backup',
      amountPKR: 350_000,
      fundedPKR: 262_500,
      tenureMonths: 12,
      grade: 'A',
      trustScore: 86.2,
      kiborRatePct,
      spreadPct: pA.spreadPct,
      grossAprPct: pA.grossAprPct,
      netLenderYieldPct: pA.netLenderYieldPct,
      originationFeePct: pA.originationFeePct,
      lendersCount: 18,
      fundingWindowDaysLeft: 3,
      shieldLockLayers: { reservePct: 1.0, cgiGuaranteePct: 0 },
      healthStatus: 'Current',
      createdAt: '2026-12-12',
    },
    {
      id: 'ZR-2042',
      borrowerName: 'Sana Tariq',
      borrowerCity: 'Lahore',
      track: 'sme',
      purpose: 'Retail Apparel Inventory Restocking (Winter Season)',
      amountPKR: 300_000,
      fundedPKR: 210_000,
      tenureMonths: 12,
      grade: 'B',
      trustScore: 71.8,
      kiborRatePct,
      spreadPct: pB.spreadPct,
      grossAprPct: pB.grossAprPct,
      netLenderYieldPct: pB.netLenderYieldPct,
      originationFeePct: pB.originationFeePct,
      lendersCount: 14,
      fundingWindowDaysLeft: 4,
      shieldLockLayers: {
        reservePct: 2.0,
        directEscrowTarget: 'Al-Karam Wholesale Fabrics',
        cgiGuaranteePct: 45,
      },
      healthStatus: 'Current',
      createdAt: '2026-12-13',
    },
    {
      id: 'ZR-2043',
      borrowerName: 'Hamza Raza',
      borrowerCity: 'Islamabad',
      track: 'student',
      purpose: 'Final-Year CS Tuition & Development Laptop (Guardian Co-Signed)',
      amountPKR: 120_000,
      fundedPKR: 85_000,
      tenureMonths: 12,
      grade: 'B',
      trustScore: 68.4,
      kiborRatePct,
      spreadPct: pB.spreadPct,
      grossAprPct: pB.grossAprPct,
      netLenderYieldPct: pB.netLenderYieldPct,
      originationFeePct: pB.originationFeePct,
      lendersCount: 9,
      fundingWindowDaysLeft: 5,
      shieldLockLayers: {
        reservePct: 2.0,
        directEscrowTarget: 'COMSATS University Treasurer',
        cgiGuaranteePct: 0,
      },
      healthStatus: 'Current',
      createdAt: '2026-12-14',
    },
    {
      id: 'ZR-2044',
      borrowerName: 'Faisal Nawaz',
      borrowerCity: 'Faisalabad',
      track: 'sme',
      purpose: 'Automated Packaging Machinery & Raw Cartons (Export Line)',
      amountPKR: 650_000,
      fundedPKR: 480_000,
      tenureMonths: 18,
      grade: 'A',
      trustScore: 84.5,
      kiborRatePct,
      spreadPct: pA.spreadPct,
      grossAprPct: pA.grossAprPct,
      netLenderYieldPct: pA.netLenderYieldPct,
      originationFeePct: pA.originationFeePct,
      lendersCount: 24,
      fundingWindowDaysLeft: 2,
      shieldLockLayers: {
        reservePct: 1.0,
        directEscrowTarget: 'Chenab Packaging Industries',
        cgiGuaranteePct: 50,
      },
      healthStatus: 'Current',
      createdAt: '2026-12-15',
    },
    {
      id: 'ZR-2045',
      borrowerName: 'KhetLink AgriTech Pvt.',
      borrowerCity: 'Karachi',
      track: 'startup',
      purpose: 'B2B Cold-Chain Sensor Fulfillment Capital (PO Confirmed)',
      amountPKR: 800_000,
      fundedPKR: 390_000,
      tenureMonths: 18,
      grade: 'C',
      trustScore: 57.6,
      kiborRatePct,
      spreadPct: pC.spreadPct,
      grossAprPct: pC.grossAprPct,
      netLenderYieldPct: pC.netLenderYieldPct,
      originationFeePct: pC.originationFeePct,
      lendersCount: 16,
      fundingWindowDaysLeft: 6,
      shieldLockLayers: {
        reservePct: 3.5,
        directEscrowTarget: 'Milestone Hardware Supplier Escrow',
        cgiGuaranteePct: 40,
      },
      healthStatus: 'Current',
      createdAt: '2026-12-16',
    },
    {
      id: 'ZR-2046',
      borrowerName: 'Dr. Hina Farooq',
      borrowerCity: 'Sialkot',
      track: 'sme',
      purpose: 'Dental Clinic Ultrasonic Scaler & Digital X-Ray Unit',
      amountPKR: 400_000,
      fundedPKR: 280_000,
      tenureMonths: 12,
      grade: 'A',
      trustScore: 81.9,
      kiborRatePct,
      spreadPct: pA.spreadPct,
      grossAprPct: pA.grossAprPct,
      netLenderYieldPct: pA.netLenderYieldPct,
      originationFeePct: pA.originationFeePct,
      lendersCount: 19,
      fundingWindowDaysLeft: 3,
      shieldLockLayers: {
        reservePct: 1.0,
        directEscrowTarget: 'MedEquip Pakistan Pvt. Ltd.',
        cgiGuaranteePct: 50,
      },
      healthStatus: 'Current',
      createdAt: '2026-12-17',
    },
  ];
}

export function buildSeedInvestments(kiborRatePct: number, servicingFeePct = 2.0): LenderInvestment[] {
  const pA = buildLoanPricing('A', kiborRatePct, servicingFeePct);
  const pB = buildLoanPricing('B', kiborRatePct, servicingFeePct);

  return [
    {
      id: 'inv-201',
      loanId: 'ZR-2041',
      borrowerName: 'Bilal Mehmood',
      track: 'salaried',
      purpose: '3kW Hybrid Solar Inverter & Family Medical Backup',
      grade: 'A',
      slicePKR: 50_000,
      grossAprPct: pA.grossAprPct,
      netYieldPct: pA.netLenderYieldPct,
      tenureMonths: 12,
      monthlyCashflowPKR: 4_538,
      projectedProfitPKR: 4_452,
      profitEarnedToDatePKR: 1_113,
      healthStatus: 'Current',
      nextPayoutDate: '05 Jan 2027',
      investedAt: '2026-09-12',
    },
    {
      id: 'inv-202',
      loanId: 'ZR-2042',
      borrowerName: 'Sana Tariq',
      track: 'sme',
      purpose: 'Retail Apparel Inventory Restocking (Winter Season)',
      grade: 'B',
      slicePKR: 40_000,
      grossAprPct: pB.grossAprPct,
      netYieldPct: pB.netLenderYieldPct,
      tenureMonths: 12,
      monthlyCashflowPKR: 3_706,
      projectedProfitPKR: 4_477,
      profitEarnedToDatePKR: 746,
      healthStatus: 'Current',
      nextPayoutDate: '05 Jan 2027',
      investedAt: '2026-10-14',
    },
    {
      id: 'inv-203',
      loanId: 'ZR-2043',
      borrowerName: 'Hamza Raza',
      track: 'student',
      purpose: 'Final-Year CS Tuition & Development Laptop',
      grade: 'B',
      slicePKR: 25_000,
      grossAprPct: pB.grossAprPct,
      netYieldPct: pB.netLenderYieldPct,
      tenureMonths: 12,
      monthlyCashflowPKR: 2_316,
      projectedProfitPKR: 2_798,
      profitEarnedToDatePKR: 233,
      healthStatus: 'Reserve Covered',
      nextPayoutDate: '10 Jan 2027',
      investedAt: '2026-11-10',
    },
  ];
}

export const INITIAL_BORROWER_ACTIVE_LOANS: BorrowerActiveLoan[] = [
  {
    id: 'ZR-1984',
    purpose: 'Home Office Fiber Upgrade & Inverter Setup',
    track: 'salaried',
    grade: 'A',
    principalPKR: 200_000,
    remainingPrincipalPKR: 138_420,
    tenureMonths: 12,
    paidInstallments: 4,
    monthlyInstallmentPKR: 18_336,
    grossAprPct: 18.0,
    nextDueDate: '01 Jan 2027',
    streakCount: 4,
    status: 'Current',
  },
];

export const INITIAL_SECONDARY_NOTES: SecondaryNoteListing[] = [
  {
    id: 'NT-401',
    loanId: 'ZR-2041',
    sellerName: 'Tariq Mahmood',
    borrowerCity: 'Lahore',
    track: 'salaried',
    grade: 'A',
    faceValuePKR: 25_000,
    askingPricePKR: 24_750,
    remainingMonths: 9,
    netYieldPct: 16.4,
    listedAt: '2026-12-18',
  },
  {
    id: 'NT-402',
    loanId: 'ZR-2044',
    sellerName: 'Nadia Hussain',
    borrowerCity: 'Faisalabad',
    track: 'sme',
    grade: 'A',
    faceValuePKR: 40_000,
    askingPricePKR: 39_800,
    remainingMonths: 14,
    netYieldPct: 16.2,
    listedAt: '2026-12-19',
  },
  {
    id: 'NT-403',
    loanId: 'ZR-2042',
    sellerName: 'Salman Raza',
    borrowerCity: 'Lahore',
    track: 'sme',
    grade: 'B',
    faceValuePKR: 20_000,
    askingPricePKR: 19_850,
    remainingMonths: 10,
    netYieldPct: 20.3,
    listedAt: '2026-12-20',
  },
];

export const COMPETITIVE_BENCHMARKS = [
  {
    platform: 'Zariya (Pakistan — Proposed)',
    model: 'Multi-segment P2P marketplace (Salaried, Students, SMEs, Startups)',
    underwriting: 'eCIB + cash-flow scoring, KIBOR-linked pricing, fractional slices (Rs5,000+), and Shield-Lock 3-layer safeguard',
    lesson: 'Built specifically for Pakistan’s 2025–2026 SECP P2P rules and Raast payment rails',
  },
  {
    platform: 'Commercial Banks in Pakistan (e.g., HBL, Meezan)',
    model: 'Traditional balance-sheet deposit & lending model',
    underwriting: 'Requires property mortgage, cash margin, or long audited financials; depositors earn low savings rates',
    lesson: 'High collateral barrier excludes students, startups, and small shops; slow 3–6 week approvals',
  },
  {
    platform: 'Pakistani Digital Nano-Lenders (SECP NBFC apps)',
    model: 'Balance-sheet micro/nano consumer lending (<= Rs50,000)',
    underwriting: 'Automated mobile scoring for tiny 30–90 day loans; strictly capped at 70%–90% APR under Nov 2026 SECP rules',
    lesson: 'Cannot fund larger SME working capital, startup growth, or multi-semester university tuition',
  },
  {
    platform: 'Funding Circle (International — UK & US)',
    model: 'Pure-play SME P2P & institutional business lending marketplace',
    underwriting: 'Proprietary cash-flow credit scoring for small businesses; fast digital decisions without real-estate collateral',
    lesson: 'Validates cash-flow underwriting for SMEs, though shifted heavily toward institutional funders over retail individuals',
  },
  {
    platform: 'Prosper (International — USA)',
    model: 'Consumer P2P lending marketplace (founded 2005)',
    underwriting: 'Assigns transparent credit grades (AA to HR) with risk-adjusted rates and fractional $25 notes for retail investors',
    lesson: 'Proves fractional note diversification and transparent risk-grade pricing work for salaried borrowers',
  },
] as const;

export const RISK_GOVERNANCE_ROWS = [
  {
    category: 'Credit / Default Risk',
    exposure: 'Borrower job loss, business slowdown, or startup failure without property collateral',
    control: 'eCIB bureau screening, 30%–35% DSTI cap, Shield-Lock 3-layer safeguard (reserve, vendor escrow, CGI co-guarantee), and 20+ loan fractional diversification',
  },
  {
    category: 'Fraud & Identity Risk',
    exposure: 'Synthetic CNICs, forged bank statements, or loan diversion',
    control: 'NADRA biometric e-KYC, direct bank/POS cash-flow verification, supplier/university direct disbursement, and strict ban on anonymous or foreign funds',
  },
  {
    category: 'Cyber & Data Privacy',
    exposure: 'Unauthorized access to CNIC records, bank details, or repayment data',
    control: 'Pakistan-hosted encrypted cloud servers, AES-256 encryption, MFA, annual penetration testing, and zero access to user phone contacts or galleries',
  },
  {
    category: 'Liquidity Risk',
    exposure: 'Unfunded loan listings or retail lenders needing cash before maturity',
    control: '7-day funding window with automatic escrow refund if under-subscribed, plus a secondary note-transfer board for performing Grade A/B loan slices',
  },
  {
    category: 'Regulatory & Conduct Risk',
    exposure: 'Non-compliance with APR caps, disclosures, or collection rules',
    control: 'Mandatory bilingual (English/Urdu) Key Fact Statements, 24-hour cooling-off period, ethical collection hours (7 AM–10 PM), and hard-coded SECP APR compliance',
  },
] as const;
