import { env } from '../config/env.js';

export interface AiSmsClassification {
  intent: 'BANK_OTP' | 'PROMO_OFFER' | 'EXPENSE_DEBIT';
  confidence: number;
  merchant: string;
  amount_lkr: number;
  category_key: 'Groceries' | 'Transport' | 'Food' | 'Utilities';
  discount_badge?: string | null;
  promo_code?: string | null;
  scrubbed_preview: string;
}

export interface AiForecastResult {
  total_spent_lkr: number;
  total_cap_lkr: number;
  projected_month_end_lkr: number;
  projected_variance_lkr: number;
  safe_daily_limit_lkr: number;
  days_left_in_month: number;
  projected_savings_rate_pct: number;
  risk_level: 'FRESH' | 'ON_TRACK' | 'WATCH' | 'OVER_BUDGET';
  model_engine: string;
  category_projections: Array<{
    category_key: string;
    title: string;
    spent_lkr: number;
    cap_lkr: number;
    projected_end_lkr: number;
    projected_pct: number;
    status: 'ON_TRACK' | 'WATCH' | 'OVER_BUDGET';
  }>;
  anomalies: Array<{
    transaction_id: string;
    merchant: string;
    category_key: string;
    amount_lkr: number;
    category_avg_lkr: number;
    severity: 'MEDIUM' | 'HIGH';
    reason: string;
  }>;
}

export interface AiBucketMatchResult {
  total_goals_analyzed: number;
  private_promos_scanned: number;
  general_deals_scanned: number;
  model_engine: string;
  matches: Array<{
    goal_id: string;
    goal_name: string;
    goal_target_lkr: number;
    goal_saved_lkr: number;
    promo_id: string;
    merchant_name: string;
    promo_title: string;
    discount_badge: string;
    promo_code?: string | null;
    eligible_method: string;
    expires_on: string;
    source_type: 'PRIVATE_SMS' | 'GENERAL_SCRAPED';
    source_label: string;
    match_score: number;
    card_eligible: boolean;
    estimated_savings_lkr: number;
    new_target_gap_lkr: number;
    reason: string;
  }>;
}

export interface AiCoPilotResult {
  reply_text: string;
  provider: string;
  has_allocation_options: boolean;
  pii_scrubbed: boolean;
  matched_deal_count: number;
}

/**
 * Strict Server-to-Server client for Container #2 (aura-ai-engine on Python FastAPI).
 * Never exposed directly to browsers; passes ONLY anonymous financial telemetry & scrubbed prompts.
 */
class AiEngineClient {
  private async post<T>(path: string, body: unknown, timeoutMs = 6000): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(`${env.AI_ENGINE_URL.replace(/\/+$/, '')}${path}`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'X-Internal-Ai-Key': env.AI_ENGINE_INTERNAL_KEY,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`AI Engine ${path} failed (${res.status}): ${text}`);
      }
      return (await res.json()) as T;
    } finally {
      clearTimeout(timer);
    }
  }

  public async classifySms(rawText: string, source = 'Phone SMS'): Promise<AiSmsClassification> {
    return this.post<AiSmsClassification>('/internal/ai/sms/classify', {
      raw_text: rawText,
      source,
    });
  }

  public async getForecast(payload: {
    monthly_income_lkr: number;
    day_of_month: number;
    days_in_month: number;
    envelopes: Array<{ category_key: string; title: string; spent_lkr: number; cap_lkr: number }>;
    transactions: Array<{
      id: string;
      merchant: string;
      category_key: string;
      amount_lkr: number;
      day_of_month: number;
    }>;
  }): Promise<AiForecastResult> {
    return this.post<AiForecastResult>('/internal/ai/forecast', payload);
  }

  public async getBucketMatches(payload: {
    goals: Array<{
      id: string;
      name: string;
      category?: string;
      saved_lkr: number;
      target_lkr: number;
      auto_sweep_monthly_lkr: number;
      target_date: string;
      note?: string;
    }>;
    private_promos: Array<{
      id: string;
      merchant_name: string;
      title: string;
      discount_badge: string;
      category: string;
      eligible_method: string;
      match_keywords: string[];
      promo_code?: string;
      expires_on: string;
      min_spend_lkr?: number;
      source_type: string;
      source_label: string;
    }>;
    owned_payment_keywords: string[];
    include_general_deals?: boolean;
  }): Promise<AiBucketMatchResult> {
    return this.post<AiBucketMatchResult>('/internal/ai/bucket-matches', {
      ...payload,
      include_general_deals: payload.include_general_deals ?? true,
    });
  }

  public async chatCoPilot(payload: {
    prompt: string;
    forecast: Parameters<AiEngineClient['getForecast']>[0];
    bucket_context?: Parameters<AiEngineClient['getBucketMatches']>[0];
  }): Promise<AiCoPilotResult> {
    return this.post<AiCoPilotResult>('/internal/ai/copilot', payload, 18000);
  }
}

export const aiEngineClient = new AiEngineClient();
