export interface CurrencyDef {
  code: string;
  name: string;
  decimals: number;
  defaultLocale: string;
}

export const CURRENCIES: CurrencyDef[] = [
  { code: 'GBP', name: 'British pound', decimals: 2, defaultLocale: 'en-GB' },
  { code: 'USD', name: 'US dollar', decimals: 2, defaultLocale: 'en-US' },
  { code: 'EUR', name: 'Euro', decimals: 2, defaultLocale: 'en-IE' },
  { code: 'CAD', name: 'Canadian dollar', decimals: 2, defaultLocale: 'en-CA' },
  { code: 'AUD', name: 'Australian dollar', decimals: 2, defaultLocale: 'en-AU' },
  { code: 'NZD', name: 'New Zealand dollar', decimals: 2, defaultLocale: 'en-NZ' },
  { code: 'CHF', name: 'Swiss franc', decimals: 2, defaultLocale: 'de-CH' },
  { code: 'AED', name: 'UAE dirham', decimals: 2, defaultLocale: 'en-AE' },
  { code: 'INR', name: 'Indian rupee', decimals: 2, defaultLocale: 'en-IN' },
  { code: 'ZAR', name: 'South African rand', decimals: 2, defaultLocale: 'en-ZA' },
  { code: 'JPY', name: 'Japanese yen', decimals: 0, defaultLocale: 'ja-JP' },
  { code: 'SGD', name: 'Singapore dollar', decimals: 2, defaultLocale: 'en-SG' },
];

export function currencyDecimals(code: string): number {
  return CURRENCIES.find((c) => c.code === code)?.decimals ?? 2;
}

export const COUNTRIES = [
  'United Kingdom', 'Ireland', 'United States', 'Canada', 'Australia', 'New Zealand', 'Switzerland',
  'Germany', 'France', 'Spain', 'Italy', 'Netherlands', 'Belgium', 'Portugal', 'Sweden', 'Norway', 'Denmark',
  'United Arab Emirates', 'India', 'South Africa', 'Japan', 'Singapore', 'Other',
];
