import type { Booking } from '../types/booking';

export interface BookingFormValues {
  customerName: string;
  phone: string;
  licensePlate: string;
}

export type BookingFormErrors = Partial<
  Record<keyof BookingFormValues, string>
>;

export interface BookingFormValidationResult {
  normalizedValues: BookingFormValues;
  errors: BookingFormErrors;
  isValid: boolean;
}

const LICENSE_PLATE_PATTERN = /^[\p{L}\p{Nd}]{6,9}$/u;
const ACTIVE_BOOKING_STATUSES = new Set(['запланирована', 'в работе']);

export function normalizeLicensePlate(licensePlate: string): string {
  return licensePlate.replace(/[\s-]/g, '').toUpperCase();
}

export function validateBookingForm(
  values: BookingFormValues,
  bookings: Booking[],
): BookingFormValidationResult {
  const normalizedValues: BookingFormValues = {
    customerName: values.customerName.trim(),
    phone: values.phone.trim(),
    licensePlate: normalizeLicensePlate(values.licensePlate),
  };
  const errors: BookingFormErrors = {};

  if (!normalizedValues.customerName) {
    errors.customerName = 'Введите имя.';
  }

  if (!normalizedValues.phone) {
    errors.phone = 'Введите телефон.';
  }

  if (!LICENSE_PLATE_PATTERN.test(normalizedValues.licensePlate)) {
    errors.licensePlate =
      'Госномер должен содержать от 6 до 9 букв или цифр.';
  } else {
    const hasActiveBooking = bookings.some(
      (booking) =>
        ACTIVE_BOOKING_STATUSES.has(booking.status) &&
        normalizeLicensePlate(booking.licensePlate) ===
          normalizedValues.licensePlate,
    );

    if (hasActiveBooking) {
      errors.licensePlate =
        'На этот госномер уже есть активная запись (запланирована или в работе).';
    }
  }

  return {
    normalizedValues,
    errors,
    isValid: Object.keys(errors).length === 0,
  };
}
