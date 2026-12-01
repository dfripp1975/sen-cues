/**
 * Event Marketing Campaign Builder — template + conditional logic only
 * (no AI services). Produces a dated campaign calendar, channel budget split
 * and ready-to-edit copy.
 */
import { parseISODate, toISODate } from '@/lib/format';
import { addDays, daysBetween } from './dates';
import { n } from './common';

export type Channel = 'email' | 'instagram' | 'facebook' | 'linkedin' | 'x' | 'tiktok' | 'paid_social' | 'search_ads' | 'partners' | 'press' | 'print';

export const CHANNEL_LABEL: Record<Channel, string> = {
  email: 'Email',
  instagram: 'Instagram',
  facebook: 'Facebook',
  linkedin: 'LinkedIn',
  x: 'X (Twitter)',
  tiktok: 'TikTok',
  paid_social: 'Paid social ads',
  search_ads: 'Search ads',
  partners: 'Partners & community',
  press: 'Press & media',
  print: 'Posters & flyers',
};

/** Relative weights for splitting a budget across selected paid-capable channels. */
const BUDGET_WEIGHT: Record<Channel, number> = {
  email: 1, instagram: 1, facebook: 1, linkedin: 1, x: 0.5, tiktok: 1, paid_social: 4, search_ads: 3, partners: 1, press: 1, print: 2,
};

export interface CampaignInput {
  eventName: string;
  eventDate: string;
  launchDate: string;
  venue: string;
  audience: string;
  keyBenefit: string;
  ticketUrl: string;
  ticketPrice: string;
  earlyBirdEnds: string; // optional ISO date
  channels: Channel[];
  budget: number;
  tone: 'professional' | 'friendly' | 'energetic';
  hashtag: string;
}

export interface CampaignActivity {
  date: string;
  phase: string;
  channel: Channel;
  title: string;
  copy: string;
}

export interface CampaignResult {
  valid: boolean;
  error?: string;
  phases: { name: string; start: string; end: string; goal: string }[];
  activities: CampaignActivity[];
  budget: { channel: Channel; amount: number; share: number }[];
  warnings: string[];
}

function opener(tone: CampaignInput['tone']): string {
  return tone === 'energetic' ? 'It’s happening!' : tone === 'friendly' ? 'We’d love to see you there.' : 'Registration is now open.';
}

function cta(i: CampaignInput): string {
  return i.ticketUrl ? `Book here: ${i.ticketUrl}` : 'Book your place via the link in our bio.';
}

export function buildCopy(i: CampaignInput, phase: string, channel: Channel, eventDateLabel: string): string {
  const name = i.eventName || 'our event';
  const where = i.venue ? ` at ${i.venue}` : '';
  const who = i.audience ? ` for ${i.audience}` : '';
  const benefit = i.keyBenefit ? ` ${i.keyBenefit.replace(/\.?$/, '.')}` : '';
  const tag = i.hashtag ? ` ${i.hashtag.startsWith('#') ? i.hashtag : '#' + i.hashtag}` : '';
  const price = i.ticketPrice ? ` Tickets from ${i.ticketPrice}.` : '';
  const short = channel === 'x' || channel === 'tiktok';
  switch (phase) {
    case 'Announce':
      return short
        ? `${name} is coming on ${eventDateLabel}${where}!${tag}`
        : `${opener(i.tone)} ${name} takes place on ${eventDateLabel}${where}${who}.${benefit}${price} ${cta(i)}${tag}`;
    case 'Early bird':
      return `Early bird tickets for ${name} end on ${i.earlyBirdEnds ? i.earlyBirdEnds : 'soon'}. Save by booking now. ${cta(i)}${tag}`;
    case 'Build':
      return short
        ? `What to expect at ${name}: ${i.keyBenefit || 'a great day out'}.${tag}`
        : `Here’s what’s in store at ${name}${who}.${benefit} Join us on ${eventDateLabel}${where}. ${cta(i)}${tag}`;
    case 'Last chance':
      return `Last chance to book for ${name} — ${eventDateLabel}${where}. ${cta(i)}${tag}`;
    case 'Event week':
      return `See you this week at ${name}! Check your confirmation email for times, travel and access information.${tag}`;
    case 'Follow-up':
      return `Thank you to everyone who came to ${name}. Please share your feedback — it helps us make the next one even better.${tag}`;
    default:
      return `${name} — ${eventDateLabel}${where}.${tag}`;
  }
}

export function buildCampaign(i: CampaignInput, dateLabel: (iso: string) => string = (s) => s): CampaignResult {
  const ev = parseISODate(i.eventDate);
  const launch = parseISODate(i.launchDate);
  const empty = { valid: false, phases: [], activities: [], budget: [], warnings: [] };
  if (!ev || !launch) return { ...empty, error: 'Enter valid launch and event dates.' };
  const lead = daysBetween(launch, ev);
  if (lead < 7) return { ...empty, error: 'Allow at least 7 days between campaign launch and the event.' };
  if (!i.channels.length) return { ...empty, error: 'Choose at least one marketing channel.' };
  const warnings: string[] = [];
  if (lead < 28) warnings.push('Campaigns shorter than four weeks leave little time to build awareness. Focus on direct channels like email and partners.');

  const eb = parseISODate(i.earlyBirdEnds);
  const phases: CampaignResult['phases'] = [];
  const announceEnd = addDays(launch, Math.max(3, Math.round(lead * 0.1)));
  phases.push({ name: 'Announce', start: toISODate(launch), end: toISODate(announceEnd), goal: 'Create awareness and capture early interest.' });
  if (eb && daysBetween(launch, eb) > 0 && daysBetween(eb, ev) > 0)
    phases.push({ name: 'Early bird', start: toISODate(addDays(eb, -7)), end: toISODate(eb), goal: 'Convert interest with a deadline.' });
  else if (i.earlyBirdEnds) warnings.push('The early bird end date is outside the campaign period and was ignored.');
  const lastChanceStart = addDays(ev, -Math.min(10, Math.max(3, Math.round(lead * 0.12))));
  phases.push({ name: 'Build', start: toISODate(addDays(announceEnd, 1)), end: toISODate(addDays(lastChanceStart, -1)), goal: 'Share programme highlights, speakers and practical details.' });
  phases.push({ name: 'Last chance', start: toISODate(lastChanceStart), end: toISODate(addDays(ev, -4)), goal: 'Drive final bookings with urgency.' });
  phases.push({ name: 'Event week', start: toISODate(addDays(ev, -3)), end: toISODate(ev), goal: 'Reduce no-shows and share practical information.' });
  phases.push({ name: 'Follow-up', start: toISODate(addDays(ev, 1)), end: toISODate(addDays(ev, 7)), goal: 'Thank attendees and collect feedback.' });

  const evLabel = dateLabel(i.eventDate);
  const acts: CampaignActivity[] = [];
  const social: Channel[] = ['instagram', 'facebook', 'linkedin', 'x', 'tiktok'];
  for (const ph of phases) {
    const s = parseISODate(ph.start)!;
    const e = parseISODate(ph.end)!;
    const len = Math.max(0, daysBetween(s, e));
    for (const ch of i.channels) {
      // Frequency rules per channel type and phase.
      let dates: Date[] = [];
      if (ch === 'email') dates = ph.name === 'Build' ? [addDays(s, Math.round(len / 2))] : [s];
      else if (social.includes(ch)) {
        const every = ph.name === 'Build' ? 7 : 3;
        for (let d = 0; d <= len; d += every) dates.push(addDays(s, d));
      } else if (ch === 'paid_social' || ch === 'search_ads') {
        if (ph.name === 'Follow-up' || ph.name === 'Event week') continue;
        dates = [s];
      } else if (ch === 'press') {
        if (ph.name === 'Announce') dates = [s];
        else if (ph.name === 'Event week') dates = [s];
        else continue;
      } else if (ch === 'partners') {
        if (ph.name === 'Announce' || ph.name === 'Last chance') dates = [s];
        else continue;
      } else if (ch === 'print') {
        if (ph.name === 'Announce') dates = [addDays(s, 2)];
        else continue;
      }
      if (ch === 'email' && ph.name === 'Follow-up') dates = [addDays(s, 1)];
      for (const d of dates) {
        const title =
          ch === 'email'
            ? `${ph.name} email`
            : ch === 'paid_social' || ch === 'search_ads'
              ? `${ph.name === 'Announce' ? 'Start' : 'Refresh'} ${CHANNEL_LABEL[ch].toLowerCase()} — ${ph.name.toLowerCase()} message`
              : ch === 'press'
                ? ph.name === 'Announce' ? 'Send press release' : 'Invite press/media to attend'
                : ch === 'partners'
                  ? ph.name === 'Announce' ? 'Ask partners to share the event' : 'Send partners a last-chance message'
                  : ch === 'print'
                    ? 'Distribute posters and flyers'
                    : `${CHANNEL_LABEL[ch]} post — ${ph.name.toLowerCase()}`;
        acts.push({ date: toISODate(d), phase: ph.name, channel: ch, title, copy: buildCopy(i, ph.name, ch, evLabel) });
      }
    }
  }
  acts.sort((a, b) => a.date.localeCompare(b.date) || a.channel.localeCompare(b.channel));

  const totalWeight = i.channels.reduce((a, c) => a + BUDGET_WEIGHT[c], 0);
  const budget = i.channels.map((c) => ({
    channel: c,
    share: (BUDGET_WEIGHT[c] / totalWeight) * 100,
    amount: (n(i.budget) * BUDGET_WEIGHT[c]) / totalWeight,
  }));
  return { valid: true, phases, activities: acts, budget, warnings };
}
