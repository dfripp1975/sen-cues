import type { BudgetItem } from '@/engines/budget';
import type { Task } from '@/engines/tasks';
import type { RunItem } from '@/engines/runsheet';
import type { SalesRecord } from '@/engines/forecast';
import type { CashItem } from '@/engines/cashflow';
import type { DocAnswers } from '@/documents/templates';
import type { GeneratedDoc } from '@/documents/model';

export const PROJECT_SCHEMA_VERSION = 1;

export type EventStatus = 'planning' | 'confirmed' | 'live' | 'completed' | 'cancelled';

export interface DocSettings {
  company: string;
  preparedBy: string;
  approvedBy: string;
  version: string;
  revisionDate: string;
  brandColour: string;
  logoDataUrl?: string;
  eventManager: string;
  dutyManager: string;
  firstAidProvider: string;
  emergencyContact: string;
  assemblyPoint: string;
  nearestHospital: string;
  accessInfo: string;
  travelInfo: string;
  answers: DocAnswers;
  /** templateId -> sectionId -> override text */
  overrides: Record<string, Record<string, string>>;
}

export interface EventProject {
  id: string;
  schemaVersion: number;
  createdAt: number;
  updatedAt: number;
  isDemo?: boolean;
  archived: boolean;
  name: string;
  type: string;
  description: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  venueName: string;
  venueLocation: string;
  country: string;
  currency: string;
  expectedAttendance: number | null;
  capacity: number | null;
  ticketPrice: number | null;
  otherRevenue: number | null;
  financialTarget: number | null;
  budget: number | null;
  objectives: string;
  status: EventStatus;
  notes: string;
  budgetItems: BudgetItem[];
  tasks: Task[];
  runSheet: RunItem[];
  salesRecords: SalesRecord[];
  cashItems: CashItem[];
  docSettings: DocSettings;
  /** Saved inputs per tool id, so tools reopen with the event's data. */
  toolData: Record<string, unknown>;
}

export interface SavedDocument {
  id: string;
  projectId: string | null;
  templateId: string;
  title: string;
  createdAt: number;
  doc: GeneratedDoc;
}

export interface SavedTemplate {
  id: string;
  toolId: string;
  name: string;
  createdAt: number;
  data: unknown;
}

export interface DownloadRecord {
  id: string;
  at: number;
  filename: string;
  format: 'pdf' | 'csv' | 'xlsx' | 'html' | 'json' | 'png';
  toolId?: string;
  projectId?: string | null;
}

export const EVENT_TYPES = [
  'Conference', 'Workshop / training', 'Exhibition / trade show', 'Festival', 'Concert / gig', 'Networking event',
  'Gala / awards dinner', 'Corporate event', 'Wedding / private party', 'Community event', 'Sports event',
  'Charity fundraiser', 'Market / fair', 'Product launch', 'Webinar / hybrid', 'Other',
];
