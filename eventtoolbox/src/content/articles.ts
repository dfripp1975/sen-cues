import type { Article } from './richtext';

export const ARTICLES: Article[] = [
  { slug: 'how-to-calculate-event-profitability', title: 'How to calculate event profitability', description: 'A step-by-step method for projecting event profit, with a worked example and the mistakes that most often turn a profit into a loss.', readMinutes: 6, tools: ['event-profit-calculator', 'break-even-calculator'], sections: [
    { body: ['Event profit is simple to define — revenue minus costs — but easy to get wrong. The usual problems are optimistic attendance, forgotten costs, and costs that are counted twice.'] },
    { h: '1. List every revenue stream', body: ['- Ticket sales (paid attendance × price you receive)', '- Sponsorship and exhibitor fees', '- Food, drink and merchandise sales', '- Grants or other income'] },
    { h: '2. Split costs into fixed and variable', body: ['Fixed costs do not change with attendance: venue hire, insurance, AV, marketing. Variable costs increase with each attendee: catering per head, badges, packs. This split is what lets you calculate break-even.'] },
    { h: '3. Be realistic about attendance', body: ['Plan with an expected attendance below capacity, and test a conservative scenario. If the conservative case loses money, you need a plan for it.'] },
    { h: 'Worked example', body: ['200 paid attendees at £25, £2,000 fixed costs and £5 per attendee:', '- Revenue: 200 × £25 = £5,000', '- Variable costs: 200 × £5 = £1,000', '- Total costs: £2,000 + £1,000 = £3,000', '- Profit: £2,000, a 40% margin', '- Break-even: £2,000 ÷ (£25 − £5) = 100 paid attendees'] },
    { h: 'Common mistakes', body: ['- Counting catering as both a fixed and a per-head cost.', '- Using VAT-inclusive ticket prices when you are VAT registered.', '- Forgetting processing fees, which reduce what each ticket earns.', '- Ignoring the costs of complimentary guests.'] },
  ] },
  { slug: 'how-to-calculate-break-even-attendance', title: 'How to calculate event break-even attendance', description: 'The break-even formula for events, how fees and sponsorship change it, and what to do if break-even is above capacity.', readMinutes: 5, tools: ['break-even-calculator', 'ticket-pricing-calculator'], sections: [
    { body: ['Break-even attendance is the number of paid tickets you need to sell so that income equals costs. Below it you make a loss; above it, a profit.'] },
    { h: 'The formula', body: ['Break-even tickets = (fixed costs − other income) ÷ (ticket price − fees per ticket − variable cost per attendee). Always round up to a whole ticket.'] },
    { h: 'Example', body: ['Fixed costs £2,000, price £25, variable cost £5: £2,000 ÷ £20 = 100 tickets. Add £400 sponsorship: £1,600 ÷ £20 = 80 tickets.'] },
    { h: 'If break-even is above capacity', body: ['- Raise the ticket price or add a premium tier.', '- Secure sponsorship or exhibitors.', '- Reduce fixed costs or per-head costs.', '- Choose a larger venue only if demand supports it.'] },
  ] },
  { slug: 'how-to-price-event-tickets', title: 'How to price event tickets', description: 'Cost-based, value-based and market-based approaches to ticket pricing, plus how VAT and fees change the number.', readMinutes: 6, tools: ['ticket-pricing-calculator', 'booking-fee-calculator'], sections: [
    { body: ['A good ticket price covers your costs, reflects the value attendees receive, and is in line with comparable events.'] },
    { h: 'Start with costs', body: ['Work out the minimum price to break even at realistic sales, then the price that hits your profit target. That is your floor, not necessarily your price.'] },
    { h: 'Check value and market', body: ['What do similar events charge? What would your audience pay for the content, networking or experience? Price too low and people may assume low quality; too high and you limit demand.'] },
    { h: 'Account for VAT and fees', body: ['If you charge VAT, the price customers see includes VAT you pay over. If you absorb ticketing fees, they come out of each ticket. Decide whether to pass fees on.'] },
    { h: 'Use tiers', body: ['Early bird, standard and VIP tiers help you reward early bookers, create urgency and capture extra value.'] },
  ] },
  { slug: 'how-to-create-an-event-budget', title: 'How to create an event budget', description: 'Build an event budget that you can actually track — categories, estimates, actuals, payments and contingency.', readMinutes: 6, tools: ['event-budget-planner', 'event-cash-flow-planner'], sections: [
    { body: ['An event budget is a living document. It starts as estimates and becomes a record of actual spend and payments.'] },
    { h: 'Typical categories', body: ['- Venue', '- Catering', '- Staffing', '- Marketing', '- Equipment and AV', '- Entertainment and speakers', '- Insurance', '- Décor and signage', '- Transport', '- Contingency'] },
    { h: 'Track four numbers per line', body: ['Estimate, actual cost, amount paid and due date. From these you can see variance, outstanding payments and what is coming up.'] },
    { h: 'Use projected spend', body: ['Projected final spend uses actual costs where known and estimates elsewhere. It is the best guide to where you will finish.'] },
    { h: 'Keep a contingency', body: ['Unexpected costs are normal. Many organisers hold back a contingency of 5–15% of costs depending on how certain their quotes are.'] },
  ] },
  { slug: 'how-to-build-an-event-run-sheet', title: 'How to build an event run sheet', description: 'What goes into a run sheet, how detailed it should be, and how to keep it accurate as timings change.', readMinutes: 5, tools: ['run-sheet-generator'], sections: [
    { body: ['A run sheet (or running order) is the minute-by-minute plan for the day. It tells everyone what happens, when, where, and who is responsible.'] },
    { h: 'Columns that matter', body: ['- Start and end time, and duration', '- Activity', '- Location', '- Responsible person and department', '- Equipment and notes'] },
    { h: 'Include setup and breakdown', body: ['Deliveries, AV checks and breakdown cause many on-the-day problems. Put them in the run sheet with times.'] },
    { h: 'Build in buffers', body: ['Sessions overrun. Add changeover time and decide in advance which items are fixed (e.g. a live stream) and which can move.'] },
  ] },
  { slug: 'how-to-create-an-event-planning-timeline', title: 'How to create an event planning timeline', description: 'Work back from your event date to a realistic plan, and what to prioritise when time is short.', readMinutes: 5, tools: ['event-timeline-generator', 'event-project-planner'], sections: [
    { body: ['Start from the event date and work backwards. Book the things with the longest lead times first.'] },
    { h: 'Typical order', body: ['1. Objectives and budget', '2. Venue and date', '3. Insurance and licences', '4. Speakers, performers and key suppliers', '5. Ticketing and marketing launch', '6. Risk assessment and operations planning', '7. Final numbers, briefings and run-sheet'] },
    { h: 'When time is short', body: ['Prioritise venue, insurance, safety and licences. Simplify where you can and communicate clearly with suppliers about deadlines.'] },
  ] },
  { slug: 'how-to-estimate-event-attendance', title: 'How to estimate event attendance', description: 'Use show-up rates, walk-ins and sales trends to plan numbers for catering, staffing and space.', readMinutes: 5, tools: ['attendance-estimator', 'ticket-sales-forecasting'], sections: [
    { body: ['Bookings are not attendance. Plan with an estimate of who will actually arrive.'] },
    { h: 'Show-up rates', body: ['Paid events typically see higher show-up rates than free events. Your previous events are the best guide; reminders close to the event usually help.'] },
    { h: 'Plan a range', body: ['Use a low, expected and high estimate. Order catering near the expected figure, make sure the high figure fits within capacity, and know how you will manage arrivals.'] },
  ] },
  { slug: 'how-to-calculate-event-staffing-costs', title: 'How to calculate event staffing costs', description: 'Roles, hours, overtime, on-costs and expenses — and the hours people forget.', readMinutes: 4, tools: ['staffing-cost-calculator'], sections: [
    { body: ['Staffing cost = people × hours × rate, plus overtime, employer on-costs and expenses.'] },
    { h: 'Hours people forget', body: ['- Setup and breakdown', '- Briefings', '- Breaks (paid or unpaid)', '- Travel time where paid'] },
    { h: 'On-costs', body: ['For employed staff, add employer contributions and holiday pay. Agency rates usually include these. Check the rules that apply in your country.'] },
  ] },
  { slug: 'how-to-prepare-event-documents', title: 'How to prepare event documents', description: 'Which documents events typically need, who they are for, and how to keep them consistent.', readMinutes: 5, tools: ['event-management-plan', 'complete-event-document-pack'], sections: [
    { body: ['Documents keep everyone working from the same information. The core set for many events:'] },
    { h: 'Core documents', body: ['- Event management plan — the master plan', '- Risk assessment — hazards and controls, reviewed by a competent person', '- Emergency plan — agreed with the venue', '- Staff briefing — roles, contacts and procedures', '- Supplier brief — access, logistics and required documents', '- Attendee information pack — times, travel and access'] },
    { h: 'Keep them consistent', body: ['Enter key details once and generate documents from them, so a change of time or contact is reflected everywhere.'] },
    { h: 'Review', body: ['Templates are starting points. Adapt them to your event and have safety and legal documents reviewed by someone competent.'] },
  ] },
  { slug: 'how-to-evaluate-event-success', title: 'How to evaluate event success', description: 'Measure what matters: objectives, finances, attendance, satisfaction and NPS, and lessons learned.', readMinutes: 5, tools: ['post-event-report-generator', 'event-roi-calculator'], sections: [
    { body: ['Evaluation starts before the event: decide your objectives and how you will measure them.'] },
    { h: 'Measures to consider', body: ['- Attendance against plan, and show-up rate', '- Revenue, costs and profit against plan', '- Satisfaction and Net Promoter Score', '- Objective-specific results (leads, funds raised, sign-ups)'] },
    { h: 'NPS in brief', body: ['Ask “How likely are you to recommend this event?” on a 0–10 scale. NPS = % scoring 9–10 minus % scoring 0–6.'] },
    { h: 'Lessons learned', body: ['Capture what worked and what to change within a week, while it is fresh, and use it for the next event.'] },
  ] },
];
