/**
 * Central tool registry. Navigation, search, category pages, the sitemap
 * and the dashboard all read from here — add a tool by adding an entry
 * (and, for available tools, a component in src/tools + content in
 * toolContent.ts). See README "Adding a new tool".
 */
import { CategoryId } from './categories';

export type Access = 'free' | 'premium';
export type Availability = 'available' | 'planned';
export type ExportFormat = 'pdf' | 'csv' | 'xlsx' | 'html' | 'print' | 'json';

export interface ToolDef {
  id: string;
  number: number; // roadmap number 1-160
  name: string;
  slug: string;
  category: CategoryId;
  description: string;
  keywords: string[];
  icon: string;
  access: Access;
  status: Availability;
  /** Main input labels, used on the tool card and for search. */
  inputs: string[];
  exports: ExportFormat[];
  related: string[];
  popular?: boolean;
}

type Row = [name: string, description: string, keywords?: string];

const slugify = (s: string) =>
  s.toLowerCase().replace(/&/g, 'and').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const ROADMAP: Record<CategoryId, Row[]> = {
  finance: [
    ['Event Profit Calculator', 'Project revenue, costs and profit with conservative, expected and optimistic scenarios.', 'profit loss margin forecast income expenses'],
    ['Break-Even Calculator', 'Find how many tickets you must sell to cover your costs.', 'breakeven break even point tickets minimum sales'],
    ['Event Budget Planner', 'Plan, track and compare estimated and actual event costs by category.', 'budget spreadsheet expenses costs tracker actual variance'],
    ['Ticket Pricing Calculator', 'Work out ticket prices for break-even, a target profit or a target margin, including fees and VAT.', 'price pricing ticket cost vat fees'],
    ['Profit Margin Calculator', 'Calculate gross and net margin from revenue and costs.', 'margin markup'],
    ['Event ROI Calculator', 'Measure return on investment from revenue and attributable value such as leads.', 'roi return on investment leads value sponsorship corporate'],
    ['Event Cash Flow Planner', 'See when money comes in and goes out, and spot cash shortfalls before they happen.', 'cashflow cash flow deposits payments balance'],
    ['Expense Tracker', 'Record and categorise event expenses.', 'expenses receipts'],
    ['Revenue Forecasting Tool', 'Forecast revenue across all income streams.', 'revenue income forecast'],
    ['Contingency Budget Calculator', 'Size a contingency reserve based on event risk.', 'contingency reserve'],
    ['Cancellation Cost Calculator', 'Estimate costs if you cancel at different dates.', 'cancellation'],
    ['Currency Conversion Planner', 'Plan costs in multiple currencies using exchange rates you enter.', 'currency exchange fx'],
    ['VAT Calculator', 'Add or remove VAT at a rate you choose.', 'vat tax'],
    ['Deposit Calculator', 'Work out deposits and balances for suppliers or customers.', 'deposit balance'],
    ['Payment Schedule Planner', 'Plan staged payments to suppliers.', 'payment schedule instalments'],
    ['Budget Variance Calculator', 'Compare planned and actual costs line by line.', 'variance'],
    ['Cost Per Attendee Calculator', 'Calculate cost per head across categories.', 'cost per head attendee'],
    ['Discount Calculator', 'Model the effect of discounts on revenue.', 'discount promo code'],
    ['Financial Scenario Comparison', 'Compare financial outcomes of different event set-ups.', 'scenario compare'],
    ['Profit and Loss Report Generator', 'Produce a P&L statement for your event.', 'p&l profit loss report'],
  ],
  tickets: [
    ['Ticket Sales Forecasting', 'Forecast final ticket sales and a likely sell-out date from your sales so far.', 'forecast sales pace projection sell out'],
    ['Booking Fee Calculator', 'See what buyers pay and what you receive after platform and payment fees — absorb or pass on.', 'booking fee eventbrite fees processing absorb pass on'],
    ['Ticket Sales Target Calculator', 'Set weekly sales targets to hit your goal.', 'targets'],
    ['Early Bird Pricing Calculator', 'Model early bird discounts and their impact.', 'early bird'],
    ['Group Ticket Calculator', 'Price group and bundle tickets.', 'group bundle'],
    ['Ticket Tier Planner', 'Plan ticket tiers and allocations.', 'tiers vip'],
    ['Ticket Sales Tracker', 'Track sales by day and tier.', 'tracker'],
    ['Sales Pace Analyser', 'Compare current sales pace to targets.', 'pace'],
    ['Ticket Conversion Calculator', 'Measure page-visit-to-sale conversion.', 'conversion'],
    ['Refund Calculator', 'Calculate refunds net of fees.', 'refund'],
    ['Ticket Discount Planner', 'Plan promo codes and limits.', 'promo discount'],
    ['Sell-Out Date Estimator', 'Estimate when tickets will sell out.', 'sell out'],
    ['Ticket Revenue Comparison', 'Compare revenue across pricing options.', 'compare revenue'],
    ['Sales Performance Dashboard', 'Visualise ticket sales performance.', 'dashboard'],
    ['Ticket Promotion Planner', 'Plan promotions across the sales window.', 'promotion'],
  ],
  planning: [
    ['Event Timeline Generator', 'Generate a dated planning timeline that adapts to your event and lead time.', 'timeline schedule plan gantt weeks before'],
    ['Event Checklist Builder', 'Build reusable event checklists.', 'checklist'],
    ['Event Countdown Calculator', 'Count days, weeks and working days to your event with key milestones.', 'countdown days until working days'],
    ['Event Readiness Checker', 'Score how ready your event is and see critical gaps.', 'readiness checklist ready audit rag'],
    ['Event Project Planner', 'Plan tasks, owners, dependencies and deadlines for your event.', 'project plan tasks owners deadlines dependencies'],
    ['Task Priority Planner', 'Prioritise tasks by urgency and importance.', 'priority'],
    ['Deadline Tracker', 'Track deadlines across workstreams.', 'deadline'],
    ['Event Schedule Builder', 'Build attendee-facing schedules.', 'schedule'],
    ['Run-Sheet Generator', 'Build a minute-by-minute run sheet with overlaps flagged and automatic re-timing.', 'run sheet running order schedule minute by minute production'],
    ['Event Agenda Builder', 'Create a formatted agenda.', 'agenda'],
    ['Setup Schedule Planner', 'Plan build and setup times.', 'setup build'],
    ['Breakdown Schedule Planner', 'Plan breakdown and load-out.', 'breakdown load out'],
    ['Speaker Schedule Planner', 'Schedule speakers and sessions.', 'speakers'],
    ['Workshop Timetable Builder', 'Build workshop timetables.', 'workshop timetable'],
    ['Multi-Day Event Planner', 'Plan events across multiple days.', 'multi day'],
    ['Event Milestone Tracker', 'Track key milestones.', 'milestones'],
    ['Event Brief Generator', 'Generate an internal event brief.', 'brief'],
    ['Planning Progress Tracker', 'Track overall planning progress.', 'progress'],
    ['Contingency Planner', 'Plan responses to things going wrong.', 'contingency plan b'],
    ['Event Calendar Builder', 'Build a calendar of event activities.', 'calendar'],
  ],
  marketing: [
    ['Event Name Generator', 'Generate event name ideas from keywords.', 'name ideas'],
    ['Event Description Builder', 'Build event descriptions from templates.', 'description copy'],
    ['Social Media Post Builder', 'Create social posts from templates.', 'social posts'],
    ['Hashtag Planner', 'Plan event hashtags.', 'hashtag'],
    ['Event Marketing Campaign Builder', 'Build a dated marketing campaign calendar with channel budget split and ready-to-edit copy.', 'marketing calendar generator campaign plan social email schedule'],
    ['Email Campaign Builder', 'Plan an email sequence.', 'email'],
    ['Press Release Generator', 'Create a press release from a template.', 'press release'],
    ['Marketing Budget Planner', 'Plan marketing spend by channel.', 'marketing budget'],
    ['Advertising ROI Calculator', 'Measure ad spend return.', 'ads roas'],
    ['Promotional Countdown Planner', 'Plan countdown promotions.', 'countdown promotion'],
    ['Event Listing Checker', 'Check the listing text you paste for missing information.', 'listing checker'],
    ['Target Audience Planner', 'Define and plan for your audiences.', 'audience persona'],
    ['Event FAQ Generator', 'Generate attendee FAQs from your event details.', 'faq'],
    ['QR Code Generator', 'Create QR codes locally in your browser.', 'qr code'],
    ['Marketing Campaign Report', 'Report on marketing performance.', 'campaign report'],
  ],
  venue: [
    ['2D Floor Plan Builder', 'Draw room layouts with tables, stages and exits (planning only).', 'floor plan layout'],
    ['Seating Plan Generator', 'Assign guests to tables.', 'seating plan'],
    ['Venue Capacity Estimator', 'Estimate layout capacities (not a certified safe capacity).', 'capacity'],
    ['Banquet Layout Planner', 'Plan banquet layouts.', 'banquet'],
    ['Theatre Seating Planner', 'Plan theatre-style seating.', 'theatre'],
    ['Classroom Layout Planner', 'Plan classroom layouts.', 'classroom'],
    ['Exhibition Stand Planner', 'Plan exhibition stands.', 'exhibition stand'],
    ['Table Quantity Calculator', 'Work out how many tables you need.', 'tables'],
    ['Dance Floor Size Estimator', 'Estimate dance floor size.', 'dance floor'],
    ['Stage Space Planner', 'Plan stage space.', 'stage'],
    ['Venue Comparison Tool', 'Compare venues side by side.', 'venue compare'],
    ['Outdoor Space Planner', 'Plan outdoor spaces.', 'outdoor'],
    ['Room Dimension Calculator', 'Calculate room areas in metres or feet.', 'dimensions area'],
    ['Venue Inspection Checklist', 'Checklist for site visits.', 'site visit'],
    ['Venue Hire Cost Calculator', 'Compare venue hire costs.', 'venue hire'],
  ],
  documents: [
    ['Event Management Plan Builder', 'Generate an editable Event Management Plan from your event details and answers.', 'emp event management plan safety document'],
    ['Risk Assessment Template Builder', 'Starting-point risk assessment template.', 'risk assessment'],
    ['Emergency Plan Template Builder', 'Starting-point emergency plan.', 'emergency plan'],
    ['Event Proposal Generator', 'Create client event proposals.', 'proposal'],
    ['Sponsorship Proposal Builder', 'Build sponsorship proposals.', 'sponsorship'],
    ['Exhibitor Information Pack', 'Create exhibitor packs.', 'exhibitor pack'],
    ['Speaker Information Pack', 'Create speaker packs.', 'speaker pack'],
    ['Volunteer Handbook Builder', 'Build a volunteer handbook.', 'volunteer handbook'],
    ['Staff Briefing Generator', 'Generate staff briefings.', 'staff briefing'],
    ['Supplier Brief Generator', 'Generate supplier briefs.', 'supplier brief'],
    ['Attendee Information Pack', 'Create attendee info packs.', 'attendee pack'],
    ['Event Terms Template', 'Starting-point event terms.', 'terms'],
    ['Cancellation Policy Template', 'Starting-point cancellation policy.', 'cancellation policy'],
    ['Accessibility Checklist', 'Accessibility prompt checklist.', 'accessibility'],
    ['Incident Report Template', 'Incident report form.', 'incident'],
    ['Photography Consent Template', 'Photography consent notice.', 'photography consent'],
    ['Event Quotation Generator', 'Create quotations for clients.', 'quote quotation'],
    ['Event Operations Manual', 'Compile an operations manual.', 'operations manual'],
    ['Event Handover Document', 'Create handover documents.', 'handover'],
    ['Complete Event Document Pack', 'Combine your event plan, risk assessment, emergency plan, briefings and packs into one download.', 'document pack bundle all documents pdf'],
  ],
  attendees: [
    ['Attendance Estimator', 'Estimate how many people will actually turn up from tickets, registrations and walk-ins.', 'attendance no show turnout estimate'],
    ['No-Show Calculator', 'Estimate no-shows for free and paid events.', 'no show'],
    ['RSVP List Builder', 'Build RSVP lists locally.', 'rsvp'],
    ['Attendee Badge Generator', 'Generate printable badges.', 'badges'],
    ['Guest List Organiser', 'Organise guest lists.', 'guest list'],
    ['Attendee CSV Cleaner', 'Clean attendee CSV exports.', 'csv clean'],
    ['Waiting List Planner', 'Plan waiting list releases.', 'waiting list'],
    ['Registration Form Template Builder', 'Build registration form templates.', 'registration form'],
    ['Check-In List Generator', 'Generate check-in lists.', 'check in'],
    ['Attendance Report Builder', 'Report on attendance.', 'attendance report'],
  ],
  analytics: [
    ['Post-Event Report Generator', 'Create a post-event report with plan-vs-actual, NPS, satisfaction and lessons learned.', 'post event report evaluation review debrief nps'],
    ['Customer Satisfaction Calculator', 'Calculate CSAT from ratings.', 'csat satisfaction'],
    ['Net Promoter Score Calculator', 'Calculate NPS from survey responses.', 'nps'],
    ['Feedback Analyser', 'Categorise and analyse feedback with rules.', 'feedback'],
    ['Event Performance Scorecard', 'Score event performance.', 'scorecard'],
    ['Event Comparison Dashboard', 'Compare events.', 'compare events'],
    ['Attendance Analysis', 'Analyse attendance patterns.', 'attendance analysis'],
    ['Revenue Analysis', 'Analyse revenue streams.', 'revenue analysis'],
    ['Marketing Performance Analyser', 'Analyse marketing results.', 'marketing performance'],
    ['Survey Template Builder', 'Build survey templates.', 'survey template'],
    ['Survey Response Analyser', 'Analyse survey responses.', 'survey analysis'],
    ['Repeat Attendance Calculator', 'Measure repeat attendance.', 'repeat'],
    ['Cost Per Acquisition Calculator', 'Calculate cost per acquisition.', 'cpa'],
    ['Event KPI Tracker', 'Track event KPIs.', 'kpi'],
    ['Lessons-Learned Report', 'Capture lessons learned.', 'lessons learned'],
  ],
  catering: [
    ['Catering Cost Calculator', 'Estimate total catering cost and cost per head, including staff, hire, service charge and VAT.', 'catering cost food per head buffet'],
    ['Food Quantity Estimator', 'Estimate food quantities.', 'food quantity'],
    ['Drinks Quantity Calculator', 'Estimate drinks quantities.', 'drinks'],
    ['Buffet Portion Calculator', 'Estimate buffet portions.', 'buffet'],
    ['Canapé Calculator', 'Estimate canapé numbers.', 'canapes'],
    ['Tea and Coffee Calculator', 'Estimate tea and coffee.', 'tea coffee'],
    ['Water Quantity Calculator', 'Estimate water needs.', 'water'],
    ['Meal Cost Per Attendee', 'Meal cost per attendee.', 'meal cost'],
    ['Dietary Requirements Planner', 'Plan for dietary requirements.', 'dietary'],
    ['Allergen Information Template', 'Allergen template (verify with caterers).', 'allergens'],
    ['Catering Supplier Comparison', 'Compare caterers.', 'caterer compare'],
    ['Catering Staffing Planner', 'Plan catering staff.', 'catering staff'],
    ['Tableware Quantity Calculator', 'Estimate tableware.', 'tableware'],
    ['Food Waste Estimator', 'Estimate food waste.', 'food waste'],
    ['Catering Order Sheet Generator', 'Create catering order sheets.', 'order sheet'],
  ],
  operations: [
    ['Staffing Cost Calculator', 'Calculate staffing costs by role, including overtime, on-costs and expenses.', 'staff cost wages labour rota pay'],
    ['Staff Rota Builder', 'Build staff rotas.', 'rota'],
    ['Volunteer Rota Builder', 'Build volunteer rotas.', 'volunteer rota'],
    ['Equipment Checklist Builder', 'Build equipment checklists.', 'equipment checklist'],
    ['Equipment Hire Calculator', 'Calculate equipment hire.', 'equipment hire'],
    ['Supplier Contact Organiser', 'Organise supplier contacts.', 'suppliers contacts'],
    ['Supplier Comparison Tool', 'Compare suppliers.', 'supplier compare'],
    ['Transport Cost Calculator', 'Calculate transport costs.', 'transport'],
    ['Parking Demand Estimator', 'Estimate parking demand.', 'parking'],
    ['Delivery Schedule Planner', 'Plan deliveries.', 'deliveries'],
    ['Equipment Inventory Tracker', 'Track equipment inventory.', 'inventory'],
    ['Radio Allocation Planner', 'Plan radio allocation.', 'radios'],
    ['Staff Hours Calculator', 'Calculate staff hours.', 'hours'],
    ['Operational Readiness Checker', 'Check operational readiness.', 'operational readiness'],
    ['Event Day Command Sheet', 'One-page command sheet for the day.', 'command sheet'],
  ],
};

/** Launch tools: name → overrides. */
const LAUNCH: Record<string, Partial<ToolDef> & { access: Access; id: string }> = {
  'Event Profit Calculator': { id: 'event-profit-calculator', access: 'free', popular: true, exports: ['csv', 'xlsx', 'pdf', 'print'], related: ['break-even-calculator', 'ticket-pricing-calculator', 'event-budget-planner', 'event-roi-calculator'], inputs: ['Capacity', 'Attendance %', 'Ticket price', 'Revenue streams', 'Fixed costs', 'Variable cost per attendee', 'Fees', 'Contingency'] },
  'Break-Even Calculator': { id: 'break-even-calculator', access: 'free', popular: true, exports: ['csv', 'pdf', 'print'], related: ['event-profit-calculator', 'ticket-pricing-calculator', 'booking-fee-calculator'], inputs: ['Fixed costs', 'Ticket price', 'Variable cost per attendee', 'Fees', 'Capacity'] },
  'Ticket Pricing Calculator': { id: 'ticket-pricing-calculator', access: 'free', popular: true, exports: ['csv', 'pdf', 'print'], related: ['break-even-calculator', 'booking-fee-calculator', 'event-profit-calculator'], inputs: ['Fixed costs', 'Variable cost', 'Expected tickets', 'Target profit', 'Target margin', 'Fees', 'VAT'] },
  'Event ROI Calculator': { id: 'event-roi-calculator', access: 'free', exports: ['csv', 'pdf', 'print'], related: ['event-profit-calculator', 'post-event-report-generator'], inputs: ['Total cost', 'Direct revenue', 'Leads', 'Value per lead', 'Other value', 'Attendees'] },
  'Booking Fee Calculator': { id: 'booking-fee-calculator', access: 'free', exports: ['csv', 'pdf', 'print'], related: ['ticket-pricing-calculator', 'event-profit-calculator'], inputs: ['Ticket price', 'Quantity', 'Platform fees', 'Payment fees', 'VAT on fees', 'Absorb or pass on'] },
  'Catering Cost Calculator': { id: 'catering-cost-calculator', access: 'free', exports: ['csv', 'pdf', 'print'], related: ['staffing-cost-calculator', 'event-budget-planner', 'attendance-estimator'], inputs: ['Guests', 'Food per head', 'Drinks per head', 'Staff', 'Hire', 'Service charge', 'VAT'] },
  'Staffing Cost Calculator': { id: 'staffing-cost-calculator', access: 'free', exports: ['csv', 'xlsx', 'pdf', 'print'], related: ['catering-cost-calculator', 'event-budget-planner', 'run-sheet-generator'], inputs: ['Roles', 'Headcount', 'Hours', 'Rates', 'On-costs', 'Overtime', 'Expenses'] },
  'Attendance Estimator': { id: 'attendance-estimator', access: 'free', popular: true, exports: ['csv', 'pdf', 'print'], related: ['ticket-sales-forecasting', 'catering-cost-calculator', 'event-profit-calculator'], inputs: ['Paid tickets', 'Free registrations', 'Show-up rates', 'Walk-ins', 'Capacity', 'Funnel'] },
  'Event Countdown Calculator': { id: 'event-countdown-calculator', access: 'free', exports: ['csv', 'print'], related: ['event-timeline-generator', 'event-readiness-checker', 'event-project-planner'], inputs: ['Event date', 'Event time', 'Holidays'] },
  'Event Readiness Checker': { id: 'event-readiness-checker', access: 'free', exports: ['csv', 'pdf', 'print'], related: ['event-countdown-calculator', 'event-project-planner', 'event-management-plan'], inputs: ['38 readiness questions across 8 areas'] },
  'Event Budget Planner': { id: 'event-budget-planner', name: 'Advanced Event Budget Planner', access: 'premium', popular: true, exports: ['csv', 'xlsx', 'pdf', 'print'], related: ['event-profit-calculator', 'event-cash-flow-planner', 'staffing-cost-calculator'], inputs: ['Budget lines', 'Estimated cost', 'Actual cost', 'Paid', 'Due dates', 'Suppliers'] },
  'Ticket Sales Forecasting': { id: 'ticket-sales-forecasting', access: 'premium', popular: true, exports: ['csv', 'xlsx', 'pdf', 'print'], related: ['attendance-estimator', 'break-even-calculator', 'event-profit-calculator'], inputs: ['Daily sales', 'Event date', 'Capacity', 'Pace window', 'Late surge'] },
  'Event Cash Flow Planner': { id: 'event-cash-flow-planner', access: 'premium', exports: ['csv', 'xlsx', 'pdf', 'print'], related: ['event-budget-planner', 'event-profit-calculator'], inputs: ['Opening balance', 'Money in', 'Money out', 'Dates', 'Status'] },
  'Event Timeline Generator': { id: 'event-timeline-generator', access: 'premium', popular: true, exports: ['csv', 'xlsx', 'pdf', 'print'], related: ['event-project-planner', 'event-countdown-calculator', 'run-sheet-generator'], inputs: ['Event date', 'Start date', 'Scale', 'Event features'] },
  'Event Marketing Campaign Builder': { id: 'event-marketing-campaign-builder', access: 'premium', exports: ['csv', 'xlsx', 'pdf', 'print'], related: ['event-timeline-generator', 'ticket-sales-forecasting'], inputs: ['Dates', 'Channels', 'Budget', 'Audience', 'Key message', 'Tone'] },
  'Run-Sheet Generator': { id: 'run-sheet-generator', slug: 'event-run-sheet-generator', name: 'Event Run-Sheet Generator', access: 'premium', popular: true, exports: ['csv', 'xlsx', 'pdf', 'print'], related: ['event-timeline-generator', 'staffing-cost-calculator', 'complete-event-document-pack'], inputs: ['Activities', 'Times', 'Locations', 'Responsible', 'Departments', 'Days'] },
  'Event Management Plan Builder': { id: 'event-management-plan', slug: 'event-management-plan', access: 'premium', exports: ['pdf', 'html', 'print'], related: ['complete-event-document-pack', 'event-readiness-checker', 'run-sheet-generator'], inputs: ['Event details', 'Key roles', 'Yes/no event features', 'Emergency info'] },
  'Complete Event Document Pack': { id: 'complete-event-document-pack', access: 'premium', popular: true, exports: ['pdf', 'html', 'print'], related: ['event-management-plan', 'run-sheet-generator'], inputs: ['Event details entered once', 'Documents to include'] },
  'Post-Event Report Generator': { id: 'post-event-report-generator', access: 'premium', exports: ['pdf', 'csv', 'print'], related: ['event-roi-calculator', 'event-profit-calculator'], inputs: ['Plan vs actual', 'Survey ratings', 'NPS', 'Objectives', 'Lessons'] },
  'Event Project Planner': { id: 'event-project-planner', access: 'premium', exports: ['csv', 'xlsx', 'pdf', 'print'], related: ['event-timeline-generator', 'event-readiness-checker', 'event-countdown-calculator'], inputs: ['Tasks', 'Owners', 'Dates', 'Status', 'Priority', 'Dependencies'] },
};

let counter = 0;
export const TOOLS: ToolDef[] = (Object.entries(ROADMAP) as [CategoryId, Row[]][]).flatMap(([category, rows]) =>
  rows.map(([name, description, kw]) => {
    counter++;
    const launch = LAUNCH[name];
    const finalName = launch?.name ?? name;
    const slug = launch?.slug ?? launch?.id ?? slugify(name);
    return {
      id: launch?.id ?? slugify(name),
      number: counter,
      name: finalName,
      slug,
      category,
      description,
      keywords: (kw ?? '').split(' ').filter(Boolean),
      icon: category,
      access: launch?.access ?? 'premium',
      status: launch ? 'available' : 'planned',
      inputs: launch?.inputs ?? [],
      exports: launch?.exports ?? [],
      related: launch?.related ?? [],
      popular: launch?.popular,
    } satisfies ToolDef;
  }),
);

export const AVAILABLE_TOOLS = TOOLS.filter((t) => t.status === 'available');
export const toolById = (id: string) => TOOLS.find((t) => t.id === id);
export const toolBySlug = (slug: string) => TOOLS.find((t) => t.slug === slug);
export const toolsInCategory = (c: CategoryId) => TOOLS.filter((t) => t.category === c);
export const availableInCategory = (c: CategoryId) => AVAILABLE_TOOLS.filter((t) => t.category === c);

export const POPULAR_ORDER = [
  'event-profit-calculator', 'break-even-calculator', 'ticket-pricing-calculator', 'event-budget-planner',
  'event-timeline-generator', 'run-sheet-generator', 'complete-event-document-pack', 'attendance-estimator',
];
export const POPULAR_TOOLS = POPULAR_ORDER.map((id) => toolById(id)!).filter(Boolean);
