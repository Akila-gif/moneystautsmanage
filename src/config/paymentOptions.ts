import type { SelectOption } from '../components/common/FormField';
import type { MerchantCategoryKey } from '../types/domain';

export type ExpenseCategoryKey = Exclude<MerchantCategoryKey, 'All'>;

export const EXPENSE_CATEGORY_SELECT_OPTIONS: Array<SelectOption<ExpenseCategoryKey>> = [
  { value: 'Groceries', label: 'Groceries & Supermarkets' },
  { value: 'Food', label: 'Food & Dining' },
  { value: 'Transport', label: 'Transport & Rides' },
  { value: 'Utilities', label: 'Bills & Utilities' },
];

export const PAYMENT_METHOD_SELECT_OPTIONS: Array<SelectOption<string>> = [
  { value: 'ComBank Visa •••• 4821', label: 'ComBank Visa •••• 4821' },
  { value: 'Sampath Visa Infinite •••• 9012', label: 'Sampath Visa Infinite •••• 9012' },
  { value: 'HNB Mastercard •••• 3319', label: 'HNB Mastercard •••• 3319' },
  { value: 'Koko Pay (3x BNPL)', label: 'Koko Pay (3x Installments)' },
  { value: 'Mintpay (3x BNPL)', label: 'Mintpay (3x Installments)' },
  { value: 'FriMi Wallet', label: 'FriMi Digital Wallet' },
  { value: 'Dialog Genie', label: 'Dialog Genie Wallet' },
  { value: 'LankaQR Scan', label: 'LankaQR Instant Pay' },
  { value: 'Cash (LKR)', label: 'Cash (LKR)' },
];

export const CATEGORY_STYLE_MAP: Record<
  ExpenseCategoryKey,
  { color: string; bg: string; label: string }
> = {
  Transport: { color: '#007AFF', bg: '#EBF5FF', label: 'Transport' },
  Groceries: { color: '#34C759', bg: '#EAFAEF', label: 'Groceries' },
  Food: { color: '#FF9500', bg: '#FFF4E5', label: 'Food & Dining' },
  Utilities: { color: '#5856D6', bg: '#EFEFFF', label: 'Bills & Utilities' },
};
