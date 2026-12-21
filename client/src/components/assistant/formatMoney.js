export const assistantMoney = value => new Intl.NumberFormat('ka-GE', {
  style: 'currency',
  currency: 'GEL',
  maximumFractionDigits: 2,
}).format(Number(value || 0));
