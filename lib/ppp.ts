import ppp from '../data/ppp.json' with { type: 'json' };

// WDI, household final consumption. Keep precision until the presentation layer.
export const pppRate = ppp.factors.RUB / ppp.factors.CAD;
export const pppYear = ppp.year;
export const cadToRub = (amount: number) => amount * pppRate;
export const rubToCad = (amount: number) => amount / pppRate;
export const weeklyToMonthly = (amount: number) => amount * 52 / 12;
