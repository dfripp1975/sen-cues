export type CategoryId =
  | 'finance' | 'tickets' | 'planning' | 'marketing' | 'venue'
  | 'documents' | 'attendees' | 'analytics' | 'catering' | 'operations';

export interface Category {
  id: CategoryId;
  name: string;
  short: string;
  slug: string;
  icon: string; // key in components/Icon.tsx
  description: string;
  workspaceTab: string;
}

export const CATEGORIES: Category[] = [
  { id: 'finance', name: 'Event Finance', short: 'Finance', slug: 'event-finance', icon: 'finance', description: 'Profit, break-even, budgets, ROI and cash flow — understand the numbers behind your event.', workspaceTab: 'finance' },
  { id: 'tickets', name: 'Ticket Sales', short: 'Ticket Sales', slug: 'ticket-sales', icon: 'tickets', description: 'Price tickets, model booking fees and forecast how sales will finish.', workspaceTab: 'tickets' },
  { id: 'planning', name: 'Event Planning', short: 'Planning', slug: 'event-planning', icon: 'planning', description: 'Timelines, run-sheets, countdowns, readiness checks and project plans.', workspaceTab: 'planning' },
  { id: 'marketing', name: 'Event Marketing', short: 'Marketing', slug: 'event-marketing', icon: 'marketing', description: 'Plan campaigns, schedule posts and build template-driven marketing copy.', workspaceTab: 'marketing' },
  { id: 'venue', name: 'Venue Planning', short: 'Venue', slug: 'venue-planning', icon: 'venue', description: 'Layouts, capacity estimates and venue comparisons (planning estimates only).', workspaceTab: 'venue' },
  { id: 'documents', name: 'Event Documents', short: 'Documents', slug: 'event-documents', icon: 'documents', description: 'Generate editable event plans, briefs and packs from information you enter once.', workspaceTab: 'documents' },
  { id: 'attendees', name: 'Attendee Management', short: 'Attendees', slug: 'attendee-management', icon: 'attendees', description: 'Estimate attendance and organise guest lists locally on your device.', workspaceTab: 'attendees' },
  { id: 'analytics', name: 'Event Analytics', short: 'Analytics', slug: 'event-analytics', icon: 'analytics', description: 'Post-event reports, NPS, satisfaction and performance analysis.', workspaceTab: 'reports' },
  { id: 'catering', name: 'Event Catering', short: 'Catering', slug: 'event-catering', icon: 'catering', description: 'Catering costs and quantities with assumptions you control.', workspaceTab: 'catering' },
  { id: 'operations', name: 'Event Operations', short: 'Operations', slug: 'event-operations', icon: 'operations', description: 'Staffing costs, rotas, equipment and on-the-day operations.', workspaceTab: 'operations' },
];

export const categoryById = (id: CategoryId) => CATEGORIES.find((c) => c.id === id)!;
export const categoryBySlug = (slug: string) => CATEGORIES.find((c) => c.slug === slug);
