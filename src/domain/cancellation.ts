import type { Booking } from '../types/booking';

const CANCELLATION_CUTOFF_MILLISECONDS = 2 * 60 * 60 * 1000;

export type CancellationEligibility =
  | { canCancel: true; reason: null }
  | { canCancel: false; reason: string };

export function getCancellationEligibility(
  booking: Booking,
  now: Date = new Date(),
): CancellationEligibility {
  if (Number.isNaN(now.getTime())) {
    throw new RangeError('Текущее время некорректно');
  }

  if (booking.status !== 'запланирована') {
    return {
      canCancel: false,
      reason: 'Отменить можно только запланированную запись.',
    };
  }

  const startsAt = new Date(booking.startsAt).getTime();

  if (Number.isNaN(startsAt)) {
    throw new Error(`У записи "${booking.id}" некорректное время начала`);
  }

  if (startsAt - now.getTime() < CANCELLATION_CUTOFF_MILLISECONDS) {
    return {
      canCancel: false,
      reason: 'До начала осталось меньше 2 часов — отмена недоступна.',
    };
  }

  return { canCancel: true, reason: null };
}

export function cancelBooking(
  booking: Booking,
  now: Date = new Date(),
): Booking {
  const eligibility = getCancellationEligibility(booking, now);

  if (!eligibility.canCancel) {
    throw new Error(eligibility.reason);
  }

  return { ...booking, status: 'отменена' };
}
