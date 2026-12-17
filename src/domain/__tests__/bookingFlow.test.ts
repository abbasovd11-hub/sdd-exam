import { describe, expect, it } from 'vitest';
import { serviceCatalog } from '../../data/serviceCatalog';
import type { Booking } from '../../types/booking';
import { generateAvailableSlots } from '../availability';
import { cancelBooking } from '../cancellation';
import { validateBookingForm } from '../bookingValidation';
import { completeBooking, startBooking } from '../washer';

describe('booking lifecycle scenario', () => {
  it('validates, reserves the selected box, and releases it after cancellation', () => {
    const now = new Date(2026, 11, 17, 8);
    const startsAt = new Date(2026, 11, 18, 9);
    const date = new Date(2026, 11, 18, 12);
    const selectedSlot = generateAvailableSlots({
      date,
      now,
      serviceId: 'complex',
      waxSelected: true,
      bookings: [],
      catalog: serviceCatalog,
    }).find(
      (slot) =>
        slot.startsAt.getTime() === startsAt.getTime() &&
        slot.box === 'Бокс 2',
    );

    expect(selectedSlot).toBeDefined();
    if (!selectedSlot) {
      throw new Error('Ожидался свободный слот в Боксе 2');
    }

    const formValidation = validateBookingForm(
      {
        customerName: 'Тестовый клиент',
        phone: '+77000000000',
        licensePlate: 'ab-123 cd',
      },
      [],
    );

    expect(formValidation.isValid).toBe(true);

    const booking: Booking = {
      id: 'scenario-booking',
      serviceId: 'complex',
      carClass: 'кроссовер',
      wax: true,
      startsAt: selectedSlot.startsAt.toISOString(),
      box: selectedSlot.box,
      customerName: formValidation.normalizedValues.customerName,
      phone: formValidation.normalizedValues.phone,
      licensePlate: formValidation.normalizedValues.licensePlate,
      price: 13_200,
      status: 'запланирована',
    };

    const reservedSlots = generateAvailableSlots({
      date,
      now,
      serviceId: 'complex',
      waxSelected: true,
      bookings: [booking],
      catalog: serviceCatalog,
    });

    expect(
      reservedSlots.some(
        (slot) =>
          slot.startsAt.getTime() === startsAt.getTime() &&
          slot.box === 'Бокс 2',
      ),
    ).toBe(false);
    expect(
      reservedSlots.some(
        (slot) =>
          slot.startsAt.getTime() === startsAt.getTime() &&
          slot.box === 'Бокс 1',
      ),
    ).toBe(true);
    expect(
      validateBookingForm(
        { ...formValidation.normalizedValues },
        [booking],
      ).isValid,
    ).toBe(false);

    const cancelled = cancelBooking(
      booking,
      new Date(startsAt.getTime() - 2 * 60 * 60 * 1000),
    );
    const availableAgain = generateAvailableSlots({
      date,
      now,
      serviceId: 'complex',
      waxSelected: true,
      bookings: [cancelled],
      catalog: serviceCatalog,
    });

    expect(cancelled.status).toBe('отменена');
    expect(
      availableAgain.some(
        (slot) =>
          slot.startsAt.getTime() === startsAt.getTime() &&
          slot.box === 'Бокс 2',
      ),
    ).toBe(true);
    expect(validateBookingForm(formValidation.normalizedValues, [cancelled]).isValid)
      .toBe(true);
  });

  it('moves a booking through the washer lifecycle and frees its box at completion', () => {
    const now = new Date(2026, 11, 17, 8);
    const date = new Date(2026, 11, 18, 12);
    const booking: Booking = {
      id: 'washer-flow',
      serviceId: 'express',
      carClass: 'легковая',
      wax: false,
      startsAt: new Date(2026, 11, 18, 9).toISOString(),
      box: 'Бокс 1',
      customerName: 'Клиент',
      phone: '+77000000000',
      licensePlate: 'ABC123',
      price: 3000,
      status: 'запланирована',
    };
    const inProgress = startBooking(booking);
    const done = completeBooking(inProgress);
    const slotsAfterCompletion = generateAvailableSlots({
      date,
      now,
      serviceId: 'express',
      waxSelected: false,
      bookings: [done],
      catalog: serviceCatalog,
    });

    expect(done.status).toBe('готово');
    expect(
      slotsAfterCompletion.some(
        (slot) =>
          slot.startsAt.getTime() ===
            new Date(2026, 11, 18, 9).getTime() &&
          slot.box === 'Бокс 1',
      ),
    ).toBe(true);
  });
});
