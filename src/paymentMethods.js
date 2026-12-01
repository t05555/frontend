export const PAYMENT_METHOD_OPTIONS = [
  { value: 'paypal', label: 'PayPal' },
  { value: 'cashapp', label: 'Cash App' },
  { value: 'chime', label: 'Chime' },
  { value: 'zelle', label: 'Zelle' },
  { value: 'etransfer', label: 'E-Transfer' },
  { value: 'applepay', label: 'Apple Pay' },
];

const paymentMethodLabels = {
  ...Object.fromEntries(PAYMENT_METHOD_OPTIONS.map(({ value, label }) => [value, label])),
  manual: 'Manual',
  card: 'Card',
};

export function formatPaymentMethod(value) {
  const method = String(value || '').trim();
  return paymentMethodLabels[method.toLowerCase()] || method || 'Not specified';
}
