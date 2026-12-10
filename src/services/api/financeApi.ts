import { ENV } from '../../config/env';
import type { ApiResponse } from '../../types/api';
import type {
  AssetPillarDto,
  CoPilotMessageDto,
  DashboardSummaryDto,
  EnvelopeDto,
  IncomeStreamDto,
  PromotionDto,
  QuickExpensePresetDto,
  ScannedBillPayloadDto,
  SinkingFundDto,
  SmsQueueItemDto,
  SurplusRuleDto,
  UserSettingsDto,
} from '../../types/domain';
import { REST_ENDPOINTS } from './endpoints';
import { httpClient } from './httpClient';
import {
  SEED_ASSET_PILLARS,
  SEED_DASHBOARD,
  SEED_ENVELOPES,
  SEED_INCOME_STREAMS,
  SEED_PROMOTIONS,
  SEED_QUICK_PRESETS,
  SEED_SINKING_FUNDS,
  SEED_SMS_QUEUE,
  SEED_SURPLUS_RULES,
  SEED_USER_SETTINGS,
} from './mockSeedData';

const STORAGE_KEYS = {
  envelopes: 'aura_rest_envelopes_v1',
  smsQueue: 'aura_rest_sms_queue_v1',
  pillars: 'aura_rest_pillars_v1',
  income: 'aura_rest_income_v1',
  sinkingFunds: 'aura_rest_sinking_funds_v1',
  promotions: 'aura_rest_promotions_v1',
  quickPresets: 'aura_rest_quick_presets_v1',
  rules: 'aura_rest_surplus_rules_v1',
  settings: 'aura_rest_settings_v1',
} as const;

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota failures
  }
}

async function withRestFallback<T>(
  restCall: () => Promise<ApiResponse<T>>,
  fallbackProvider: () => T
): Promise<ApiResponse<T>> {
  try {
    return await restCall();
  } catch (err) {
    const status = (err as { status?: number })?.status;
    if (!ENV.useMockFallback || (typeof status === 'number' && status >= 400 && status < 500)) {
      throw err;
    }
    return {
      data: fallbackProvider(),
      meta: {
        timestamp: new Date().toISOString(),
        latencyMs: 12,
        source: 'local-fallback',
      },
    };
  }
}

export const financeApi = {
  getDashboardSummary(): Promise<ApiResponse<DashboardSummaryDto>> {
    return withRestFallback(
      () => httpClient.get<DashboardSummaryDto>(REST_ENDPOINTS.dashboard),
      () => SEED_DASHBOARD
    );
  },

  getEnvelopes(): Promise<ApiResponse<EnvelopeDto[]>> {
    return withRestFallback(
      () => httpClient.get<EnvelopeDto[]>(REST_ENDPOINTS.envelopes),
      () => readLocal(STORAGE_KEYS.envelopes, SEED_ENVELOPES)
    );
  },

  updateEnvelope(id: string, patch: Partial<Pick<EnvelopeDto, 'capLkr' | 'spentLkr'>>): Promise<ApiResponse<EnvelopeDto>> {
    return withRestFallback(
      () => httpClient.patch<EnvelopeDto, Partial<Pick<EnvelopeDto, 'capLkr' | 'spentLkr'>>>(REST_ENDPOINTS.updateEnvelope(id), patch),
      () => {
        const list = readLocal(STORAGE_KEYS.envelopes, SEED_ENVELOPES);
        let updated: EnvelopeDto | undefined;
        const next = list.map((env) => {
          if (env.id === id) {
            const spentLkr = patch.spentLkr ?? env.spentLkr;
            const capLkr = patch.capLkr ?? env.capLkr;
            const ratio = capLkr > 0 ? spentLkr / capLkr : 0;
            updated = {
              ...env,
              spentLkr,
              capLkr,
              statusLabel: ratio > 0.95 ? 'Near Limit' : ratio > 0.8 ? 'Watch' : 'On Track',
              statusTone: ratio > 0.95 ? 'red' : ratio > 0.8 ? 'orange' : 'green',
            };
            return updated;
          }
          return env;
        });
        writeLocal(STORAGE_KEYS.envelopes, next);
        return updated ?? list[0];
      }
    );
  },

  getSmsQueue(): Promise<ApiResponse<SmsQueueItemDto[]>> {
    return withRestFallback(
      () => httpClient.get<SmsQueueItemDto[]>(REST_ENDPOINTS.smsQueue),
      () => readLocal(STORAGE_KEYS.smsQueue, SEED_SMS_QUEUE)
    );
  },

  confirmSmsItem(id: string): Promise<ApiResponse<SmsQueueItemDto>> {
    return withRestFallback(
      () => httpClient.patch<SmsQueueItemDto>(REST_ENDPOINTS.confirmSmsItem(id), { confirmed: true }),
      () => {
        const list = readLocal(STORAGE_KEYS.smsQueue, SEED_SMS_QUEUE);
        let updated: SmsQueueItemDto | undefined;
        const next = list.map((item) => {
          if (item.id === id) {
            updated = { ...item, confirmed: true, status: 'Reconciled', statusTone: 'green' };
            return updated;
          }
          return item;
        });
        writeLocal(STORAGE_KEYS.smsQueue, next);
        return updated ?? list[0];
      }
    );
  },

  addSmsQueueItem(item: SmsQueueItemDto): Promise<ApiResponse<SmsQueueItemDto>> {
    return withRestFallback(
      () => httpClient.post<SmsQueueItemDto, SmsQueueItemDto>(REST_ENDPOINTS.smsQueue, item),
      () => {
        const list = readLocal(STORAGE_KEYS.smsQueue, SEED_SMS_QUEUE);
        const next = [item, ...list];
        writeLocal(STORAGE_KEYS.smsQueue, next);
        return item;
      }
    );
  },

  commitScannedBill(payload: ScannedBillPayloadDto): Promise<ApiResponse<SmsQueueItemDto>> {
    return withRestFallback(
      () => httpClient.post<SmsQueueItemDto, ScannedBillPayloadDto>(REST_ENDPOINTS.billsScan, payload),
      () => {
        const created: SmsQueueItemDto = {
          id: `ocr-${Date.now()}`,
          initials: payload.merchant.slice(0, 2).toUpperCase(),
          badgeBg: '#E8F5E9',
          badgeText: '#2E7D32',
          merchant: payload.merchant,
          subtitle: `${payload.invoiceRef} • Apple Vision OCR`,
          category: payload.category,
          categoryKey: payload.categoryKey,
          amountLkr: payload.totalLkr,
          currency: 'LKR',
          source: 'Continuity Camera OCR',
          status: 'Verified',
          statusTone: 'green',
          timestamp: payload.billDate,
          breakdown: `${payload.items.length} OCR line items reconciled`,
          confirmed: true,
        };
        const list = readLocal(STORAGE_KEYS.smsQueue, SEED_SMS_QUEUE);
        writeLocal(STORAGE_KEYS.smsQueue, [created, ...list]);
        return created;
      }
    );
  },

  getAssetPillars(): Promise<ApiResponse<AssetPillarDto[]>> {
    return withRestFallback(
      () => httpClient.get<AssetPillarDto[]>(REST_ENDPOINTS.wealthPillars),
      () => readLocal(STORAGE_KEYS.pillars, SEED_ASSET_PILLARS)
    );
  },

  createAssetPillar(pillar: Omit<AssetPillarDto, 'id'>): Promise<ApiResponse<AssetPillarDto>> {
    return withRestFallback(
      () => httpClient.post<AssetPillarDto, Omit<AssetPillarDto, 'id'>>(REST_ENDPOINTS.wealthPillars, pillar),
      () => {
        const list = readLocal(STORAGE_KEYS.pillars, SEED_ASSET_PILLARS);
        const created: AssetPillarDto = { ...pillar, id: `pil-${Date.now()}` };
        writeLocal(STORAGE_KEYS.pillars, [...list, created]);
        return created;
      }
    );
  },

  getIncomeStreams(): Promise<ApiResponse<IncomeStreamDto[]>> {
    return withRestFallback(
      () => httpClient.get<IncomeStreamDto[]>(REST_ENDPOINTS.incomeStreams),
      () => readLocal(STORAGE_KEYS.income, SEED_INCOME_STREAMS)
    );
  },

  createIncomeStream(income: Omit<IncomeStreamDto, 'id'>): Promise<ApiResponse<IncomeStreamDto>> {
    return withRestFallback(
      () => httpClient.post<IncomeStreamDto, Omit<IncomeStreamDto, 'id'>>(REST_ENDPOINTS.incomeStreams, income),
      () => {
        const list = readLocal(STORAGE_KEYS.income, SEED_INCOME_STREAMS);
        const created: IncomeStreamDto = { ...income, id: `inc-${Date.now()}` };
        writeLocal(STORAGE_KEYS.income, [...list, created]);
        return created;
      }
    );
  },

  getSinkingFunds(): Promise<ApiResponse<SinkingFundDto[]>> {
    return withRestFallback(
      () => httpClient.get<SinkingFundDto[]>(REST_ENDPOINTS.sinkingFunds),
      () => readLocal(STORAGE_KEYS.sinkingFunds, SEED_SINKING_FUNDS)
    );
  },

  createSinkingFund(fund: Omit<SinkingFundDto, 'id'>): Promise<ApiResponse<SinkingFundDto>> {
    return withRestFallback(
      () => httpClient.post<SinkingFundDto, Omit<SinkingFundDto, 'id'>>(REST_ENDPOINTS.sinkingFunds, fund),
      () => {
        const list = readLocal(STORAGE_KEYS.sinkingFunds, SEED_SINKING_FUNDS);
        const created: SinkingFundDto = { ...fund, id: `sf-${Date.now()}` };
        writeLocal(STORAGE_KEYS.sinkingFunds, [created, ...list]);
        return created;
      }
    );
  },

  topUpSinkingFund(id: string, addLkr: number): Promise<ApiResponse<SinkingFundDto>> {
    return withRestFallback(
      () => httpClient.patch<SinkingFundDto, { addLkr: number }>(`${REST_ENDPOINTS.sinkingFundById(id)}/topup`, { addLkr }),
      () => {
        const list = readLocal(STORAGE_KEYS.sinkingFunds, SEED_SINKING_FUNDS);
        let updated: SinkingFundDto | undefined;
        const next = list.map((f) => {
          if (f.id === id) {
            updated = { ...f, savedLkr: Math.max(0, f.savedLkr + addLkr) };
            return updated;
          }
          return f;
        });
        writeLocal(STORAGE_KEYS.sinkingFunds, next);
        return updated ?? list[0];
      }
    );
  },

  deleteSinkingFund(id: string): Promise<ApiResponse<{ id: string }>> {
    return withRestFallback(
      () => httpClient.delete<{ id: string }>(REST_ENDPOINTS.sinkingFundById(id)),
      () => {
        const list = readLocal(STORAGE_KEYS.sinkingFunds, SEED_SINKING_FUNDS);
        writeLocal(
          STORAGE_KEYS.sinkingFunds,
          list.filter((f) => f.id !== id)
        );
        return { id };
      }
    );
  },

  getPromotions(): Promise<ApiResponse<PromotionDto[]>> {
    return withRestFallback(
      () => httpClient.get<PromotionDto[]>(REST_ENDPOINTS.promotions),
      () => readLocal(STORAGE_KEYS.promotions, SEED_PROMOTIONS)
    );
  },

  createPromotion(promo: Omit<PromotionDto, 'id'>): Promise<ApiResponse<PromotionDto>> {
    return withRestFallback(
      () => httpClient.post<PromotionDto, Omit<PromotionDto, 'id'>>(REST_ENDPOINTS.promotions, promo),
      () => {
        const list = readLocal(STORAGE_KEYS.promotions, SEED_PROMOTIONS);
        const created: PromotionDto = { ...promo, id: `promo-${Date.now()}` };
        writeLocal(STORAGE_KEYS.promotions, [created, ...list]);
        return created;
      }
    );
  },

  toggleSavePromotion(id: string): Promise<ApiResponse<PromotionDto>> {
    return withRestFallback(
      () => httpClient.patch<PromotionDto>(`${REST_ENDPOINTS.promotionById(id)}/save`, {}),
      () => {
        const list = readLocal(STORAGE_KEYS.promotions, SEED_PROMOTIONS);
        let updated: PromotionDto | undefined;
        const next = list.map((p) => {
          if (p.id === id) {
            updated = { ...p, saved: !p.saved };
            return updated;
          }
          return p;
        });
        writeLocal(STORAGE_KEYS.promotions, next);
        return updated ?? list[0];
      }
    );
  },

  deletePromotion(id: string): Promise<ApiResponse<{ id: string }>> {
    return withRestFallback(
      () => httpClient.delete<{ id: string }>(REST_ENDPOINTS.promotionById(id)),
      () => {
        const list = readLocal(STORAGE_KEYS.promotions, SEED_PROMOTIONS);
        writeLocal(
          STORAGE_KEYS.promotions,
          list.filter((p) => p.id !== id)
        );
        return { id };
      }
    );
  },

  syncScrapedPromotions(): Promise<ApiResponse<PromotionDto[]>> {
    return withRestFallback(
      () => httpClient.post<PromotionDto[], Record<string, never>>(REST_ENDPOINTS.syncPromotions, {}),
      () => {
        const existing = readLocal(STORAGE_KEYS.promotions, SEED_PROMOTIONS);
        const freshScrapedPool: PromotionDto[] = [
          {
            id: `promo-scrape-dialog-${Date.now()}`,
            brandCode: 'DIALOG',
            merchantName: 'Dialog Axiata & Home Broadband',
            title: '10% Cashback on Monthly Telecom Bill via ComBank / FriMi',
            discountBadge: '10% BACK',
            category: 'Bills',
            eligibleMethod: 'ComBank Visa / FriMi',
            matchKeywords: ['commercial', 'combank', 'visa', 'frimi'],
            promoCode: 'BILLBACK10',
            expiresOn: 'Dec 30, 2026',
            minSpendLkr: 2000,
            sourceType: 'scraped',
            sourceLabel: 'Scraped • Live Bank Deal Crawler',
            terms: 'Auto-applied when paying Dialog Postpaid or HBB via linked card/wallet.',
            saved: false,
            accentHex: '#DC2626',
          },
          {
            id: `promo-scrape-arpico-${Date.now() + 1}`,
            brandCode: 'ARPICO',
            merchantName: 'Arpico Supercentre',
            title: '20% Off Groceries & Household Goods Every Friday',
            discountBadge: '20% OFF',
            category: 'Groceries',
            eligibleMethod: 'HNB & NTB Credit/Debit Cards',
            matchKeywords: ['hnb', 'ntb', 'amex', 'mastercard'],
            promoCode: 'ARPICOFRI20',
            expiresOn: 'Dec 29, 2026',
            minSpendLkr: 5000,
            sourceType: 'scraped',
            sourceLabel: 'Scraped • Sri Lanka Card Deals Bot',
            terms: 'Valid Fridays at all Arpico Supercentres islandwide.',
            saved: false,
            accentHex: '#0284C7',
          },
          {
            id: `promo-scrape-mint-${Date.now() + 2}`,
            brandCode: 'MINT',
            merchantName: 'Mintpay 3x Partner Merchants',
            title: 'Rs. 1,200 Instant Off Tech & Electronics Splits',
            discountBadge: 'Rs. 1,200 OFF',
            category: 'Shopping',
            eligibleMethod: 'Mintpay (BNPL)',
            matchKeywords: ['mintpay', 'mint'],
            promoCode: 'MINTTECH12',
            expiresOn: 'Jan 10, 2027',
            minSpendLkr: 15000,
            sourceType: 'scraped',
            sourceLabel: 'Scraped • Mintpay Offers Feed',
            terms: 'Valid on electronics, gadgets, and accessories over Rs. 15,000.',
            saved: false,
            accentHex: '#0D9488',
          },
        ];

        const existingTitles = new Set(existing.map((p) => p.title));
        const newlyAdded = freshScrapedPool.filter((p) => !existingTitles.has(p.title));
        const merged = [...newlyAdded, ...existing];
        writeLocal(STORAGE_KEYS.promotions, merged);
        return merged;
      }
    );
  },

  getSurplusRules(): Promise<ApiResponse<SurplusRuleDto[]>> {
    return withRestFallback(
      () => httpClient.get<SurplusRuleDto[]>(REST_ENDPOINTS.surplusRules),
      () => readLocal(STORAGE_KEYS.rules, SEED_SURPLUS_RULES)
    );
  },

  toggleSurplusRule(id: string): Promise<ApiResponse<SurplusRuleDto>> {
    return withRestFallback(
      () => httpClient.patch<SurplusRuleDto>(`${REST_ENDPOINTS.surplusRules}/${id}/toggle`, {}),
      () => {
        const list = readLocal(STORAGE_KEYS.rules, SEED_SURPLUS_RULES);
        let toggled: SurplusRuleDto | undefined;
        const next = list.map((r) => {
          if (r.id === id) {
            toggled = { ...r, active: !r.active };
            return toggled;
          }
          return r;
        });
        writeLocal(STORAGE_KEYS.rules, next);
        return toggled ?? list[0];
      }
    );
  },

  getCoPilotMessages(): Promise<ApiResponse<CoPilotMessageDto[]>> {
    return withRestFallback(
      () => httpClient.get<CoPilotMessageDto[]>(REST_ENDPOINTS.copilotMessages),
      () => []
    );
  },

  sendCoPilotPrompt(prompt: string): Promise<ApiResponse<CoPilotMessageDto>> {
    return withRestFallback(
      () => httpClient.post<CoPilotMessageDto, { prompt: string }>(REST_ENDPOINTS.copilotChat, { prompt }),
      () => ({
        id: `cp-${Date.now()}`,
        role: 'assistant',
        text: `AI Helper (${prompt.slice(0, 42)}): Moving your extra Rs. 12,500 to NDB Wealth Money Market earns +11.2% a year with same-day cash access, or you can add it to your stock savings.`,
        timestamp: 'Just now • AI Helper',
      })
    );
  },

  getUserSettings(): Promise<ApiResponse<UserSettingsDto>> {
    return withRestFallback(
      () => httpClient.get<UserSettingsDto>(REST_ENDPOINTS.settings),
      () => ({ ...SEED_USER_SETTINGS, ...readLocal<Partial<UserSettingsDto>>(STORAGE_KEYS.settings, {}) })
    );
  },

  updateUserSettings(next: UserSettingsDto): Promise<ApiResponse<UserSettingsDto>> {
    return withRestFallback(
      () => httpClient.put<UserSettingsDto, UserSettingsDto>(REST_ENDPOINTS.settings, next),
      () => {
        writeLocal(STORAGE_KEYS.settings, next);
        return next;
      }
    );
  },

  resetUserSettings(): Promise<ApiResponse<UserSettingsDto>> {
    return withRestFallback(
      () => httpClient.post<UserSettingsDto, Record<string, never>>(`${REST_ENDPOINTS.settings}/reset`, {}),
      () => {
        writeLocal(STORAGE_KEYS.settings, SEED_USER_SETTINGS);
        return SEED_USER_SETTINGS;
      }
    );
  },

  getQuickPresets(): Promise<ApiResponse<QuickExpensePresetDto[]>> {
    return withRestFallback(
      () => httpClient.get<QuickExpensePresetDto[]>(REST_ENDPOINTS.quickPresets),
      () => readLocal(STORAGE_KEYS.quickPresets, SEED_QUICK_PRESETS)
    );
  },

  createQuickPreset(
    preset: Omit<QuickExpensePresetDto, 'id'>
  ): Promise<ApiResponse<QuickExpensePresetDto>> {
    return withRestFallback(
      () =>
        httpClient.post<QuickExpensePresetDto, Omit<QuickExpensePresetDto, 'id'>>(
          REST_ENDPOINTS.quickPresets,
          preset
        ),
      () => {
        const list = readLocal(STORAGE_KEYS.quickPresets, SEED_QUICK_PRESETS);
        const created: QuickExpensePresetDto = {
          ...preset,
          id: `qp-${Date.now()}`,
          tapCount: preset.tapCount ?? 0,
        };
        writeLocal(STORAGE_KEYS.quickPresets, [created, ...list]);
        return created;
      }
    );
  },

  updateQuickPreset(
    id: string,
    patch: Partial<Omit<QuickExpensePresetDto, 'id'>>
  ): Promise<ApiResponse<QuickExpensePresetDto>> {
    return withRestFallback(
      () =>
        httpClient.patch<QuickExpensePresetDto, Partial<Omit<QuickExpensePresetDto, 'id'>>>(
          REST_ENDPOINTS.quickPresetById(id),
          patch
        ),
      () => {
        const list = readLocal(STORAGE_KEYS.quickPresets, SEED_QUICK_PRESETS);
        let updated: QuickExpensePresetDto | undefined;
        const next = list.map((item) => {
          if (item.id === id) {
            updated = { ...item, ...patch };
            return updated;
          }
          return item;
        });
        writeLocal(STORAGE_KEYS.quickPresets, next);
        return updated ?? list[0];
      }
    );
  },

  deleteQuickPreset(id: string): Promise<ApiResponse<{ id: string }>> {
    return withRestFallback(
      () => httpClient.delete<{ id: string }>(REST_ENDPOINTS.quickPresetById(id)),
      () => {
        const list = readLocal(STORAGE_KEYS.quickPresets, SEED_QUICK_PRESETS);
        writeLocal(
          STORAGE_KEYS.quickPresets,
          list.filter((item) => item.id !== id)
        );
        return { id };
      }
    );
  },
};
