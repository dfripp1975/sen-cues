export const SITE = {
  name: 'EventToolbox',
  tagline: 'Every Tool. Every Event.',
  secondaryTagline: 'Better tools. Better events.',
  // Set VITE_SITE_URL at build time for canonical URLs and the sitemap.
  url: (import.meta.env?.VITE_SITE_URL as string | undefined) || 'https://eventtoolbox.example',
  // Replace with the real support inbox before launch (see README checklist).
  supportEmail: (import.meta.env?.VITE_SUPPORT_EMAIL as string | undefined) || 'support@eventtoolbox.example',
  companyName: (import.meta.env?.VITE_COMPANY_NAME as string | undefined) || 'EventToolbox',
};
