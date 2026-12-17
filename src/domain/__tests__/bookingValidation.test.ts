import { describe, expect, it } from 'vitest';
import type { BookingStatus } from '../../types/booking';
import {
  normalizeLicensePlate,
  validateBookingForm,
} from '../bookingValidation';
import { makeBooking } from './fixtures';

const validForm = {
  customerName: ' Клиент ',
  phone: ' +77000000000 ',
  licensePlate: 'ab-123 cd',
};

describe('booking form validation', () => {
  it('normalizes license plates by removing whitespace and hyphens and uppercasing', () => {
    expect(normalizeLicensePlate(' ab-123 cd ')).toBe('AB123CD');

    const result = validateBookingForm(validForm, []);
    expect(result.isValid).toBe(true);
    expect(result.normalizedValues).toEqual({
      customerName: 'Клиент',
      phone: '+77000000000',
      licensePlate: 'AB123CD',
    });
  });

  it('accepts license plates with 6–9 letters and digits and rejects invalid lengths or symbols', () => {
    for (const licensePlate of ['ABC123', 'ABCD12345']) {
      expect(
        validateBookingForm({ ...validForm, licensePlate }, []).isValid,
      ).toBe(true);
    }

    for (const licensePlate of ['ABC12', 'ABC1234567', 'ABC-12!']) {
      expect(
        validateBookingForm({ ...validForm, licensePlate }, []).errors
          .licensePlate,
      ).toBe('Госномер должен содержать от 6 до 9 букв или цифр.');
    }
  });

  it('requires a customer name, phone, and license plate', () => {
    const result = validateBookingForm(
      { customerName: ' ', phone: '', licensePlate: '' },
      [],
    );

    expect(result.isValid).toBe(false);
    expect(result.errors.customerName).toBe('Введите имя.');
    expect(result.errors.phone).toBe('Введите телефон.');
    expect(result.errors.licensePlate).toBe(
      'Госномер должен содержать от 6 до 9 букв или цифр.',
    );
  });

  it.each(['запланирована', 'в работе'] satisfies BookingStatus[])(
    'rejects a second active booking when the normalized plate matches (%s)',
    (status) => {
      const existingBooking = makeBooking({
        licensePlate: 'AB-123 CD',
        status,
      });
      const result = validateBookingForm(validForm, [existingBooking]);

      expect(result.isValid).toBe(false);
      expect(result.errors.licensePlate).toContain(
        'уже есть активная запись',
      );
    },
  );

  it('allows a new booking when matching records are no longer active', () => {
    const nonActiveStatuses: BookingStatus[] = [
      'готово',
      'отменена',
      'не приехал',
    ];

    for (const status of nonActiveStatuses) {
      const result = validateBookingForm(validForm, [
        makeBooking({ licensePlate: 'AB-123 CD', status }),
      ]);

      expect(result.isValid).toBe(true);
      expect(result.errors.licensePlate).toBeUndefined();
    }
  });
});
