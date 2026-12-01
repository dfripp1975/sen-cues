import type { RichSection } from './richtext';
import { SITE } from '@/config/site';

export interface LegalPage { slug: string; title: string; description: string; sections: RichSection[] }

const DRAFT: RichSection = { body: ['DRAFT FOR REVIEW: This page is a draft prepared during development and must be reviewed by a qualified legal professional before EventToolbox launches commercially.'] };

export const LEGAL: LegalPage[] = [
  { slug: 'privacy', title: 'Privacy Policy', description: 'How EventToolbox handles personal information.', sections: [
    DRAFT,
    { h: 'Summary', body: ['EventToolbox is designed to collect as little personal information as possible. Your event projects, budgets, attendee lists and documents are stored in your own browser and are not sent to our servers.'] },
    { h: 'Information we process', body: [
      '- Purchases: when you buy premium access, Stripe processes your payment. We receive and store the email address you gave Stripe, the plan purchased, amounts, Stripe identifiers and licence status, so we can verify your licence and help you recover it.',
      '- Licence keys: we store only a one-way hash of your key and its last four characters.',
      '- Session cookie: a strictly necessary cookie records that your browser has activated a licence.',
      '- Security: we temporarily process IP addresses to limit abuse of sensitive endpoints.',
      '- Contact: if you email us, we process your message to respond.',
    ] },
    { h: 'Information we do not collect', body: ['We do not receive your event projects, financial plans, attendee information or generated documents unless you choose to send them to us. We do not use advertising trackers.'] },
    { h: 'Service providers', body: ['Stripe (payments) and Cloudflare (hosting and database) process data on our behalf. Their own privacy terms apply.'] },
    { h: 'Your rights', body: ['Depending on where you live, you may have rights to access, correct or delete your personal information. Contact us at ' + SITE.supportEmail + '.'] },
    { h: 'Retention', body: ['Purchase and licence records are kept for as long as needed to provide your licence and meet legal and accounting obligations.'] },
  ] },
  { slug: 'terms', title: 'Terms and Conditions', description: 'Terms for using EventToolbox and premium memberships.', sections: [
    DRAFT,
    { h: 'The service', body: ['EventToolbox provides online calculators, planners and document templates for event organisers. Outputs are estimates and templates to support your own decisions.'] },
    { h: 'No professional advice', body: ['EventToolbox does not provide legal, financial, tax, safety or insurance advice. Generated documents do not guarantee legal compliance, insurance acceptance, event safety or regulatory approval.'] },
    { h: 'Memberships', body: [
      '- Event Pass: one-off payment for 30 days of premium access.',
      '- Professional: one-off payment for 12 months of premium access, renewed manually if you choose.',
      '- Founding Member and Standard Lifetime: one-off payment for access to the core EventToolbox utility product for its operational lifetime. “Lifetime” refers to the lifetime of the core product, not of the purchaser, and does not include separately priced future services that have their own infrastructure costs.',
      '- Premium access covers tools that are available at the time; planned tools are not included until released.',
    ] },
    { h: 'Licence keys', body: ['Licence keys are for the purchaser’s own use (or use within their organisation). Do not publish or resell them. We may revoke licences that are refunded, disputed or misused.'] },
    { h: 'Your data', body: ['You are responsible for your event data, including backups. Data stored in your browser may be lost if browser data is cleared.'] },
    { h: 'Liability', body: ['To the extent permitted by law, we are not liable for losses arising from reliance on calculations or templates. Nothing in these terms limits liability that cannot be limited by law.'] },
  ] },
  { slug: 'cookies', title: 'Cookie Policy', description: 'Cookies and browser storage used by EventToolbox.', sections: [
    DRAFT,
    { h: 'Cookies', body: ['- etb_session (strictly necessary): set only when you activate a licence. It is HttpOnly, secure, and lets the server confirm your premium access. It expires when your licence ends or after 180 days at most.', 'We do not use advertising or analytics cookies.'] },
    { h: 'Browser storage', body: ['We use IndexedDB and localStorage to keep your projects and preferences on your device. This data is not sent to us. You can clear it in your browser settings, which will remove saved projects.'] },
    { h: 'Stripe', body: ['When you go to checkout, Stripe may set its own cookies for fraud prevention on its checkout pages.'] },
  ] },
  { slug: 'refunds', title: 'Refund Policy', description: 'Refunds for EventToolbox purchases.', sections: [
    DRAFT,
    { h: 'Requesting a refund', body: ['Contact us with your purchase email and Stripe receipt. Statutory rights, such as cancellation rights for digital content in some countries, may apply; the final policy should set these out after legal review.'] },
    { h: 'Effect of a refund', body: ['When a payment is fully refunded or disputed, the related licence is deactivated and premium access ends on all devices. Your locally stored projects are not affected.'] },
  ] },
  { slug: 'disclaimer', title: 'Disclaimer', description: 'Important limits of calculations and templates.', sections: [
    DRAFT,
    { body: ['- Calculations are estimates based on the information and assumptions you enter.', '- Tax and VAT calculations apply rates you choose and do not determine your obligations.', '- Capacity and layout figures are planning estimates, not certified safe capacities or safety assessments.', '- Food quantity and allergen templates require you to verify information with your caterer.', '- Legal, safety and compliance documents are editable starting-point templates requiring appropriate professional review.', '- EventToolbox is independent and is not affiliated with Eventbrite or any ticketing platform.'] },
  ] },
];

export const ACCESSIBILITY: LegalPage = { slug: 'accessibility', title: 'Accessibility Statement', description: 'Our approach to accessibility.', sections: [
  { body: ['We want EventToolbox to be usable by as many people as possible. We aim to meet the Web Content Accessibility Guidelines (WCAG) 2.2 at level AA.'] },
  { h: 'What we have done', body: ['- Semantic HTML with labelled form controls and headings.', '- Keyboard access to every control, with visible focus indicators.', '- An accessible alternative (move up/down buttons) to drag-and-drop.', '- Charts accompanied by data tables.', '- Colour contrast chosen to meet AA for text.', '- Respect for reduced-motion settings.', '- Touch targets of at least 44 pixels for primary controls.'] },
  { h: 'Known limitations', body: ['This statement has not yet been verified by a full independent accessibility audit. Some complex tables may be harder to use on small screens. Generated PDF files may not be fully tagged for screen readers; printable HTML exports are provided as a more accessible alternative.'] },
  { h: 'Feedback', body: ['If you find a barrier, please tell us at ' + SITE.supportEmail + ' and we will aim to respond within five working days.'] },
] };
