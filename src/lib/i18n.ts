export type Language = 'en' | 'ur';

export interface BilingualText {
  en: string;
  ur: string;
}

export const UI_COPY = {
  brandSubtitle: {
    en: 'Direct Peer-to-Peer Credit Marketplace · Pakistan',
    ur: 'پاکستان کا براہِ راست پیئر ٹو پیئر قرضہ بازار',
  },
  heroHeadline: {
    en: 'Transparent PKR lending priced at KIBOR plus clear risk-grade spreads.',
    ur: 'کائبور اور واضح رسک گریڈ اسپریڈ پر مبنی شفاف پی کے آر قرضہ۔',
  },
  heroDescription: {
    en: 'Zariya directly connects verified salaried professionals, university students, small businesses, and early-stage startups with retail lenders starting from Rs5,000 — safeguarded by our 3-layer Shield-Lock system with zero property mortgage required.',
    ur: 'ذریعہ تنخواہ دار افراد، یونیورسٹی طلباء، چھوٹے کاروباروں اور اسٹارٹ اپس کو بغیر کسی جائیداد کی ضمانت کے براہِ راست انفرادی سرمایہ کاروں (کم از کم 5,000 روپے) سے جوڑتا ہے۔',
  },
  tickerKibor: {
    en: '6-Month KIBOR (SBP Dec 11, 2026)',
    ur: '6 ماہ کا کائبور (اسٹیٹ بینک)',
  },
  tickerFunded: {
    en: 'Total Active Loans Funded',
    ur: 'کل فعال قرضے',
  },
  tickerYield: {
    en: 'Average Net Lender Yield',
    ur: 'اوسط خالص منافع کی شرح',
  },
  tickerDefault: {
    en: 'Platform Default Rate',
    ur: 'پلیٹ فارم ڈیفالٹ شرح',
  },
  roleBorrowerTitle: {
    en: 'Apply for a Loan (Borrower)',
    ur: 'قرض کے لیے درخواست دیں (قرض دہندہ نہیں، قرض خواہ)',
  },
  roleBorrowerDesc: {
    en: 'Select your segment track to get an instant risk grade, KIBOR breakdown, and bilingual Key Fact Statement.',
    ur: 'اپنا زمرہ منتخب کریں اور فوری رسک گریڈ، کائبور تفصیل اور دو لسانی کی فیکٹ اسٹیٹمنٹ حاصل کریں۔',
  },
  roleLenderTitle: {
    en: 'Start Lending (Investor)',
    ur: 'سرمایہ کاری شروع کریں (لینڈر)',
  },
  roleLenderDesc: {
    en: 'Fund fractional loan slices starting from Rs5,000 across vetted borrowers and earn 16%–24% p.a. net monthly cash returns.',
    ur: '5,000 روپے سے تصدیق شدہ قرضوں میں حصہ ڈالیں اور سالانہ 16 سے 24 فیصد تک ماہانہ خالص منافع کمائیں۔',
  },
  kfsTitle: {
    en: 'Key Fact Statement (KFS) — SECP Circular 26 of 2026',
    ur: 'کی فیکٹ اسٹیٹمنٹ (KFS) — ایس ای سی پی سرکلر 26 برائے 2026',
  },
  kfsCoolingOff: {
    en: 'Mandatory 24-hour cooling-off period applies after approval before disbursement.',
    ur: 'منظوری کے بعد رقم کی منتقلی سے قبل 24 گھنٹے کی لازمی کولنگ آف مدت لاگو ہوتی ہے۔',
  },
  kfsCollectionHours: {
    en: 'Ethical collection communication hours: 7:00 AM – 10:00 PM PKT only. Zero access to phone contacts or gallery.',
    ur: 'وصولی کے اخلاقی اوقات: صبح 7:00 بجے تا رات 10:00 بجے۔ فون روابط یا گیلری تک کوئی رسائی نہیں۔',
  },
  kfsLabels: {
    principal: { en: 'Approved Loan Principal', ur: 'منظور شدہ اصل رقم' },
    grade: { en: 'Assigned Risk Grade', ur: 'تفویض کردہ رسک گریڈ' },
    kibor: { en: '6M KIBOR Benchmark', ur: '6 ماہ کا کائبور بینچ مارک' },
    spread: { en: 'Risk-Grade Credit Spread', ur: 'رسک گریڈ کریڈٹ اسپریڈ' },
    apr: { en: 'Borrower Gross Annual Rate (APR)', ur: 'مجموعی سالانہ شرح سود / منافع' },
    originationFee: { en: 'One-Time Origination Fee', ur: 'یکمشت پراسیسنگ فیس' },
    netDisbursed: { en: 'Net Cash Disbursed', ur: 'خالص قابلِ وصول رقم' },
    installment: { en: 'Equal Monthly Installment', ur: 'ماہانہ مساوی قسط' },
    totalMarkup: { en: 'Total Markup / Profit', ur: 'کل مارک اپ / منافع' },
    totalRepay: { en: 'Total Borrower Repayment', ur: 'کل واجب الادا رقم' },
    shieldLock: { en: 'Shield-Lock Protection', ur: 'شیلڈ لاک تحفظ' },
    schedule: { en: 'Month-by-Month Repayment Schedule', ur: 'ماہانہ ادائیگی کا شیڈول' },
  },
} as const;
