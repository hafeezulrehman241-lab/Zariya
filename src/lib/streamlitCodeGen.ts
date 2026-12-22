import { KiborConfig } from './p2pEngine';

export function generateStreamlitAppCode(kibor: KiborConfig): string {
  const rate = kibor.ratePct.toFixed(2);
  const servicing = kibor.servicingFeePct.toFixed(2);

  return `"""
Zariya — Direct Peer-to-Peer Credit Marketplace (Pakistan)
==========================================================
COMSATS University Islamabad, Lahore Campus — FinTech Assignment 3
Built with Streamlit, NumPy, and Matplotlib.

Core Policy:
- 6-Month KIBOR Benchmark: ${rate}% p.a. (SBP Daily Fixing, Dec 11, 2026)
- Borrower Tracks: Salaried (Rs100k-400k), Students (Rs50k-150k), MSMEs (Rs250k-800k), Startups (Rs300k-1M)
- Pricing: Grade A (KIBOR + 5.41% = 18%), Grade B (+9.41% = 22%), Grade C (+13.41% = 26%)
- Fees: 2.0%-3.5% Borrower Origination (2.5% blended) | ${servicing}% p.a. Lender Servicing
- Safeguard: Shield-Lock 3-Layer Non-Collateral Protection (Dynamic Reserve + Direct Vendor Escrow + CGI 40%-50%)
"""

from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass
from typing import Dict, List, Tuple

import matplotlib.pyplot as plt
import numpy as np
import streamlit as st

DEFAULT_KIBOR_RATE = ${rate}
LENDER_SERVICING_FEE_PCT = ${servicing}
MIN_SLICE_PKR = 5_000
MAX_DSTI_PCT = 35.0

TRACK_SPECS = {
    "Salaried Individuals": {"min": 100_000, "max": 400_000, "default": 250_000, "escrow": "Direct Raast Account", "cgi": False},
    "University Students": {"min": 50_000, "max": 150_000, "default": 100_000, "escrow": "University Treasurer Escrow", "cgi": False},
    "Small Businesses (MSMEs)": {"min": 250_000, "max": 800_000, "default": 300_000, "escrow": "Direct-to-Supplier Escrow", "cgi": True},
    "Early-Stage Startups": {"min": 300_000, "max": 1_000_000, "default": 500_000, "escrow": "Milestone Supplier Escrow", "cgi": True},
}

GRADE_RULES = {
    "A": {"label": "Grade A — Low Risk", "spread": 5.41, "orig_fee": 2.0, "reserve": 1.0, "pd": 0.011, "max_dsti": 35.0},
    "B": {"label": "Grade B — Moderate Risk", "spread": 9.41, "orig_fee": 2.5, "reserve": 2.0, "pd": 0.028, "max_dsti": 33.0},
    "C": {"label": "Grade C — Growth Risk", "spread": 13.41, "orig_fee": 3.5, "reserve": 3.5, "pd": 0.054, "max_dsti": 30.0},
}


def fmt_rs(amount: float) -> str:
    return f"Rs{int(round(amount)):,}"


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


def plot_amortization(months, princ, markup, bal):
    fig, ax1 = plt.subplots(figsize=(7.2, 3.3), dpi=140)
    ax1.bar(months, princ / 1000.0, color="#144D38", label="Principal (Rs '000)", width=0.62)
    ax1.bar(months, markup / 1000.0, bottom=princ / 1000.0, color="#94A3B8", label="Markup (Rs '000)", width=0.62)
    ax1.set_xlabel("Month")
    ax1.set_ylabel("Installment (Rs '000)")
    ax1.spines["top"].set_visible(False)
    ax2 = ax1.twinx()
    ax2.plot(months, bal / 1000.0, color="#0F172A", linewidth=2.0, marker="o", markersize=3, label="Remaining Balance")
    ax2.set_ylabel("Balance (Rs '000)")
    ax2.spines["top"].set_visible(False)
    ax1.set_title("Reducing-Balance Repayment Schedule", loc="left", fontweight="bold", fontsize=10.5)
    l1, lb1 = ax1.get_legend_handles_labels()
    l2, lb2 = ax2.get_legend_handles_labels()
    ax1.legend(l1 + l2, lb1 + lb2, frameon=False, fontsize=8, loc="upper right")
    fig.tight_layout()
    return fig


def init_state():
    if "wallet_pkr" not in st.session_state:
        st.session_state.wallet_pkr = 450_000
    if "loans" not in st.session_state:
        st.session_state.loans = [
            {"id": "ZR-2041", "name": "Bilal Mehmood", "city": "Lahore", "track": "Salaried", "grade": "A", "amount": 350_000, "funded": 262_500, "tenure": 12, "cgi": 0},
            {"id": "ZR-2042", "name": "Sana Tariq", "city": "Lahore", "track": "MSME", "grade": "B", "amount": 300_000, "funded": 210_000, "tenure": 12, "cgi": 45},
            {"id": "ZR-2043", "name": "Hamza Raza", "city": "Islamabad", "track": "Student", "grade": "B", "amount": 120_000, "funded": 85_000, "tenure": 12, "cgi": 0},
            {"id": "ZR-2045", "name": "KhetLink AgriTech", "city": "Karachi", "track": "Startup", "grade": "C", "amount": 800_000, "funded": 390_000, "tenure": 18, "cgi": 40},
        ]
    if "investments" not in st.session_state:
        st.session_state.investments = []


def main():
    st.set_page_config(page_title="Zariya — Direct P2P Credit Marketplace", layout="wide")
    init_state()

    with st.sidebar:
        st.title("Zariya")
        st.caption("Direct Peer-to-Peer Credit Marketplace · Pakistan")
        lang = st.radio("Language / زبان", ["English", "Urdu"], horizontal=True)
        kibor = st.number_input("6-Month KIBOR (% p.a.)", min_value=6.0, max_value=24.0, value=float(DEFAULT_KIBOR_RATE), step=0.01)
        st.caption("SBP Daily Fixing: 11 Dec 2026 | SECP S.R.O. 2121(I)/2025")

    st.header("Zariya — Transparent Lending & Shared Returns" if lang == "English" else "ذریعہ — شفاف پیئر ٹو پیئر قرضہ اور مشترکہ منافع")
    m1, m2, m3, m4 = st.columns(4)
    m1.metric("6-Month KIBOR", f"{kibor:.2f}% p.a.")
    m2.metric("Active Loans Funded", fmt_rs(sum(l["funded"] for l in st.session_state.loans)))
    m3.metric("Avg Net Lender Yield", "18.4% p.a.")
    m4.metric("Platform Default Rate", "1.4%")

    tab_calc, tab_borrow, tab_lend, tab_econ = st.tabs([
        "Loan & Return Calculator",
        "Borrower Portal & KFS",
        "Lender Marketplace",
        "Shield-Lock & Unit Economics",
    ])

    with tab_calc:
        c1, c2 = st.columns([1, 1.3], gap="large")
        with c1:
            grade = st.radio("Risk Grade", ["A", "B", "C"], index=1, horizontal=True)
            amt = st.slider("Loan Principal (PKR)", 50_000, 1_000_000, 300_000, step=10_000)
            tenure = st.select_slider("Tenure (Months)", options=[3, 6, 9, 12, 18, 24], value=12)
        rule = GRADE_RULES[grade]
        apr = round(kibor + rule["spread"], 2)
        net_yield = round(apr - LENDER_SERVICING_FEE_PCT, 2)
        months, princ, markup, fees, bal, emi = compute_emi_schedule(amt, apr, tenure)
        orig_fee = amt * rule["orig_fee"] / 100.0
        gross_int = float(np.sum(markup))
        serv_fee = gross_int * (LENDER_SERVICING_FEE_PCT / apr)
        net_int = gross_int - serv_fee
        with c2:
            k1, k2, k3 = st.columns(3)
            k1.metric("Borrower APR", f"{apr:.2f}%")
            k2.metric("Monthly Installment", fmt_rs(emi))
            k3.metric("Net Lender Yield", f"{net_yield:.2f}%")
            st.info(
                f"Origination Fee ({rule['orig_fee']}%): **{fmt_rs(orig_fee)}** · Net Disbursed: **{fmt_rs(amt - orig_fee)}** · "
                f"Gross Interest: **{fmt_rs(gross_int)}** · Servicing Fee (2%): **{fmt_rs(serv_fee)}** · "
                f"Net Interest to Lenders: **{fmt_rs(net_int)}**"
            )
            st.pyplot(plot_amortization(months, princ, markup, bal))

    with tab_borrow:
        track = st.selectbox("Select Borrower Track", list(TRACK_SPECS.keys()))
        spec = TRACK_SPECS[track]
        st.caption(f"Range: {fmt_rs(spec['min'])} – {fmt_rs(spec['max'])} · Disbursement: {spec['escrow']}")
        income = st.number_input("Verified Monthly Net Income / Cash Flow (PKR)", 40_000, 2_000_000, 180_000, step=5_000)
        debt = st.number_input("Existing Monthly Debt Repayments (PKR)", 0, 1_000_000, 15_000, step=2_000)
        ecib_score = st.slider("Simulated SBP eCIB CIR Score", 520, 850, 720)
        dsti = (debt / income) * 100.0
        if dsti > MAX_DSTI_PCT or ecib_score < 580:
            st.error(f"Application flagged for manual review. Current DSTI: {dsti:.1f}% (max {MAX_DSTI_PCT}%).")
        else:
            assigned = "A" if ecib_score >= 740 and track != "Early-Stage Startups" else "B" if ecib_score >= 650 else "C"
            st.success(f"Preliminary Key Fact Statement: **Grade {assigned}** · APR **{kibor + GRADE_RULES[assigned]['spread']:.2f}%** · Mandatory 24-hour cooling-off applies.")

    with tab_lend:
        st.caption(f"Available Escrow Wallet: **{fmt_rs(st.session_state.wallet_pkr)}** · Minimum slice: Rs5,000")
        for loan in st.session_state.loans:
            rule = GRADE_RULES[loan["grade"]]
            apr = round(kibor + rule["spread"], 2)
            net = round(apr - LENDER_SERVICING_FEE_PCT, 2)
            with st.container(border=True):
                a, b, c = st.columns([2, 1, 1])
                a.markdown(f"**{loan['id']} · {loan['name']}** ({loan['track']} — {loan['city']})")
                a.caption(f"Grade {loan['grade']} · Shield-Lock Reserve {rule['reserve']}% · CGI Guarantee {loan['cgi']}%")
                b.metric("Net Yield", f"{net:.2f}% p.a.")
                b.progress(min(1.0, loan["funded"] / loan["amount"]))
                rem = loan["amount"] - loan["funded"]
                if rem >= MIN_SLICE_PKR and st.session_state.wallet_pkr >= MIN_SLICE_PKR:
                    if c.button(f"Invest Rs10,000", key=f"inv_{loan['id']}", type="primary"):
                        loan["funded"] += min(10_000, rem)
                        st.session_state.wallet_pkr -= min(10_000, rem)
                        st.rerun()

    with tab_econ:
        st.subheader("Shield-Lock 3-Layer Safeguard")
        st.write("1. **Dynamic First-Loss Contingent Reserve**: 1.0% (Grade A), 2.0% (Grade B), 3.5% (Grade C) + 15% of origination fees.")
        st.write("2. **Cash-Flow Intercept & Direct-to-Vendor Escrow**: Disburses directly to suppliers/universities with Raast sweeps.")
        st.write("3. **Institutional CGI Co-Sharing & eCIB**: 40%–50% partial-loss guarantee on SME/startup loans.")
        st.divider()
        st.subheader("Unit Economics (Blended Rs250,000 Loan, 12 Months)")
        st.write("Gross Revenue: **Rs9,745** (Origination Rs6,250 + Servicing Rs2,795 + SME Verification Rs700)")
        st.write("Variable Costs & Reserve: **Rs6,245** (Reserve Rs3,438 + eKYC/eCIB/Raast Rs1,450 + CAC Rs1,357)")
        st.success("Net Contribution Profit: **Rs3,500 / loan** · Break-Even (Rs28M OpEx): **8,000 loans/yr (Rs2.0B volume)**")


if __name__ == "__main__":
    main()
`;
}

export function generateRequirementsTxt(): string {
  return `streamlit>=1.38.0
numpy>=1.26.0
matplotlib>=3.9.0
`;
}
