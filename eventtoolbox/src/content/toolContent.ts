/**
 * Supporting content for each available tool page: what it does, how to
 * use it, a worked example, methodology, assumptions, common mistakes and
 * FAQs. Written to be genuinely useful — not SEO filler.
 */
export interface QA { q: string; a: string }
export interface ToolContent {
  metaDescription: string;
  intro: string;
  howTo: string[];
  example: { title: string; lines: string[] };
  methodology: string[];
  assumptions: string[];
  mistakes: string[];
  faqs: QA[];
}

export const TOOL_CONTENT: Record<string, ToolContent> = {
  'event-profit-calculator': {
    metaDescription: 'Free event profit calculator. Project ticket and other revenue, fixed and per-attendee costs, fees and contingency, with conservative, expected and optimistic scenarios.',
    intro: 'The Event Profit Calculator projects whether your event will make or lose money. Enter your capacity, expected attendance, ticket price, other income and costs, and it calculates projected revenue, expenses, profit, margin and break-even point, then shows how the result changes in conservative and optimistic scenarios.',
    howTo: [
      'Enter your event capacity and any complimentary (free) tickets. Complimentary tickets reduce the seats you can sell but still incur per-attendee costs.',
      'Set expected attendance as a percentage of the paid tickets available, and your ticket price (the amount you receive before fees, excluding VAT).',
      'Add other revenue such as sponsorship, exhibitor fees, merchandise and food and drink sales.',
      'Enter fixed costs (costs that stay the same whatever the attendance) and the variable cost per attendee (costs that scale with numbers, such as catering per head or wristbands).',
      'Add ticket processing fees if you pay them, and a contingency percentage for unexpected costs.',
      'Review the scenarios, the break-even point and the sensitivity tables to see how robust your plan is.',
    ],
    example: {
      title: 'Worked example',
      lines: [
        'A workshop sells 200 paid tickets at £25 with £2,000 of fixed costs and £5 of variable cost per attendee, and no other income, fees or contingency.',
        'Ticket revenue = 200 × £25 = £5,000. Variable costs = 200 × £5 = £1,000. Total costs = £2,000 + £1,000 = £3,000.',
        'Profit = £5,000 − £3,000 = £2,000. Profit margin = £2,000 ÷ £5,000 = 40%.',
        'Each ticket contributes £25 − £5 = £20 towards fixed costs, so break-even = £2,000 ÷ £20 = 100 paid tickets.',
      ],
    },
    methodology: [
      'Paid tickets available = capacity − complimentary tickets. Paid attendance = paid tickets available × attendance %, rounded down to whole people.',
      'Total attendance = paid attendance + complimentary tickets (complimentary guests are assumed to attend).',
      'Revenue = paid attendance × ticket price + all other revenue.',
      'Variable costs = total attendance × variable cost per attendee. Processing fees = paid attendance × (ticket price × fee % + fixed fee per ticket).',
      'Contingency = (fixed costs + variable costs) × contingency %. Fees are not included in the contingency base.',
      'Profit = revenue − (fixed + variable + fees + contingency). Margin = profit ÷ revenue.',
      'Break-even paid tickets = (fixed costs × (1 + contingency) + complimentary variable costs × (1 + contingency) − other revenue) ÷ (price − fees per ticket − variable cost × (1 + contingency)), rounded up.',
      'Conservative attendance defaults to 80% of your expected attendance and optimistic to 115% (capped at 100%). You can override both.',
    ],
    assumptions: [
      'The ticket price is what you receive per ticket before processing fees and excluding VAT. If you charge VAT, enter the VAT-exclusive price.',
      'VAT is not calculated. This tool does not determine your tax obligations.',
      'Booking fees are included only if you enter them in the fee fields; if your buyers pay the fees on top of the ticket price, leave them at zero.',
      'Each cost is counted once. Do not include catering in fixed costs if you have also entered it as a per-attendee variable cost.',
      'Other revenue is assumed to be the same in every scenario.',
    ],
    mistakes: [
      'Entering catering both as a fixed cost and as a per-head cost, which double-counts it.',
      'Using the VAT-inclusive ticket price, which overstates revenue if you are VAT registered.',
      'Assuming 100% attendance — most events see some unsold tickets.',
      'Forgetting the cost of complimentary guests, who still eat, drink and need wristbands.',
    ],
    faqs: [
      { q: 'What is the difference between fixed and variable costs?', a: 'Fixed costs (venue hire, insurance, marketing) stay the same however many people attend. Variable costs (catering per head, badges, merchandise packs) increase with each attendee.' },
      { q: 'Why can my break-even exceed my capacity?', a: 'If your fixed costs are high relative to the contribution each ticket makes, you would need to sell more tickets than you have. The calculator warns you so you can raise prices, find sponsorship or cut costs.' },
      { q: 'Are booking fees included?', a: 'Only if you enter them. Use the fee fields for fees you pay. If you pass fees on to buyers, leave them at zero and use the Booking Fee Calculator to check what buyers pay.' },
      { q: 'Does this include VAT?', a: 'No. Enter VAT-exclusive figures if you are VAT registered. The calculator does not determine whether VAT applies to you.' },
    ],
  },
  'break-even-calculator': {
    metaDescription: 'Free event break-even calculator. Find how many tickets you must sell to cover fixed costs, per-attendee costs and fees, and what percentage of capacity that is.',
    intro: 'The Break-Even Calculator tells you the minimum number of paid tickets you need to sell to cover your costs. It accounts for per-attendee costs, processing fees, sponsorship and other income, and warns you if break-even is above your capacity.',
    howTo: [
      'Enter your total fixed costs — everything you pay regardless of attendance.',
      'Enter your ticket price and the variable cost per attendee.',
      'Add any processing fees you pay per ticket and any other income that does not depend on ticket sales.',
      'Enter your paid capacity to see break-even as a percentage of tickets available.',
    ],
    example: {
      title: 'Worked example',
      lines: [
        'Fixed costs £2,000, ticket price £25, variable cost £5 per attendee, no fees or other income.',
        'Contribution per ticket = £25 − £5 = £20.',
        'Break-even = £2,000 ÷ £20 = 100 tickets. With 200 tickets available, that is 50% of capacity.',
        'If a £400 sponsorship is added, you only need to cover £1,600, so break-even falls to 80 tickets.',
      ],
    },
    methodology: [
      'Contribution per ticket = ticket price − processing fee per ticket − variable cost per attendee × (1 + contingency %).',
      'Amount to recover = fixed costs × (1 + contingency %) − other income.',
      'Break-even tickets = amount to recover ÷ contribution per ticket, rounded up to a whole ticket.',
      'If other income already covers fixed costs, break-even is zero. If contribution per ticket is zero or negative, break-even is impossible.',
    ],
    assumptions: [
      'Every paid ticket sells at the same price. For multiple ticket types, use an average price or the Event Profit Calculator.',
      'All amounts exclude VAT. Tax is not calculated.',
      'Break-even covers costs only; it does not include any profit target. Use the Ticket Pricing Calculator for targets.',
    ],
    mistakes: [
      'Forgetting per-ticket processing fees, which reduce the contribution of every ticket.',
      'Treating sponsorship that is not yet confirmed as certain income.',
      'Setting a break-even equal to capacity — leaving no margin for unsold tickets.',
    ],
    faqs: [
      { q: 'What is a healthy break-even percentage?', a: 'Many organisers aim to break even well before selling out, so unsold tickets or a slow sales period do not cause a loss. What is comfortable depends on your audience and how predictable your sales are.' },
      { q: 'Should complimentary guests be included?', a: 'If complimentary guests incur variable costs, enter them in the Event Profit Calculator, which includes their costs in the break-even calculation.' },
    ],
  },
  'ticket-pricing-calculator': {
    metaDescription: 'Free ticket pricing calculator for events. Work out the ticket price needed to break even, hit a profit target or achieve a target margin, including booking fees and VAT.',
    intro: 'The Ticket Pricing Calculator works backwards from your costs to the ticket price you need. It shows the price to break even, the price to reach a profit target, and the price for a target margin — both before and after VAT — and a price ladder so you can see profit at different prices.',
    howTo: [
      'Enter fixed costs, variable cost per attendee and the number of paid tickets you realistically expect to sell.',
      'Enter any other income (sponsorship, exhibitors) that offsets costs.',
      'Set a profit target and/or target margin.',
      'Enter the processing fee you pay (as a % of the price the buyer pays, plus any fixed fee) and your VAT rate (0% if you do not charge VAT).',
    ],
    example: {
      title: 'Worked example',
      lines: [
        '£2,000 fixed costs, £5 per attendee, 200 expected tickets, no fees or VAT.',
        'Break-even price = £2,000 ÷ 200 + £5 = £15.',
        'For a £2,000 profit target: (£2,000 + £2,000) ÷ 200 + £5 = £25.',
        'With 20% VAT, the customer-facing price for the £25 target becomes £30.',
      ],
    },
    methodology: [
      'Required net income per ticket = (fixed costs + profit target − other income) ÷ expected tickets + variable cost + fixed fee per ticket.',
      'The organiser keeps (gross price ÷ (1 + VAT)) − gross price × fee % per ticket, so gross price = required ÷ (1 ÷ (1 + VAT) − fee %).',
      'For a target margin m (profit as a share of ticket revenue excluding VAT): gross price = (fixed − other income) ÷ tickets + variable + fixed fee, divided by ((1 − m) ÷ (1 + VAT) − fee %).',
    ],
    assumptions: [
      'Percentage fees are charged on the full amount the buyer pays, including VAT. Check your platform’s terms.',
      'The VAT rate is the one you choose. This tool does not determine whether you must charge VAT.',
      'Expected tickets is the number you will actually sell at this price; demand may fall as price rises.',
    ],
    mistakes: [
      'Using total capacity instead of realistic sales in the expected tickets field.',
      'Forgetting that VAT is paid over to the tax authority, so a VAT-inclusive price is not all yours.',
      'Ignoring what similar events charge — price affects demand.',
    ],
    faqs: [
      { q: 'What is the difference between profit target and margin?', a: 'A profit target is a fixed amount (e.g. £2,000). A margin is profit as a percentage of revenue (e.g. 30%). The calculator shows both prices so you can choose.' },
      { q: 'Should I round my price?', a: 'Usually, yes — prices like £24 or £25 are easier to communicate. Use the price ladder to see what profit each rounded price produces.' },
    ],
  },
  'event-roi-calculator': {
    metaDescription: 'Free event ROI calculator. Measure return on investment from direct revenue, leads and other attributable value, with cost per attendee and cost per lead.',
    intro: 'The Event ROI Calculator measures what you got back for what you spent. As well as direct revenue, it lets you include the value of leads and other outcomes you can reasonably attribute to the event — useful for corporate events, exhibitions and sponsorship.',
    howTo: [
      'Enter the total cost of the event, including staff time if you want a full picture.',
      'Enter direct revenue (tickets, sponsorship, sales made at the event).',
      'Optionally enter the number of qualified leads and a value per lead, and any other value you can justify.',
      'Enter attendance to see cost per attendee.',
    ],
    example: {
      title: 'Worked example',
      lines: [
        'An event costs £10,000 and generates £8,000 of direct revenue plus 50 qualified leads valued at £100 each.',
        'Total return = £8,000 + 50 × £100 = £13,000.',
        'ROI = (£13,000 − £10,000) ÷ £10,000 = 30%. On direct revenue alone, ROI would be −20%.',
      ],
    },
    methodology: [
      'Total return = direct revenue + leads × value per lead + other value.',
      'ROI % = (total return − total cost) ÷ total cost × 100.',
      'Return per £1 = total return ÷ total cost. Cost per attendee = total cost ÷ attendees. Cost per lead = total cost ÷ leads.',
    ],
    assumptions: [
      'Lead value and other value are your own estimates; the calculator shows direct-only ROI alongside so you can see the difference.',
      'Figures should be on the same basis (all including or all excluding VAT).',
    ],
    mistakes: [
      'Valuing every contact as a qualified lead.',
      'Leaving out internal costs such as staff time and travel.',
      'Counting revenue that would have happened without the event.',
    ],
    faqs: [
      { q: 'How do I value a lead?', a: 'A common approach is average deal value × the proportion of leads that typically become customers. Use your own sales data where possible and keep the estimate conservative.' },
      { q: 'Is a negative ROI always bad?', a: 'Not necessarily — community, brand or charitable events may have goals that are not financial. Record those outcomes alongside ROI in your post-event report.' },
    ],
  },
  'booking-fee-calculator': {
    metaDescription: 'Free booking fee calculator for event tickets. Compare absorbing or passing on ticketing platform and payment fees, and see what buyers pay and what you receive.',
    intro: 'The Booking Fee Calculator shows how ticketing platform and payment processing fees affect your income. Compare absorbing fees (you pay them out of the ticket price) with passing them on (buyers pay more so you receive your full price).',
    howTo: [
      'Enter your ticket price and how many tickets you expect to sell.',
      'Enter your ticketing platform’s percentage and fixed fee per ticket, and any separate payment processing fee. Check your provider’s current pricing — fees vary by country, plan and ticket price.',
      'If VAT is charged on the fees themselves, enter that rate.',
      'Choose whether you absorb fees or pass them on.',
    ],
    example: {
      title: 'Worked example',
      lines: [
        'A £20 ticket with a 6.95% + £0.59 platform fee, fees absorbed.',
        'Fee per ticket = £20 × 6.95% + £0.59 = £1.98. You receive £18.02 per ticket.',
        'Passing fees on, the buyer pays enough that after fees you still receive £20.',
      ],
    },
    methodology: [
      'Fees per ticket = (buyer price × total % fees + fixed fees) × (1 + VAT on fees).',
      'Absorb: buyer price = ticket price; you receive ticket price − fees.',
      'Pass on: buyer price = (ticket price + fixed fees × (1 + VAT)) ÷ (1 − total % × (1 + VAT)), so you receive the full ticket price.',
    ],
    assumptions: [
      'Fee rates are those you enter. EventToolbox does not connect to any ticketing platform and does not know its current prices.',
      'Some platforms cap fees or calculate them differently; check your provider’s fee calculator for exact figures.',
    ],
    mistakes: [
      'Using fee rates from another country or an out-of-date price list.',
      'Forgetting VAT charged on platform fees.',
      'Ignoring payment processing fees charged separately from platform fees.',
    ],
    faqs: [
      { q: 'Should I absorb or pass on fees?', a: 'Passing fees on protects your income but makes the headline price higher at checkout. Absorbing fees gives buyers a simpler price. Many organisers pass fees on for low-price tickets and absorb them for premium tickets.' },
      { q: 'Does this work with Eventbrite?', a: 'Yes, as a calculator — enter the fee rates shown in your Eventbrite account. EventToolbox does not connect to Eventbrite or any other platform.' },
    ],
  },
  'catering-cost-calculator': {
    metaDescription: 'Free event catering cost calculator. Estimate food, drink, staff, hire, service charge and VAT, with total cost and cost per head.',
    intro: 'The Catering Cost Calculator estimates the full cost of feeding your guests — not just the menu price but staff, equipment hire, delivery, service charge and VAT — and shows the real cost per head.',
    howTo: [
      'Enter the number of guests and the food and drink cost per head from your caterer’s quote or menu.',
      'Add an overage percentage if you order extra food to cover second helpings or late additions.',
      'Enter catering staff numbers, hours and hourly rate if they are charged separately.',
      'Add equipment hire (crockery, linen, urns), delivery and setup charges.',
      'Enter any service charge and choose whether prices already include VAT.',
    ],
    example: {
      title: 'Worked example',
      lines: [
        '100 guests at £20 food and £5 drinks per head; 4 staff × 6 hours × £12.50; £200 hire; £100 delivery; 10% service on food and drink; 20% VAT on top.',
        'Food £2,000 + drinks £500 + staff £300 + hire £200 + delivery £100 = £3,100 subtotal.',
        'Service charge = 10% × £2,500 = £250. VAT = 20% × £3,350 = £670. Total = £4,020, or £40.20 per head.',
      ],
    },
    methodology: [
      'Food = guests × food per head × (1 + overage %). Drinks = guests × drinks per head.',
      'Staff = number of staff × hours × hourly rate.',
      'Service charge is applied to food and drink only. VAT, if not already included, is applied to the subtotal plus service charge.',
      'Cost per head = total ÷ guests.',
    ],
    assumptions: [
      'Every input is your own figure — quantities and prices vary widely by caterer, menu and region.',
      'Service charge is assumed to apply to food and drink only; some caterers apply it differently.',
      'Dietary and allergen information must always be confirmed directly with your caterer.',
    ],
    mistakes: [
      'Forgetting staff, hire and delivery charges that are quoted separately.',
      'Catering for total tickets sold rather than expected attendance (or vice versa) without deciding which.',
      'Not checking whether the quote includes VAT.',
    ],
    faqs: [
      { q: 'Should I cater for everyone who bought a ticket?', a: 'Caterers usually charge on confirmed numbers. Many organisers use expected attendance plus a buffer; the Attendance Estimator can help you choose a number. Check your caterer’s minimum numbers and deadlines.' },
      { q: 'How do I handle dietary requirements?', a: 'Collect requirements at booking, share them with your caterer and ask them to confirm how each will be met. Always verify allergen information with the caterer.' },
    ],
  },
  'staffing-cost-calculator': {
    metaDescription: 'Free event staffing cost calculator. Calculate staff costs by role with overtime, employer on-costs, expenses and contingency, plus cost per attendee.',
    intro: 'The Staffing Cost Calculator works out what your event team will cost. Add each role with headcount, hours and rate, then include overtime, employer on-costs (such as employer National Insurance, pension and holiday pay) and travel or meal expenses.',
    howTo: [
      'Add a row for each role, with the number of people, hours each person works and their hourly rate.',
      'Add expenses per person for travel, meals or uniforms.',
      'Enter an on-cost percentage to cover employer costs on top of pay, if relevant.',
      'Set an overtime threshold (hours per person) and multiplier if overtime applies.',
      'Enter expected attendance to see staffing cost per attendee.',
    ],
    example: {
      title: 'Worked example',
      lines: [
        '2 stewards × 10 hours at £12/hour, overtime after 8 hours at 1.5×, 10% on-costs, £10 expenses each.',
        'Basic pay = 2 × 8 × £12 = £192. Overtime = 2 × 2 × £12 × 1.5 = £72. Pay = £264.',
        'On-costs = 10% × £264 = £26.40. Expenses = £20. Total = £310.40.',
      ],
    },
    methodology: [
      'Regular hours = min(hours, threshold); overtime hours = max(0, hours − threshold).',
      'Pay = people × (regular hours × rate + overtime hours × rate × multiplier).',
      'On-costs = pay × on-cost %. Expenses = people × expenses per person.',
      'Contingency = (pay + on-costs + expenses) × contingency %.',
    ],
    assumptions: [
      'On-cost and overtime rules are those you enter. This tool does not determine employment law, minimum wage or tax obligations — check current rules for your country.',
      'Volunteers can be included with a rate of zero to plan expenses.',
    ],
    mistakes: [
      'Forgetting setup and breakdown hours.',
      'Leaving out breaks when estimating hours on site.',
      'Not including agency fees when using agency staff (add them to the hourly rate).',
    ],
    faqs: [
      { q: 'What should on-costs include?', a: 'For employed staff, typical on-costs are employer social security contributions, pension contributions and holiday pay. Agency and freelance rates usually already include them.' },
      { q: 'Can I plan volunteers here?', a: 'Yes. Set their rate to zero and add expenses per person for meals, travel or T-shirts.' },
    ],
  },
  'attendance-estimator': {
    metaDescription: 'Free event attendance estimator. Estimate how many people will actually attend from paid tickets, free registrations, complimentary guests and walk-ins.',
    intro: 'Not everyone who books will turn up — especially for free events. The Attendance Estimator applies show-up rates to each kind of booking, adds walk-ins and expected future sales, and gives a low, expected and high estimate to plan catering, staffing and space.',
    howTo: [
      'Enter paid tickets sold and a show-up rate (paid events often see high show-up rates).',
      'Enter free registrations and their show-up rate (free events often see much lower rates).',
      'Add complimentary guests and expected walk-ins.',
      'Optionally estimate future registrations from your remaining audience reach and conversion rate.',
      'Enter capacity to check the high estimate fits.',
    ],
    example: {
      title: 'Worked example',
      lines: [
        '200 paid tickets at 90% show-up = 180. 100 free registrations at 50% = 50.',
        '10 complimentary guests at 80% = 8. Plus 12 expected walk-ins.',
        'Expected attendance = 180 + 50 + 8 + 12 = 250.',
      ],
    },
    methodology: [
      'Expected = Σ (bookings × show-up rate) + walk-ins + future registrations × show-up rate.',
      'Future registrations = audience reach × conversion % × share of sales still to come.',
      'Low estimate reduces show-up by 10% and future sales and walk-ins by 50%; high estimate increases them by 10% and 50% (show-ups capped at bookings).',
    ],
    assumptions: [
      'Show-up rates are your estimates. Use data from your previous events where possible.',
      'Low and high estimates are a planning range, not a statistical confidence interval.',
    ],
    mistakes: [
      'Assuming free registrations behave like paid tickets.',
      'Ignoring weather, transport disruption and competing events.',
      'Catering for the high estimate without checking your caterer’s minimums and costs.',
    ],
    faqs: [
      { q: 'What show-up rate should I use?', a: 'Your own past events are the best guide. Without data, plan a range: paid events usually see higher show-up rates than free ones, and reminders close to the event tend to improve attendance.' },
      { q: 'Is the high estimate a safe capacity?', a: 'No. It is a planning estimate. Your venue sets the maximum capacity for your layout — never exceed it.' },
    ],
  },
  'event-countdown-calculator': {
    metaDescription: 'Free event countdown calculator. Count days, weeks and working days until your event, with typical planning milestones dated for you.',
    intro: 'The Event Countdown Calculator shows exactly how long you have: calendar days, weeks, working days (excluding weekends and bank holidays you enter) and hours to start time — plus typical planning milestones dated back from your event.',
    howTo: [
      'Enter your event date and, optionally, start time.',
      'Add any bank or public holidays to exclude from working days.',
      'Review the milestone dates and add the ones that apply to your project plan.',
    ],
    example: {
      title: 'Worked example',
      lines: [
        'Today is Monday 5 January 2026 and the event is on Monday 19 January 2026.',
        'That is 14 days or exactly 2 weeks, with 10 working days in between.',
      ],
    },
    methodology: [
      'Days are counted as calendar days from today to the event date using local dates (no time-zone drift).',
      'Working days count Monday–Friday after today up to and including the event date, excluding any holidays you enter.',
      'Milestones are typical offsets (e.g. 14 days before: confirm catering numbers) and are suggestions only.',
    ],
    assumptions: ['Working days assume a Monday–Friday week.', 'Holidays are only those you enter — no external calendar is used.'],
    mistakes: ['Forgetting bank holidays when suppliers are closed.', 'Treating the last week as fully available — final checks take time.'],
    faqs: [
      { q: 'Why are working days useful?', a: 'Suppliers, venues and print shops usually work weekdays. Working days show how much real time you have to get things done.' },
    ],
  },
  'event-readiness-checker': {
    metaDescription: 'Free event readiness checker. Score how ready your event is across venue, safety, finance, tickets, people, operations, marketing and contingency.',
    intro: 'The Event Readiness Checker turns a long to-do list into a clear score. Answer 38 questions across eight areas and get a weighted readiness score, a red/amber/green status, and a list of critical items still outstanding.',
    howTo: [
      'Answer each question Yes, Partly, No or Not applicable.',
      'Critical items carry the most weight; any unresolved critical item limits your status to amber.',
      'Use the outstanding list as your priority actions, and re-check as the event approaches.',
    ],
    example: {
      title: 'How scoring works',
      lines: [
        'Critical items score 5 points, important 3 and recommended 1. Yes = full points, Partly = half, No = zero.',
        'Score = points achieved ÷ points available. Not applicable items are excluded.',
        '85%+ is green, 60–85% amber, below 60% red — but one critical gap means amber at best, and three or more mean red.',
      ],
    },
    methodology: ['Weighted scoring as described above.', 'Area scores use the same method within each area.'],
    assumptions: ['The checklist is general. It does not replace a risk assessment, venue requirements or legal advice.', 'Which items are critical for your event may differ — use your judgement.'],
    mistakes: ['Marking items as done before they are confirmed in writing.', 'Marking safety items as not applicable without checking.'],
    faqs: [
      { q: 'Does a green score mean my event is safe?', a: 'No. It means you have answered positively to the checklist. Safety depends on proper risk assessment and competent advice for your specific event.' },
    ],
  },
  'event-budget-planner': {
    metaDescription: 'Advanced event budget planner. Track estimated, actual and paid costs, supplier payment dates, variance and projected final spend, with Excel, CSV and PDF export.',
    intro: 'The Advanced Event Budget Planner is a full event budget in your browser. Add unlimited budget lines with estimates, actual costs, payments, due dates and suppliers. It tracks variance, outstanding payments and projected final spend, and warns you when categories or the whole budget run over.',
    howTo: [
      'Set your overall event budget (or leave blank to use the total of your estimates).',
      'Add budget lines by category with estimated costs. Load the example to see a typical structure.',
      'As quotes are confirmed and invoices arrive, enter actual costs and amounts paid.',
      'Add due dates to see upcoming and overdue payments.',
      'Save to your event project so the event dashboard and other tools can use it.',
    ],
    example: {
      title: 'How projected spend works',
      lines: [
        'Venue estimated £1,000, actual £1,200, paid £500. Catering estimated £800, no actual yet.',
        'Projected final spend = £1,200 (actual) + £800 (estimate) = £2,000. Outstanding = £700 + £800 = £1,500.',
        'Venue is flagged as over its estimate by £200.',
      ],
    },
    methodology: [
      'Projected cost of a line = actual cost once entered, otherwise the estimate.',
      'Outstanding = projected cost − amount paid (never below zero).',
      'Variance = projected final spend − planned budget. Percentage used = projected ÷ planned budget.',
      'Upcoming payments are unpaid lines due in the next 30 days; overdue lines have passed their due date.',
    ],
    assumptions: ['All figures are in the event currency and on a consistent VAT basis.', 'Budget data is stored only on this device unless you export it.'],
    mistakes: ['Not including a contingency line.', 'Forgetting deposits already paid when recording actual costs.', 'Mixing VAT-inclusive and VAT-exclusive figures.'],
    faqs: [
      { q: 'How many lines can I add?', a: 'As many as you need for a practical event budget. Data is stored in your browser, which comfortably handles thousands of lines.' },
      { q: 'Can I open the export in Excel?', a: 'Yes. The Excel export includes every line and a summary sheet. CSV opens in any spreadsheet app.' },
    ],
  },
  'ticket-sales-forecasting': {
    metaDescription: 'Ticket sales forecasting tool. Project final ticket sales and sell-out date from your daily sales so far, with low, expected and high forecasts.',
    intro: 'Ticket Sales Forecasting projects how your sales will finish. Enter daily sales (or import a CSV), and it measures your recent and overall sales pace, applies an optional late-sales surge, and forecasts final sales, a likely sell-out date and the daily sales needed to sell out.',
    howTo: [
      'Enter your event date and capacity.',
      'Add daily sales — one row per day with the number sold that day — or import a CSV with date and quantity columns.',
      'Choose the pace window (how many recent days represent your current pace).',
      'Set a late-sales surge if your events usually sell faster in the final weeks.',
    ],
    example: {
      title: 'Worked example',
      lines: [
        '150 tickets sold over 15 days at a steady 10 a day, with 10 days to go and 1,000 capacity.',
        'Expected forecast = 150 + 10 × 10 = 250 tickets at the current pace.',
        'With a 2× surge for the final 7 days: 150 + 10 × 3 + 20 × 7 = 320.',
      ],
    },
    methodology: [
      'Recent pace = tickets sold in the pace window ÷ days in the window. Overall pace = total ÷ days since first sale.',
      'Expected = sold + recent pace × (days remaining − surge days) + recent pace × surge multiplier × surge days.',
      'Low uses the slower of the two paces × 0.75; high uses the faster × 1.25. All forecasts are capped at capacity.',
    ],
    assumptions: ['Sales patterns vary by event type, price and marketing activity. Treat forecasts as a guide.', 'Sales data is entered by you — EventToolbox does not connect to ticketing platforms.'],
    mistakes: ['Entering cumulative totals instead of daily sales.', 'Using a pace window that includes a one-off launch spike.'],
    faqs: [
      { q: 'Can I import from Eventbrite?', a: 'You can export orders from your ticketing platform as CSV, summarise sales per day, and import a CSV with date and quantity columns. No platform connection is required.' },
    ],
  },
  'event-cash-flow-planner': {
    metaDescription: 'Event cash flow planner. Map deposits, supplier payments and ticket income by week or month and spot cash shortfalls before they happen.',
    intro: 'Events often need money out before money comes in. The Event Cash Flow Planner maps every payment and receipt by date to show your running balance, your lowest point and the first date you would go overdrawn.',
    howTo: [
      'Enter your opening balance for the event.',
      'Add money out (deposits, supplier balances) and money in (ticket payouts, sponsorship, grants) with dates.',
      'Import supplier payment dates from your budget, then view by week or month.',
    ],
    example: {
      title: 'Worked example',
      lines: [
        'Opening balance £1,000. Venue deposit of £2,000 on 2 March. Ticket payout of £3,000 on 20 March.',
        'Balance falls to −£1,000 on 2 March, then recovers to £2,000. The planner flags the shortfall.',
      ],
    },
    methodology: ['Running balance = opening balance + money in − money out, in date order.', 'Periods total all items dated within each week (Monday start) or calendar month.'],
    assumptions: ['Ticketing platforms may pay out before or after the event — enter the dates your provider actually pays you.'],
    mistakes: ['Assuming ticket income is available as soon as tickets sell.', 'Forgetting VAT payment dates.'],
    faqs: [{ q: 'What if I go negative?', a: 'Consider negotiating staged deposits, moving payment dates, asking sponsors to pay earlier, or arranging funds in advance.' }],
  },
  'event-timeline-generator': {
    metaDescription: 'Event timeline generator. Create a dated planning timeline tailored to your event size, features and lead time, compressed automatically when time is short.',
    intro: 'The Event Timeline Generator creates a complete dated planning timeline. Tell it your event date, size and features (ticketing, catering, speakers, alcohol, outdoor and so on) and it produces tasks with due dates — compressing them sensibly if you have less time than ideal.',
    howTo: ['Enter your event date and the date you are starting to plan.', 'Choose the event scale and tick the features that apply.', 'Review the generated tasks, export them, or add them to your Event Project Planner.'],
    example: {
      title: 'How compression works',
      lines: [
        'A medium event ideally starts about 26 weeks out. With only 13 weeks, every pre-event task is moved proportionally closer (a ratio of 0.5).',
        'Tasks keep their order, and you are warned to prioritise venue, insurance and safety items.',
      ],
    },
    methodology: ['Each task has a typical “weeks before” value for a medium event, scaled ×0.6 for small and ×1.5 for large events.', 'If lead time is shorter than the ideal, pre-event offsets are multiplied by lead time ÷ ideal lead time.'],
    assumptions: ['Timings are typical guidance, not requirements. Licences and permissions may have statutory lead times — check with the relevant authority.'],
    mistakes: ['Leaving licensing checks until late.', 'Not allowing time for supplier lead times in busy seasons.'],
    faqs: [{ q: 'Can I edit the tasks?', a: 'Add the timeline to your Event Project Planner, where you can edit, assign and track every task.' }],
  },
  'event-marketing-campaign-builder': {
    metaDescription: 'Event marketing campaign builder. Generate a dated campaign calendar with phases, channel activities, budget split and ready-to-edit copy.',
    intro: 'The Event Marketing Campaign Builder plans your promotion from launch to follow-up. Choose channels and dates, and it builds a phased campaign (announce, early bird, build, last chance, event week and follow-up) with dated activities, a suggested budget split and template copy you can edit.',
    howTo: ['Enter event details, campaign launch date and any early bird deadline.', 'Choose your channels and budget.', 'Pick a tone and add your key benefit and hashtag.', 'Export the calendar and edit the copy to suit your brand.'],
    example: { title: 'Phases', lines: ['Announce (first ~10% of the campaign), Early bird (7 days before the deadline), Build, Last chance (final ~12%), Event week (3 days before), Follow-up (7 days after).'] },
    methodology: ['Activity frequency follows simple rules per channel and phase (e.g. social posts every 3 days in short phases, weekly during Build).', 'Budget is split by relative channel weights (paid channels weighted higher).', 'Copy is built from templates and your inputs using conditional logic — no AI service is used.'],
    assumptions: ['Budget split and frequencies are starting points; adjust them based on what works for your audience.'],
    mistakes: ['Launching too late to build awareness.', 'Posting the same copy on every channel without adapting it.'],
    faqs: [{ q: 'Does this post to social media for me?', a: 'No. It plans and drafts. You publish using your own accounts and tools.' }],
  },
  'run-sheet-generator': {
    metaDescription: 'Event run-sheet generator. Build a minute-by-minute running order with durations, overlap warnings, automatic re-timing, multi-day and setup/breakdown schedules.',
    intro: 'The Event Run-Sheet Generator builds the minute-by-minute plan your team works from on the day. Add activities with times, locations, people and equipment; it calculates durations, flags clashes, and can shift later items automatically when timings change — while keeping fixed-time items in place.',
    howTo: [
      'Add activities with start and end times, location, responsible person and department.',
      'Use day and phase (setup, live, breakdown) for multi-day events and build schedules.',
      'Reorder with drag and drop or the move up/down buttons.',
      'Change a timing with “shift later items” switched on to move everything after it; mark items as fixed to keep them in place.',
      'Export to PDF or Excel, or print for the team.',
    ],
    example: { title: 'Cascade example', lines: ['Registration overruns 15 minutes. Change its end time from 10:00 to 10:15 with shifting on: the 10:00 keynote moves to 10:15, but the 11:00 fixed-time live stream stays put.'] },
    methodology: ['Duration = end − start; an end before the start is treated as crossing midnight.', 'Overlaps are flagged when two items on the same day share a location or a responsible person and their times intersect.'],
    assumptions: ['Overlap checks rely on consistent location and name spelling.'],
    mistakes: ['No buffer between sessions.', 'Forgetting setup and changeover time for AV.'],
    faqs: [{ q: 'Can I use it without a mouse?', a: 'Yes. Every row has move up and move down buttons, and all fields are keyboard accessible.' }],
  },
  'event-management-plan': {
    metaDescription: 'Event management plan builder. Generate an editable event management plan template from your event details, with sections tailored to your event.',
    intro: 'The Event Management Plan Builder creates a structured, editable Event Management Plan from information you enter once. Sections adapt to your event — alcohol, outdoor sites, temporary structures, under-18s, vehicles and more — and anything still missing is clearly marked for completion.',
    howTo: ['Choose an event project (or enter details).', 'Fill in key roles, emergency information and answer the yes/no questions.', 'Review each section, edit any text, and resolve highlighted placeholders.', 'Export to PDF or printable HTML for review and sign-off.'],
    example: { title: 'Conditional sections', lines: ['Answer “alcohol: yes” and the plan adds licensing and refusal-of-service arrangements. Answer “outdoor: yes” and it adds weather thresholds and ground conditions.'] },
    methodology: ['Each section is built from a template with conditional logic. No AI service is used.', 'Missing details appear as “[To be completed: …]” and sections needing competent review are labelled.'],
    assumptions: ['This is an editable starting-point template. It does not guarantee legal compliance, insurance acceptance, event safety or regulatory approval.'],
    mistakes: ['Sharing the plan with placeholders still in it.', 'Not having safety sections reviewed by a competent person.'],
    faqs: [{ q: 'Will my local authority accept this?', a: 'Requirements vary. Use the plan as a starting point and adapt it to what your venue, local authority or safety advisory group asks for.' }],
  },
  'complete-event-document-pack': {
    metaDescription: 'Complete event document pack. Generate an event management plan, risk assessment template, emergency plan, staff and supplier briefs, attendee pack and more in one download.',
    intro: 'The Complete Event Document Pack generates every core event document from information you enter once — event management plan, risk assessment template, emergency plan, staff briefing, supplier brief, attendee information pack, accessibility checklist and incident report form — and combines them into a single PDF with a contents page.',
    howTo: ['Choose an event project and complete the document details.', 'Select which documents to include.', 'Review and edit each document; incomplete sections are listed.', 'Download the combined PDF or individual documents.'],
    example: { title: 'Enter once, use everywhere', lines: ['Your venue, dates, key contacts and run-sheet appear in every document automatically, so a change is made once.'] },
    methodology: ['Documents are generated from structured templates and conditional logic, entirely in your browser.'],
    assumptions: ['Legal, safety and compliance documents are editable starting-point templates requiring appropriate review.'],
    mistakes: ['Sending supplier briefs before access times are confirmed.', 'Not updating the pack after the run-sheet changes.'],
    faqs: [{ q: 'Can I edit the documents?', a: 'Yes. Every section can be edited, and your edits are saved with the event project.' }],
  },
  'post-event-report-generator': {
    metaDescription: 'Post-event report generator. Compare plan against actual attendance, revenue and costs, calculate NPS and satisfaction, and record lessons learned.',
    intro: 'The Post-Event Report Generator turns your results into a clear report for stakeholders. It compares planned and actual attendance, revenue, costs and profit, calculates Net Promoter Score and satisfaction from survey counts, and records objectives, highlights and lessons learned.',
    howTo: ['Choose your event project to pull in planned figures.', 'Enter actual attendance, revenue and costs.', 'Enter survey rating counts and NPS responses.', 'Record objectives achieved, highlights and lessons learned, then export the report.'],
    example: { title: 'NPS example', lines: ['60 promoters (9–10), 20 passives (7–8) and 20 detractors (0–6) out of 100 responses.', 'NPS = 60% − 20% = +40.'] },
    methodology: ['NPS = % promoters − % detractors (−100 to +100).', 'Satisfaction = mean rating and % rating 4 or 5 out of 5.', 'Variance = actual − planned; for costs, lower is better.'],
    assumptions: ['Survey results reflect only those who responded.'],
    mistakes: ['Reporting NPS from very few responses without stating the response count.', 'Leaving lessons learned until memories fade — capture them within a week.'],
    faqs: [{ q: 'What is a good NPS?', a: 'Any score above zero means more promoters than detractors. Compare against your own previous events rather than generic benchmarks.' }],
  },
  'event-project-planner': {
    metaDescription: 'Event project planner. Plan tasks, owners, dates, priorities and dependencies, track progress and spot overdue and blocked tasks.',
    intro: 'The Event Project Planner keeps your whole event plan in one place. Add tasks with workstreams, owners, start and due dates, priority and dependencies; track progress by workstream and see overdue, due-soon and blocked tasks at a glance.',
    howTo: ['Add tasks, or import them from the Event Timeline Generator.', 'Assign owners, due dates and priorities.', 'Link dependencies so you can see what is blocked.', 'Update status as work progresses — progress feeds the event dashboard.'],
    example: { title: 'Dependencies', lines: ['“Send attendee pack” depends on “Confirm programme”. Until the programme is done, the attendee pack shows as waiting.'] },
    methodology: ['Progress = completed tasks ÷ all tasks.', 'Overdue = not done and due before today. Due soon = due in the next 14 days.', 'Dependency loops are detected and reported.'],
    assumptions: ['Tasks are stored on this device only. Share by exporting to Excel or PDF.'],
    mistakes: ['Tasks without owners.', 'Due dates that come before the tasks they depend on.'],
    faqs: [{ q: 'Can my team edit the plan?', a: 'EventToolbox stores projects on your device, so there is no shared online editing. Export to Excel or PDF to share, or export a project backup for a colleague to import.' }],
  },
};
