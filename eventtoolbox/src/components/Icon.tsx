import {
  PoundSterling, Ticket, CalendarCheck, Megaphone, Building2, FileText, Users, BarChart3, UtensilsCrossed, Wrench,
  LucideProps,
} from 'lucide-react';

const MAP = {
  finance: PoundSterling,
  tickets: Ticket,
  planning: CalendarCheck,
  marketing: Megaphone,
  venue: Building2,
  documents: FileText,
  attendees: Users,
  analytics: BarChart3,
  catering: UtensilsCrossed,
  operations: Wrench,
} as const;

export function CategoryIcon({ name, ...props }: { name: string } & LucideProps) {
  const C = MAP[name as keyof typeof MAP] ?? Wrench;
  return <C aria-hidden="true" {...props} />;
}
