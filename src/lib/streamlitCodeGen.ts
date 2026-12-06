import { KiborConfig } from './p2pEngine';

export function generateStreamlitAppCode(kibor: KiborConfig): string {
  const rate = kibor.ratePct.toFixed(2);
  const servicing = kibor.servicingFeePct.toFixed(2);
  const origination = kibor.originationFeePct.toFixed(2);

  return `"""
Zariya — Community Peer-to-Peer Lending Platform (PKR)
======================================================
Built strictly with Streamlit, NumPy, and Matplotlib.

Core Policy:
- Currency: Pakistani Rupee (PKR)
- Hard Maximum Loan Cap: PKR 500,000 | Minimum: PKR 10,000
- Pricing Formula: KIBOR Benchmark + Minimal Risk Premium - Peer Circle Discount
- Differentiators vs Traditional Banks:
    1. Peer Circle Vouching (verified community co-guarantors lower risk premium)
    2. Fractional Co-Lending from PKR 5,000 per slice across diversified borrowers
    3. Transparent NumPy-vectorized 5-factor underwriting & instant amortization
"""

from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass, field
from datetime import date
from typing import Dict, List, Tuple

import matplotlib.pyplot as plt
import numpy as np
import streamlit as st

# ---------------------------------------------------------------------------
# 1. Platform Constants & Monetary Policy (PKR)
# ---------------------------------------------------------------------------
MAX_LOAN_PKR: int = 500_000
MIN_LOAN_PKR: int = 10_000
MIN_SLICE_PKR: int = 5_000
MAX_DTI_PCT: float = 45.0
DEFAULT_KIBOR_TENOR: str = "${kibor.tenor}"
DEFAULT_KIBOR_RATE: float = ${rate}
ORIGINATION_FEE_PCT: float = ${origination}
LENDER_SERVICING_FEE_PCT: float = ${servicing}

KIBOR_BENCHMARKS: Dict[str, float] = {
    "3M KIBOR": 11.40,
    "6M KIBOR": ${rate},
    "12M KIBOR": 12.10,
}

# Factor weights: [DTI, Income & Employment, Repayment History, Peer Vouches, Loan Discipline]
RISK_WEIGHTS = np.array([0.30, 0.25, 0.20, 0.15, 0.10], dtype=np.float64)

TIER_RULES = {
    "A": {"label": "Tier A — Prime Peer", "min_score": 80.0, "cap": 500_000, "premium": 1.50, "pd": 0.012},
    "B": {"label": "Tier B — Strong Peer", "min_score": 65.0, "cap": 350_000, "premium": 3.25, "pd": 0.031},
    "C": {"label": "Tier C — Moderate Peer", "min_score": 50.0, "cap": 200_000, "premium": 5.50, "pd": 0.064},
    "D": {"label": "Tier D — Declined / Review", "min_score": 0.0, "cap": 0, "premium": 0.00, "pd": 0.140},
}

EMPLOYMENT_BASE_SCORE = {
    "Salaried (Verified Payroll)": 92.0,
    "Registered SME / Trader": 84.0,
    "Export Freelancer (PRC / Remittance)": 82.0,
    "Self-Employed (Bank Statement)": 64.0,
}


# ---------------------------------------------------------------------------
# 2. Data Models & Authentication Helpers
# ---------------------------------------------------------------------------
@dataclass
class UserAccount:
    full_name: str
    email: str
    cnic: str
    city: str
    role: str  # "Borrower" or "Lender"
    password_hash: str
    wallet_pkr: int = 300_000


@dataclass
class LoanRequest:
    loan_id: str
    borrower_name: str
    city: str
    purpose: str
    amount_pkr: int
    funded_pkr: int
    tenure_months: int
    tier: str
    trust_score: float
    kibor_pct: float
    risk_premium_pct: float
    apr_pct: float
    vouches: int
    created_on: str = field(default_factory=lambda: date.today().isoformat())


def hash_password(password: str, salt: str = "zariya_p2p_pk") -> str:
    return hashlib.sha256(f"{salt}:{password}".encode("utf-8")).hexdigest()


def is_valid_cnic(cnic: str) -> bool:
    return bool(re.fullmatch(r"\\d{5}-\\d{7}-\\d", cnic.strip()))


def fmt_pkr(amount: float) -> str:
    return f"PKR {int(round(amount)):,}"


# ---------------------------------------------------------------------------
# 3. NumPy Credit Risk Engine & Financial Math
# ---------------------------------------------------------------------------
def evaluate_credit_risk(
    monthly_income: float,
    existing_debt: float,
    employment_type: str,
    clean_history_months: int,
    peer_vouches: int,
    requested_amount: float,
    tenure_months: int,
    kibor_rate: float,
) -> Dict:
    """Vectorized 5-factor Zariya Trust Score & KIBOR + Minimal Risk Premium engine."""
    income = max(0.0, float(monthly_income))
    debt = max(0.0, float(existing_debt))
    req = float(np.clip(requested_amount, MIN_LOAN_PKR, MAX_LOAN_PKR))
    tenure = int(np.clip(tenure_months, 3, 24))

    # 1) Debt-to-Income score
    current_dti = (debt / income * 100.0) if income > 0 else 100.0
    dti_score = float(np.clip((55.0 - current_dti) / 40.0 * 100.0, 0.0, 100.0)) if income > 0 else 0.0

    # 2) Income & Employment stability
    base_emp = EMPLOYMENT_BASE_SCORE.get(employment_type, 64.0)
    if income >= 200_000:
        inc_adj = 10.0
    elif income >= 120_000:
        inc_adj = 6.0
    elif income >= 75_000:
        inc_adj = 2.0
    elif income >= 45_000:
        inc_adj = -8.0
    else:
        inc_adj = -28.0
    emp_score = float(np.clip(base_emp + inc_adj, 0.0, 100.0))

    # 3) Clean digital repayment track record (0..24+ months)
    hist_score = float(np.clip((clean_history_months / 24.0) * 100.0, 0.0, 100.0))

    # 4) Peer Circle Vouching (unique Zariya community guarantee)
    vouch_lookup = np.array([40.0, 68.0, 86.0, 100.0])
    vouch_score = float(vouch_lookup[int(np.clip(peer_vouches, 0, 3))])

    # 5) Loan-to-Annual-Income discipline
    annual_income = income * 12.0
    ltai_pct = (req / annual_income * 100.0) if annual_income > 0 else 100.0
    discipline_score = (
        float(np.clip(100.0 - ((ltai_pct - 15.0) / 45.0) * 85.0, 15.0, 100.0))
        if annual_income > 0
        else 0.0
    )

    raw_scores = np.array([dti_score, emp_score, hist_score, vouch_score, discipline_score], dtype=np.float64)
    total_score = float(np.round(np.dot(raw_scores, RISK_WEIGHTS), 1))

    # Assign risk tier
    if total_score >= 80.0:
        tier = "A"
    elif total_score >= 65.0:
        tier = "B"
    elif total_score >= 50.0:
        tier = "C"
    else:
        tier = "D"

    rule = TIER_RULES[tier]
    vouch_discount = 0.0 if tier == "D" else min(0.75, peer_vouches * 0.25)
    net_premium = 0.0 if tier == "D" else max(0.75, round(rule["premium"] - vouch_discount, 2))
    final_apr = 0.0 if tier == "D" else round(kibor_rate + net_premium, 2)

    # Affordability cap (post-loan DTI <= 45%)
    free_monthly_capacity = max(0.0, income * (MAX_DTI_PCT / 100.0) - debt)
    if tier != "D" and free_monthly_capacity > 0:
        r = (final_apr / 100.0) / 12.0
        pv_factor = (1.0 - (1.0 + r) ** (-tenure)) / r if r > 0 else float(tenure)
        affordable_cap = int(np.floor((free_monthly_capacity * pv_factor) / 5_000.0) * 5_000)
    else:
        affordable_cap = 0

    max_approved = 0 if tier == "D" else int(min(MAX_LOAN_PKR, rule["cap"], affordable_cap))

    reasons: List[str] = []
    if income < 40_000:
        reasons.append("Minimum verified monthly income of PKR 40,000 is required.")
    if current_dti > MAX_DTI_PCT:
        reasons.append(f"Existing DTI ({current_dti:.1f}%) exceeds the {MAX_DTI_PCT:.0f}% ceiling.")
    if tier == "D":
        reasons.append(f"Trust Score ({total_score}/100) is below the automated approval floor (50).")

    eligible = tier != "D" and income >= 40_000 and current_dti <= MAX_DTI_PCT and max_approved >= MIN_LOAN_PKR
    approved_amount = int(min(req, max_approved)) if eligible else 0

    return {
        "total_score": total_score,
        "raw_scores": raw_scores,
        "tier": tier,
        "tier_label": rule["label"],
        "eligible": eligible,
        "max_approved_pkr": max_approved,
        "approved_amount_pkr": approved_amount,
        "kibor_pct": kibor_rate,
        "base_premium_pct": rule["premium"],
        "vouch_discount_pct": vouch_discount,
        "net_premium_pct": net_premium,
        "final_apr_pct": final_apr,
        "current_dti_pct": round(current_dti, 1),
        "reasons": reasons,
    }


def compute_amortization_numpy(
    principal: float, annual_rate_pct: float, tenure_months: int
) -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, float]:
    """Compute monthly amortization schedule using NumPy arrays."""
    months = np.arange(1, tenure_months + 1)
    r = (annual_rate_pct / 100.0) / 12.0
    if principal <= 0 or tenure_months <= 0:
        zeros = np.zeros(max(1, tenure_months))
        return months, zeros, zeros, zeros, 0.0

    emi = principal * r * ((1 + r) ** tenure_months) / (((1 + r) ** tenure_months) - 1) if r > 0 else principal / tenure_months

    principal_paid = np.zeros(tenure_months, dtype=np.float64)
    markup_paid = np.zeros(tenure_months, dtype=np.float64)
    remaining_balance = np.zeros(tenure_months, dtype=np.float64)

    balance = float(principal)
    for i in range(tenure_months):
        markup = balance * r
        princ = min(balance, emi - markup)
        if i == tenure_months - 1:
            princ = balance
        balance = max(0.0, balance - princ)
        principal_paid[i] = princ
        markup_paid[i] = markup
        remaining_balance[i] = balance

    return months, principal_paid, markup_paid, remaining_balance, float(emi)


def run_monte_carlo_yield(investments: List[Dict], trials: int = 1000, seed: int = 2026) -> np.ndarray:
    """Vectorized NumPy Monte Carlo simulation of annualized portfolio net return (%)."""
    if not investments:
        return np.array([], dtype=np.float64)

    rng = np.random.default_rng(seed)
    total_capital = sum(inv["slice_pkr"] for inv in investments)
    net_profit_trials = np.zeros(trials, dtype=np.float64)

    for inv in investments:
        pd = TIER_RULES[inv["tier"]]["pd"]
        defaults = rng.random(trials) < pd
        recoveries = rng.uniform(0.45, 0.65, size=trials)
        net_rate = (inv["apr_pct"] - LENDER_SERVICING_FEE_PCT) / 100.0
        outcomes = np.where(
            defaults,
            -inv["slice_pkr"] * (1.0 - recoveries),
            inv["slice_pkr"] * net_rate,
        )
        net_profit_trials += outcomes

    return (net_profit_trials / total_capital) * 100.0


# ---------------------------------------------------------------------------
# 4. Matplotlib Chart Builders (Clean Editorial Styling)
# ---------------------------------------------------------------------------
def plot_risk_breakdown(raw_scores: np.ndarray) -> plt.Figure:
    labels = [
        "Debt-to-Income (30%)",
        "Income Stability (25%)",
        "Repayment Track (20%)",
        "Peer Circle Vouch (15%)",
        "Loan Discipline (10%)",
    ]
    fig, ax = plt.subplots(figsize=(6.4, 3.2), dpi=140)
    y_pos = np.arange(len(labels))
    colors = ["#047857" if s >= 75 else "#D97706" if s >= 50 else "#DC2626" for s in raw_scores]

    bars = ax.barh(y_pos, raw_scores, color=colors, height=0.56, edgecolor="none")
    ax.set_yticks(y_pos)
    ax.set_yticklabels(labels, fontsize=9, color="#0F172A")
    ax.invert_yaxis()
    ax.set_xlim(0, 112)
    ax.set_xlabel("Factor Score (0–100)", fontsize=9, color="#475569")
    ax.set_title("Zariya 5-Factor Credit Risk Assessment", fontsize=10.5, fontweight="bold", loc="left", pad=10)
    ax.spines[["top", "right"]].set_visible(False)
    ax.spines[["left", "bottom"]].set_color("#CBD5E1")
    ax.grid(axis="x", linestyle="--", alpha=0.35, color="#94A3B8")

    for bar, score in zip(bars, raw_scores):
        ax.text(score + 2, bar.get_y() + bar.get_height() / 2, f"{score:.0f}", va="center", fontsize=8.5, color="#0F172A")

    fig.tight_layout()
    return fig


def plot_amortization_curve(
    months: np.ndarray, principal_paid: np.ndarray, markup_paid: np.ndarray, balance: np.ndarray
) -> plt.Figure:
    fig, ax1 = plt.subplots(figsize=(7.0, 3.4), dpi=140)
    ax1.bar(months, principal_paid / 1000.0, label="Principal (PKR '000)", color="#047857", width=0.62)
    ax1.bar(
        months,
        markup_paid / 1000.0,
        bottom=principal_paid / 1000.0,
        label="KIBOR + Risk Markup (PKR '000)",
        color="#94A3B8",
        width=0.62,
    )
    ax1.set_xlabel("Installment Month", fontsize=9, color="#475569")
    ax1.set_ylabel("Monthly Installment (PKR '000)", fontsize=9, color="#0F172A")
    ax1.spines["top"].set_visible(False)
    ax1.grid(axis="y", linestyle="--", alpha=0.3, color="#CBD5E1")

    ax2 = ax1.twinx()
    ax2.plot(months, balance / 1000.0, color="#0F172A", linewidth=2.0, marker="o", markersize=3.5, label="Remaining Balance")
    ax2.set_ylabel("Remaining Principal (PKR '000)", fontsize=9, color="#0F172A")
    ax2.spines["top"].set_visible(False)

    ax1.set_title("Monthly Repayment Composition & Declining Balance", fontsize=10.5, fontweight="bold", loc="left", pad=10)
    lines_1, labels_1 = ax1.get_legend_handles_labels()
    lines_2, labels_2 = ax2.get_legend_handles_labels()
    ax1.legend(lines_1 + lines_2, labels_1 + labels_2, frameon=False, fontsize=8, loc="upper right")
    fig.tight_layout()
    return fig


def plot_monte_carlo_histogram(simulated_yields: np.ndarray, kibor_rate: float) -> plt.Figure:
    fig, ax = plt.subplots(figsize=(6.8, 3.3), dpi=140)
    ax.hist(simulated_yields, bins=24, color="#047857", alpha=0.82, edgecolor="#FFFFFF")
    mean_yield = float(np.mean(simulated_yields))
    ax.axvline(kibor_rate, color="#475569", linestyle="--", linewidth=1.6, label=f"KIBOR Benchmark ({kibor_rate:.2f}%)")
    ax.axvline(mean_yield, color="#0F172A", linestyle="-", linewidth=1.8, label=f"Expected Net Yield ({mean_yield:.2f}%)")
    ax.set_xlabel("Simulated Annualized Net Return (%)", fontsize=9, color="#475569")
    ax.set_ylabel("Scenario Frequency (1,000 trials)", fontsize=9, color="#475569")
    ax.set_title("Lender Portfolio Monte Carlo Yield Distribution", fontsize=10.5, fontweight="bold", loc="left", pad=10)
    ax.spines[["top", "right"]].set_visible(False)
    ax.legend(frameon=False, fontsize=8.5)
    fig.tight_layout()
    return fig


# ---------------------------------------------------------------------------
# 5. Session State Initialization
# ---------------------------------------------------------------------------
def init_session_state() -> None:
    if "users" not in st.session_state:
        st.session_state.users = {
            "ayesha@zariya.pk": UserAccount(
                "Ayesha Siddiqui", "ayesha@zariya.pk", "35202-4819203-2", "Lahore", "Borrower", hash_password("zariya123")
            ),
            "kamran@zariya.pk": UserAccount(
                "Kamran Qureshi", "kamran@zariya.pk", "42101-7391042-1", "Karachi", "Lender", hash_password("zariya123"), 450_000
            ),
        }
    if "current_user" not in st.session_state:
        st.session_state.current_user = None
    if "kibor_rate" not in st.session_state:
        st.session_state.kibor_rate = DEFAULT_KIBOR_RATE
    if "loans" not in st.session_state:
        st.session_state.loans = [
            LoanRequest("ZR-1041", "Bilal Mehmood", "Islamabad", "3kW Hybrid Solar Inverter for Design Studio", 350_000, 225_000, 12, "A", 88.4, DEFAULT_KIBOR_RATE, 1.00, round(DEFAULT_KIBOR_RATE + 1.00, 2), 2),
            LoanRequest("ZR-1042", "Sana Tariq", "Lahore", "Industrial Stitching Machines (2 Units)", 240_000, 140_000, 12, "B", 74.2, DEFAULT_KIBOR_RATE, 2.75, round(DEFAULT_KIBOR_RATE + 2.75, 2), 2),
            LoanRequest("ZR-1043", "Faisal Nawaz", "Faisalabad", "Packaging Inventory for Export Apparel", 480_000, 310_000, 18, "A", 84.0, DEFAULT_KIBOR_RATE, 1.25, round(DEFAULT_KIBOR_RATE + 1.25, 2), 1),
            LoanRequest("ZR-1044", "Hina Farooq", "Karachi", "Dental Clinic Ultrasonic Scaler Upgrade", 180_000, 95_000, 9, "C", 59.5, DEFAULT_KIBOR_RATE, 5.00, round(DEFAULT_KIBOR_RATE + 5.00, 2), 2),
        ]
    if "investments" not in st.session_state:
        st.session_state.investments = [
            {"loan_id": "ZR-1041", "borrower": "Bilal Mehmood", "tier": "A", "slice_pkr": 50_000, "apr_pct": round(DEFAULT_KIBOR_RATE + 1.00, 2), "tenure": 12},
            {"loan_id": "ZR-1042", "borrower": "Sana Tariq", "tier": "B", "slice_pkr": 35_000, "apr_pct": round(DEFAULT_KIBOR_RATE + 2.75, 2), "tenure": 12},
        ]


# ---------------------------------------------------------------------------
# 6. Streamlit Application UI
# ---------------------------------------------------------------------------
def main() -> None:
    st.set_page_config(page_title="Zariya — PKR Peer-to-Peer Lending", layout="wide")
    init_session_state()

    st.markdown(
        """
        <style>
          .block-container { padding-top: 2rem; max-width: 1180px; }
          div[data-testid="stMetricValue"] { font-family: monospace; }
        </style>
        """,
        unsafe_allow_html=True,
    )

    # Sidebar: Brand & KIBOR Policy Control
    with st.sidebar:
        st.title("Zariya")
        st.caption("Peer-to-Peer Lending in PKR · Hard Cap PKR 500,000")
        st.divider()

        tenor = st.selectbox("KIBOR Benchmark Tenor", list(KIBOR_BENCHMARKS.keys()), index=1)
        st.session_state.kibor_rate = st.number_input(
            "Active KIBOR Rate (% p.a.)",
            min_value=5.0,
            max_value=25.0,
            value=float(KIBOR_BENCHMARKS[tenor]),
            step=0.05,
        )
        st.caption("Pricing = Active KIBOR + Minimal Risk Premium - Peer Circle Discount")

        if st.session_state.current_user:
            user: UserAccount = st.session_state.current_user
            st.divider()
            st.markdown(f"**{user.full_name}**")
            st.caption(f"{user.role} · {user.city} · CNIC {user.cnic}")
            if st.button("Sign Out", use_container_width=True):
                st.session_state.current_user = None
                st.rerun()

    # Screen 1: Authentication (Log In / Sign Up)
    if st.session_state.current_user is None:
        st.header("Zariya — Direct Peer-to-Peer Credit for Pakistan")
        st.write(
            "Transparent PKR lending up to **PKR 500,000** priced strictly at **KIBOR + Minimal Risk Premium**, "
            "backed by community Peer Circle vouching instead of bank bureaucracy."
        )

        tab_login, tab_signup = st.tabs(["Log In", "Sign Up"])

        with tab_login:
            with st.form("login_form"):
                email = st.text_input("Email Address", value="ayesha@zariya.pk")
                password = st.text_input("Password", type="password", value="zariya123")
                submitted = st.form_submit_button("Log In to Zariya", type="primary")
                if submitted:
                    account = st.session_state.users.get(email.strip().lower())
                    if account and account.password_hash == hash_password(password):
                        st.session_state.current_user = account
                        st.rerun()
                    else:
                        st.error("Invalid credentials. Try ayesha@zariya.pk (Borrower) or kamran@zariya.pk (Lender) with 'zariya123'.")

        with tab_signup:
            with st.form("signup_form"):
                c1, c2 = st.columns(2)
                full_name = c1.text_input("Full Name")
                role = c2.radio("Choose Your Role", ["Borrower", "Lender"], horizontal=True)
                email_new = c1.text_input("Email")
                cnic_new = c2.text_input("CNIC (XXXXX-XXXXXXX-X)", placeholder="42101-1234567-1")
                city_new = c1.selectbox("City", ["Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar"])
                pass_new = c2.text_input("Create Password (min 6 chars)", type="password")
                create_btn = st.form_submit_button("Create Zariya Account", type="primary")

                if create_btn:
                    if not full_name.strip() or "@" not in email_new:
                        st.error("Please enter your full name and a valid email address.")
                    elif not is_valid_cnic(cnic_new):
                        st.error("CNIC must match the 13-digit format XXXXX-XXXXXXX-X.")
                    elif len(pass_new) < 6:
                        st.error("Password must be at least 6 characters.")
                    elif email_new.strip().lower() in st.session_state.users:
                        st.error("An account with this email already exists.")
                    else:
                        new_acc = UserAccount(
                            full_name.strip(),
                            email_new.strip().lower(),
                            cnic_new.strip(),
                            city_new,
                            role,
                            hash_password(pass_new),
                        )
                        st.session_state.users[new_acc.email] = new_acc
                        st.session_state.current_user = new_acc
                        st.rerun()
        return

    # Authenticated Workspace
    user = st.session_state.current_user
    kibor = float(st.session_state.kibor_rate)

    if user.role == "Borrower":
        st.header("Borrower Credit Risk & Loan Configurator")
        col_in, col_out = st.columns([1.05, 1.25], gap="large")

        with col_in:
            st.subheader("1. Financial & Peer Circle Profile")
            monthly_income = st.number_input("Verified Monthly Income (PKR)", min_value=20_000, max_value=2_000_000, value=160_000, step=5_000)
            existing_debt = st.number_input("Existing Monthly Debt Obligations (PKR)", min_value=0, max_value=1_000_000, value=18_000, step=2_000)
            employment = st.selectbox("Income Verification Category", list(EMPLOYMENT_BASE_SCORE.keys()))
            history_months = st.slider("Clean Utility / Digital Wallet Track Record (Months)", 0, 36, 18)
            peer_vouches = st.slider("Peer Circle Co-Guarantors (Reduces Risk Premium)", 0, 3, 2)

            st.subheader("2. Loan Request (Max PKR 500,000)")
            requested = st.slider("Requested Loan Amount (PKR)", MIN_LOAN_PKR, MAX_LOAN_PKR, 300_000, step=5_000)
            tenure = st.select_slider("Repayment Tenure (Months)", options=[3, 6, 9, 12, 18, 24], value=12)
            purpose = st.text_input("Loan Purpose", value="Solar Inverter & Battery Backup for Home Office")

        result = evaluate_credit_risk(
            monthly_income, existing_debt, employment, history_months, peer_vouches, requested, tenure, kibor
        )

        with col_out:
            st.subheader("Live Underwriting Decision")
            m1, m2, m3, m4 = st.columns(4)
            m1.metric("Trust Score", f"{result['total_score']}/100")
            m2.metric("Approved Cap", fmt_pkr(result["max_approved_pkr"]))
            m3.metric("Final APR", f"{result['final_apr_pct']:.2f}%" if result["eligible"] else "N/A")
            m4.metric("KIBOR + Premium", f"{kibor:.2f}% + {result['net_premium_pct']:.2f}%")

            if result["eligible"]:
                months, princ, markup, bal, emi = compute_amortization_numpy(
                    result["approved_amount_pkr"], result["final_apr_pct"], tenure
                )
                st.success(
                    f"Approved ({result['tier_label']}) · Monthly Installment: **{fmt_pkr(emi)}** · "
                    f"Total Markup: **{fmt_pkr(float(np.sum(markup)))}** · Origination Fee (0.5%): **{fmt_pkr(result['approved_amount_pkr'] * ORIGINATION_FEE_PCT / 100)}**"
                )
                if st.button("Publish Loan to P2P Marketplace", type="primary"):
                    new_id = f"ZR-{1045 + len(st.session_state.loans)}"
                    st.session_state.loans.insert(
                        0,
                        LoanRequest(
                            new_id, user.full_name, user.city, purpose.strip() or "Working Capital",
                            result["approved_amount_pkr"], 0, tenure, result["tier"], result["total_score"],
                            kibor, result["net_premium_pct"], result["final_apr_pct"], peer_vouches,
                        ),
                    )
                    st.toast(f"Loan {new_id} published to the Zariya Marketplace.")

                st.pyplot(plot_amortization_curve(months, princ, markup, bal))
            else:
                for reason in result["reasons"]:
                    st.error(reason)

            st.pyplot(plot_risk_breakdown(result["raw_scores"]))

    else:
        # Lender Workspace
        st.header("Lender Marketplace & Fractional Portfolio")
        tab_market, tab_portfolio = st.tabs(["Active Loan Requests", "My Portfolio & Monte Carlo Risk"])

        with tab_market:
            st.caption(f"Available Wallet Balance: **{fmt_pkr(user.wallet_pkr)}** · Minimum fractional slice: PKR 5,000")
            tier_filter = st.radio("Filter by Risk Tier", ["All", "A", "B", "C"], horizontal=True)

            for loan in st.session_state.loans:
                if tier_filter != "All" and loan.tier != tier_filter:
                    continue
                remaining = loan.amount_pkr - loan.funded_pkr
                with st.container(border=True):
                    c1, c2, c3 = st.columns([2.2, 1.2, 1.1])
                    c1.markdown(f"**{loan.purpose}**")
                    c1.caption(
                        f"{loan.loan_id} · {loan.borrower_name} ({loan.city}) · Tier {loan.tier} (Score {loan.trust_score}) · {loan.vouches} Peer Vouches"
                    )
                    c2.metric("Annual Yield (APR)", f"{loan.apr_pct:.2f}%", f"+{loan.risk_premium_pct:.2f}% over KIBOR")
                    c2.progress(min(1.0, loan.funded_pkr / loan.amount_pkr))
                    c2.caption(f"{fmt_pkr(loan.funded_pkr)} / {fmt_pkr(loan.amount_pkr)} funded")

                    if remaining >= MIN_SLICE_PKR and user.wallet_pkr >= MIN_SLICE_PKR:
                        max_pledge = min(remaining, user.wallet_pkr)
                        slice_val = c3.number_input(
                            f"Slice (PKR) [{loan.loan_id}]",
                            min_value=MIN_SLICE_PKR,
                            max_value=int(max_pledge),
                            value=int(min(25_000, max_pledge)),
                            step=5_000,
                            key=f"slice_{loan.loan_id}",
                        )
                        if c3.button(f"Fund {loan.loan_id}", key=f"btn_{loan.loan_id}", type="primary"):
                            loan.funded_pkr += int(slice_val)
                            user.wallet_pkr -= int(slice_val)
                            st.session_state.investments.append(
                                {
                                    "loan_id": loan.loan_id,
                                    "borrower": loan.borrower_name,
                                    "tier": loan.tier,
                                    "slice_pkr": int(slice_val),
                                    "apr_pct": loan.apr_pct,
                                    "tenure": loan.tenure_months,
                                }
                            )
                            st.rerun()
                    else:
                        c3.info("Fully Funded" if remaining < MIN_SLICE_PKR else "Top Up Wallet")

        with tab_portfolio:
            invs = st.session_state.investments
            if not invs:
                st.info("No funded slices yet. Fund a verified borrower in the Active Loan Requests tab.")
            else:
                total_deployed = sum(i["slice_pkr"] for i in invs)
                weighted_apr = sum(i["slice_pkr"] * i["apr_pct"] for i in invs) / total_deployed
                sim_yields = run_monte_carlo_yield(invs)

                p1, p2, p3, p4 = st.columns(4)
                p1.metric("Capital Deployed", fmt_pkr(total_deployed))
                p2.metric("Weighted Gross APR", f"{weighted_apr:.2f}%")
                p3.metric("Expected Net Yield", f"{float(np.mean(sim_yields)):.2f}%")
                p4.metric("10th Percentile Downside", f"{float(np.percentile(sim_yields, 10)):.2f}%")

                st.pyplot(plot_monte_carlo_histogram(sim_yields, kibor))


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
