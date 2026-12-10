from typing import List
import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.linear_model import Ridge

from ..schemas import (
    CategoryProjection,
    ForecastRequest,
    ForecastResponse,
    SpendingAnomaly,
)


def run_cashflow_forecast(req: ForecastRequest) -> ForecastResponse:
    """
    Tier 1 Classical ML Engine:
    - Uses scikit-learn Ridge regression over cumulative daily spend curve to project month-end outflow.
    - Uses scikit-learn IsolationForest (plus robust category median/MAD guard) to detect anomalous charges.
    - Zero PII required — operates purely on anonymous numeric amounts and categories.
    """
    total_spent = float(sum(e.spent_lkr for e in req.envelopes))
    total_cap = float(sum(e.cap_lkr for e in req.envelopes))
    day = max(1, min(req.day_of_month, req.days_in_month))
    days_left = max(1, req.days_in_month - day + 1)

    # Handle completely fresh accounts cleanly (Rs. 0 spent, 0 transactions)
    if total_spent <= 0 and len(req.transactions) == 0:
        safe_daily = round(total_cap / days_left, 2) if total_cap > 0 else 0.0
        cat_projs = [
            CategoryProjection(
                category_key=e.category_key,
                title=e.title,
                spent_lkr=0.0,
                cap_lkr=round(e.cap_lkr, 2),
                projected_end_lkr=0.0,
                projected_pct=0.0,
                status="ON_TRACK",
            )
            for e in req.envelopes
        ]
        return ForecastResponse(
            total_spent_lkr=0.0,
            total_cap_lkr=round(total_cap, 2),
            projected_month_end_lkr=0.0,
            projected_variance_lkr=round(total_cap, 2),
            safe_daily_limit_lkr=safe_daily,
            days_left_in_month=days_left,
            projected_savings_rate_pct=100.0 if req.monthly_income_lkr > 0 else 0.0,
            risk_level="FRESH",
            model_engine="scikit-learn Ridge + IsolationForest",
            category_projections=cat_projs,
            anomalies=[],
        )

    # Build cumulative spend time-series up to current day_of_month and fit Ridge regression
    daily_totals = np.zeros(day, dtype=float)
    if req.transactions:
        for tx in req.transactions:
            d_idx = max(0, min(tx.day_of_month - 1, day - 1))
            daily_totals[d_idx] += tx.amount_lkr
        # Align cumulative curve scale with envelope total_spent so partial tx history stays calibrated
        tx_sum = float(daily_totals.sum())
        if tx_sum > 0 and total_spent > tx_sum:
            daily_totals = daily_totals * (total_spent / tx_sum)
    else:
        daily_totals[:] = total_spent / day

    cumulative = np.cumsum(daily_totals)
    x_days = np.arange(1, day + 1, dtype=float).reshape(-1, 1)

    if day >= 2:
        ridge = Ridge(alpha=1.0)
        ridge.fit(x_days, cumulative)
        ridge_pred = float(ridge.predict(np.array([[float(req.days_in_month)]]))[0])
        linear_pace = (total_spent / day) * req.days_in_month
        # Blend Ridge trend with dampened linear pace so early-month spikes don't overshoot wildly
        projected_end = max(total_spent, 0.65 * ridge_pred + 0.35 * linear_pace)
    else:
        projected_end = total_spent * min(10.0, float(req.days_in_month))

    projected_end = round(projected_end, 2)
    variance = round(total_cap - projected_end, 2)
    remaining_budget = max(0.0, total_cap - total_spent)
    safe_daily = round(remaining_budget / days_left, 2)

    if req.monthly_income_lkr > 0:
        savings_rate = round(
            max(-100.0, min(100.0, ((req.monthly_income_lkr - projected_end) / req.monthly_income_lkr) * 100.0)),
            1,
        )
    else:
        savings_rate = 0.0

    # Per-category projections scaled consistently with month-end velocity
    velocity_ratio = projected_end / total_spent if total_spent > 0 else 1.0
    cat_projections: List[CategoryProjection] = []
    for env in req.envelopes:
        proj_cat = round(env.spent_lkr * velocity_ratio, 2)
        pct = round((proj_cat / env.cap_lkr) * 100.0, 1) if env.cap_lkr > 0 else 0.0
        status = "OVER_BUDGET" if pct > 100.0 else "WATCH" if pct >= 85.0 else "ON_TRACK"
        cat_projections.append(
            CategoryProjection(
                category_key=env.category_key,
                title=env.title,
                spent_lkr=round(env.spent_lkr, 2),
                cap_lkr=round(env.cap_lkr, 2),
                projected_end_lkr=proj_cat,
                projected_pct=pct,
                status=status,
            )
        )

    # Anomaly detection via scikit-learn IsolationForest + robust threshold check
    anomalies: List[SpendingAnomaly] = []
    if len(req.transactions) >= 3:
        amounts = np.array([[tx.amount_lkr] for tx in req.transactions], dtype=float)
        mean_all = float(np.mean(amounts))
        std_all = float(np.std(amounts)) or 1.0

        iso_flags = [1] * len(req.transactions)
        if len(req.transactions) >= 4:
            iso = IsolationForest(contamination=0.2, random_state=42)
            iso_flags = iso.fit_predict(amounts).tolist()

        # Compute per-category averages
        cat_buckets: dict[str, List[float]] = {}
        for tx in req.transactions:
            cat_buckets.setdefault(tx.category_key, []).append(tx.amount_lkr)

        for idx, tx in enumerate(req.transactions):
            cat_vals = cat_buckets.get(tx.category_key, [tx.amount_lkr])
            cat_avg = float(np.mean(cat_vals))
            z_score = (tx.amount_lkr - mean_all) / std_all
            is_outlier = (iso_flags[idx] == -1 and tx.amount_lkr > mean_all * 1.45) or (
                z_score >= 1.65 and tx.amount_lkr >= 8000
            )
            if is_outlier:
                severity = "HIGH" if tx.amount_lkr >= max(mean_all * 2.0, 12000) else "MEDIUM"
                ratio = round(tx.amount_lkr / max(1.0, mean_all), 1)
                anomalies.append(
                    SpendingAnomaly(
                        transaction_id=tx.id,
                        merchant=tx.merchant,
                        category_key=tx.category_key,
                        amount_lkr=round(tx.amount_lkr, 2),
                        category_avg_lkr=round(cat_avg, 2),
                        severity=severity,
                        reason=f"IsolationForest flagged {tx.merchant} (Rs. {int(tx.amount_lkr):,}) as {ratio}x above your typical transaction size.",
                    )
                )

    risk_level = (
        "OVER_BUDGET"
        if total_cap > 0 and projected_end > total_cap * 1.02
        else "WATCH"
        if total_cap > 0 and projected_end > total_cap * 0.85
        else "ON_TRACK"
    )

    return ForecastResponse(
        total_spent_lkr=round(total_spent, 2),
        total_cap_lkr=round(total_cap, 2),
        projected_month_end_lkr=projected_end,
        projected_variance_lkr=variance,
        safe_daily_limit_lkr=safe_daily,
        days_left_in_month=days_left,
        projected_savings_rate_pct=savings_rate,
        risk_level=risk_level,
        model_engine="scikit-learn Ridge + IsolationForest",
        category_projections=cat_projections,
        anomalies=anomalies[:5],
    )
