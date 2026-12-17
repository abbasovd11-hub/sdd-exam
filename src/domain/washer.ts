import type { Booking } from '../types/booking';

const NO_SHOW_DELAY_MILLISECONDS = 15 * 60 * 1000;
const MINUTE_IN_MILLISECONDS = 60 * 1000;

export interface WasherActionEligibility {
  canStart: boolean;
  canComplete: boolean;
  canMarkNoShow: boolean;
  noShowReason: string | null;
}

function getStartTime(booking: Booking): number {
  const startsAt = new Date(booking.startsAt).getTime();

  if (Number.isNaN(startsAt)) {
    throw new Error(`У записи "${booking.id}" некорректное время начала`);
  }

  return startsAt;
}

export function getBookingsForToday(
  bookings: Booking[],
  now: Date = new Date(),
): Booking[] {
  if (Number.isNaN(now.getTime())) {
    throw new RangeError('Текущая дата некорректна');
  }

  const dayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  const nextDayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
  ).getTime();

  return bookings.filter((booking) => {
    const startsAt = getStartTime(booking);
    return startsAt >= dayStart && startsAt < nextDayStart;
  });
}

export function getWasherActionEligibility(
  booking: Booking,
  now: Date = new Date(),
): WasherActionEligibility {
  if (Number.isNaN(now.getTime())) {
    throw new RangeError('Текущее время некорректно');
  }

  const canStart = booking.status === 'запланирована';
  const canComplete = booking.status === 'в работе';

  if (!canStart) {
    return {
      canStart,
      canComplete,
      canMarkNoShow: false,
      noShowReason: null,
    };
  }

  const noShowAvailableAt = getStartTime(booking) + NO_SHOW_DELAY_MILLISECONDS;
  const remainingMilliseconds = noShowAvailableAt - now.getTime();

  if (remainingMilliseconds > 0) {
    const remainingMinutes = Math.ceil(
      remainingMilliseconds / MINUTE_IN_MILLISECONDS,
    );

    return {
      canStart,
      canComplete,
      canMarkNoShow: false,
      noShowReason: `«Не приехал» станет доступно через ${remainingMinutes} мин. после начала.`,
    };
  }

  return {
    canStart,
    canComplete,
    canMarkNoShow: true,
    noShowReason: null,
  };
}

export function startBooking(booking: Booking): Booking {
  if (booking.status !== 'запланирована') {
    throw new Error('Начать можно только запланированную запись.');
  }

  return { ...booking, status: 'в работе' };
}

export function completeBooking(booking: Booking): Booking {
  if (booking.status !== 'в работе') {
    throw new Error('Готово можно отметить только для записи в работе.');
  }

  return { ...booking, status: 'готово' };
}

export function markBookingNoShow(
  booking: Booking,
  now: Date = new Date(),
): Booking {
  const eligibility = getWasherActionEligibility(booking, now);

  if (!eligibility.canMarkNoShow) {
    throw new Error(
      eligibility.noShowReason ??
        '«Не приехал» можно отметить только для запланированной записи.',
    );
  }

  return { ...booking, status: 'не приехал' };
}
