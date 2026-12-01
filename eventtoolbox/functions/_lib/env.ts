export interface D1Like {
  prepare(sql: string): {
    bind(...values: unknown[]): {
      first<T = Record<string, unknown>>(): Promise<T | null>;
      all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
      run(): Promise<{ meta?: { changes?: number } }>;
    };
  };
}

export interface Env {
  DB: D1Like;
  ENVIRONMENT?: string;
  SITE_URL?: string;
  SESSION_SECRET?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  STRIPE_PRICE_EVENT_PASS?: string;
  STRIPE_PRICE_PROFESSIONAL?: string;
  STRIPE_PRICE_FOUNDING?: string;
  STRIPE_PRICE_LIFETIME?: string;
  STRIPE_AUTOMATIC_TAX?: string;
  ADMIN_TOKEN?: string;
  ALLOW_DEV_UNLOCK?: string;
  /** Test hook: replaces global fetch for Stripe calls. */
  STRIPE_FETCH?: typeof fetch;
}

export const isProduction = (env: Env) => (env.ENVIRONMENT ?? 'production') === 'production';

/** Payments are configured only when every required secret is present. */
export function paymentsConfigured(env: Env): boolean {
  return !!(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET && env.SESSION_SECRET && env.DB);
}

export function sessionSecretOk(env: Env): boolean {
  return !!env.SESSION_SECRET && env.SESSION_SECRET.length >= 32;
}
