export const PAYMENT_MODES = [
  { value: 'upi', label: 'UPI' },
  { value: 'cheque', label: 'Cheque' },
  { value: 'cash', label: 'Cash' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'neft', label: 'NEFT' },
  { value: 'rtgs', label: 'RTGS' },
  { value: 'imps', label: 'IMPS' },
  { value: 'card', label: 'Card' },
  { value: 'other', label: 'Other' },
] as const;

export type PaymentMode = (typeof PAYMENT_MODES)[number]['value'];

export function isPaymentMode(value: string): value is PaymentMode {
  return PAYMENT_MODES.some((m) => m.value === value);
}

export function paymentModeLabel(value?: string | null): string {
  if (!value) return '—';
  return PAYMENT_MODES.find((m) => m.value === value)?.label || value;
}
