import type { Booking } from '../../types/booking';

export const bookingFixture: Booking = {
  id: 'booking-1',
  serviceId: 'express',
  carClass: 'легковая',
  wax: false,
  startsAt: '2026-12-18T06:00:00.000Z',
  box: 'Бокс 1',
  customerName: 'Клиент',
  phone: '+77000000000',
  licensePlate: 'ABC123',
  price: 3000,
  status: 'запланирована',
};

export function makeBooking(overrides: Partial<Booking> = {}): Booking {
  return { ...bookingFixture, ...overrides };
}
