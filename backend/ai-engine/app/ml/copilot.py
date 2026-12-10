import json
import logging
import httpx

from ..config import settings
from ..privacy import scrub_pii
from ..schemas import CoPilotRequest, CoPilotResponse
from .forecasting import run_cashflow_forecast
from .matcher import match_bucket_list_promotions

logger = logging.getLogger("aura-ai-engine.copilot")


async def generate_copilot_reply(req: CoPilotRequest) -> CoPilotResponse:
    """
    Tier 3 Zero-PII FinTech CoPilot:
    - Scrubs PII from the user prompt BEFORE any LLM call.
    - Runs Tier 1 ML Forecast & Tier 2 Dual-Source Bucket List Matcher locally.
    - If GEMINI_API_KEY is configured, calls Gemini 2.5 Flash with ONLY anonymous numeric telemetry.
    - Otherwise returns a rich local ML-grounded FinTech response out of the box.
    """
    clean_prompt = scrub_pii(req.prompt)
    forecast = run_cashflow_forecast(req.forecast)
    bucket_res = (
        match_bucket_list_promotions(req.bucket_context)
        if req.bucket_context
        else None
    )
    top_matches = bucket_res.matches[:3] if bucket_res else []

    anonymous_snapshot = {
        "currency": "LKR",
        "spent_so_far": forecast.total_spent_lkr,
        "budget_cap": forecast.total_cap_lkr,
        "ml_projected_month_end": forecast.projected_month_end_lkr,
        "safe_daily_limit": forecast.safe_daily_limit_lkr,
        "days_left": forecast.days_left_in_month,
        "risk_level": forecast.risk_level,
        "anomalies": [a.reason for a in forecast.anomalies[:2]],
        "bucket_promo_matches": [
            {
                "goal": m.goal_name,
                "deal": m.promo_title,
                "discount": m.discount_badge,
                "code": m.promo_code,
                "estimated_savings_lkr": m.estimated_savings_lkr,
                "source": m.source_type,
            }
            for m in top_matches
        ],
    }

    has_alloc = any(
        kw in clean_prompt.lower()
        for kw in ("save", "surplus", "invest", "unit trust", "cse", "extra", "money market")
    )

    # Try live Gemini API if configured (strictly Zero-PII payload)
    if settings.GEMINI_API_KEY.strip():
        try:
            url = (
                f"https://generativelanguage.googleapis.com/v1beta/models/"
                f"{settings.GEMINI_MODEL}:generateContent"
            )
            system_text = (
                "You are Aura Wealth AI Helper for a Sri Lankan personal finance user. "
                "Respond concisely in 2-4 helpful sentences using LKR (Rs.). "
                "Ground every number strictly in the provided anonymous ML telemetry JSON. "
                "Never invent transactions or ask for sensitive PII."
            )
            payload = {
                "contents": [
                    {
                        "role": "user",
                        "parts": [
                            {
                                "text": f"{system_text}\n\nTelemetry:\n{json.dumps(anonymous_snapshot)}\n\nUser Question: {clean_prompt}"
                            }
                        ],
                    }
                ],
                "generationConfig": {
                    "temperature": 0.3,
                    "maxOutputTokens": 512,
                },
            }
            async with httpx.AsyncClient(timeout=15.0) as client:
                res = await client.post(
                    url,
                    headers={"x-goog-api-key": settings.GEMINI_API_KEY.strip()},
                    json=payload,
                )
                if res.status_code == 200:
                    data = res.json()
                    text = (
                        data.get("candidates", [{}])[0]
                        .get("content", {})
                        .get("parts", [{}])[0]
                        .get("text", "")
                        .strip()
                    )
                    if text:
                        return CoPilotResponse(
                            reply_text=text,
                            provider=settings.GEMINI_MODEL,
                            has_allocation_options=has_alloc,
                            pii_scrubbed=True,
                            matched_deal_count=len(top_matches),
                        )
                    logger.warning("Gemini returned 200 with empty candidate text")
                else:
                    err_body = res.text[:240]
                    logger.warning("Gemini API returned HTTP %s: %s", res.status_code, err_body)
        except Exception as exc:
            logger.warning("Gemini API call failed (%s); falling back to local ML CoPilot", type(exc).__name__)

    # Local ML-Grounded FinTech Advisor (zero external API key required)
    lower = clean_prompt.lower()
    if forecast.risk_level == "FRESH":
        reply = (
            f"Your Aura Wealth ledger is fresh (Rs. 0 spent of your Rs. {int(forecast.total_cap_lkr):,} monthly cap, "
            f"safe daily limit Rs. {int(forecast.safe_daily_limit_lkr):,}/day). "
            "Log your first expense, scan a bill, or add a Bucket List goal and our ML engine will start tracking projections and matching promotions automatically."
        )
    elif any(k in lower for k in ("promo", "deal", "bucket", "goal", "discount", "macbook", "trip", "solar")) and top_matches:
        prompt_tokens = {w for w in lower.replace(",", " ").split() if len(w) >= 3}
        best = max(
            top_matches,
            key=lambda m: (
                sum(1 for t in prompt_tokens if t in m.goal_name.lower() or t in m.promo_title.lower()),
                m.match_score,
                m.estimated_savings_lkr,
            ),
        )
        src_label = "your private SMS offers" if best.source_type == "PRIVATE_SMS" else "Sri Lanka general deals DB"
        code_txt = f" (code: {best.promo_code})" if best.promo_code else ""
        reply = (
            f"AI Bucket List Match ({best.match_score}% confidence from {src_label}): "
            f"Your goal \"{best.goal_name}\" matches {best.merchant_name}'s \"{best.discount_badge}\"{code_txt}. "
            f"This saves approx. Rs. {int(best.estimated_savings_lkr):,}, lowering your remaining gap to Rs. {int(best.new_target_gap_lkr):,}."
        )
    elif any(k in lower for k in ("anomaly", "unusual", "alert", "spike", "risk")):
        if forecast.anomalies:
            a = forecast.anomalies[0]
            reply = (
                f"ML Anomaly Radar ({forecast.model_engine}): {a.reason} "
                f"At your current pace, month-end spend is projected at Rs. {int(forecast.projected_month_end_lkr):,} "
                f"(safe daily limit: Rs. {int(forecast.safe_daily_limit_lkr):,}/day)."
            )
        else:
            reply = (
                f"No unusual spending spikes detected by IsolationForest. Your month-end projection is "
                f"Rs. {int(forecast.projected_month_end_lkr):,} against your Rs. {int(forecast.total_cap_lkr):,} budget cap ({forecast.risk_level.replace('_', ' ').title()})."
            )
    elif has_alloc:
        buffer = max(0.0, forecast.total_cap_lkr - forecast.projected_month_end_lkr)
        sweep_amt = int(min(max(buffer, 10000), 25000))
        reply = (
            f"ML Cashflow Projection: You're pacing toward Rs. {int(forecast.projected_month_end_lkr):,} this month "
            f"(Rs. {int(forecast.safe_daily_limit_lkr):,}/day safe limit). Sweeping Rs. {sweep_amt:,} into a CAL / NDB Money Market Fund "
            "(~11.2% APY, T+1 liquidity) boosts idle cash yield without locking your emergency buffer."
        )
    else:
        deal_hint = (
            f" Plus, our Dual-Source Matcher found {len(top_matches)} active deal(s) for your Bucket List (top: {top_matches[0].discount_badge} for {top_matches[0].goal_name})."
            if top_matches
            else ""
        )
        reply = (
            f"ML Forecast ({forecast.risk_level.replace('_', ' ').title()}): Spent Rs. {int(forecast.total_spent_lkr):,} so far, "
            f"projected to finish at Rs. {int(forecast.projected_month_end_lkr):,} vs Rs. {int(forecast.total_cap_lkr):,} cap "
            f"(safe daily limit: Rs. {int(forecast.safe_daily_limit_lkr):,}/day for {forecast.days_left_in_month} days).{deal_hint}"
        )

    return CoPilotResponse(
        reply_text=reply,
        provider="aura-local-ml-copilot",
        has_allocation_options=has_alloc,
        pii_scrubbed=True,
        matched_deal_count=len(top_matches),
    )
