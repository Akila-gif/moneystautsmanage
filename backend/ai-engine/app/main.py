from typing import Optional
from fastapi import Depends, FastAPI, Header, HTTPException

from .config import settings
from .ml.copilot import generate_copilot_reply
from .ml.forecasting import run_cashflow_forecast
from .ml.matcher import classify_sms, match_bucket_list_promotions
from .schemas import (
    BucketMatchRequest,
    BucketMatchResponse,
    CoPilotRequest,
    CoPilotResponse,
    ForecastRequest,
    ForecastResponse,
    SmsClassifyRequest,
    SmsClassifyResponse,
)

app = FastAPI(
    title="Aura Wealth AI & ML Engine (Container #2)",
    description=(
        "3-Tier Hybrid FinTech AI Microservice: Tier 1 scikit-learn Cashflow Forecasting & IsolationForest Anomaly Detection, "
        "Tier 2 Sri Lankan SMS Classifier & Dual-Source Bucket List <-> Promotion Matcher, "
        "Tier 3 Zero-PII Gemini / Local CoPilot."
    ),
    version="1.0.0",
)


def verify_internal_key(x_internal_ai_key: Optional[str] = Header(default=None)):
    """Strict Container #1 <-> Container #2 internal authentication guard."""
    if not settings.AI_ENGINE_INTERNAL_KEY:
        return
    if x_internal_ai_key != settings.AI_ENGINE_INTERNAL_KEY:
        raise HTTPException(status_code=401, detail="Invalid or missing X-Internal-Ai-Key")


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "aura-ai-engine",
        "models": {
            "tier1_forecast": "scikit-learn Ridge + IsolationForest",
            "tier2_matcher": "scikit-learn TF-IDF Dual-Source Matcher",
            "tier3_copilot": (
                settings.GEMINI_MODEL if settings.GEMINI_API_KEY.strip() else "aura-local-ml-copilot"
            ),
        },
        "geminiConfigured": bool(settings.GEMINI_API_KEY.strip()),
    }


@app.post(
    "/internal/ai/sms/classify",
    response_model=SmsClassifyResponse,
    dependencies=[Depends(verify_internal_key)],
)
def api_classify_sms(req: SmsClassifyRequest):
    return classify_sms(req)


@app.post(
    "/internal/ai/forecast",
    response_model=ForecastResponse,
    dependencies=[Depends(verify_internal_key)],
)
def api_forecast(req: ForecastRequest):
    return run_cashflow_forecast(req)


@app.post(
    "/internal/ai/bucket-matches",
    response_model=BucketMatchResponse,
    dependencies=[Depends(verify_internal_key)],
)
def api_bucket_matches(req: BucketMatchRequest):
    return match_bucket_list_promotions(req)


@app.post(
    "/internal/ai/copilot",
    response_model=CoPilotResponse,
    dependencies=[Depends(verify_internal_key)],
)
async def api_copilot(req: CoPilotRequest):
    return await generate_copilot_reply(req)
