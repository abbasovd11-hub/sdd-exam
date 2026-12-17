import { describe, expect, it } from 'vitest';
import {
  completeBooking,
  getBookingsForToday,
  getWasherActionEligibility,
  markBookingNoShow,
  startBooking,
} from '../washer';
import { makeBooking } from './fixtures';

describe('washer status lifecycle', () => {
  const startsAt = new Date(2026, 11, 18, 12);

  it('permits planned → in progress → done and rejects invalid transitions', () => {
    const planned = makeBooking({ startsAt: startsAt.toISOString() });
    const inProgress = startBooking(planned);

    expect(inProgress.status).toBe('в работе');
    expect(completeBooking(inProgress).status).toBe('готово');
    expect(() => startBooking(inProgress)).toThrow(
      'Начать можно только запланированную запись.',
    );
    expect(() => completeBooking(planned)).toThrow(
      'Готово можно отметить только для записи в работе.',
    );
  });

  it('enables no-show at exactly 15 minutes and blocks it before that point', () => {
    const planned = makeBooking({ startsAt: startsAt.toISOString() });
    const beforeThreshold = new Date(startsAt.getTime() + 15 * 60_000 - 1);
    const atThreshold = new Date(startsAt.getTime() + 15 * 60_000);

    expect(
      getWasherActionEligibility(planned, beforeThreshold).canMarkNoShow,
    ).toBe(false);
    expect(
      getWasherActionEligibility(planned, beforeThreshold).noShowReason,
    ).toContain('через 1 мин.');
    expect(
      getWasherActionEligibility(planned, atThreshold).canMarkNoShow,
    ).toBe(true);
    expect(markBookingNoShow(planned, atThreshold).status).toBe('не приехал');
    expect(() => markBookingNoShow(planned, beforeThreshold)).toThrow(
      '«Не приехал» станет доступно через 1 мин. после начала.',
    );
  });

  it('does not allow no-show for a booking that is not planned', () => {
    const inProgress = makeBooking({
      startsAt: startsAt.toISOString(),
      status: 'в работе',
    });

    expect(
      getWasherActionEligibility(
        inProgress,
        new Date(startsAt.getTime() + 15 * 60_000),
      ).canMarkNoShow,
    ).toBe(false);
    expect(() =>
      markBookingNoShow(
        inProgress,
        new Date(startsAt.getTime() + 15 * 60_000),
      ),
    ).toThrow('«Не приехал» можно отметить только для запланированной записи.');
  });

  it('returns only bookings whose start time falls on the current local day', () => {
    const todayBooking = makeBooking({ startsAt: startsAt.toISOString() });
    const yesterdayBooking = makeBooking({
      id: 'yesterday',
      startsAt: new Date(2026, 11, 17, 23, 59).toISOString(),
    });
    const tomorrowBooking = makeBooking({
      id: 'tomorrow',
      startsAt: new Date(2026, 11, 19, 0, 0).toISOString(),
    });

    expect(
      getBookingsForToday(
        [todayBooking, yesterdayBooking, tomorrowBooking],
        new Date(2026, 11, 18, 8),
      ).map((booking) => booking.id),
    ).toEqual(['booking-1']);
  });
});
