from fastapi.testclient import TestClient

from app.config import settings
from app.main import app
from app.privacy import scrub_pii

client = TestClient(app)
AUTH_HEADERS = {"X-Internal-Ai-Key": settings.AI_ENGINE_INTERNAL_KEY}


def test_health_and_internal_auth_guard():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["service"] == "aura-ai-engine"

    # Rejects missing internal key
    unauth = client.post("/internal/ai/sms/classify", json={"raw_text": "Paid Rs. 1500 at Keells"})
    assert unauth.status_code == 401


def test_zero_pii_scrubber():
    raw = "Hi alex@aurawealth.lk NIC 198819402910 phone +94 77 123 4567 card 4532 1100 2200 4821 OTP is 884210"
    scrubbed = scrub_pii(raw)
    assert "alex@aurawealth.lk" not in scrubbed
    assert "198819402910" not in scrubbed
    assert "123 4567" not in scrubbed
    assert "4532" not in scrubbed
    assert "884210" not in scrubbed


def test_sms_three_way_classification():
    otp = client.post(
        "/internal/ai/sms/classify",
        headers=AUTH_HEADERS,
        json={"raw_text": "ComBank: Your OTP is 492811 for online purchase. Do not share."},
    )
    assert otp.status_code == 200
    assert otp.json()["intent"] == "BANK_OTP"

    promo = client.post(
        "/internal/ai/sms/classify",
        headers=AUTH_HEADERS,
        json={"raw_text": "Exclusive Offer! Get 25% OFF at Keells Super with ComBank Visa. Code CBKEELLS25"},
    )
    assert promo.status_code == 200
    assert promo.json()["intent"] == "PROMO_OFFER"
    assert promo.json()["promo_code"] == "CBKEELLS25"

    debit = client.post(
        "/internal/ai/sms/classify",
        headers=AUTH_HEADERS,
        json={"raw_text": "Card *4821 charged LKR 3,450.00 at Uber Eats Colombo"},
    )
    assert debit.status_code == 200
    assert debit.json()["intent"] == "EXPENSE_DEBIT"
    assert debit.json()["category_key"] == "Food"
    assert debit.json()["amount_lkr"] == 3450.0


def test_ml_forecast_fresh_and_anomaly_detection():
    # Fresh account
    fresh = client.post(
        "/internal/ai/forecast",
        headers=AUTH_HEADERS,
        json={
            "monthly_income_lkr": 0,
            "day_of_month": 10,
            "days_in_month": 30,
            "envelopes": [{"category_key": "Groceries", "title": "Groceries", "spent_lkr": 0, "cap_lkr": 50000}],
            "transactions": [],
        },
    )
    assert fresh.status_code == 200
    assert fresh.json()["risk_level"] == "FRESH"
    assert fresh.json()["projected_month_end_lkr"] == 0

    # Active account with clear anomaly spike
    active = client.post(
        "/internal/ai/forecast",
        headers=AUTH_HEADERS,
        json={
            "monthly_income_lkr": 600000,
            "day_of_month": 15,
            "days_in_month": 30,
            "envelopes": [
                {"category_key": "Groceries", "title": "Groceries", "spent_lkr": 45000, "cap_lkr": 70000},
                {"category_key": "Food", "title": "Food", "spent_lkr": 22000, "cap_lkr": 30000},
            ],
            "transactions": [
                {"id": "t1", "merchant": "Barista", "category_key": "Food", "amount_lkr": 850, "day_of_month": 2},
                {"id": "t2", "merchant": "PickMe", "category_key": "Transport", "amount_lkr": 950, "day_of_month": 4},
                {"id": "t3", "merchant": "Keells", "category_key": "Groceries", "amount_lkr": 2400, "day_of_month": 7},
                {"id": "t4", "merchant": "Cargills", "category_key": "Groceries", "amount_lkr": 1950, "day_of_month": 10},
                {"id": "t5", "merchant": "Luxury Watch Boutique", "category_key": "Food", "amount_lkr": 42000, "day_of_month": 12},
            ],
        },
    )
    assert active.status_code == 200
    body = active.json()
    assert body["projected_month_end_lkr"] > 67000
    assert len(body["anomalies"]) >= 1
    assert body["anomalies"][0]["merchant"] == "Luxury Watch Boutique"


def test_dual_source_bucket_list_promo_matcher_and_copilot():
    match_res = client.post(
        "/internal/ai/bucket-matches",
        headers=AUTH_HEADERS,
        json={
            "goals": [
                {
                    "id": "g-mac",
                    "name": "MacBook Pro M4 Upgrade",
                    "category": "Tech & Gear",
                    "saved_lkr": 490000,
                    "target_lkr": 650000,
                    "auto_sweep_monthly_lkr": 40000,
                    "target_date": "Aug 2027",
                    "note": "Watch Futureworld Apple ComBank Visa or Koko deals",
                },
                {
                    "id": "g-tokyo",
                    "name": "Tokyo Cherry Blossom Trip",
                    "category": "Travel",
                    "saved_lkr": 520000,
                    "target_lkr": 850000,
                    "auto_sweep_monthly_lkr": 55000,
                    "target_date": "Apr 2027",
                    "note": "Flights and hotel",
                },
            ],
            "private_promos": [
                {
                    "id": "priv-1",
                    "merchant_name": "Futureworld VIP SMS",
                    "title": "Rs. 20,000 Off MacBook Pro M4 Private ComBank SMS Offer",
                    "discount_badge": "Rs. 20,000 OFF",
                    "category": "Tech & Gear",
                    "eligible_method": "ComBank Visa",
                    "match_keywords": ["combank", "visa"],
                    "promo_code": "VIPMAC20K",
                    "expires_on": "Dec 30, 2026",
                    "source_type": "manual",
                    "source_label": "Private User SMS Offer",
                }
            ],
            "owned_payment_keywords": ["combank", "visa", "koko"],
            "include_general_deals": True,
        },
    )
    assert match_res.status_code == 200
    data = match_res.json()
    sources = {m["source_type"] for m in data["matches"]}
    assert "PRIVATE_SMS" in sources
    assert "GENERAL_SCRAPED" in sources
    assert any(m["goal_id"] == "g-mac" and m["estimated_savings_lkr"] >= 18000 for m in data["matches"])
    assert any(m["goal_id"] == "g-tokyo" for m in data["matches"])

    # CoPilot grounded in Tier 1 + Tier 2 with Zero-PII
    cp = client.post(
        "/internal/ai/copilot",
        headers=AUTH_HEADERS,
        json={
            "prompt": "Any promos for my MacBook bucket list goal? My NIC is 198819402910",
            "forecast": {
                "monthly_income_lkr": 600000,
                "day_of_month": 15,
                "days_in_month": 30,
                "envelopes": [{"category_key": "Groceries", "title": "Groceries", "spent_lkr": 45000, "cap_lkr": 70000}],
                "transactions": [],
            },
            "bucket_context": {
                "goals": [
                    {
                        "id": "g-mac",
                        "name": "MacBook Pro M4 Upgrade",
                        "category": "Tech & Gear",
                        "saved_lkr": 490000,
                        "target_lkr": 650000,
                    }
                ],
                "private_promos": [],
                "owned_payment_keywords": ["combank", "visa"],
                "include_general_deals": True,
            },
        },
    )
    assert cp.status_code == 200
    assert cp.json()["pii_scrubbed"] is True
    assert "198819402910" not in cp.json()["reply_text"]
    assert cp.json()["matched_deal_count"] >= 1
