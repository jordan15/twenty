import { getISOWeek, getISOWeekYear } from 'date-fns';
import { isDefined } from 'twenty-shared/utils';

const firstLatinLetter = (value: string): string => {
  const match = value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .match(/[A-Za-z]/);

  return match?.[0]?.toUpperCase() ?? '';
};

export const buildWorkspaceMemberInitials = (
  name:
    | { firstName?: string | null; lastName?: string | null }
    | null
    | undefined,
): string | undefined => {
  if (!isDefined(name)) {
    return undefined;
  }

  const initials = `${firstLatinLetter(name.firstName ?? '')}${firstLatinLetter(name.lastName ?? '')}`;

  return initials.length > 0 ? initials : undefined;
};

// ISO week-year, so YY stays aligned with WW across the new year.
export const getOpportunityOfferNumberYearPrefix = (date: Date): string =>
  String(getISOWeekYear(date) % 100).padStart(2, '0');

export const buildOpportunityOfferNumber = ({
  date,
  initials,
  sequence,
}: {
  date: Date;
  initials: string;
  sequence: number;
}): string => {
  const week = String(getISOWeek(date)).padStart(2, '0');

  return `${getOpportunityOfferNumberYearPrefix(date)}${week}-${initials}-${sequence}`;
};
