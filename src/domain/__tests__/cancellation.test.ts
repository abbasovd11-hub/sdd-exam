import { describe, expect, it } from 'vitest';
import {
  cancelBooking,
  getCancellationEligibility,
} from '../cancellation';
import { makeBooking } from './fixtures';

describe('booking cancellation', () => {
  const startsAt = new Date(2026, 11, 18, 12);

  it('allows cancellation exactly two hours before start', () => {
    const booking = makeBooking({ startsAt: startsAt.toISOString() });
    const now = new Date(2026, 11, 18, 10);

    expect(getCancellationEligibility(booking, now)).toEqual({
      canCancel: true,
      reason: null,
    });
    expect(cancelBooking(booking, now).status).toBe('отменена');
    expect(booking.status).toBe('запланирована');
  });

  it('rejects cancellation with less than two hours remaining', () => {
    const booking = makeBooking({ startsAt: startsAt.toISOString() });
    const now = new Date(2026, 11, 18, 10, 0, 1);
    const eligibility = getCancellationEligibility(booking, now);

    expect(eligibility.canCancel).toBe(false);
    expect(eligibility.reason).toContain('меньше 2 часов');
    expect(() => cancelBooking(booking, now)).toThrow(
      'До начала осталось меньше 2 часов — отмена недоступна.',
    );
  });

  it('allows cancellation earlier than the two-hour cutoff', () => {
    const booking = makeBooking({ startsAt: startsAt.toISOString() });

    expect(
      getCancellationEligibility(
        booking,
        new Date(2026, 11, 18, 9, 59, 59),
      ).canCancel,
    ).toBe(true);
  });

  it('allows cancellation only from planned status', () => {
    const booking = makeBooking({
      startsAt: startsAt.toISOString(),
      status: 'в работе',
    });

    expect(getCancellationEligibility(booking, new Date(2026, 11, 18, 9)).canCancel)
      .toBe(false);
    expect(() => cancelBooking(booking, new Date(2026, 11, 18, 9))).toThrow(
      'Отменить можно только запланированную запись.',
    );
  });
});
