"""
Zariya — Direct Peer-to-Peer Credit Marketplace (Pakistan)
==========================================================
COMSATS University Islamabad, Lahore Campus — FinTech Assignment 3
Private-Banking Edition (Sovereign Emerald · Burnished Brass · Mineral Alabaster)
Built with Streamlit, NumPy, and Matplotlib.

Core Policy:
- 6-Month KIBOR Benchmark: 12.00% p.a. (Current Rate, Dec 22, 2026)
- Borrower Tracks: Salaried (Rs100k-400k), Students (Rs50k-150k), MSMEs (Rs250k-800k), Startups (Rs300k-1M)
- Pricing: Grade A (KIBOR + 5.41% = 17.41%), Grade B (+9.41% = 21.41%), Grade C (+13.41% = 25.41%)
- Fees: 2.0%-3.5% Borrower Origination (2.5% blended) | 2.00% p.a. Lender Servicing
- Safeguard: Shield-Lock 3-Layer Non-Collateral Protection (Dynamic Reserve + Direct Vendor Escrow + CGI 40%-50%)
"""

from __future__ import annotations

import html
import math
from typing import Dict, List

import matplotlib.pyplot as plt
import numpy as np
import streamlit as st

# ---------------------------------------------------------------------------
# Design Tokens (Synced with Zariya React Banking Frontend)
# ---------------------------------------------------------------------------
EMERALD = "#0D3B2B"
EMERALD_DEEP = "#09261C"
INK = "#0B1F18"
INK_SEC = "#3F4D47"
INK_MUTED = "#66756E"
BRASS = "#B08D45"
BRASS_LIGHT = "#D2B470"
MINERAL = "#F6F7F5"
HAIRLINE = "#E2E6E3"
CRIMSON = "#9E2A2B"

# ---------------------------------------------------------------------------
# Financial Policy Constants (Assignment 3)
# ---------------------------------------------------------------------------
DEFAULT_KIBOR_TENORS: Dict[str, float] = {"3M": 11.75, "6M": 12.00, "12M": 12.30}
DEFAULT_KIBOR_RATE = 12.00
LENDER_SERVICING_FEE_PCT = 2.00
BLENDED_ORIGINATION_FEE_PCT = 2.50
MIN_SLICE_PKR = 5_000
MAX_DSTI_PCT = 35.0
FIXING_DATE = "22 Dec 2026"
ESCROW_IBAN = "PK42 ZRYA 0000 0481 9203 8841"

TRACK_SPECS: Dict[str, Dict] = {
    "salaried": {
        "label": "Salaried Individuals",
        "short": "Salaried",
        "min": 100_000,
        "max": 400_000,
        "default": 250_000,
        "income": 150_000,
        "tenure": 12,
        "escrow": "Direct Raast Account",
        "docs": "3-month salary slips · Bank statement · Employment letter",
        "cgi": 0,
    },
    "student": {
        "label": "University Students",
        "short": "Student",
        "min": 50_000,
        "max": 150_000,
        "default": 100_000,
        "income": 160_000,
        "tenure": 12,
        "escrow": "University Treasurer Escrow",
        "docs": "HEC university ID · Fee challan · Guardian co-signer CNIC",
        "cgi": 0,
    },
    "sme": {
        "label": "Small Businesses (MSMEs)",
        "short": "MSME",
        "min": 250_000,
        "max": 800_000,
        "default": 300_000,
        "income": 220_000,
        "tenure": 12,
        "escrow": "Direct-to-Supplier Escrow",
        "docs": "6-month POS/bank inflows · Supplier invoice · Tax registration",
        "cgi": 45,
    },
    "startup": {
        "label": "Early-Stage Startups",
        "short": "Startup",
        "min": 300_000,
        "max": 1_000_000,
        "default": 500_000,
        "income": 320_000,
        "tenure": 18,
        "escrow": "Milestone Supplier Escrow",
        "docs": "SECP incorporation · Signed B2B contract/PO · 12-month cash flow",
        "cgi": 40,
    },
}

GRADE_RULES: Dict[str, Dict] = {
    "A": {
        "label": "Grade A — Low Risk",
        "segment": "Confirmed salaried (2+ yrs) & established SMEs",
        "spread": 5.41,
        "orig_fee": 2.0,
        "reserve": 1.0,
        "pd": 0.011,
        "lgd": 0.35,
        "max_dsti": 35.0,
    },
    "B": {
        "label": "Grade B — Moderate Risk",
        "segment": "Salaried (6+ mos), small shops, co-signed students",
        "spread": 9.41,
        "orig_fee": 2.5,
        "reserve": 2.0,
        "pd": 0.028,
        "lgd": 0.42,
        "max_dsti": 33.0,
    },
    "C": {
        "label": "Grade C — Growth Risk",
        "segment": "Early-stage startups & newer micro-businesses",
        "spread": 13.41,
        "orig_fee": 3.5,
        "reserve": 3.5,
        "pd": 0.054,
        "lgd": 0.48,
        "max_dsti": 30.0,
    },
}

TIER_POLICIES: Dict[str, Dict] = {
    "conservative": {
        "label": "Conservative",
        "grades": ["A"],
        "cap_pct": 10,
        "desc": "Focuses on Grade A confirmed salaried and established SME borrowers with 10% single-loan exposure cap.",
    },
    "balanced": {
        "label": "Balanced",
        "grades": ["A", "B"],
        "cap_pct": 10,
        "desc": "Blends Grade A and Grade B notes across salaried, student, and SME tracks under SECP prudential caps.",
    },
    "growth": {
        "label": "Growth",
        "grades": ["A", "B", "C"],
        "cap_pct": 5,
        "desc": "Unlocks Grade C startups and micro-businesses with a tighter 5% max single-loan exposure limit.",
    },
}

COMPETITIVE_BENCHMARKS = [
    ("Zariya (Pakistan — Proposed)", "Multi-segment P2P marketplace (Salaried, Students, MSMEs, Startups)", "eCIB + cash-flow scoring, KIBOR pricing, Rs5k slices, Shield-Lock 3-layer safeguard", "Built specifically for Pakistan's 2025-2026 SECP P2P rules & Raast rails"),
    ("Commercial Banks (e.g., HBL, Meezan)", "Traditional balance-sheet deposit & lending model", "Requires property mortgage, cash margin, or long audited financials; low deposit yields", "High collateral barrier excludes students, startups, and small shops; 3-6 week approvals"),
    ("Pakistani Digital Nano-Lenders", "Balance-sheet micro/nano consumer lending (<= Rs50,000)", "Automated mobile scoring for 30-90 day loans; APR capped 70%-90% under Nov 2026 rules", "Cannot fund larger SME working capital, startup growth, or semester tuition"),
    ("Funding Circle (UK & US)", "Pure-play SME P2P & institutional lending marketplace", "Proprietary cash-flow credit scoring; fast decisions without real-estate collateral", "Validates cash-flow SME underwriting; shifted heavily toward institutional funders"),
    ("Prosper (USA)", "Consumer P2P lending marketplace (founded 2005)", "Transparent AA-HR credit grades and fractional $25 notes for retail investors", "Proves fractional note diversification and transparent grade-based pricing"),
]

RISK_GOVERNANCE = [
    ("Credit / Default Risk", "Job loss, business slowdown, or startup failure without property collateral", "eCIB screening, 30%-35% DSTI cap, Shield-Lock 3-layer safeguard, and 20+ loan diversification"),
    ("Fraud & Identity Risk", "Synthetic CNICs, forged statements, or loan diversion", "NADRA biometric e-KYC, direct bank/POS verification, supplier escrow, zero anonymous funds"),
    ("Cyber & Data Privacy", "Unauthorized access to CNIC records, bank details, or repayment data", "Pakistan-hosted encrypted cloud servers, AES-256, MFA, annual pen-testing, zero contact access"),
    ("Liquidity Risk", "Unfunded listings or lenders needing cash before maturity", "7-day funding window with auto escrow refund + Secondary Note-Transfer Board (Grade A/B)"),
    ("Regulatory & Conduct", "Non-compliance with APR caps, disclosures, or collection rules", "Mandatory bilingual (English/Urdu) KFS, 24h cooling-off period, 7 AM-10 PM ethical collections"),
]


# ---------------------------------------------------------------------------
# Helpers & Financial Engine
# ---------------------------------------------------------------------------
def fmt_rs(amount: float) -> str:
    return f"Rs{int(round(amount)):,}"


def md_html(markup: str) -> None:
    """Render HTML flush-left so Streamlit Markdown never parses indentation as code."""
    cleaned = "\n".join(line.lstrip() for line in markup.strip().splitlines())
    st.markdown(cleaned, unsafe_allow_html=True)


def logo_svg(variant: str = "dark", size: int = 34) -> str:
    bg = EMERALD if variant == "dark" else EMERALD
    stroke = BRASS_LIGHT if variant == "dark" else BRASS_LIGHT
    accent = "#FFFFFF"
    return (
        f'<svg width="{size}" height="{size}" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">'
        f'<rect width="40" height="40" rx="10" fill="{bg}" stroke="{stroke}" stroke-width="1.2"/>'
        f'<path d="M11 13H29L18.5 23.5" stroke="{accent}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'
        f'<path d="M29 27H11L21.5 16.5" stroke="{stroke}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'
        f'<circle cx="20" cy="20" r="2.2" fill="{stroke}"/>'
        f'</svg>'
    )


def compute_emi_schedule(principal: float, annual_apr: float, tenure: int, servicing_pct: float = LENDER_SERVICING_FEE_PCT):
    r = (annual_apr / 100.0) / 12.0
    fee_r = (servicing_pct / 100.0) / 12.0
    emi = principal * r * ((1 + r) ** tenure) / (((1 + r) ** tenure) - 1) if r > 0 else principal / tenure
    months = np.arange(1, tenure + 1)
    princ_arr, markup_arr, fee_arr, bal_arr = [], [], [], []
    bal = float(principal)
    for m in range(tenure):
        markup = bal * r
        fee = min(markup, bal * fee_r)
        princ = bal if m == tenure - 1 else min(bal, emi - markup)
        bal = max(0.0, bal - princ)
        princ_arr.append(princ)
        markup_arr.append(markup)
        fee_arr.append(fee)
        bal_arr.append(bal)
    return months, np.array(princ_arr), np.array(markup_arr), np.array(fee_arr), np.array(bal_arr), float(emi)


def compute_unit_economics(blended_loan: float, annual_opex: float, orig_pct: float = BLENDED_ORIGINATION_FEE_PCT, servicing_pct: float = LENDER_SERVICING_FEE_PCT):
    orig_rev = round(blended_loan * (orig_pct / 100.0))
    apr_blended = 22.0
    _, _, markup, fees, _, _ = compute_emi_schedule(blended_loan, apr_blended, 12, servicing_pct)
    serv_rev = round(float(np.sum(fees)))
    escrow_rev = 700
    gross_rev = orig_rev + serv_rev + escrow_rev
    reserve_cost = round(blended_loan * 0.01 + orig_rev * 0.15)
    kyc_cost = 1_450
    cac_cost = 1_357
    net_contrib = max(1, gross_rev - reserve_cost - kyc_cost - cac_cost)
    be_loans = math.ceil(annual_opex / net_contrib)
    return {
        "orig_rev": orig_rev,
        "serv_rev": serv_rev,
        "escrow_rev": escrow_rev,
        "gross_rev": gross_rev,
        "reserve_cost": reserve_cost,
        "kyc_cost": kyc_cost,
        "cac_cost": cac_cost,
        "net_contrib": net_contrib,
        "be_loans": be_loans,
        "be_volume": be_loans * blended_loan,
    }


def simulate_monte_carlo(investments: List[Dict], kibor_rate: float, n_sims: int = 500, seed: int = 2026):
    rng = np.random.default_rng(seed)
    total_principal = sum(i["slice"] for i in investments)
    if total_principal <= 0:
        return np.array([kibor_rate]), kibor_rate, kibor_rate, kibor_rate
    yields = []
    for _ in range(n_sims):
        total_return = 0.0
        for inv in investments:
            rule = GRADE_RULES[inv["grade"]]
            apr = kibor_rate + rule["spread"]
            net_r = (apr - LENDER_SERVICING_FEE_PCT) / 100.0
            defaulted = rng.random() < rule["pd"]
            if defaulted:
                cgi_cov = inv.get("cgi", 0) / 100.0
                reserve_buf = 0.25 if inv["grade"] == "A" else 0.18 if inv["grade"] == "B" else 0.12
                eff_lgd = max(0.05, rule["lgd"] * (1.0 - cgi_cov) - reserve_buf)
                total_return += inv["slice"] * (1.0 - eff_lgd)
            else:
                total_return += inv["slice"] * (1.0 + net_r)
        yields.append(((total_return / total_principal) - 1.0) * 100.0)
    arr = np.array(yields)
    return arr, float(np.mean(arr)), float(np.percentile(arr, 5)), float(np.percentile(arr, 95))


def evaluate_scorecard(track: str, income: float, debt: float, ecib: int, tenure_months: int, emi_est: float):
    spec = TRACK_SPECS[track]
    dsti = ((debt + emi_est) / max(1.0, income)) * 100.0
    ecib_pts = min(30, max(5, round(((ecib - 500) / 350.0) * 30)))
    dsti_pts = 25 if dsti <= 25 else 20 if dsti <= 30 else 15 if dsti <= 35 else 5
    cashflow_pts = 20 if income >= 200_000 else 16 if income >= 120_000 else 11
    history_pts = 15 if tenure_months >= 24 else 11 if tenure_months >= 12 else 7
    safeguard_pts = 10 if spec["cgi"] > 0 else 8
    total = ecib_pts + dsti_pts + cashflow_pts + history_pts + safeguard_pts
    eligible = dsti <= MAX_DSTI_PCT and ecib >= 580
    if not eligible:
        grade = "D"
    elif total >= 82 and track != "startup":
        grade = "A"
    elif total >= 65:
        grade = "B"
    else:
        grade = "C"
    factors = [
        ("eCIB Bureau History", ecib_pts, 30),
        ("DSTI Affordability", dsti_pts, 25),
        ("Cash-Flow Strength", cashflow_pts, 20),
        ("Tenure / Track Record", history_pts, 15),
        ("Escrow & CGI Shield", safeguard_pts, 10),
    ]
    return {"total": total, "dsti": dsti, "eligible": eligible, "grade": grade, "factors": factors}


# ---------------------------------------------------------------------------
# Banking-Grade Matplotlib Charts
# ---------------------------------------------------------------------------
def _style_ax(ax):
    ax.set_facecolor("#FFFFFF")
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.spines["left"].set_color(HAIRLINE)
    ax.spines["bottom"].set_color(HAIRLINE)
    ax.tick_params(colors=INK_MUTED, labelsize=8)
    ax.grid(axis="y", color=HAIRLINE, linewidth=0.6, alpha=0.8)
    ax.set_axisbelow(True)


def plot_amortization(months, princ, markup, bal):
    fig, ax1 = plt.subplots(figsize=(7.4, 3.1), dpi=150)
    fig.patch.set_facecolor("#FFFFFF")
    _style_ax(ax1)
    ax1.bar(months, princ / 1000.0, color=EMERALD, label="Principal (Rs '000)", width=0.58)
    ax1.bar(months, markup / 1000.0, bottom=princ / 1000.0, color="#C6A45B", label="Markup (Rs '000)", width=0.58)
    ax1.set_xlabel("Month", fontsize=8.5, color=INK_SEC)
    ax1.set_ylabel("Installment (Rs '000)", fontsize=8.5, color=INK_SEC)
    ax2 = ax1.twinx()
    ax2.spines["top"].set_visible(False)
    ax2.spines["left"].set_visible(False)
    ax2.spines["right"].set_color(HAIRLINE)
    ax2.tick_params(colors=INK_MUTED, labelsize=8)
    ax2.plot(months, bal / 1000.0, color=INK, linewidth=2.0, marker="o", markersize=3, label="Remaining Balance")
    ax2.set_ylabel("Balance (Rs '000)", fontsize=8.5, color=INK_SEC)
    l1, lb1 = ax1.get_legend_handles_labels()
    l2, lb2 = ax2.get_legend_handles_labels()
    ax1.legend(l1 + l2, lb1 + lb2, frameon=False, fontsize=7.8, loc="upper center", bbox_to_anchor=(0.5, 1.15), ncol=3)
    fig.tight_layout()
    return fig


def plot_scorecard(factors):
    fig, ax = plt.subplots(figsize=(6.8, 2.5), dpi=150)
    fig.patch.set_facecolor("#FFFFFF")
    _style_ax(ax)
    labels = [f[0] for f in factors][::-1]
    pcts = [(f[1] / f[2]) * 100.0 for f in factors][::-1]
    raw_txt = [f"{f[1]}/{f[2]}" for f in factors][::-1]
    y = np.arange(len(labels))
    ax.barh(y, [100] * len(labels), color=MINERAL, height=0.52, edgecolor=HAIRLINE, linewidth=0.6)
    colors = [EMERALD if p >= 70 else BRASS for p in pcts]
    ax.barh(y, pcts, color=colors, height=0.52)
    for idx, (p, txt) in enumerate(zip(pcts, raw_txt)):
        ax.text(min(98, p + 2), idx, txt, va="center", ha="left", fontsize=8, color=INK, fontweight="bold")
    ax.set_yticks(y)
    ax.set_yticklabels(labels, fontsize=8.5, color=INK_SEC)
    ax.set_xlim(0, 114)
    ax.set_xticks([])
    ax.grid(False)
    ax.spines["bottom"].set_visible(False)
    fig.tight_layout()
    return fig


def plot_monte_carlo(yields: np.ndarray, kibor_rate: float, exp_y: float):
    fig, ax = plt.subplots(figsize=(7.4, 2.8), dpi=150)
    fig.patch.set_facecolor("#FFFFFF")
    _style_ax(ax)
    counts, bins, patches = ax.hist(yields, bins=22, edgecolor="#FFFFFF", linewidth=0.6)
    for b, p in zip(bins[:-1], patches):
        p.set_facecolor(EMERALD if b >= kibor_rate else CRIMSON)
        p.set_alpha(0.88)
    ax.axvline(kibor_rate, color=BRASS, linestyle="--", linewidth=1.6, label=f"6M KIBOR ({kibor_rate:.2f}%)")
    ax.axvline(exp_y, color=INK, linestyle="-", linewidth=1.6, label=f"Expected Net ({exp_y:.2f}%)")
    ax.set_xlabel("Annualized Net Lender Yield (%)", fontsize=8.5, color=INK_SEC)
    ax.set_ylabel("Scenarios (n=500)", fontsize=8.5, color=INK_SEC)
    ax.legend(frameon=False, fontsize=8, loc="upper left")
    fig.tight_layout()
    return fig


def plot_break_even(annual_opex: float, net_contrib: float, be_loans: int):
    max_loans = max(12_000, int(math.ceil(be_loans * 1.6 / 1000) * 1000))
    x = np.linspace(0, max_loans, 40)
    contrib_m = (x * net_contrib) / 1_000_000.0
    opex_m = np.full_like(x, annual_opex / 1_000_000.0)
    fig, ax = plt.subplots(figsize=(7.4, 2.9), dpi=150)
    fig.patch.set_facecolor("#FFFFFF")
    _style_ax(ax)
    ax.fill_between(x, opex_m, contrib_m, where=(contrib_m >= opex_m), color=EMERALD, alpha=0.10, label="Operating Profit Zone")
    ax.plot(x, contrib_m, color=EMERALD, linewidth=2.2, label="Net Contribution Profit (PKR M)")
    ax.plot(x, opex_m, color=CRIMSON, linewidth=1.8, linestyle="--", label=f"Fixed OpEx (Rs{annual_opex/1e6:.1f}M)")
    be_y = annual_opex / 1_000_000.0
    ax.scatter([be_loans], [be_y], color=BRASS, s=60, zorder=5, edgecolor=INK, linewidth=0.8)
    ax.annotate(
        f"Break-Even: {be_loans:,}/yr",
        xy=(be_loans, be_y),
        xytext=(be_loans, be_y + max(contrib_m) * 0.14),
        ha="center",
        fontsize=8,
        fontweight="bold",
        color=EMERALD_DEEP,
        arrowprops={"arrowstyle": "->", "color": BRASS, "lw": 1.0},
    )
    ax.set_xlabel("Funded Loans per Year", fontsize=8.5, color=INK_SEC)
    ax.set_ylabel("PKR Millions", fontsize=8.5, color=INK_SEC)
    ax.legend(frameon=False, fontsize=8, loc="upper left")
    fig.tight_layout()
    return fig


# ---------------------------------------------------------------------------
# Reusable Banking UI Components (Escrow Card, Top Ribbon, KFS Header)
# ---------------------------------------------------------------------------
def render_escrow_card(holder: str, cnic: str, balance_pkr: float, label: str, tier_label: str) -> None:
    safe_holder = html.escape(holder)
    safe_cnic = html.escape(cnic)
    safe_label = html.escape(label)
    safe_tier = html.escape(tier_label)
    md_html(f"""
<div class="zy-escrow-card">
<svg class="zy-guilloche" viewBox="0 0 420 240" fill="none" xmlns="http://www.w3.org/2000/svg">
<circle cx="370" cy="40" r="110" stroke="#D2B470" stroke-opacity="0.16" stroke-width="0.9"/>
<circle cx="370" cy="40" r="150" stroke="#D2B470" stroke-opacity="0.11" stroke-width="0.8"/>
<circle cx="370" cy="40" r="190" stroke="#D2B470" stroke-opacity="0.07" stroke-width="0.7"/>
<path d="M-20 190 Q150 90 440 165" stroke="#D2B470" stroke-opacity="0.13" stroke-width="0.9"/>
<path d="M-20 212 Q165 112 440 186" stroke="#D2B470" stroke-opacity="0.09" stroke-width="0.8"/>
</svg>
<div class="zy-escrow-top">
<div class="zy-brand-row">{logo_svg("dark", 30)}<div><div class="zy-escrow-kicker">{safe_label}</div><div class="zy-escrow-title">Zariya</div></div></div>
<div class="zy-tier-tag">{safe_tier}</div>
</div>
<div class="zy-escrow-mid">
<div class="zy-escrow-kicker">Available Escrow Balance</div>
<div class="zy-escrow-bal">{fmt_rs(balance_pkr)}</div>
</div>
<div class="zy-escrow-bot">
<div><div class="zy-escrow-kicker">Account Holder · CNIC</div><div class="zy-escrow-name">{safe_holder} <span class="zy-mono-dim">{safe_cnic}</span></div></div>
<div style="text-align:right;"><div class="zy-escrow-kicker">Virtual Raast IBAN</div><div class="zy-escrow-iban">{ESCROW_IBAN}</div></div>
</div>
</div>
""")


def inject_banking_css() -> None:
    md_html("""
<style>
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=IBM+Plex+Mono:wght@400;500;600&family=Manrope:wght@400;500;600;700&family=Noto+Sans+Arabic:wght@400;600&display=swap');

:root {
  --emerald: #0D3B2B;
  --emerald-deep: #09261C;
  --ink: #0B1F18;
  --ink-sec: #3F4D47;
  --ink-muted: #66756E;
  --brass: #B08D45;
  --brass-light: #D2B470;
  --mineral: #F6F7F5;
  --hairline: #E2E6E3;
}

html, body, [class*="css"] {
  font-family: 'Manrope', 'Noto Sans Arabic', system-ui, sans-serif;
  color: var(--ink);
}

.stApp {
  background-color: var(--mineral);
}

header[data-testid="stHeader"] {
  background: rgba(246, 247, 245, 0.92);
  border-bottom: 1px solid var(--hairline);
}

.block-container {
  max-width: 1240px;
  padding-top: 1.5rem;
  padding-bottom: 3rem;
}

/* Deep Sovereign Emerald Sidebar */
section[data-testid="stSidebar"] {
  background-color: var(--emerald-deep);
  border-right: 1px solid rgba(176, 141, 69, 0.28);
}
section[data-testid="stSidebar"] * {
  color: #E9EFEA;
}
section[data-testid="stSidebar"] hr {
  border-color: rgba(255, 255, 255, 0.12);
}
section[data-testid="stSidebar"] div[role="radiogroup"] label {
  padding: 0.45rem 0.65rem;
  border-radius: 10px;
  margin-bottom: 0.18rem;
  transition: background 0.15s ease;
}
section[data-testid="stSidebar"] div[role="radiogroup"] label:hover {
  background: rgba(255, 255, 255, 0.08);
}
section[data-testid="stSidebar"] div[role="radiogroup"] label[data-baseweb="radio"] > div:first-child {
  border-color: var(--brass-light) !important;
}
section[data-testid="stSidebar"] input,
section[data-testid="stSidebar"] select {
  color: var(--ink) !important;
  background-color: #FFFFFF !important;
}

/* Typography Hierarchy */
h1, h2, .zy-serif {
  font-family: 'Fraunces', Georgia, serif !important;
  color: var(--ink);
  letter-spacing: -0.02em;
}
h3, h4 {
  font-family: 'Manrope', sans-serif !important;
  font-weight: 700;
  color: var(--ink);
}

/* Buttons */
button[kind="primary"], .stButton > button {
  background-color: var(--emerald) !important;
  color: #FFFFFF !important;
  border: 1px solid var(--emerald) !important;
  border-radius: 10px !important;
  font-weight: 600 !important;
  font-size: 0.82rem !important;
  padding: 0.45rem 1rem !important;
  transition: background-color 0.15s ease !important;
}
button[kind="primary"]:hover, .stButton > button:hover {
  background-color: var(--emerald-deep) !important;
  border-color: var(--brass) !important;
}
.stDownloadButton > button {
  background-color: #FFFFFF !important;
  color: var(--emerald) !important;
  border: 1px solid var(--hairline) !important;
  border-radius: 10px !important;
  font-weight: 600 !important;
  font-size: 0.8rem !important;
}
.stDownloadButton > button:hover {
  border-color: var(--brass) !important;
  background-color: #FAF9F6 !important;
}

/* Progress bars */
div[data-testid="stProgress"] > div > div > div {
  background-color: var(--emerald) !important;
}

/* Tabs */
div[data-baseweb="tab-list"] {
  background-color: var(--mineral);
  border: 1px solid var(--hairline);
  border-radius: 12px;
  padding: 4px;
  gap: 4px;
}
button[data-baseweb="tab"] {
  border-radius: 9px !important;
  padding: 7px 14px !important;
  font-weight: 600 !important;
  font-size: 0.8rem !important;
  color: var(--ink-muted) !important;
}
button[data-baseweb="tab"][aria-selected="true"] {
  background-color: var(--emerald) !important;
  color: #FFFFFF !important;
}
div[data-baseweb="tab-highlight"] {
  display: none !important;
}

/* Container cards */
div[data-testid="stVerticalBlockBorderWrapper"] {
  background-color: #FFFFFF;
  border: 1px solid var(--hairline) !important;
  border-radius: 16px !important;
  padding: 0.25rem;
}

/* Top Live KIBOR Ribbon */
.zy-ribbon {
  background: var(--emerald-deep);
  border-bottom: 2px solid var(--brass);
  border-radius: 14px;
  padding: 0.7rem 1.25rem;
  color: #E9EFEA;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.8rem;
  margin-bottom: 1.4rem;
  font-size: 0.76rem;
}
.zy-ribbon-group {
  display: flex;
  flex-wrap: wrap;
  gap: 1.25rem;
  align-items: center;
}
.zy-ribbon-k { color: rgba(233, 239, 234, 0.65); margin-right: 0.3rem; }
.zy-ribbon-v { font-family: 'IBM Plex Mono', monospace; font-weight: 600; color: var(--brass-light); }
.zy-ribbon-tag { font-family: 'IBM Plex Mono', monospace; font-size: 0.7rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--brass-light); }

/* Page Header */
.zy-page-hdr {
  border-bottom: 1px solid var(--hairline);
  padding-bottom: 1rem;
  margin-bottom: 1.4rem;
}
.zy-eyebrow {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 0.69rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--brass);
  margin-bottom: 0.25rem;
}
.zy-h1 {
  font-family: 'Fraunces', Georgia, serif;
  font-size: 2rem;
  font-weight: 600;
  color: var(--ink);
  letter-spacing: -0.025em;
  line-height: 1.15;
  margin: 0;
}
.zy-sub {
  font-size: 0.9rem;
  color: var(--ink-sec);
  margin-top: 0.35rem;
}

/* KPI Strip */
.zy-kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  background: #FFFFFF;
  border: 1px solid var(--hairline);
  border-radius: 16px;
  overflow: hidden;
  margin-bottom: 1.4rem;
}
.zy-kpi-cell {
  padding: 1.1rem 1.25rem;
  border-right: 1px solid var(--hairline);
}
.zy-kpi-cell:last-child { border-right: none; }
.zy-kpi-label { font-size: 0.74rem; font-weight: 500; color: var(--ink-muted); }
.zy-kpi-val {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 1.45rem;
  font-weight: 600;
  color: var(--ink);
  margin-top: 0.3rem;
}
.zy-kpi-val.emerald { color: var(--emerald); }
.zy-kpi-val.brass { color: var(--brass); }
.zy-kpi-note { font-family: 'IBM Plex Mono', monospace; font-size: 0.69rem; color: var(--ink-muted); margin-top: 0.2rem; }

/* Dark Header KFS & Worked Illustration Card */
.zy-dark-hdr {
  background: var(--emerald-deep);
  border-bottom: 2px solid var(--brass);
  border-radius: 16px 16px 0 0;
  padding: 1.15rem 1.35rem;
  color: #FFFFFF;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.8rem;
}
.zy-dark-title { font-family: 'Fraunces', serif; font-size: 1.25rem; font-weight: 600; color: #FFFFFF; margin: 0.2rem 0 0 0; }
.zy-dark-sub { font-family: 'IBM Plex Mono', monospace; font-size: 0.7rem; color: var(--brass-light); letter-spacing: 0.08em; text-transform: uppercase; }
.zy-card-body-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  background: #FFFFFF;
  border: 1px solid var(--hairline);
  border-top: none;
  border-radius: 0 0 16px 16px;
  overflow: hidden;
  margin-bottom: 1rem;
}
.zy-card-body-grid .zy-kpi-cell { padding: 0.95rem 1.1rem; }

/* Virtual Raast Escrow Pass Card */
.zy-escrow-card {
  position: relative;
  overflow: hidden;
  border-radius: 18px;
  background: linear-gradient(140deg, #0D3B2B 0%, #09261C 62%, #071B14 100%);
  border: 1px solid rgba(210, 180, 112, 0.42);
  padding: 1.25rem 1.35rem;
  color: #FFFFFF;
  min-height: 205px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  box-shadow: 0 14px 28px -12px rgba(9, 38, 28, 0.45);
}
.zy-guilloche { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.zy-escrow-top, .zy-escrow-bot { position: relative; z-index: 1; display: flex; justify-content: space-between; align-items: flex-start; gap: 0.75rem; }
.zy-escrow-mid { position: relative; z-index: 1; margin: 0.85rem 0; }
.zy-brand-row { display: flex; align-items: center; gap: 0.55rem; }
.zy-escrow-title { font-family: 'Fraunces', serif; font-size: 1.05rem; font-weight: 600; color: #FFFFFF; line-height: 1.1; }
.zy-escrow-kicker { font-family: 'IBM Plex Mono', monospace; font-size: 0.62rem; letter-spacing: 0.13em; text-transform: uppercase; color: rgba(210, 180, 112, 0.88); }
.zy-tier-tag { font-family: 'IBM Plex Mono', monospace; font-size: 0.66rem; font-weight: 600; color: var(--brass-light); border: 1px solid rgba(210, 180, 112, 0.4); border-radius: 6px; padding: 0.2rem 0.55rem; background: rgba(176, 141, 69, 0.14); }
.zy-escrow-bal { font-family: 'IBM Plex Mono', monospace; font-size: 1.75rem; font-weight: 600; letter-spacing: -0.02em; color: #FFFFFF; margin-top: 0.15rem; }
.zy-escrow-name { font-size: 0.82rem; font-weight: 600; color: #FFFFFF; margin-top: 0.12rem; }
.zy-mono-dim { font-family: 'IBM Plex Mono', monospace; font-size: 0.68rem; color: rgba(255,255,255,0.65); margin-left: 0.35rem; font-weight: 400; }
.zy-escrow-iban { font-family: 'IBM Plex Mono', monospace; font-size: 0.72rem; color: var(--brass-light); letter-spacing: 0.04em; margin-top: 0.12rem; }

/* Visual Rupee Allocation Stacked Bar */
.zy-alloc-bar {
  display: flex;
  height: 14px;
  border-radius: 999px;
  overflow: hidden;
  border: 1px solid var(--hairline);
  margin: 0.75rem 0 0.55rem 0;
}
.zy-alloc-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  font-size: 0.74rem;
  color: var(--ink-sec);
  font-family: 'IBM Plex Mono', monospace;
}
.zy-dot { display: inline-block; width: 9px; height: 9px; border-radius: 2px; margin-right: 0.35rem; }

/* Step Progress Bar */
.zy-step-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  background: #FFFFFF;
  border: 1px solid var(--hairline);
  border-radius: 16px;
  overflow: hidden;
  margin-bottom: 1.25rem;
}
.zy-step-item { display: flex; gap: 0.65rem; padding: 0.85rem 1rem; border-right: 1px solid var(--hairline); align-items: flex-start; }
.zy-step-item:last-child { border-right: none; }
.zy-step-num { width: 22px; height: 22px; border-radius: 999px; background: var(--emerald); color: var(--brass-light); font-family: 'IBM Plex Mono', monospace; font-size: 0.72rem; font-weight: 600; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.zy-step-title { font-size: 0.76rem; font-weight: 700; color: var(--ink); }
.zy-step-meta { font-size: 0.68rem; color: var(--ink-muted); margin-top: 0.1rem; }

/* Clean Banking Tables */
.zy-table-wrap {
  background: #FFFFFF;
  border: 1px solid var(--hairline);
  border-radius: 16px;
  overflow-x: auto;
  margin-bottom: 1.25rem;
}
table.zy-table { width: 100%; border-collapse: collapse; font-size: 0.78rem; }
table.zy-table th {
  background: var(--mineral);
  color: var(--ink-muted);
  font-weight: 600;
  text-align: left;
  padding: 0.7rem 1rem;
  border-bottom: 1px solid var(--hairline);
  white-space: nowrap;
}
table.zy-table td {
  padding: 0.72rem 1rem;
  border-bottom: 1px solid #F0F2F0;
  color: var(--ink-sec);
  vertical-align: top;
}
table.zy-table tr:last-child td { border-bottom: none; }
table.zy-table td.num, table.zy-table th.num { text-align: right; font-family: 'IBM Plex Mono', monospace; }
table.zy-table tr.hi td { background: var(--mineral); color: var(--ink); font-weight: 600; }
table.zy-table tr.total td { background: var(--mineral); color: var(--emerald); font-weight: 700; border-top: 2px solid var(--emerald); }

/* Trust Rail */
.zy-trust-rail {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.75rem;
  margin: 1rem 0 1.4rem 0;
}
.zy-trust-cell {
  background: #FFFFFF;
  border: 1px solid var(--hairline);
  border-radius: 12px;
  padding: 0.75rem 0.9rem;
}
.zy-trust-t { font-size: 0.78rem; font-weight: 700; color: var(--ink); }
.zy-trust-d { font-size: 0.7rem; color: var(--ink-muted); margin-top: 0.15rem; }

/* Target Audience 5-Category Grid */
.zy-cat-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.75rem;
  margin-bottom: 1.4rem;
}
.zy-cat-card {
  background: #FFFFFF;
  border: 1px solid var(--hairline);
  border-radius: 14px;
  padding: 0.95rem;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 0.75rem;
}
.zy-cat-card.dark {
  background: var(--emerald-deep);
  border-color: var(--emerald-deep);
  color: #FFFFFF;
}
.zy-cat-k { font-family: 'IBM Plex Mono', monospace; font-size: 0.64rem; font-weight: 600; color: var(--brass); }
.zy-cat-t { font-size: 0.85rem; font-weight: 700; color: var(--ink); margin-top: 0.2rem; line-height: 1.25; }
.zy-cat-d { font-size: 0.7rem; color: var(--ink-muted); margin-top: 0.3rem; line-height: 1.42; }
.zy-cat-foot { border-top: 1px solid var(--hairline); padding-top: 0.55rem; display: flex; flex-direction: column; gap: 0.18rem; }
.zy-cat-r { font-family: 'IBM Plex Mono', monospace; font-size: 0.7rem; font-weight: 600; color: var(--emerald); }
.zy-cat-m { font-size: 0.67rem; color: var(--ink-sec); }

@media (max-width: 1100px) {
  .zy-cat-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 900px) {
  .zy-kpi-grid, .zy-card-body-grid, .zy-step-grid, .zy-trust-rail {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
""")


# ---------------------------------------------------------------------------
# Session State (Seeded identically to React App)
# ---------------------------------------------------------------------------
def suggest_zariya_handle(full_name: str) -> str:
    first = full_name.strip().split()[0] if full_name.strip() else ""
    cleaned = "".join(ch for ch in first if ch.isalnum())
    return (cleaned[0].upper() + cleaned[1:].lower()) if cleaned else ""


def init_state() -> None:
    if "users" not in st.session_state:
        st.session_state.users = [
            {"name": "Ayesha Siddiqui", "email": "Ayesha@zariya.pk", "category": "Small Businesses (MSMEs)", "role": "borrower", "city": "Lahore", "cnic": "35202-4819203-2", "password": "zariya123", "wallet": 120_000},
            {"name": "Kamran Qureshi", "email": "Kamran@zariya.pk", "category": "Individual Peer Lender", "role": "lender", "city": "Karachi", "cnic": "42101-7391042-1", "password": "zariya123", "wallet": 450_000},
            {"name": "Zariya Risk Desk", "email": "Admin@zariya.pk", "category": "Risk & Escrow Admin", "role": "admin", "city": "Islamabad", "cnic": "61101-2049182-5", "password": "zariya123", "wallet": 0},
        ]
    if "active_user" not in st.session_state:
        st.session_state.active_user = st.session_state.users[1]
    if "wallet_pkr" not in st.session_state:
        st.session_state.wallet_pkr = 450_000
    if "risk_tier" not in st.session_state:
        st.session_state.risk_tier = "balanced"
    if "kibor_tenor" not in st.session_state:
        st.session_state.kibor_tenor = "6M"
    if "kibor_rate" not in st.session_state:
        st.session_state.kibor_rate = DEFAULT_KIBOR_RATE
    if "loans" not in st.session_state:
        st.session_state.loans = [
            {"id": "ZR-2041", "name": "Bilal Mehmood", "city": "Lahore", "track": "salaried", "purpose": "Solar inverter & household medical reserve", "grade": "A", "amount": 350_000, "funded": 262_500, "tenure": 12, "peers": 24, "days": 4, "cgi": 0, "escrow": ""},
            {"id": "ZR-2042", "name": "Sana Tariq", "city": "Lahore", "track": "sme", "purpose": "Winter retail inventory restocking", "grade": "B", "amount": 300_000, "funded": 210_000, "tenure": 12, "peers": 19, "days": 5, "cgi": 45, "escrow": "Verified Wholesale Supplier"},
            {"id": "ZR-2043", "name": "Hamza Raza", "city": "Islamabad", "track": "student", "purpose": "Semester tuition & development laptop", "grade": "B", "amount": 120_000, "funded": 85_000, "tenure": 12, "peers": 11, "days": 6, "cgi": 0, "escrow": "University Treasurer Escrow"},
            {"id": "ZR-2044", "name": "Ayesha Siddiqui", "city": "Karachi", "track": "sme", "purpose": "Clinic diagnostic equipment upgrade", "grade": "A", "amount": 500_000, "funded": 400_000, "tenure": 18, "peers": 31, "days": 3, "cgi": 50, "escrow": "MedCore Supply Escrow"},
            {"id": "ZR-2045", "name": "KhetLink AgriTech", "city": "Karachi", "track": "startup", "purpose": "B2B cold-chain fulfillment milestone", "grade": "C", "amount": 800_000, "funded": 390_000, "tenure": 18, "peers": 28, "days": 7, "cgi": 40, "escrow": "Milestone Vendor Account"},
        ]
    if "secondary_notes" not in st.session_state:
        st.session_state.secondary_notes = [
            {"id": "SN-101", "loan_id": "ZR-2041", "seller": "Usman Q.", "city": "Lahore", "track": "salaried", "grade": "A", "face": 25_000, "ask": 24_600, "rem": 9, "yield_pct": 16.4},
            {"id": "SN-102", "loan_id": "ZR-2042", "seller": "Mariam K.", "city": "Islamabad", "track": "sme", "grade": "B", "face": 15_000, "ask": 14_750, "rem": 8, "yield_pct": 20.5},
        ]
    if "investments" not in st.session_state:
        st.session_state.investments = [
            {"id": "INV-1", "loan_id": "ZR-2041", "name": "Bilal Mehmood", "track": "salaried", "grade": "A", "slice": 40_000, "earned": 2_180, "payout": "05 Jan 2027", "status": "Current", "cgi": 0},
            {"id": "INV-2", "loan_id": "ZR-2042", "name": "Sana Tariq", "track": "sme", "grade": "B", "slice": 30_000, "earned": 1_840, "payout": "05 Jan 2027", "status": "Current", "cgi": 45},
            {"id": "INV-3", "loan_id": "ZR-2044", "name": "Ayesha Siddiqui", "track": "sme", "grade": "A", "slice": 35_000, "earned": 1_610, "payout": "05 Jan 2027", "status": "Current", "cgi": 50},
            {"id": "INV-4", "loan_id": "ZR-2045", "name": "KhetLink AgriTech", "track": "startup", "grade": "C", "slice": 15_000, "earned": 920, "payout": "05 Jan 2027", "status": "Reserve Covered", "cgi": 40},
        ]
    if "borrower_loans" not in st.session_state:
        st.session_state.borrower_loans = [
            {"id": "ZR-2042", "purpose": "Winter retail inventory restocking", "track": "sme", "grade": "B", "apr": 22.00, "principal": 300_000, "rem": 228_400, "emi": 28_078, "paid": 3, "tenure": 12, "streak": 3, "due": "05 Jan 2027", "status": "Active"},
        ]


# ---------------------------------------------------------------------------
# View Renderers
# ---------------------------------------------------------------------------
def view_landing_calc(kibor: float, lang: str) -> None:
    is_ur = lang == "Urdu"
    headline = "Transparent Lending &amp; Shared Returns" if not is_ur else "شفاف پیئر ٹو پیئر قرضہ اور مشترکہ منافع"
    sub = (
        "Direct peer-to-peer credit marketplace built for Pakistan — KIBOR-anchored pricing, "
        "fractional retail slices from Rs5,000, and Shield-Lock 3-layer non-collateral safeguards."
        if not is_ur
        else "پاکستان کے لیے شفاف پیئر ٹو پیئر کریڈٹ مارکیٹ پلیس — کائبور سے منسلک شرح اور تین سطحی تحفظ۔"
    )
    md_html(f"""
<div class="zy-page-hdr">
<div class="zy-eyebrow">Private-Banking P2P Marketplace · Pakistan</div>
<h1 class="zy-h1">{headline}</h1>
<div class="zy-sub">{sub}</div>
</div>
""")

    total_funded = sum(l["funded"] for l in st.session_state.loans)
    md_html(f"""
<div class="zy-kpi-grid">
<div class="zy-kpi-cell"><div class="zy-kpi-label">6-Month KIBOR Benchmark</div><div class="zy-kpi-val emerald">{kibor:.2f}%</div><div class="zy-kpi-note">SBP Fixing · {FIXING_DATE}</div></div>
<div class="zy-kpi-cell"><div class="zy-kpi-label">Active Loans Funded</div><div class="zy-kpi-val">{fmt_rs(total_funded)}</div><div class="zy-kpi-note">{len(st.session_state.loans)} vetted listings live</div></div>
<div class="zy-kpi-cell"><div class="zy-kpi-label">Avg Net Lender Yield</div><div class="zy-kpi-val emerald">18.40%</div><div class="zy-kpi-note">After 2.00% servicing fee</div></div>
<div class="zy-kpi-cell"><div class="zy-kpi-label">Platform Default Rate</div><div class="zy-kpi-val brass">1.40%</div><div class="zy-kpi-note">Shield-Lock 3-layer covered</div></div>
</div>
<div class="zy-trust-rail">
<div class="zy-trust-cell"><div class="zy-trust-t">SECP S.R.O. 2121(I)/2025</div><div class="zy-trust-d">Segregated trustee escrow &amp; CGI</div></div>
<div class="zy-trust-cell"><div class="zy-trust-t">SBP Raast &amp; eCIB</div><div class="zy-trust-d">Instant settlement &amp; live CIR</div></div>
<div class="zy-trust-cell"><div class="zy-trust-t">Shield-Lock Safeguard</div><div class="zy-trust-d">Zero real-estate collateral required</div></div>
<div class="zy-trust-cell"><div class="zy-trust-t">Bilingual KFS &amp; 24h Cool-Off</div><div class="zy-trust-d">Circular No. 12/2024 &amp; 26/2026</div></div>
</div>
<div style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:0.5rem;margin:0.4rem 0 0.7rem 0;">
<div>
<div class="zy-eyebrow">Target Audience · Five Core Segments</div>
<div class="zy-serif" style="font-size:1.35rem;font-weight:600;color:#0B1F18;">Who Zariya Is Built For</div>
</div>
<div style="font-size:0.74rem;color:#66756E;">Launch hubs: Lahore · Karachi · Islamabad/Rawalpindi · Faisalabad · Sialkot</div>
</div>
<div class="zy-cat-grid">
<div class="zy-cat-card">
<div class="zy-cat-k">01 · Borrower</div>
<div class="zy-cat-t">Salaried Individuals</div>
<div class="zy-cat-d">Private/public employees earning Rs80k–180k/mo with 6+ months tenure seeking personal, medical, or family loans.</div>
<div class="zy-cat-foot"><span class="zy-cat-r">Rs100,000 – Rs400,000</span><span class="zy-cat-m">Direct Raast Account</span></div>
</div>
<div class="zy-cat-card">
<div class="zy-cat-k">02 · Borrower</div>
<div class="zy-cat-t">University Students</div>
<div class="zy-cat-d">HEC-recognized university students with a verified guardian co-signer funding tuition, certifications, or laptops.</div>
<div class="zy-cat-foot"><span class="zy-cat-r">Rs50,000 – Rs150,000</span><span class="zy-cat-m">University Treasurer Escrow</span></div>
</div>
<div class="zy-cat-card">
<div class="zy-cat-k">03 · Borrower</div>
<div class="zy-cat-t">Small Businesses (MSMEs)</div>
<div class="zy-cat-d">Retailers, wholesalers, clinics &amp; workshops with 1+ yr bank/POS inflows financing inventory or working capital.</div>
<div class="zy-cat-foot"><span class="zy-cat-r">Rs250,000 – Rs800,000</span><span class="zy-cat-m">Direct-to-Supplier Escrow</span></div>
</div>
<div class="zy-cat-card">
<div class="zy-cat-k">04 · Borrower</div>
<div class="zy-cat-t">Early-Stage Startups</div>
<div class="zy-cat-d">Registered tech/commerce ventures with verified B2B contracts needing milestone capital without property deeds.</div>
<div class="zy-cat-foot"><span class="zy-cat-r">Rs300,000 – Rs1,000,000</span><span class="zy-cat-m">Milestone Supplier Escrow</span></div>
</div>
<div class="zy-cat-card dark">
<div class="zy-cat-k" style="color:#D2B470;">05 · Investor</div>
<div class="zy-cat-t" style="color:#FFFFFF;">Individual Peer Lenders</div>
<div class="zy-cat-d" style="color:rgba(255,255,255,0.78);">Retail savers, professionals &amp; small-ticket investors earning KIBOR-plus monthly cash returns across graded notes.</div>
<div class="zy-cat-foot" style="border-top-color:rgba(255,255,255,0.16);"><span class="zy-cat-r" style="color:#D2B470;">From Rs5,000 / slice</span><span class="zy-cat-m" style="color:rgba(255,255,255,0.78);">{kibor+5.41-LENDER_SERVICING_FEE_PCT:.2f}%–{kibor+13.41-LENDER_SERVICING_FEE_PCT:.2f}% net p.a.</span></div>
</div>
</div>
""")

    c1, c2 = st.columns([1, 1.35], gap="large")
    with c1:
        with st.container(border=True):
            md_html('<div class="zy-eyebrow">Interactive Term-Sheet Calculator</div>')
            st.subheader("Configure Facility & Risk Grade")
            grade = st.radio(
                "Risk Grade",
                ["A", "B", "C"],
                index=1,
                horizontal=True,
                format_func=lambda g: f"Grade {g} ({kibor + GRADE_RULES[g]['spread']:.1f}%)",
            )
            amt = st.slider("Loan Principal (PKR)", 50_000, 1_000_000, 300_000, step=10_000)
            tenure = st.select_slider("Tenure (Months)", options=[3, 6, 9, 12, 18, 24], value=12)
            rule = GRADE_RULES[grade]
            apr = round(kibor + rule["spread"], 2)
            net_yield = round(apr - LENDER_SERVICING_FEE_PCT, 2)
            st.caption(f"{rule['label']} · {rule['segment']}")
            st.caption(f"Origination Fee: **{rule['orig_fee']:.1f}%** · Shield-Lock Reserve: **{rule['reserve']:.1f}%** · Max DSTI: **{rule['max_dsti']:.0f}%**")

    months, princ, markup, fees, bal, emi = compute_emi_schedule(amt, apr, tenure)
    orig_fee = amt * rule["orig_fee"] / 100.0
    gross_int = float(np.sum(markup))
    serv_fee = float(np.sum(fees))
    net_int = gross_int - serv_fee
    total_repay = amt + gross_int
    p_pct = (amt / total_repay) * 100.0
    n_pct = (net_int / total_repay) * 100.0
    f_pct = (serv_fee / total_repay) * 100.0

    with c2:
        md_html(f"""
<div class="zy-dark-hdr">
<div><div class="zy-dark-sub">Live Term Sheet · {rule['label']}</div><div class="zy-dark-title">{fmt_rs(amt)} over {tenure} months</div></div>
<div style="text-align:right;"><div class="zy-dark-sub">Net Lender Yield</div><div class="zy-dark-title" style="color:#D2B470;">{net_yield:.2f}% p.a.</div></div>
</div>
<div class="zy-card-body-grid">
<div class="zy-kpi-cell"><div class="zy-kpi-label">Borrower APR</div><div class="zy-kpi-val emerald">{apr:.2f}%</div><div class="zy-kpi-note">{kibor:.2f}% + {rule['spread']:.2f}%</div></div>
<div class="zy-kpi-cell"><div class="zy-kpi-label">Monthly EMI</div><div class="zy-kpi-val">{fmt_rs(emi)}</div><div class="zy-kpi-note">{tenure} installments</div></div>
<div class="zy-kpi-cell"><div class="zy-kpi-label">Net Disbursed</div><div class="zy-kpi-val">{fmt_rs(amt - orig_fee)}</div><div class="zy-kpi-note">Fee {fmt_rs(orig_fee)}</div></div>
<div class="zy-kpi-cell"><div class="zy-kpi-label">Lender Profit</div><div class="zy-kpi-val emerald">{fmt_rs(net_int)}</div><div class="zy-kpi-note">Fee {fmt_rs(serv_fee)}</div></div>
</div>
""")
        with st.container(border=True):
            md_html(f"""
<div style="font-size:0.78rem;font-weight:700;color:#0B1F18;">Total Rupee Allocation ({fmt_rs(total_repay)} repaid)</div>
<div class="zy-alloc-bar">
<div style="width:{p_pct:.2f}%;background:{EMERALD};"></div>
<div style="width:{n_pct:.2f}%;background:{BRASS};"></div>
<div style="width:{f_pct:.2f}%;background:{INK_MUTED};"></div>
</div>
<div class="zy-alloc-legend">
<span><span class="zy-dot" style="background:{EMERALD};"></span>Principal {fmt_rs(amt)} ({p_pct:.1f}%)</span>
<span><span class="zy-dot" style="background:{BRASS};"></span>Net Lender Yield {fmt_rs(net_int)} ({n_pct:.1f}%)</span>
<span><span class="zy-dot" style="background:{INK_MUTED};"></span>Servicing Fee {fmt_rs(serv_fee)} ({f_pct:.1f}%)</span>
</div>
""")
            st.pyplot(plot_amortization(months, princ, markup, bal))


def view_borrower_kfs(kibor: float, lang: str) -> None:
    is_ur = lang == "Urdu"
    md_html("""
<div class="zy-page-hdr">
<div class="zy-eyebrow">Credit Origination Desk · Bilingual KFS</div>
<h1 class="zy-h1">Borrower Application &amp; Credit Check</h1>
<div class="zy-sub">Dynamic 4-track underwriting priced against live KIBOR with mandatory English/Urdu Key Fact Statement.</div>
</div>
<div class="zy-step-grid">
<div class="zy-step-item"><div class="zy-step-num">1</div><div><div class="zy-step-title">CNIC &amp; NADRA KYC</div><div class="zy-step-meta">35202-4819203-7</div></div></div>
<div class="zy-step-item"><div class="zy-step-num">2</div><div><div class="zy-step-title">eCIB Credit Bureau</div><div class="zy-step-meta">Real-time CIR Pull</div></div></div>
<div class="zy-step-item"><div class="zy-step-num">3</div><div><div class="zy-step-title">Track Documents</div><div class="zy-step-meta">Verified Cash Flow</div></div></div>
<div class="zy-step-item"><div class="zy-step-num">4</div><div><div class="zy-step-title">Bilingual KFS</div><div class="zy-step-meta">24h Cooling-Off Right</div></div></div>
</div>
""")
    c1, c2 = st.columns([1, 1.35], gap="large")
    with c1:
        with st.container(border=True):
            track = st.selectbox(
                "Borrower Track",
                list(TRACK_SPECS.keys()),
                index=2,
                format_func=lambda t: f"{TRACK_SPECS[t]['label']} (up to {fmt_rs(TRACK_SPECS[t]['max'])})",
            )
            spec = TRACK_SPECS[track]
            st.caption(f"Escrow Mode: **{spec['escrow']}** · Required: {spec['docs']}")
            amt = st.slider("Requested Principal (PKR)", spec["min"], spec["max"], spec["default"], step=5_000)
            tenure = st.select_slider("Tenure (Months)", options=[3, 6, 9, 12, 18, 24], value=spec["tenure"], key="b_ten")
            income = st.number_input("Monthly Net Income / Cash Flow (PKR)", 40_000, 2_000_000, spec["income"], step=5_000)
            debt = st.number_input("Existing Monthly Debt (PKR)", 0, 1_000_000, 15_000, step=2_000)
            ecib = st.slider("Simulated SBP eCIB CIR Score", 520, 850, 718)
            job_mos = st.number_input("Job / Business Tenure (Months)", 0, 120, 18)
            purpose = st.text_input("Specific Loan Purpose", "Seasonal inventory restocking against verified supplier invoice")

    est_apr = kibor + GRADE_RULES["B"]["spread"]
    _, _, _, _, _, est_emi = compute_emi_schedule(amt, est_apr, tenure)
    sc = evaluate_scorecard(track, income, debt, ecib, job_mos, est_emi)
    grade = sc["grade"] if sc["eligible"] else "B"
    rule = GRADE_RULES[grade]
    apr = round(kibor + rule["spread"], 2)
    months, princ, markup, fees, bal, emi = compute_emi_schedule(amt, apr, tenure)
    orig_fee = amt * rule["orig_fee"] / 100.0
    net_disbursed = amt - orig_fee
    gross_int = float(np.sum(markup))
    serv_fee = float(np.sum(fees))
    net_int = gross_int - serv_fee
    reserve_pkr = amt * (rule["reserve"] / 100.0) + orig_fee * 0.15

    kfs_txt = (
        f"ZARIYA P2P CREDIT MARKETPLACE — KEY FACT STATEMENT (KFS)\n"
        f"Track: {spec['label']} | Purpose: {purpose}\n"
        f"Status: {'ELIGIBLE' if sc['eligible'] else 'REVIEW REQUIRED'} | Grade: {rule['label']} ({sc['total']}/100)\n"
        f"Principal: {fmt_rs(amt)} | Tenure: {tenure} months\n"
        f"APR: {apr:.2f}% ({kibor:.2f}% KIBOR + {rule['spread']:.2f}% spread)\n"
        f"Origination Fee ({rule['orig_fee']}%): {fmt_rs(orig_fee)} | Net Disbursed: {fmt_rs(net_disbursed)}\n"
        f"Monthly Installment: {fmt_rs(emi)} | DSTI: {sc['dsti']:.1f}% (max {MAX_DSTI_PCT:.0f}%)\n"
        f"Shield-Lock Reserve: {fmt_rs(reserve_pkr)} | Mode: {spec['escrow']} | CGI: {spec['cgi']}%\n"
        f"Cooling-Off: 24-hour free cancellation right (SECP Circular No. 12/2024 & 26/2026).\n"
    )

    with c2:
        status_txt = "Eligible · Shield-Lock Ready" if sc["eligible"] else "Review Required"
        kfs_label = "کلیدی حقائق کا بیان (KFS)" if is_ur else "Bilingual Key Fact Statement (KFS)"
        md_html(f"""
<div class="zy-dark-hdr">
<div><div class="zy-brand-row">{logo_svg("dark", 28)}<div><div class="zy-dark-sub">{kfs_label}</div><div class="zy-dark-title">{rule['label'] if sc['eligible'] else 'Manual Review Required'}</div></div></div></div>
<div style="text-align:right;"><div class="zy-dark-sub">{status_txt}</div><div style="font-family:'IBM Plex Mono',monospace;font-size:0.9rem;font-weight:600;color:#D2B470;">Score {sc['total']} / 100</div></div>
</div>
<div class="zy-card-body-grid">
<div class="zy-kpi-cell"><div class="zy-kpi-label">Approved Principal</div><div class="zy-kpi-val">{fmt_rs(amt)}</div><div class="zy-kpi-note">DSTI {sc['dsti']:.1f}% / 35%</div></div>
<div class="zy-kpi-cell"><div class="zy-kpi-label">Borrower APR</div><div class="zy-kpi-val emerald">{apr:.2f}%</div><div class="zy-kpi-note">{kibor:.2f}% + {rule['spread']:.2f}%</div></div>
<div class="zy-kpi-cell"><div class="zy-kpi-label">Net Disbursed</div><div class="zy-kpi-val">{fmt_rs(net_disbursed)}</div><div class="zy-kpi-note">Fee {fmt_rs(orig_fee)}</div></div>
<div class="zy-kpi-cell"><div class="zy-kpi-label">Monthly EMI</div><div class="zy-kpi-val">{fmt_rs(emi)}</div><div class="zy-kpi-note">{tenure} installments</div></div>
</div>
""")
        b1, b2 = st.columns([1, 1])
        with b1:
            st.download_button(
                "Download KFS Summary (.txt)",
                data=kfs_txt,
                file_name=f"Zariya_KFS_{spec['short']}_{tenure}m.txt",
                mime="text/plain",
                use_container_width=True,
            )
        with b2:
            if st.button("Publish Loan to Marketplace", disabled=not sc["eligible"], use_container_width=True):
                new_id = f"ZR-{2041 + len(st.session_state.loans)}"
                st.session_state.loans.insert(0, {
                    "id": new_id, "name": "Hafeez Ul Rehman", "city": "Lahore",
                    "track": track, "purpose": purpose.strip() or "Working capital request",
                    "grade": grade, "amount": amt, "funded": 0, "tenure": tenure,
                    "peers": 0, "days": 7, "cgi": spec["cgi"], "escrow": spec["escrow"] if track != "salaried" else "",
                })
                st.success(f"Listing {new_id} published to the Peer Lender Marketplace with a 7-day funding window.")

        with st.container(border=True):
            st.subheader("Credit Underwriting Scorecard")
            st.pyplot(plot_scorecard(sc["factors"]))

        with st.container(border=True):
            st.subheader("Reducing-Balance Repayment Schedule")
            st.pyplot(plot_amortization(months, princ, markup, bal))
            rows_html = "".join(
                f"<tr><td>M{int(m)}</td><td class='num'>{fmt_rs(p)}</td><td class='num'>{fmt_rs(mk)}</td><td class='num'>{fmt_rs(emi)}</td><td class='num'>{fmt_rs(b)}</td></tr>"
                for m, p, mk, b in zip(months, princ, markup, bal)
            )
            md_html(f"""
<div class="zy-table-wrap" style="max-height:240px;overflow-y:auto;margin-top:0.6rem;">
<table class="zy-table">
<thead><tr><th>Month</th><th class="num">Principal</th><th class="num">Gross Markup</th><th class="num">Installment</th><th class="num">Closing Balance</th></tr></thead>
<tbody>{rows_html}</tbody>
</table>
</div>
""")


def view_lender_marketplace(kibor: float) -> None:
    tier_key = st.session_state.risk_tier
    policy = TIER_POLICIES[tier_key]
    deployed = sum(i["slice"] for i in st.session_state.investments)
    cap_pkr = max(MIN_SLICE_PKR, int(((st.session_state.wallet_pkr + deployed) * policy["cap_pct"] / 100.0) // 1000 * 1000))

    md_html("""
<div class="zy-page-hdr">
<div class="zy-eyebrow">Capital Deployment · Segregated Raast Escrow</div>
<h1 class="zy-h1">Peer Lender Marketplace</h1>
<div class="zy-sub">Fractional notes from Rs5,000 · KIBOR-anchored yields · Shield-Lock 3-layer safeguard.</div>
</div>
""")

    c_card, c_pol = st.columns([1, 1.35], gap="large")
    with c_card:
        render_escrow_card("Hafeez Ul Rehman", "35202-4819203-7", st.session_state.wallet_pkr, "Raast Escrow Pass", policy["label"])
        if st.button("+ Add Rs100,000 Escrow Funds", use_container_width=True):
            st.session_state.wallet_pkr += 100_000
            st.rerun()

    with c_pol:
        with st.container(border=True):
            md_html(f'<div class="zy-eyebrow">Verified Risk Mandate · Max Single-Loan Cap {policy["cap_pct"]}% ({fmt_rs(cap_pkr)})</div>')
            chosen = st.radio(
                "Risk Profile",
                ["conservative", "balanced", "growth"],
                index=["conservative", "balanced", "growth"].index(tier_key),
                horizontal=True,
                format_func=lambda k: TIER_POLICIES[k]["label"],
            )
            if chosen != tier_key:
                st.session_state.risk_tier = chosen
                st.rerun()
            st.caption(policy["desc"])
            k1, k2, k3 = st.columns(3)
            k1.metric("Deployed Principal", fmt_rs(deployed))
            k2.metric("Allowed Grades", " / ".join(policy["grades"]))
            k3.metric("Active Notes", str(len(st.session_state.investments)))

            if st.button("Auto-Split Rs25,000 Across Eligible Loans", use_container_width=True):
                elig = [l for l in st.session_state.loans if l["grade"] in policy["grades"] and (l["amount"] - l["funded"]) >= MIN_SLICE_PKR]
                if elig and st.session_state.wallet_pkr >= MIN_SLICE_PKR:
                    budget = min(25_000, st.session_state.wallet_pkr)
                    per = max(MIN_SLICE_PKR, int((budget // len(elig)) // 1000 * 1000))
                    count = 0
                    for loan in elig:
                        rem = loan["amount"] - loan["funded"]
                        slice_amt = min(per, rem, st.session_state.wallet_pkr, cap_pkr)
                        if slice_amt >= MIN_SLICE_PKR:
                            loan["funded"] += slice_amt
                            loan["peers"] += 1
                            st.session_state.wallet_pkr -= slice_amt
                            st.session_state.investments.append({
                                "id": f"INV-{len(st.session_state.investments)+1}",
                                "loan_id": loan["id"], "name": loan["name"], "track": loan["track"],
                                "grade": loan["grade"], "slice": slice_amt, "earned": 0,
                                "payout": "05 Feb 2027", "status": "Current", "cgi": loan["cgi"],
                            })
                            count += 1
                    st.success(f"Auto-Split diversified capital across {count} vetted loans.")
                    st.rerun()

    tab_p, tab_s = st.tabs([f"Vetted Primary Loans ({len(st.session_state.loans)})", f"Secondary Note-Transfer Board ({len(st.session_state.secondary_notes)})"])

    with tab_p:
        f1, f2, f3 = st.columns([2, 1, 1])
        q = f1.text_input("Search ID, city, borrower, or purpose", "")
        g_flt = f2.selectbox("Grade Filter", ["ALL", "A", "B", "C"])
        t_flt = f3.selectbox("Track Filter", ["ALL", "salaried", "student", "sme", "startup"], format_func=lambda k: "All Tracks" if k == "ALL" else TRACK_SPECS[k]["short"])

        for loan in st.session_state.loans:
            if g_flt != "ALL" and loan["grade"] != g_flt:
                continue
            if t_flt != "ALL" and loan["track"] != t_flt:
                continue
            if q.strip() and q.lower() not in f"{loan['id']} {loan['name']} {loan['city']} {loan['purpose']}".lower():
                continue
            rule = GRADE_RULES[loan["grade"]]
            apr = round(kibor + rule["spread"], 2)
            net = round(apr - LENDER_SERVICING_FEE_PCT, 2)
            pct = min(100, int(round((loan["funded"] / loan["amount"]) * 100)))
            rem = max(0, loan["amount"] - loan["funded"])
            allowed = loan["grade"] in policy["grades"]

            with st.container(border=True):
                a, b, c = st.columns([2.2, 1.1, 1])
                escrow_str = f" · Direct Escrow ({loan['escrow']})" if loan["escrow"] else ""
                cgi_str = f" · {loan['cgi']}% CGI Guarantee" if loan["cgi"] > 0 else ""
                a.markdown(f"**{loan['purpose']}**")
                a.caption(f"{loan['id']} · {TRACK_SPECS[loan['track']]['short']} · {loan['city']} · Grade {loan['grade']} · {loan['days']}d left")
                a.caption(f"Shield-Lock: {rule['reserve']:.1f}% Reserve{escrow_str}{cgi_str}")
                b.metric("Net Lender Yield", f"{net:.2f}% p.a.", f"APR {apr:.2f}% · {loan['tenure']}m")
                b.progress(pct / 100.0)
                b.caption(f"{pct}% funded ({fmt_rs(loan['funded'])} / {fmt_rs(loan['amount'])})")
                if rem < MIN_SLICE_PKR:
                    c.success("Fully Funded")
                elif not allowed:
                    c.warning(f"Switch to {'Growth' if loan['grade']=='C' else 'Balanced'} tier")
                else:
                    amt_inv = min(10_000, rem, st.session_state.wallet_pkr, cap_pkr)
                    if c.button(f"Invest {fmt_rs(amt_inv)}", key=f"inv_{loan['id']}", disabled=amt_inv < MIN_SLICE_PKR, use_container_width=True):
                        loan["funded"] += amt_inv
                        loan["peers"] += 1
                        st.session_state.wallet_pkr -= amt_inv
                        st.session_state.investments.append({
                            "id": f"INV-{len(st.session_state.investments)+1}",
                            "loan_id": loan["id"], "name": loan["name"], "track": loan["track"],
                            "grade": loan["grade"], "slice": amt_inv, "earned": 0,
                            "payout": "05 Feb 2027", "status": "Current", "cgi": loan["cgi"],
                        })
                        st.rerun()

    with tab_s:
        if not st.session_state.secondary_notes:
            st.info("No secondary notes currently listed.")
        for note in list(st.session_state.secondary_notes):
            with st.container(border=True):
                x1, x2, x3 = st.columns([2, 1.2, 1])
                x1.markdown(f"**{note['id']} ({note['loan_id']})** · Grade {note['grade']} · {TRACK_SPECS[note['track']]['short']}")
                x1.caption(f"Seller: {note['seller']} · {note['city']} · {note['rem']} months remaining")
                x2.metric("Asking Price", fmt_rs(note["ask"]), f"{note['yield_pct']:.1f}% net yield")
                if x3.button("Buy Note", key=f"buy_{note['id']}", disabled=st.session_state.wallet_pkr < note["ask"], use_container_width=True):
                    st.session_state.wallet_pkr -= note["ask"]
                    st.session_state.investments.append({
                        "id": note["id"], "loan_id": note["loan_id"], "name": f"Note {note['id']}",
                        "track": note["track"], "grade": note["grade"], "slice": note["ask"],
                        "earned": 0, "payout": "05 Jan 2027", "status": "Current", "cgi": 45 if note["track"] == "sme" else 0,
                    })
                    st.session_state.secondary_notes = [n for n in st.session_state.secondary_notes if n["id"] != note["id"]]
                    st.rerun()


def view_portfolio_ledger(kibor: float) -> None:
    invs = st.session_state.investments
    total_inv = sum(i["slice"] for i in invs)
    total_earned = sum(i["earned"] for i in invs)
    weighted_y = (
        sum(i["slice"] * (kibor + GRADE_RULES[i["grade"]]["spread"] - LENDER_SERVICING_FEE_PCT) for i in invs) / total_inv
        if total_inv > 0 else 0.0
    )
    arr, exp_y, p5, p95 = simulate_monte_carlo(invs, kibor)
    monthly_est = (total_inv * (weighted_y / 100.0)) / 12.0 + (total_inv / 12.0)

    tax_txt = (
        f"ZARIYA P2P CREDIT MARKETPLACE — WITHHOLDING TAX CERTIFICATE (TY 2026-27)\n"
        f"Investor: Hafeez Ul Rehman | CNIC: 35202-4819203-7\n"
        f"Total Principal Deployed: {fmt_rs(total_inv)}\n"
        f"Cumulative Net Profit Earned: {fmt_rs(total_earned)}\n"
        f"Est. Filer WHT (15% u/s 151): {fmt_rs(total_earned * 0.15)}\n"
        f"Servicing Fee Applied: {LENDER_SERVICING_FEE_PCT:.2f}% p.a. reducing balance\n"
    )

    md_html("""
<div class="zy-page-hdr">
<div class="zy-eyebrow">Private Ledger · Tax Year 2026–27</div>
<h1 class="zy-h1">Portfolio, Repayments &amp; Safeguard Ledger</h1>
<div class="zy-sub">Raast installment tracker, lender cash-flow yield ledger, tax certificate, and 500-scenario Monte Carlo simulation.</div>
</div>
""")
    c1, c2 = st.columns([1, 1.35], gap="large")
    with c1:
        render_escrow_card("Hafeez Ul Rehman", "35202-4819203-7", st.session_state.wallet_pkr, "Escrow Settlement Account", TIER_POLICIES[st.session_state.risk_tier]["label"])
        st.download_button("Download Tax Certificate (.txt)", data=tax_txt, file_name="Zariya_Tax_Certificate_2026_27.txt", mime="text/plain", use_container_width=True)
    with c2:
        md_html(f"""
<div class="zy-kpi-grid" style="grid-template-columns:repeat(2,minmax(0,1fr));height:100%;margin-bottom:0;">
<div class="zy-kpi-cell" style="border-bottom:1px solid #E2E6E3;"><div class="zy-kpi-label">Total Invested Principal</div><div class="zy-kpi-val">{fmt_rs(total_inv)}</div><div class="zy-kpi-note">{len(invs)} active slices</div></div>
<div class="zy-kpi-cell" style="border-right:none;border-bottom:1px solid #E2E6E3;"><div class="zy-kpi-label">Cumulative Profit Earned</div><div class="zy-kpi-val emerald">+{fmt_rs(total_earned)}</div><div class="zy-kpi-note">Filer WHT ~{fmt_rs(total_earned*0.15)}</div></div>
<div class="zy-kpi-cell"><div class="zy-kpi-label">Weighted Net Yield</div><div class="zy-kpi-val emerald">{weighted_y:.2f}%</div><div class="zy-kpi-note">Monte Carlo: {exp_y:.2f}%</div></div>
<div class="zy-kpi-cell" style="border-right:none;"><div class="zy-kpi-label">Next Scheduled Payout</div><div class="zy-kpi-val">05 Jan 2027</div><div class="zy-kpi-note">Est. {fmt_rs(monthly_est)} / mo</div></div>
</div>
""")

    st.write("")
    st.subheader("Borrower Repayment Tracker (Raast / IBFT)")
    for bl in st.session_state.borrower_loans:
        with st.container(border=True):
            a, b, c = st.columns([2.2, 1.1, 1])
            a.markdown(f"**{bl['purpose']}**")
            a.caption(f"{bl['id']} · Grade {bl['grade']} · {TRACK_SPECS[bl['track']]['short']} · On-time streak: {bl['streak']} consecutive")
            b.metric("Remaining Principal", fmt_rs(bl["rem"]), f"{bl['paid']} / {bl['tenure']} paid")
            if bl["rem"] <= 0:
                c.success("Fully Settled")
            elif c.button(f"Pay {fmt_rs(bl['emi'])}", key=f"pay_{bl['id']}", use_container_width=True):
                bl["paid"] = min(bl["tenure"], bl["paid"] + 1)
                bl["streak"] += 1
                bl["rem"] = max(0, bl["rem"] - int(round(bl["emi"] * 0.85)))
                st.success(f"Raast installment settled for {bl['id']}. On-time streak incremented.")
                st.rerun()

    rows_html = "".join(
        f"<tr><td><strong>{html.escape(i['name'])}</strong><br><span style='font-family:IBM Plex Mono,monospace;font-size:0.68rem;color:#66756E;'>{i['loan_id']}</span></td>"
        f"<td>Grade {i['grade']} · {TRACK_SPECS[i['track']]['short']}</td>"
        f"<td class='num'>{fmt_rs(i['slice'])}</td>"
        f"<td class='num' style='color:{EMERALD};font-weight:600;'>{kibor + GRADE_RULES[i['grade']]['spread'] - LENDER_SERVICING_FEE_PCT:.2f}%</td>"
        f"<td class='num' style='color:{EMERALD};font-weight:600;'>+{fmt_rs(i['earned'])}</td>"
        f"<td style='font-family:IBM Plex Mono,monospace;'>{i['payout']}</td>"
        f"<td style='color:{BRASS if i['status']=='Reserve Covered' else EMERALD};font-weight:600;'>{i['status']}</td></tr>"
        for i in invs
    )
    st.subheader("Lender Cash-Flow & Yield Ledger")
    md_html(f"""
<div class="zy-table-wrap">
<table class="zy-table">
<thead><tr><th>Loan / Borrower</th><th>Grade &amp; Track</th><th class="num">Principal</th><th class="num">Net Yield</th><th class="num">Earned</th><th>Next Payout</th><th>Status</th></tr></thead>
<tbody>{rows_html}</tbody>
</table>
</div>
""")

    with st.container(border=True):
        st.subheader("Monte Carlo Safeguard-Adjusted Yield Distribution (500 Scenarios)")
        st.caption(f"Expected Net: **{exp_y:.2f}%** · 5th Percentile Stress: **{p5:.2f}%** · 95th Percentile: **{p95:.2f}%** vs. KIBOR {kibor:.2f}%")
        st.pyplot(plot_monte_carlo(arr, kibor, exp_y))


def view_admin_economics(kibor: float) -> None:
    md_html("""
<div class="zy-page-hdr">
<div class="zy-eyebrow">Governance &amp; Risk Console · S.R.O. 2121(I)/2025</div>
<h1 class="zy-h1">Admin Risk, Shield-Lock &amp; Economics</h1>
<div class="zy-sub">Live KIBOR pricing matrix, 3-layer safeguard totals, Break-Even Crossover simulator, and SECP compliance ledger.</div>
</div>
""")

    t_safe, t_econ, t_bench = st.tabs(["Shield-Lock & KIBOR", "Unit Economics", "Benchmarks & SECP"])

    with t_safe:
        loans = st.session_state.loans
        total_funded = sum(l["funded"] for l in loans)
        reserve_pool = sum(
            l["amount"] * (GRADE_RULES[l["grade"]]["reserve"] / 100.0)
            + (l["amount"] * GRADE_RULES[l["grade"]]["orig_fee"] / 100.0) * 0.15
            for l in loans
        )
        escrow_cnt = sum(1 for l in loans if l["escrow"])
        cgi_pkr = sum(l["amount"] * (l["cgi"] / 100.0) for l in loans)
        md_html(f"""
<div class="zy-kpi-grid">
<div class="zy-kpi-cell"><div class="zy-kpi-label">Contingent Reserve Pool</div><div class="zy-kpi-val emerald">{fmt_rs(reserve_pool)}</div><div class="zy-kpi-note">Layer 1 · Trustee Bank</div></div>
<div class="zy-kpi-cell"><div class="zy-kpi-label">Direct Vendor Escrow</div><div class="zy-kpi-val">{escrow_cnt} / {len(loans)}</div><div class="zy-kpi-note">Layer 2 · Zero diversion</div></div>
<div class="zy-kpi-cell"><div class="zy-kpi-label">CGI / NCGCL Guaranteed</div><div class="zy-kpi-val brass">{fmt_rs(cgi_pkr)}</div><div class="zy-kpi-note">Layer 3 · 40%-50% SME</div></div>
<div class="zy-kpi-cell"><div class="zy-kpi-label">Active Escrow Volume</div><div class="zy-kpi-val">{fmt_rs(total_funded)}</div><div class="zy-kpi-note">SBP Raast rail</div></div>
</div>
<div class="zy-table-wrap">
<table class="zy-table">
<thead><tr><th>Shield-Lock Layer</th><th>How It Works Without Property Collateral</th><th>Advantage Over Banks &amp; Old P2P</th></tr></thead>
<tbody>
<tr><td><strong>Layer 1: Dynamic First-Loss Reserve</strong></td><td>Funded from each loan's credit spread (1.0% A, 2.0% B, 3.5% C) plus 15% of origination fees. Covers missed installments after 15-day grace window.</td><td>Scales dynamically with risk grade in a segregated trustee bank account (S.R.O. 2121(I)/2025).</td></tr>
<tr><td><strong>Layer 2: Cash-Flow Intercept &amp; Vendor Escrow</strong></td><td>SME, startup, and student loans disburse directly to verified suppliers/universities; repayments link via Raast sweeps.</td><td>Prevents loan diversion and captures repayment at source of cash inflow.</td></tr>
<tr><td><strong>Layer 3: Institutional CGI Co-Sharing &amp; eCIB</strong></td><td>Partners with SECP-licensed Credit Guarantee Institutions &amp; NCGCL to guarantee 40%-50% of MSME/startup principal.</td><td>Institutional partial-loss protection without demanding real-estate deeds.</td></tr>
</tbody>
</table>
</div>
""")
        # Exact Rs300,000 Grade B Worked Illustration
        _, _, mk_w, fee_w, _, emi_w = compute_emi_schedule(300_000, kibor + 9.41, 12)
        orig_w = 300_000 * 0.025
        gross_w = float(np.sum(mk_w))
        serv_w = float(np.sum(fee_w))
        md_html(f"""
<div class="zy-dark-hdr">
<div><div class="zy-dark-sub">Worked Illustration — Assignment 3 Specification</div><div class="zy-dark-title">Small Business Working Capital (Rs300,000 · 12m · Grade B)</div></div>
<div style="text-align:right;"><div class="zy-dark-sub">APR / Net Yield</div><div class="zy-dark-title" style="color:#D2B470;">{kibor+9.41:.2f}% / {kibor+9.41-2:.2f}%</div></div>
</div>
<div class="zy-card-body-grid">
<div class="zy-kpi-cell"><div class="zy-kpi-label">Origination Fee (2.5%)</div><div class="zy-kpi-val">{fmt_rs(orig_w)}</div><div class="zy-kpi-note">Net: {fmt_rs(300_000-orig_w)}</div></div>
<div class="zy-kpi-cell"><div class="zy-kpi-label">Borrower Installment</div><div class="zy-kpi-val">{fmt_rs(emi_w)}</div><div class="zy-kpi-note">Total: {fmt_rs(300_000+gross_w)}</div></div>
<div class="zy-kpi-cell"><div class="zy-kpi-label">Servicing Fee (2.0%)</div><div class="zy-kpi-val brass">{fmt_rs(serv_w)}</div><div class="zy-kpi-note">Markup: {fmt_rs(gross_w)}</div></div>
<div class="zy-kpi-cell"><div class="zy-kpi-label">Net Interest to Lenders</div><div class="zy-kpi-val emerald">{fmt_rs(gross_w-serv_w)}</div><div class="zy-kpi-note">{kibor+9.41-2:.2f}% p.a. net</div></div>
</div>
""")

    with t_econ:
        e1, e2 = st.columns([1, 1.35], gap="large")
        with e1:
            with st.container(border=True):
                st.subheader("Break-Even Simulator")
                blended = st.slider("Blended Loan Size (PKR)", 150_000, 500_000, 250_000, step=25_000)
                opex = st.slider("Annual Fixed OpEx (PKR)", 15_000_000, 60_000_000, 28_000_000, step=1_000_000)
                ue = compute_unit_economics(blended, opex)
                md_html(f"""
<div style="background:{EMERALD_DEEP};border-bottom:2px solid {BRASS};border-radius:12px;padding:1rem;color:#FFFFFF;margin-top:0.75rem;">
<div class="zy-dark-sub">Operational Break-Even Threshold</div>
<div style="font-family:'IBM Plex Mono',monospace;font-size:1.55rem;font-weight:600;margin-top:0.2rem;">{ue['be_loans']:,} loans / year</div>
<div style="font-family:'IBM Plex Mono',monospace;font-size:0.75rem;color:rgba(255,255,255,0.75);">{fmt_rs(ue['be_volume'])} annual facilitation</div>
</div>
""")
        with e2:
            md_html(f"""
<div class="zy-table-wrap">
<table class="zy-table">
<thead><tr><th>Unit Economics Line Item ({fmt_rs(blended)}, 12m)</th><th class="num">Amount</th></tr></thead>
<tbody>
<tr><td>Borrower Origination Fee (2.5% blended)</td><td class="num">{fmt_rs(ue['orig_rev'])}</td></tr>
<tr><td>Lender Servicing Fee (2.0% p.a. reducing balance)</td><td class="num">{fmt_rs(ue['serv_rev'])}</td></tr>
<tr><td>SME / Startup Verification &amp; Escrow Fee (35% share)</td><td class="num">{fmt_rs(ue['escrow_rev'])}</td></tr>
<tr class="hi"><td>Gross Platform Revenue per Funded Loan</td><td class="num">{fmt_rs(ue['gross_rev'])}</td></tr>
<tr><td>Shield-Lock Contingent Reserve (1.0% + 15% fee)</td><td class="num" style="color:{CRIMSON};">({fmt_rs(ue['reserve_cost'])})</td></tr>
<tr><td>NADRA e-KYC, eCIB Bureau &amp; Raast/Escrow Costs</td><td class="num" style="color:{CRIMSON};">({fmt_rs(ue['kyc_cost'])})</td></tr>
<tr><td>Customer Acquisition &amp; Underwriting Review</td><td class="num" style="color:{CRIMSON};">({fmt_rs(ue['cac_cost'])})</td></tr>
<tr class="total"><td>Net Contribution Profit per Loan</td><td class="num">{fmt_rs(ue['net_contrib'])}</td></tr>
</tbody>
</table>
</div>
""")
        with st.container(border=True):
            st.subheader("Annual Contribution vs. Fixed Operating Expenses")
            st.pyplot(plot_break_even(opex, ue["net_contrib"], ue["be_loans"]))

    with t_bench:
        b_rows = "".join(
            f"<tr class='{'hi' if r[0].startswith('Zariya') else ''}'><td><strong>{html.escape(r[0])}</strong></td><td>{html.escape(r[1])}</td><td>{html.escape(r[2])}</td><td>{html.escape(r[3])}</td></tr>"
            for r in COMPETITIVE_BENCHMARKS
        )
        g_rows = "".join(
            f"<tr><td><strong>{html.escape(r[0])}</strong></td><td>{html.escape(r[1])}</td><td>{html.escape(r[2])}</td></tr>"
            for r in RISK_GOVERNANCE
        )
        st.subheader("Competitive Landscape — Pakistan & International P2P Benchmarks")
        md_html(f"""
<div class="zy-table-wrap">
<table class="zy-table">
<thead><tr><th>Platform &amp; Market</th><th>Model &amp; Focus</th><th>Underwriting &amp; Protection</th><th>Key Gap / Lesson</th></tr></thead>
<tbody>{b_rows}</tbody>
</table>
</div>
""")
        st.subheader("Risk Governance & Pakistan Regulatory Compliance (SECP / SBP)")
        md_html(f"""
<div class="zy-table-wrap">
<table class="zy-table">
<thead><tr><th>Risk Category</th><th>Core Risk Exposure</th><th>Zariya Mitigation &amp; Regulatory Control</th></tr></thead>
<tbody>{g_rows}</tbody>
</table>
</div>
""")


# ---------------------------------------------------------------------------
# Application Shell
# ---------------------------------------------------------------------------
def main() -> None:
    st.set_page_config(
        page_title="Zariya — Direct P2P Credit Marketplace",
        page_icon="🌿",
        layout="wide",
        initial_sidebar_state="expanded",
    )
    init_state()
    inject_banking_css()

    with st.sidebar:
        md_html(f"""
<div style="display:flex;align-items:center;gap:0.65rem;padding:0.25rem 0 0.85rem 0;">
{logo_svg("dark", 36)}
<div>
<div style="font-family:'Fraunces',serif;font-size:1.3rem;font-weight:600;color:#FFFFFF;line-height:1.1;">Zariya</div>
<div style="font-family:'IBM Plex Mono',monospace;font-size:0.6rem;letter-spacing:0.13em;text-transform:uppercase;color:{BRASS_LIGHT};">Direct P2P Credit</div>
</div>
</div>
""")
        nav = st.radio(
            "Workspace",
            [
                "Landing & Calculator",
                "Borrower & KFS",
                "Lender Marketplace",
                "Portfolio & Ledger",
                "Admin & Economics",
            ],
            label_visibility="collapsed",
        )
        st.divider()
        lang = st.radio("Language / زبان", ["English", "Urdu"], horizontal=True)
        tenor = st.selectbox("KIBOR Tenor", ["3M", "6M", "12M"], index=["3M", "6M", "12M"].index(st.session_state.kibor_tenor))
        if tenor != st.session_state.kibor_tenor:
            st.session_state.kibor_tenor = tenor
            st.session_state.kibor_rate = DEFAULT_KIBOR_TENORS[tenor]
        kibor = st.number_input("Active KIBOR (% p.a.)", min_value=6.0, max_value=24.0, value=float(st.session_state.kibor_rate), step=0.01)
        st.session_state.kibor_rate = kibor
        active_u = st.session_state.active_user
        st.divider()
        md_html(f"""
<div style="font-size:0.72rem;color:rgba(233,239,234,0.8);line-height:1.45;">
<div style="color:{BRASS_LIGHT};font-family:'IBM Plex Mono',monospace;font-size:0.62rem;letter-spacing:0.1em;text-transform:uppercase;">Signed In Account</div>
<div style="font-size:0.84rem;color:#FFFFFF;font-weight:700;margin-top:0.12rem;">{html.escape(active_u['name'])}</div>
<div style="font-family:'IBM Plex Mono',monospace;font-size:0.72rem;color:{BRASS_LIGHT};">{html.escape(active_u['email'])}</div>
<div style="font-size:0.68rem;color:rgba(233,239,234,0.7);margin-top:0.1rem;">{html.escape(active_u['category'])} · {html.escape(active_u['city'])}</div>
<div style="color:{BRASS_LIGHT};font-family:'IBM Plex Mono',monospace;font-size:0.62rem;letter-spacing:0.1em;text-transform:uppercase;margin-top:0.55rem;">Escrow Balance</div>
<div style="font-family:'IBM Plex Mono',monospace;font-size:0.95rem;color:#FFFFFF;font-weight:600;">{fmt_rs(st.session_state.wallet_pkr)}</div>
</div>
""")
        with st.expander("Login / Sign Up (@zariya.pk)"):
            auth_mode = st.radio("Mode", ["Log In", "Sign Up"], horizontal=True, key="sb_auth_mode")
            if auth_mode == "Log In":
                u_in = st.text_input("Zariya Username", value="Ayesha@zariya.pk", placeholder="Hafeez@zariya.pk", key="sb_login_id")
                p_in = st.text_input("Password", value="zariya123", type="password", key="sb_login_pw")
                if st.button("Sign In", key="sb_login_btn", use_container_width=True):
                    norm = u_in.strip().lower()
                    if norm and "@" not in norm:
                        norm = f"{norm}@zariya.pk"
                    match = next((u for u in st.session_state.users if u["email"].lower() == norm and u["password"] == p_in), None)
                    if match:
                        st.session_state.active_user = match
                        st.session_state.wallet_pkr = match["wallet"]
                        st.success(f"Welcome back, {match['email']}")
                        st.rerun()
                    else:
                        st.error("Invalid @zariya.pk username or password.")
            else:
                new_name = st.text_input("Full Name", placeholder="Hafeez Ul Rehman", key="sb_reg_name")
                suggested = suggest_zariya_handle(new_name) or "Hafeez"
                handle = st.text_input("Username Handle (before @zariya.pk)", value=suggested, key="sb_reg_handle")
                clean_handle = "".join(ch for ch in handle.split("@")[0] if ch.isalnum() or ch in "._-")
                preview_email = f"{clean_handle}@zariya.pk" if clean_handle else "YourName@zariya.pk"
                st.caption(f"Your ID: **{preview_email}**")
                cat_choice = st.selectbox(
                    "Select Your Category",
                    [
                        "Salaried Individuals",
                        "University Students",
                        "Small Businesses (MSMEs)",
                        "Early-Stage Startups",
                        "Individual Peer Lender",
                    ],
                    key="sb_reg_cat",
                )
                new_city = st.selectbox("City", ["Lahore", "Karachi", "Islamabad", "Rawalpindi", "Faisalabad", "Sialkot"], key="sb_reg_city")
                new_cnic = st.text_input("CNIC (XXXXX-XXXXXXX-X)", placeholder="35202-4819203-1", key="sb_reg_cnic")
                new_pw = st.text_input("Password (min 6 chars)", type="password", key="sb_reg_pw")
                if st.button("Create @zariya.pk Account", key="sb_reg_btn", use_container_width=True):
                    final_email = f"{clean_handle}@zariya.pk"
                    if len(new_name.strip()) < 2 or len(clean_handle) < 2:
                        st.error("Enter your name and a valid username handle.")
                    elif len(new_pw) < 6:
                        st.error("Password must be at least 6 characters.")
                    elif any(u["email"].lower() == final_email.lower() for u in st.session_state.users):
                        st.error(f"{final_email} already exists. Try {clean_handle}2@zariya.pk.")
                    else:
                        role = "lender" if cat_choice == "Individual Peer Lender" else "borrower"
                        starter_wallet = 350_000 if role == "lender" else 100_000
                        new_user = {
                            "name": new_name.strip(),
                            "email": final_email,
                            "category": cat_choice,
                            "role": role,
                            "city": new_city,
                            "cnic": new_cnic.strip() or "35202-0000000-1",
                            "password": new_pw,
                            "wallet": starter_wallet,
                        }
                        st.session_state.users.append(new_user)
                        st.session_state.active_user = new_user
                        st.session_state.wallet_pkr = starter_wallet
                        st.success(f"Account created: {final_email}")
                        st.rerun()
        st.caption(f"SBP Fixing: {FIXING_DATE} · SECP S.R.O. 2121(I)/2025")

    # Live Banking KIBOR Top Ribbon
    md_html(f"""
<div class="zy-ribbon">
<div class="zy-ribbon-group">
<span><span class="zy-ribbon-k">{tenor} KIBOR</span><span class="zy-ribbon-v">{kibor:.2f}%</span></span>
<span><span class="zy-ribbon-k">Grade A</span><span class="zy-ribbon-v">{kibor+5.41:.2f}%</span></span>
<span><span class="zy-ribbon-k">Grade B</span><span class="zy-ribbon-v">{kibor+9.41:.2f}%</span></span>
<span><span class="zy-ribbon-k">Grade C</span><span class="zy-ribbon-v">{kibor+13.41:.2f}%</span></span>
<span><span class="zy-ribbon-k">Servicing Fee</span><span class="zy-ribbon-v">{LENDER_SERVICING_FEE_PCT:.2f}%</span></span>
</div>
<div class="zy-ribbon-tag">SBP Fixing {FIXING_DATE} · Raast Settlement</div>
</div>
""")

    if nav == "Landing & Calculator":
        view_landing_calc(kibor, lang)
    elif nav == "Borrower & KFS":
        view_borrower_kfs(kibor, lang)
    elif nav == "Lender Marketplace":
        view_lender_marketplace(kibor)
    elif nav == "Portfolio & Ledger":
        view_portfolio_ledger(kibor)
    else:
        view_admin_economics(kibor)


if __name__ == "__main__":
    main()
