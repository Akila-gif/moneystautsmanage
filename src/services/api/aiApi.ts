import { REST_ENDPOINTS } from './endpoints';
import { httpClient } from './httpClient';

export interface AiCategoryProjectionDto {
  category_key: string;
  title: string;
  spent_lkr: number;
  cap_lkr: number;
  projected_end_lkr: number;
  projected_pct: number;
  status: 'ON_TRACK' | 'WATCH' | 'OVER_BUDGET';
}

export interface AiSpendingAnomalyDto {
  transaction_id: string;
  merchant: string;
  category_key: string;
  amount_lkr: number;
  category_avg_lkr: number;
  severity: 'MEDIUM' | 'HIGH';
  reason: string;
}

export interface AiForecastDto {
  total_spent_lkr: number;
  total_cap_lkr: number;
  projected_month_end_lkr: number;
  projected_variance_lkr: number;
  safe_daily_limit_lkr: number;
  days_left_in_month: number;
  projected_savings_rate_pct: number;
  risk_level: 'FRESH' | 'ON_TRACK' | 'WATCH' | 'OVER_BUDGET';
  model_engine: string;
  category_projections: AiCategoryProjectionDto[];
  anomalies: AiSpendingAnomalyDto[];
  aiEngineLive?: boolean;
}

export interface AiBucketMatchDto {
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
}

export interface AiBucketMatchesResponseDto {
  lockedByPlan?: boolean;
  planName?: string;
  total_goals_analyzed: number;
  private_promos_scanned: number;
  general_deals_scanned: number;
  model_engine: string;
  matches: AiBucketMatchDto[];
  aiEngineLive?: boolean;
}

export const aiApi = {
  async getForecast(): Promise<AiForecastDto | null> {
    try {
      const res = await httpClient.get<AiForecastDto>(REST_ENDPOINTS.aiForecast);
      return res.data;
    } catch {
      return null;
    }
  },

  async getBucketMatches(): Promise<AiBucketMatchesResponseDto | null> {
    try {
      const res = await httpClient.get<AiBucketMatchesResponseDto>(REST_ENDPOINTS.aiBucketMatches);
      return res.data;
    } catch {
      return null;
    }
  },
};
