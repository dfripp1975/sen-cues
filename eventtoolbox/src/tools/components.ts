/** Map tool id → lazily loaded component. Premium tools live in ./premium so their chunks are served only to licensed sessions. */
import { lazy, ComponentType, LazyExoticComponent } from 'react';
import type { ToolProps } from './framework';

type L = LazyExoticComponent<ComponentType<ToolProps>>;

export const TOOL_COMPONENTS: Record<string, L> = {
  'event-profit-calculator': lazy(() => import('./free/EventProfitCalculator')),
  'break-even-calculator': lazy(() => import('./free/BreakEvenCalculator')),
  'ticket-pricing-calculator': lazy(() => import('./free/TicketPricingCalculator')),
  'event-roi-calculator': lazy(() => import('./free/EventRoiCalculator')),
  'booking-fee-calculator': lazy(() => import('./free/BookingFeeCalculator')),
  'catering-cost-calculator': lazy(() => import('./free/CateringCostCalculator')),
  'staffing-cost-calculator': lazy(() => import('./free/StaffingCostCalculator')),
  'attendance-estimator': lazy(() => import('./free/AttendanceEstimator')),
  'event-countdown-calculator': lazy(() => import('./free/EventCountdownCalculator')),
  'event-readiness-checker': lazy(() => import('./free/EventReadinessChecker')),
  'event-budget-planner': lazy(() => import('./premium/BudgetPlanner')),
  'ticket-sales-forecasting': lazy(() => import('./premium/SalesForecasting')),
  'event-cash-flow-planner': lazy(() => import('./premium/CashFlowPlanner')),
  'event-timeline-generator': lazy(() => import('./premium/TimelineGenerator')),
  'event-marketing-campaign-builder': lazy(() => import('./premium/CampaignBuilder')),
  'run-sheet-generator': lazy(() => import('./premium/RunSheet')),
  'event-management-plan': lazy(() => import('./premium/ManagementPlan')),
  'complete-event-document-pack': lazy(() => import('./premium/DocumentPack')),
  'post-event-report-generator': lazy(() => import('./premium/PostEventReport')),
  'event-project-planner': lazy(() => import('./premium/ProjectPlanner')),
};
