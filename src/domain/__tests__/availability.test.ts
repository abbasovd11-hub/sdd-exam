import { describe, expect, it } from 'vitest';
import { serviceCatalog } from '../../data/serviceCatalog';
import type { Booking, Box } from '../../types/booking';
import type { ServiceId } from '../../types/service';
import { generateAvailableSlots } from '../availability';
import { makeBooking } from './fixtures';

function localDate(
  year: number,
  month: number,
  day: number,
  hour = 12,
  minute = 0,
): Date {
  return new Date(year, month, day, hour, minute);
}

function generateSlots(
  date: Date,
  now: Date,
  options: {
    serviceId?: ServiceId;
    waxSelected?: boolean;
    bookings?: Booking[];
  } = {},
) {
  return generateAvailableSlots({
    date,
    now,
    serviceId: options.serviceId ?? 'express',
    waxSelected: options.waxSelected ?? false,
    bookings: options.bookings ?? [],
    catalog: serviceCatalog,
  });
}

function formatLocalTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(
    date.getMinutes(),
  ).padStart(2, '0')}`;
}

describe('generateAvailableSlots', () => {
  it('generates slots from 09:00 at 20-minute intervals and permits ending at 21:00', () => {
    const slots = generateSlots(
      localDate(2026, 11, 18),
      localDate(2026, 11, 17, 8),
    );
    const uniqueStarts = [
      ...new Set(slots.map((slot) => slot.startsAt.getTime())),
    ].sort((first, second) => first - second);
    const times = uniqueStarts.map((timestamp) =>
      formatLocalTime(new Date(timestamp)),
    );

    expect(times[0]).toBe('09:00');
    expect(times[times.length - 1]).toBe('20:40');
    expect(times).toHaveLength(36);
    expect(
      times.every((_, index) => {
        if (index === 0) {
          return true;
        }

        const previous = uniqueStarts[index - 1];
        const current = uniqueStarts[index];
        return current - previous === 20 * 60 * 1000;
      }),
    ).toBe(true);
    expect(times).not.toContain('21:00');
  });

  it('enforces the inclusive +1-hour and +7-day start-time limits', () => {
    const date = localDate(2026, 11, 18);
    const exactlyOneHour = generateSlots(
      date,
      localDate(2026, 11, 18, 8),
    );
    const moreThanOneHour = generateSlots(
      date,
      localDate(2026, 11, 18, 8, 1),
    );

    expect(
      exactlyOneHour.some(
        (slot) => formatLocalTime(slot.startsAt) === '09:00',
      ),
    ).toBe(true);
    expect(
      moreThanOneHour.some(
        (slot) => formatLocalTime(slot.startsAt) === '09:00',
      ),
    ).toBe(false);
    expect(
      moreThanOneHour.some(
        (slot) => formatLocalTime(slot.startsAt) === '09:20',
      ),
    ).toBe(true);

    const exactlySevenDays = generateSlots(
      localDate(2026, 11, 23),
      localDate(2026, 11, 16, 9),
    );
    const afterSevenDays = generateSlots(
      localDate(2026, 11, 24),
      localDate(2026, 11, 16, 9),
    );

    expect(
      exactlySevenDays.some(
        (slot) => formatLocalTime(slot.startsAt) === '09:00',
      ),
    ).toBe(true);
    expect(afterSevenDays).toHaveLength(0);
  });

  it('includes wax duration when checking the 21:00 closing time', () => {
    const date = localDate(2026, 11, 18);
    const now = localDate(2026, 11, 17, 8);
    const withoutWax = generateSlots(date, now, {
      serviceId: 'complex',
    });
    const withWax = generateSlots(date, now, {
      serviceId: 'complex',
      waxSelected: true,
    });

    expect(
      withoutWax.some(
        (slot) =>
          formatLocalTime(slot.startsAt) === '20:00' &&
          slot.box === 'Бокс 1',
      ),
    ).toBe(true);
    expect(
      withWax.some(
        (slot) =>
          formatLocalTime(slot.startsAt) === '20:00' &&
          slot.box === 'Бокс 1',
      ),
    ).toBe(false);
    expect(
      withWax.some(
        (slot) =>
          formatLocalTime(slot.startsAt) === '19:40' &&
          slot.box === 'Бокс 1',
      ),
    ).toBe(true);
  });

  it('offers both free boxes on regular days and only Box 1 on Tuesdays', () => {
    const now = localDate(2026, 11, 21, 8);
    const regularDaySlots = generateSlots(
      localDate(2026, 11, 23),
      now,
    );
    const tuesdaySlots = generateSlots(
      localDate(2026, 11, 22),
      now,
    );
    const regularDayBoxes = new Set(
      regularDaySlots
        .filter((slot) => formatLocalTime(slot.startsAt) === '09:00')
        .map((slot) => slot.box),
    );
    const tuesdayBoxes = new Set(
      tuesdaySlots
        .filter((slot) => formatLocalTime(slot.startsAt) === '09:00')
        .map((slot) => slot.box),
    );

    expect(regularDayBoxes).toEqual(new Set<Box>(['Бокс 1', 'Бокс 2']));
    expect(tuesdayBoxes).toEqual(new Set<Box>(['Бокс 1']));
    expect(tuesdaySlots.some((slot) => slot.box === 'Бокс 2')).toBe(false);
  });

  it('keeps the other box available when one box is occupied and respects interval boundaries', () => {
    const startsAt = localDate(2026, 11, 18, 9);
    const occupiedBooking = makeBooking({
      startsAt: startsAt.toISOString(),
      box: 'Бокс 1',
    });
    const slots = generateSlots(
      localDate(2026, 11, 18),
      localDate(2026, 11, 17, 8),
      {
        serviceId: 'complex',
        waxSelected: true,
        bookings: [occupiedBooking],
      },
    );
    const nineOClockBoxes = slots
      .filter((slot) => formatLocalTime(slot.startsAt) === '09:00')
      .map((slot) => slot.box);
    const nineTwentyBoxes = slots
      .filter((slot) => formatLocalTime(slot.startsAt) === '09:20')
      .map((slot) => slot.box);

    expect(nineOClockBoxes).toEqual(['Бокс 2']);
    expect(nineTwentyBoxes).toEqual(['Бокс 1', 'Бокс 2']);
  });

  it('omits a time when both boxes are occupied and ignores non-active bookings', () => {
    const startsAt = localDate(2026, 11, 18, 9).toISOString();
    const bookings = [
      makeBooking({
        id: 'planned-box-1',
        startsAt,
        box: 'Бокс 1',
        status: 'запланирована',
      }),
      makeBooking({
        id: 'in-progress-box-2',
        startsAt,
        box: 'Бокс 2',
        status: 'в работе',
      }),
    ];
    const slots = generateSlots(
      localDate(2026, 11, 18),
      localDate(2026, 11, 17, 8),
      { bookings },
    );

    expect(
      slots.some((slot) => formatLocalTime(slot.startsAt) === '09:00'),
    ).toBe(false);

    const releasedBookings = [
      ...bookings.map((booking) => ({
        ...booking,
        status: 'отменена' as const,
      })),
    ];
    const releasedSlots = generateSlots(
      localDate(2026, 11, 18),
      localDate(2026, 11, 17, 8),
      { bookings: releasedBookings },
    );

    expect(
      releasedSlots.filter(
        (slot) => formatLocalTime(slot.startsAt) === '09:00',
      ),
    ).toHaveLength(2);
  });
});
