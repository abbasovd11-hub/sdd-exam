import type { Booking, Box } from '../types/booking';
import type { ServiceCatalog, ServiceId } from '../types/service';
import { calculateServiceDuration } from './pricing';

const MINUTE_IN_MILLISECONDS = 60_000;
const OPENING_HOUR = 9;
const CLOSING_HOUR = 21;
const SLOT_STEP_MINUTES = 20;

type SlotServiceCatalog = Pick<ServiceCatalog, 'services' | 'wax'>;

export interface AvailableSlot {
  startsAt: Date;
  box: Box;
}

export interface SlotGenerationOptions {
  date: Date;
  now: Date;
  serviceId: ServiceId;
  waxSelected: boolean;
  bookings: Booking[];
  catalog: SlotServiceCatalog;
}

interface BookingInterval {
  box: Box;
  startsAt: number;
  endsAt: number;
}

function findService(
  catalog: SlotServiceCatalog,
  serviceId: ServiceId,
) {
  const service = catalog.services.find((item) => item.id === serviceId);

  if (!service) {
    throw new Error(`В каталоге отсутствует услуга с id "${serviceId}"`);
  }

  return service;
}

function getActiveBookingIntervals(
  bookings: Booking[],
  catalog: SlotServiceCatalog,
): BookingInterval[] {
  return bookings.flatMap((booking) => {
    if (
      booking.status !== 'запланирована' &&
      booking.status !== 'в работе'
    ) {
      return [];
    }

    const startsAt = new Date(booking.startsAt).getTime();

    if (Number.isNaN(startsAt)) {
      throw new Error(`У записи "${booking.id}" некорректное время начала`);
    }

    const service = findService(catalog, booking.serviceId);
    const durationMinutes = calculateServiceDuration(
      service,
      booking.wax,
      catalog.wax,
    );

    return [
      {
        box: booking.box,
        startsAt,
        endsAt: startsAt + durationMinutes * MINUTE_IN_MILLISECONDS,
      },
    ];
  });
}

function overlaps(
  startsAt: number,
  endsAt: number,
  interval: BookingInterval,
): boolean {
  return startsAt < interval.endsAt && endsAt > interval.startsAt;
}

export function generateAvailableSlots({
  date,
  now,
  serviceId,
  waxSelected,
  bookings,
  catalog,
}: SlotGenerationOptions): AvailableSlot[] {
  if (Number.isNaN(date.getTime()) || Number.isNaN(now.getTime())) {
    throw new RangeError('Дата слота или текущее время некорректны');
  }

  const service = findService(catalog, serviceId);
  const durationMinutes = calculateServiceDuration(
    service,
    waxSelected,
    catalog.wax,
  );
  const closingTime = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    CLOSING_HOUR,
  ).getTime();
  const earliestStart =
    now.getTime() + 60 * MINUTE_IN_MILLISECONDS;
  const latestStart =
    now.getTime() + 7 * 24 * 60 * MINUTE_IN_MILLISECONDS;
  const activeBookingIntervals = getActiveBookingIntervals(bookings, catalog);
  const slots: AvailableSlot[] = [];

  for (
    let minutesFromMidnight = OPENING_HOUR * 60;
    minutesFromMidnight <= CLOSING_HOUR * 60;
    minutesFromMidnight += SLOT_STEP_MINUTES
  ) {
    const startsAt = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      Math.floor(minutesFromMidnight / 60),
      minutesFromMidnight % 60,
    );
    const startsAtTimestamp = startsAt.getTime();
    const endsAtTimestamp =
      startsAtTimestamp + durationMinutes * MINUTE_IN_MILLISECONDS;

    if (
      startsAtTimestamp < earliestStart ||
      startsAtTimestamp > latestStart ||
      endsAtTimestamp > closingTime
    ) {
      continue;
    }

    const availableBoxes: Box[] =
      startsAt.getDay() === 2 ? ['Бокс 1'] : ['Бокс 1', 'Бокс 2'];
    const box = availableBoxes.find(
      (candidateBox) =>
        !activeBookingIntervals.some(
          (interval) =>
            interval.box === candidateBox &&
            overlaps(startsAtTimestamp, endsAtTimestamp, interval),
        ),
    );

    if (box) {
      slots.push({ startsAt, box });
    }
  }

  return slots;
}
