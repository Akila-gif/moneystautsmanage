from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class SmsClassifyRequest(BaseModel):
    raw_text: str = Field(..., min_length=2, max_length=2500)
    source: str = "Phone SMS"


class SmsClassifyResponse(BaseModel):
    intent: Literal["BANK_OTP", "PROMO_OFFER", "EXPENSE_DEBIT"]
    confidence: float
    merchant: str
    amount_lkr: float
    category_key: Literal["Groceries", "Transport", "Food", "Utilities"]
    discount_badge: Optional[str] = None
    promo_code: Optional[str] = None
    scrubbed_preview: str


class EnvelopeSnapshot(BaseModel):
    category_key: str
    title: str
    spent_lkr: float = Field(ge=0)
    cap_lkr: float = Field(ge=0)


class TransactionPoint(BaseModel):
    id: str
    merchant: str
    category_key: str
    amount_lkr: float = Field(ge=0)
    day_of_month: int = Field(ge=1, le=31, default=15)


class ForecastRequest(BaseModel):
    monthly_income_lkr: float = Field(ge=0, default=0)
    day_of_month: int = Field(ge=1, le=31, default=15)
    days_in_month: int = Field(ge=28, le=31, default=30)
    envelopes: List[EnvelopeSnapshot] = Field(default_factory=list)
    transactions: List[TransactionPoint] = Field(default_factory=list)


class CategoryProjection(BaseModel):
    category_key: str
    title: str
    spent_lkr: float
    cap_lkr: float
    projected_end_lkr: float
    projected_pct: float
    status: Literal["ON_TRACK", "WATCH", "OVER_BUDGET"]


class SpendingAnomaly(BaseModel):
    transaction_id: str
    merchant: str
    category_key: str
    amount_lkr: float
    category_avg_lkr: float
    severity: Literal["MEDIUM", "HIGH"]
    reason: str


class ForecastResponse(BaseModel):
    total_spent_lkr: float
    total_cap_lkr: float
    projected_month_end_lkr: float
    projected_variance_lkr: float
    safe_daily_limit_lkr: float
    days_left_in_month: int
    projected_savings_rate_pct: float
    risk_level: Literal["FRESH", "ON_TRACK", "WATCH", "OVER_BUDGET"]
    model_engine: str
    category_projections: List[CategoryProjection]
    anomalies: List[SpendingAnomaly]


class BucketGoalInput(BaseModel):
    id: str
    name: str
    category: Optional[str] = None
    saved_lkr: float = Field(ge=0, default=0)
    target_lkr: float = Field(gt=0)
    auto_sweep_monthly_lkr: float = Field(ge=0, default=0)
    target_date: str = ""
    note: Optional[str] = None


class PrivatePromoInput(BaseModel):
    id: str
    merchant_name: str
    title: str
    discount_badge: str
    category: str
    eligible_method: str
    match_keywords: List[str] = Field(default_factory=list)
    promo_code: Optional[str] = None
    expires_on: str = ""
    min_spend_lkr: Optional[float] = None
    source_type: str = "manual"
    source_label: str = "Private User SMS"


class BucketMatchRequest(BaseModel):
    goals: List[BucketGoalInput] = Field(default_factory=list)
    private_promos: List[PrivatePromoInput] = Field(default_factory=list)
    owned_payment_keywords: List[str] = Field(default_factory=list)
    include_general_deals: bool = True


class BucketPromoMatch(BaseModel):
    goal_id: str
    goal_name: str
    goal_target_lkr: float
    goal_saved_lkr: float
    promo_id: str
    merchant_name: str
    promo_title: str
    discount_badge: str
    promo_code: Optional[str] = None
    eligible_method: str
    expires_on: str
    source_type: Literal["PRIVATE_SMS", "GENERAL_SCRAPED"]
    source_label: str
    match_score: int
    card_eligible: bool
    estimated_savings_lkr: float
    new_target_gap_lkr: float
    reason: str


class BucketMatchResponse(BaseModel):
    total_goals_analyzed: int
    private_promos_scanned: int
    general_deals_scanned: int
    model_engine: str
    matches: List[BucketPromoMatch]


class CoPilotRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=1200)
    forecast: ForecastRequest
    bucket_context: Optional[BucketMatchRequest] = None


class CoPilotResponse(BaseModel):
    reply_text: str
    provider: str
    has_allocation_options: bool
    pii_scrubbed: bool
    matched_deal_count: int
