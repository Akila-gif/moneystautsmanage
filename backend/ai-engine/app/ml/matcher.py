import re
from typing import List, Optional, Tuple
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from ..data.general_deals import GENERAL_SCRAPED_DEALS
from ..privacy import scrub_pii
from ..schemas import (
    BucketMatchRequest,
    BucketMatchResponse,
    BucketPromoMatch,
    SmsClassifyRequest,
    SmsClassifyResponse,
)

# Sri Lankan Merchant Category Training Corpus (TF-IDF Classifier)
_CATEGORY_CORPUS: List[Tuple[str, str]] = [
    ("keells super cargills food city arpico supercentre glomark spar laughfs supermarket grocery produce milk rice", "Groceries"),
    ("uber ride pickme tuk fuel lanka ioc ceypetco petrol diesel highway toll expressway parking auto miraj", "Transport"),
    ("uber eats pickme food barista coffee pizza hut kfc mcdonalds dominoes cafe restaurant dining lunch dinner bakery", "Food"),
    ("dialog axiata slt mobitel fiber ceb electricity water board leco broadband postpaid telecom bill reload utility", "Utilities"),
]

_CAT_VECTORIZER = TfidfVectorizer(ngram_range=(1, 2), stop_words="english")
_CAT_MATRIX = _CAT_VECTORIZER.fit_transform([doc for doc, _ in _CATEGORY_CORPUS])
_CAT_LABELS = [label for _, label in _CATEGORY_CORPUS]


def classify_sms(req: SmsClassifyRequest) -> SmsClassifyResponse:
    """
    Tier 2 Sri Lankan SMS 3-Way Classifier & TF-IDF Merchant Categorizer:
    - Routes BANK_OTP (zero-persistence), PROMO_OFFER (private per-user), or EXPENSE_DEBIT.
    """
    text = req.raw_text.strip()
    is_otp = bool(re.search(r"\b(otp|one[- ]?time|verification code|passcode|do not share)\b", text, re.I))
    is_debit = bool(re.search(r"\b(debited|charged|paid|spent|withdrawn|purchase of|txn|transaction of)\b", text, re.I))
    is_promo = bool(
        re.search(r"\b(%\s*off|discount|cashback|promo\s*code|voucher|valid till|exclusive offer|instant off)\b", text, re.I)
    ) and not is_debit

    intent = "BANK_OTP" if is_otp else "PROMO_OFFER" if is_promo else "EXPENSE_DEBIT"
    confidence = 0.96 if is_otp else 0.91 if is_promo else 0.89

    amt_match = re.search(
        r"(?:LKR|RS\.?|USD|\$)\s*(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)",
        text,
        re.I,
    )
    amount_lkr = float(amt_match.group(1).replace(",", "")) if amt_match else 2500.0
    if re.search(r"(?:USD|\$)\s*\d", text, re.I):
        amount_lkr = round(amount_lkr * 298.5, 2)

    merchant_match = re.search(r"\b(?:at|to|from)\s+([A-Za-z0-9 &.'-]{2,36})", text, re.I)
    merchant = merchant_match.group(1).strip(" .,-") if merchant_match else "Bank Alert Merchant"

    # TF-IDF similarity against Sri Lankan merchant category vectors
    vec = _CAT_VECTORIZER.transform([f"{merchant} {text}"])
    sims = cosine_similarity(vec, _CAT_MATRIX)[0]
    best_idx = int(sims.argmax())
    category_key = _CAT_LABELS[best_idx] if sims[best_idx] > 0.03 else "Groceries"

    pct_match = re.search(r"(\d{1,2}%\s*(?:off|back|cashback))", text, re.I)
    fixed_off_match = re.search(r"((?:Rs\.?|LKR)\s*[\d,]+\s*off)", text, re.I)
    discount_badge = (
        pct_match.group(1).upper()
        if pct_match
        else fixed_off_match.group(1).upper()
        if fixed_off_match
        else ("SMS OFFER" if is_promo else None)
    )

    code_match = re.search(r"(?:code|promo|coupon)\s*[:#-]?\s*([A-Z0-9]{4,16})\b", text, re.I)
    promo_code = code_match.group(1).upper() if code_match else None

    return SmsClassifyResponse(
        intent=intent,  # type: ignore[arg-type]
        confidence=confidence,
        merchant=merchant,
        amount_lkr=round(amount_lkr, 2) if amount_lkr > 0 else 2500.0,
        category_key=category_key,  # type: ignore[arg-type]
        discount_badge=discount_badge,
        promo_code=promo_code,
        scrubbed_preview=scrub_pii(text)[:140],
    )


def _estimate_savings(target_lkr: float, discount_badge: str, title: str, explicit_type: Optional[str] = None, explicit_val: Optional[float] = None, max_cap: Optional[float] = None) -> float:
    if explicit_type == "FIXED_LKR" and explicit_val:
        return round(min(target_lkr, explicit_val), 2)
    if explicit_type == "PERCENT" and explicit_val:
        raw = target_lkr * (explicit_val / 100.0)
        return round(min(raw, max_cap) if max_cap else raw, 2)

    combined = f"{discount_badge} {title}"
    fixed = re.search(r"(?:Rs\.?|LKR)\s*(\d{1,3}(?:,\d{3})*|\d+)", combined, re.I)
    if fixed:
        val = float(fixed.group(1).replace(",", ""))
        return round(min(target_lkr, val), 2)

    pct = re.search(r"(\d{1,2})\s*%", combined)
    if pct:
        rate = float(pct.group(1)) / 100.0
        # Cap generic SMS percentage estimate conservatively at Rs. 25,000 unless goal is smaller
        return round(min(target_lkr * rate, 25000.0), 2)

    return round(min(target_lkr * 0.05, 5000.0), 2)


def match_bucket_list_promotions(req: BucketMatchRequest) -> BucketMatchResponse:
    """
    Tier 2 Dual-Source Bucket List <-> Promotion Matcher:
    - Matches user's Bucket List goals against BOTH:
        (1) Private User SMS Offers (strictly scoped to this request, never persisted globally)
        (2) General Scraped Sri Lanka Deals DB
    - Uses scikit-learn TF-IDF cosine similarity + category alignment + owned bank/card eligibility boost.
    """
    if not req.goals:
        return BucketMatchResponse(
            total_goals_analyzed=0,
            private_promos_scanned=len(req.private_promos),
            general_deals_scanned=len(GENERAL_SCRAPED_DEALS) if req.include_general_deals else 0,
            model_engine="scikit-learn TF-IDF Dual-Source Matcher",
            matches=[],
        )

    owned_kw = {k.strip().lower() for k in req.owned_payment_keywords if k.strip()}

    # Build unified candidate list (keeping strict provenance label)
    candidates = []
    for p in req.private_promos:
        candidates.append(
            {
                "id": p.id,
                "merchant_name": p.merchant_name,
                "title": p.title,
                "discount_badge": p.discount_badge,
                "category": p.category,
                "tags": f"{p.merchant_name} {p.title} {p.category} {p.eligible_method}",
                "eligible_method": p.eligible_method,
                "match_keywords": [k.lower() for k in p.match_keywords],
                "promo_code": p.promo_code,
                "expires_on": p.expires_on or "Active",
                "source_type": "PRIVATE_SMS",
                "source_label": p.source_label or "Private User SMS Offer",
                "discount_type": None,
                "discount_value": None,
                "max_discount_lkr": None,
            }
        )

    if req.include_general_deals:
        for g in GENERAL_SCRAPED_DEALS:
            candidates.append(
                {
                    "id": g["id"],
                    "merchant_name": g["merchant_name"],
                    "title": g["title"],
                    "discount_badge": g["discount_badge"],
                    "category": g["category"],
                    "tags": f"{g['merchant_name']} {g['title']} {g['category']} {g['tags']}",
                    "eligible_method": g["eligible_method"],
                    "match_keywords": [k.lower() for k in g["match_keywords"]],
                    "promo_code": g.get("promo_code"),
                    "expires_on": g["expires_on"],
                    "source_type": "GENERAL_SCRAPED",
                    "source_label": g["source_label"],
                    "discount_type": g.get("discount_type"),
                    "discount_value": g.get("discount_value"),
                    "max_discount_lkr": g.get("max_discount_lkr"),
                }
            )

    if not candidates:
        return BucketMatchResponse(
            total_goals_analyzed=len(req.goals),
            private_promos_scanned=0,
            general_deals_scanned=0,
            model_engine="scikit-learn TF-IDF Dual-Source Matcher",
            matches=[],
        )

    goal_docs = [
        f"{g.name} {g.category or ''} {g.note or ''}".strip() for g in req.goals
    ]
    deal_docs = [c["tags"] for c in candidates]

    vectorizer = TfidfVectorizer(ngram_range=(1, 2), stop_words="english")
    all_vecs = vectorizer.fit_transform(goal_docs + deal_docs)
    goal_vecs = all_vecs[: len(goal_docs)]
    deal_vecs = all_vecs[len(goal_docs) :]
    sim_matrix = cosine_similarity(goal_vecs, deal_vecs)

    matches: List[BucketPromoMatch] = []
    seen_pairs = set()

    for gi, goal in enumerate(req.goals):
        goal_cat_lower = (goal.category or "").lower()
        goal_text_lower = f"{goal.name} {goal.note or ''}".lower()

        scored_for_goal = []
        for di, deal in enumerate(candidates):
            sim = float(sim_matrix[gi, di])
            cat_bonus = 0.0
            deal_cat_lower = deal["category"].lower()
            if goal_cat_lower and (goal_cat_lower in deal_cat_lower or deal_cat_lower in goal_cat_lower):
                cat_bonus = 0.25
            elif (
                ("tech" in goal_cat_lower or "macbook" in goal_text_lower or "laptop" in goal_text_lower)
                and ("tech" in deal_cat_lower or "shopping" in deal_cat_lower)
            ):
                cat_bonus = 0.22

            deal_kw = set(deal["match_keywords"])
            card_eligible = bool(owned_kw and deal_kw.intersection(owned_kw))
            card_bonus = 0.14 if card_eligible else 0.0
            private_bonus = 0.08 if deal["source_type"] == "PRIVATE_SMS" else 0.0

            raw_score = sim * 1.45 + cat_bonus + card_bonus + private_bonus
            if sim < 0.05 and cat_bonus < 0.2:
                continue

            match_score = min(99, max(52, int(round(raw_score * 100))))
            savings = _estimate_savings(
                goal.target_lkr,
                deal["discount_badge"],
                deal["title"],
                deal["discount_type"],
                deal["discount_value"],
                deal["max_discount_lkr"],
            )
            new_gap = max(0.0, round(goal.target_lkr - goal.saved_lkr - savings, 2))
            scored_for_goal.append((match_score, savings, new_gap, card_eligible, deal))

        scored_for_goal.sort(key=lambda x: (x[0], x[1]), reverse=True)
        for match_score, savings, new_gap, card_eligible, deal in scored_for_goal[:2]:
            pair_key = (goal.id, deal["title"].lower())
            if pair_key in seen_pairs:
                continue
            seen_pairs.add(pair_key)

            source_desc = "your private bank SMS offers" if deal["source_type"] == "PRIVATE_SMS" else "the general Sri Lanka deals database"
            card_note = f" Matches your linked {deal['eligible_method']}." if card_eligible else f" Eligible via {deal['eligible_method']}."
            matches.append(
                BucketPromoMatch(
                    goal_id=goal.id,
                    goal_name=goal.name,
                    goal_target_lkr=round(goal.target_lkr, 2),
                    goal_saved_lkr=round(goal.saved_lkr, 2),
                    promo_id=deal["id"],
                    merchant_name=deal["merchant_name"],
                    promo_title=deal["title"],
                    discount_badge=deal["discount_badge"],
                    promo_code=deal["promo_code"],
                    eligible_method=deal["eligible_method"],
                    expires_on=deal["expires_on"],
                    source_type=deal["source_type"],  # type: ignore[arg-type]
                    source_label=deal["source_label"],
                    match_score=match_score,
                    card_eligible=card_eligible,
                    estimated_savings_lkr=savings,
                    new_target_gap_lkr=new_gap,
                    reason=f"Matched from {source_desc} — saves approx. Rs. {int(savings):,} on {goal.name}.{card_note}",
                )
            )

    matches.sort(key=lambda m: (m.match_score, m.estimated_savings_lkr), reverse=True)

    return BucketMatchResponse(
        total_goals_analyzed=len(req.goals),
        private_promos_scanned=len(req.private_promos),
        general_deals_scanned=len(GENERAL_SCRAPED_DEALS) if req.include_general_deals else 0,
        model_engine="scikit-learn TF-IDF Dual-Source Matcher",
        matches=matches[:8],
    )
