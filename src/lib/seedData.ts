import { KiborConfig, LenderInvestment, LoanListing, UserRole } from './p2pEngine';

export interface AppUser {
  id: string;
  fullName: string;
  email: string;
  cnic: string;
  city: string;
  role: UserRole;
  walletPKR: number;
  password?: string;
}

export const PAKISTAN_CITIES = [
  'Karachi',
  'Lahore',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Quetta',
  'Sialkot',
] as const;

export const INITIAL_KIBOR_CONFIG: KiborConfig = {
  tenor: '6M',
  ratePct: 11.75,
  servicingFeePct: 0.25,
  originationFeePct: 0.5,
};

export const DEMO_USERS: AppUser[] = [
  {
    id: 'usr-borrower-1',
    fullName: 'Ayesha Siddiqui',
    email: 'ayesha@zariya.pk',
    cnic: '35202-4819203-2',
    city: 'Lahore',
    role: 'borrower',
    walletPKR: 120_000,
    password: 'zariya123',
  },
  {
    id: 'usr-lender-1',
    fullName: 'Kamran Qureshi',
    email: 'kamran@zariya.pk',
    cnic: '42101-7391042-1',
    city: 'Karachi',
    role: 'lender',
    walletPKR: 450_000,
    password: 'zariya123',
  },
];

export function buildSeedLoans(kiborRatePct: number): LoanListing[] {
  return [
    {
      id: 'ZR-1041',
      borrowerName: 'Bilal Mehmood',
      borrowerCity: 'Islamabad',
      purpose: '3kW Hybrid Solar Inverter for Architecture Studio',
      category: 'Solar & Energy',
      amountPKR: 350_000,
      fundedPKR: 225_000,
      tenureMonths: 12,
      tier: 'A',
      trustScore: 88.4,
      kiborRatePct,
      riskPremiumPct: 1.0,
      aprPct: Number((kiborRatePct + 1.0).toFixed(2)),
      peerCircleVouches: 2,
      lendersCount: 9,
      createdAt: '2026-12-02',
    },
    {
      id: 'ZR-1042',
      borrowerName: 'Sana Tariq',
      borrowerCity: 'Lahore',
      purpose: 'Industrial Stitching Machines (2 Juki Units)',
      category: 'Small Business',
      amountPKR: 240_000,
      fundedPKR: 140_000,
      tenureMonths: 12,
      tier: 'B',
      trustScore: 74.2,
      kiborRatePct,
      riskPremiumPct: 2.75,
      aprPct: Number((kiborRatePct + 2.75).toFixed(2)),
      peerCircleVouches: 2,
      lendersCount: 6,
      createdAt: '2026-12-03',
    },
    {
      id: 'ZR-1043',
      borrowerName: 'Faisal Nawaz',
      borrowerCity: 'Faisalabad',
      purpose: 'Export Apparel Packaging & Carton Inventory',
      category: 'Small Business',
      amountPKR: 480_000,
      fundedPKR: 310_000,
      tenureMonths: 18,
      tier: 'A',
      trustScore: 84.0,
      kiborRatePct,
      riskPremiumPct: 1.25,
      aprPct: Number((kiborRatePct + 1.25).toFixed(2)),
      peerCircleVouches: 1,
      lendersCount: 14,
      createdAt: '2026-12-04',
    },
    {
      id: 'ZR-1044',
      borrowerName: 'Dr. Hina Farooq',
      borrowerCity: 'Karachi',
      purpose: 'Dental Clinic Ultrasonic Scaler & Sterilizer',
      category: 'Healthcare',
      amountPKR: 180_000,
      fundedPKR: 95_000,
      tenureMonths: 9,
      tier: 'C',
      trustScore: 59.5,
      kiborRatePct,
      riskPremiumPct: 5.0,
      aprPct: Number((kiborRatePct + 5.0).toFixed(2)),
      peerCircleVouches: 2,
      lendersCount: 4,
      createdAt: '2026-12-05',
    },
    {
      id: 'ZR-1045',
      borrowerName: 'Usman Arshad',
      borrowerCity: 'Multan',
      purpose: 'Drip Irrigation Kit for 4-Acre Mango Orchard',
      category: 'Agri & Equipment',
      amountPKR: 300_000,
      fundedPKR: 255_000,
      tenureMonths: 12,
      tier: 'B',
      trustScore: 71.8,
      kiborRatePct,
      riskPremiumPct: 2.5,
      aprPct: Number((kiborRatePct + 2.5).toFixed(2)),
      peerCircleVouches: 3,
      lendersCount: 11,
      createdAt: '2026-12-05',
    },
  ];
}

export function buildSeedInvestments(kiborRatePct: number): LenderInvestment[] {
  const aprA = Number((kiborRatePct + 1.0).toFixed(2));
  const aprB = Number((kiborRatePct + 2.75).toFixed(2));
  return [
    {
      id: 'inv-101',
      loanId: 'ZR-1041',
      borrowerName: 'Bilal Mehmood',
      purpose: '3kW Hybrid Solar Inverter for Architecture Studio',
      tier: 'A',
      slicePKR: 50_000,
      aprPct: aprA,
      tenureMonths: 12,
      monthlyCashflowPKR: 4_461,
      projectedProfitPKR: 3_407,
      investedAt: '2026-12-03',
    },
    {
      id: 'inv-102',
      loanId: 'ZR-1042',
      borrowerName: 'Sana Tariq',
      purpose: 'Industrial Stitching Machines (2 Juki Units)',
      tier: 'B',
      slicePKR: 35_000,
      aprPct: aprB,
      tenureMonths: 12,
      monthlyCashflowPKR: 3_151,
      projectedProfitPKR: 2_724,
      investedAt: '2026-12-04',
    },
  ];
}
