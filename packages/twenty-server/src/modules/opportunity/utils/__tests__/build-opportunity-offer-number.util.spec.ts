import {
  buildOpportunityOfferNumber,
  buildWorkspaceMemberInitials,
} from 'src/modules/opportunity/utils/build-opportunity-offer-number.util';

describe('buildWorkspaceMemberInitials', () => {
  it('uses the first latin letter of the first and last name', () => {
    expect(
      buildWorkspaceMemberInitials({
        firstName: 'Élodie',
        lastName: 'Martin',
      }),
    ).toBe('EM');
  });

  it('returns undefined when the name has no letters', () => {
    expect(
      buildWorkspaceMemberInitials({ firstName: ' ', lastName: '-' }),
    ).toBeUndefined();
    expect(buildWorkspaceMemberInitials(null)).toBeUndefined();
  });
});

describe('buildOpportunityOfferNumber', () => {
  it('formats the ISO week-year, week, initials and sequence', () => {
    expect(
      buildOpportunityOfferNumber({
        date: new Date(2026, 9, 9),
        initials: 'JG',
        sequence: 100,
      }),
    ).toBe('2641-JG-100');
  });

  it('pads single-digit weeks', () => {
    expect(
      buildOpportunityOfferNumber({
        date: new Date(2026, 0, 1),
        initials: 'PN',
        sequence: 105,
      }),
    ).toBe('2601-PN-105');
  });

  it('uses the ISO week-year at the start of January', () => {
    expect(
      buildOpportunityOfferNumber({
        date: new Date(2027, 0, 1),
        initials: 'PN',
        sequence: 100,
      }),
    ).toBe('2653-PN-100');
  });
});
