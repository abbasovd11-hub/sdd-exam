import initialBookings from './bookings.json';
import type { Booking } from '../types/booking';

const STORAGE_KEY = 'bookings';
const serviceIds = new Set<string>(['express', 'complex', 'dry-cleaning']);
const carClasses = new Set<string>(['легковая', 'кроссовер', 'минивэн']);
const boxes = new Set<string>(['Бокс 1', 'Бокс 2']);
const bookingStatuses = new Set<string>([
  'запланирована',
  'в работе',
  'готово',
  'не приехал',
  'отменена',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isBooking(value: unknown): value is Booking {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.serviceId === 'string' &&
    serviceIds.has(value.serviceId) &&
    typeof value.carClass === 'string' &&
    carClasses.has(value.carClass) &&
    typeof value.wax === 'boolean' &&
    typeof value.startsAt === 'string' &&
    !Number.isNaN(new Date(value.startsAt).getTime()) &&
    typeof value.box === 'string' &&
    boxes.has(value.box) &&
    typeof value.customerName === 'string' &&
    typeof value.phone === 'string' &&
    typeof value.licensePlate === 'string' &&
    typeof value.price === 'number' &&
    typeof value.status === 'string' &&
    bookingStatuses.has(value.status)
  );
}

export function loadBookings(): Booking[] {
  const storedBookings = window.localStorage.getItem(STORAGE_KEY);

  if (storedBookings === null) {
    return initialBookings;
  }

  const parsedBookings: unknown = JSON.parse(storedBookings);

  if (
    !Array.isArray(parsedBookings) ||
    !parsedBookings.every(isBooking)
  ) {
    throw new Error('Сохранённые записи содержат данные неверного формата');
  }

  return parsedBookings;
}

export function saveBookings(bookings: Booking[]): void {
  if (!bookings.every(isBooking)) {
    throw new Error('Нельзя сохранить записи неверного формата');
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
}
