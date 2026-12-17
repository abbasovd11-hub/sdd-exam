import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  Link,
  useLocation,
  useSearchParams,
} from 'react-router-dom';
import { loadBookings, saveBookings } from '../data/bookingStorage';
import { serviceCatalog } from '../data/serviceCatalog';
import {
  calculateServiceDuration,
  calculateServicePrice,
} from '../domain/pricing';
import { generateAvailableSlots } from '../domain/availability';
import {
  validateBookingForm,
  type BookingFormErrors,
  type BookingFormValues,
} from '../domain/bookingValidation';
import type { Booking, Box } from '../types/booking';
import type { CarClass } from '../types/vehicle';
import type { ServiceId } from '../types/service';
import './CheckoutPage.css';

interface CheckoutSelection {
  serviceId: ServiceId;
  carClass: CarClass;
  wax: boolean;
  startsAt: string;
  box: Box;
}

const carClasses = new Set<string>(['легковая', 'кроссовер', 'минивэн']);
const boxes = new Set<string>(['Бокс 1', 'Бокс 2']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isCheckoutSelection(value: unknown): value is CheckoutSelection {
  return (
    isRecord(value) &&
    typeof value.serviceId === 'string' &&
    serviceCatalog.services.some(
      (service) =>
        service.id === value.serviceId && service.onlineBookingAvailable,
    ) &&
    typeof value.carClass === 'string' &&
    carClasses.has(value.carClass) &&
    typeof value.wax === 'boolean' &&
    typeof value.startsAt === 'string' &&
    !Number.isNaN(new Date(value.startsAt).getTime()) &&
    typeof value.box === 'string' &&
    boxes.has(value.box)
  );
}

function getCheckoutSelection(
  state: unknown,
  searchParams: URLSearchParams,
): CheckoutSelection | null {
  if (isCheckoutSelection(state)) {
    return state;
  }

  const waxValue = searchParams.get('wax');
  const querySelection: unknown = {
    serviceId: searchParams.get('serviceId'),
    carClass: searchParams.get('carClass'),
    wax: waxValue === 'true' ? true : waxValue === 'false' ? false : null,
    startsAt: searchParams.get('startsAt'),
    box: searchParams.get('box'),
  };

  return isCheckoutSelection(querySelection) ? querySelection : null;
}

function getService(serviceId: ServiceId) {
  const service = serviceCatalog.services.find(
    (item) => item.id === serviceId,
  );

  if (!service) {
    throw new Error(`В каталоге отсутствует услуга с id "${serviceId}"`);
  }

  return service;
}

function formatPrice(price: number): string {
  return `${new Intl.NumberFormat('ru-KZ').format(price)} ₸`;
}

function formatDateTime(startsAt: string): string {
  return new Intl.DateTimeFormat('ru-KZ', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(startsAt));
}

const EMPTY_FORM: BookingFormValues = {
  customerName: '',
  phone: '',
  licensePlate: '',
};

export default function CheckoutPage() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const selection = getCheckoutSelection(location.state, searchParams);
  const [formValues, setFormValues] =
    useState<BookingFormValues>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<BookingFormErrors>({});
  const [submissionError, setSubmissionError] = useState('');
  const [savedBooking, setSavedBooking] = useState<Booking | null>(null);

  if (!selection) {
    return (
      <main className="checkout-page">
        <section className="checkout-message">
          <h1>Не удалось загрузить параметры записи</h1>
          <p>Вернитесь к выбору услуги и времени, чтобы продолжить.</p>
          <a className="checkout-button" href="/">
            Вернуться к услугам
          </a>
        </section>
      </main>
    );
  }

  const service = getService(selection.serviceId);
  const durationMinutes = calculateServiceDuration(
    service,
    selection.wax,
    serviceCatalog.wax,
  );
  const price = calculateServicePrice(
    service,
    selection.carClass,
    selection.wax,
    serviceCatalog,
  );

  function updateField(field: keyof BookingFormValues, value: string) {
    setFormValues((currentValues) => ({
      ...currentValues,
      [field]: value,
    }));
    setFormErrors((currentErrors) => ({
      ...currentErrors,
      [field]: undefined,
    }));
    setSubmissionError('');
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selection) {
      setSubmissionError(
        'Параметры записи отсутствуют. Вернитесь к выбору времени.',
      );
      return;
    }

    const latestBookings = loadBookings();
    const validation = validateBookingForm(formValues, latestBookings);
    setFormValues(validation.normalizedValues);
    setFormErrors(validation.errors);
    setSubmissionError('');

    if (!validation.isValid) {
      return;
    }

    const startsAt = new Date(selection.startsAt);
    const availableSlot = generateAvailableSlots({
      date: startsAt,
      now: new Date(),
      serviceId: selection.serviceId,
      waxSelected: selection.wax,
      bookings: latestBookings,
      catalog: serviceCatalog,
    }).find(
      (slot) =>
        slot.startsAt.toISOString() === selection.startsAt &&
        slot.box === selection.box,
    );

    if (!availableSlot) {
      setSubmissionError(
        'Выбранное время или бокс уже недоступны. Вернитесь к выбору времени.',
      );
      return;
    }

    const booking: Booking = {
      id: crypto.randomUUID(),
      serviceId: selection.serviceId,
      carClass: selection.carClass,
      wax: selection.wax,
      startsAt: availableSlot.startsAt.toISOString(),
      box: availableSlot.box,
      customerName: validation.normalizedValues.customerName,
      phone: validation.normalizedValues.phone,
      licensePlate: validation.normalizedValues.licensePlate,
      price,
      status: 'запланирована',
    };
    const updatedBookings = [...latestBookings, booking];

    try {
      saveBookings(updatedBookings);
    } catch (error) {
      setSubmissionError(
        error instanceof Error
          ? `Не удалось сохранить запись: ${error.message}`
          : 'Не удалось сохранить запись.',
      );
      return;
    }

    setSavedBooking(booking);
  }

  if (savedBooking) {
    return (
      <main className="checkout-page">
        <div className="checkout-page__container">
          <section className="checkout-confirmation">
            <p className="checkout-confirmation__eyebrow">
              ЗАПИСЬ СОХРАНЕНА
            </p>
            <h1>Вы записаны на мойку</h1>
            <p className="checkout-confirmation__intro">
              Детали вашей записи:
            </p>
            <dl className="checkout-summary__details">
              <div>
                <dt>Услуга</dt>
                <dd>
                  {service.name}
                  {savedBooking.wax ? ' · воск' : ''}
                </dd>
              </div>
              <div>
                <dt>Дата и время</dt>
                <dd>{formatDateTime(savedBooking.startsAt)}</dd>
              </div>
              <div>
                <dt>Бокс</dt>
                <dd>{savedBooking.box}</dd>
              </div>
              <div>
                <dt>Стоимость</dt>
                <dd>{formatPrice(savedBooking.price)}</dd>
              </div>
            </dl>
            <div className="checkout-confirmation__actions">
              <Link className="checkout-button" to="/">
                На главную
              </Link>
              <Link
                className="checkout-confirmation__bookings"
                to="/bookings"
              >
                Мои записи
              </Link>
            </div>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="checkout-page">
      <div className="checkout-page__container">
        <header className="checkout-header">
          <a className="checkout-header__back" href="/time">
            <span aria-hidden="true">←</span> К выбору времени
          </a>
          <span>ШАГ 3 ИЗ 3</span>
        </header>

        <section className="checkout-intro">
          <p className="checkout-intro__eyebrow">ОФОРМЛЕНИЕ ЗАПИСИ</p>
          <h1>Ваши данные</h1>
          <p>Заполните контактные данные, чтобы подтвердить запись.</p>
        </section>

        <div className="checkout-layout">
          <form className="checkout-form" onSubmit={handleSubmit} noValidate>
            <h2>Контактные данные</h2>
            <label className="checkout-field" htmlFor="customerName">
              <span>Имя</span>
              <input
                autoComplete="name"
                id="customerName"
                name="customerName"
                value={formValues.customerName}
                aria-invalid={Boolean(formErrors.customerName)}
                aria-describedby={
                  formErrors.customerName ? 'customerName-error' : undefined
                }
                onChange={(event) =>
                  updateField('customerName', event.currentTarget.value)
                }
              />
              {formErrors.customerName && (
                <small id="customerName-error" role="alert">
                  {formErrors.customerName}
                </small>
              )}
            </label>

            <label className="checkout-field" htmlFor="phone">
              <span>Телефон</span>
              <input
                autoComplete="tel"
                id="phone"
                name="phone"
                type="tel"
                value={formValues.phone}
                aria-invalid={Boolean(formErrors.phone)}
                aria-describedby={formErrors.phone ? 'phone-error' : undefined}
                onChange={(event) =>
                  updateField('phone', event.currentTarget.value)
                }
              />
              {formErrors.phone && (
                <small id="phone-error" role="alert">
                  {formErrors.phone}
                </small>
              )}
            </label>

            <label className="checkout-field" htmlFor="licensePlate">
              <span>Госномер</span>
              <input
                autoCapitalize="characters"
                autoComplete="off"
                id="licensePlate"
                name="licensePlate"
                value={formValues.licensePlate}
                aria-invalid={Boolean(formErrors.licensePlate)}
                aria-describedby={
                  formErrors.licensePlate ? 'licensePlate-error' : undefined
                }
                onChange={(event) =>
                  updateField('licensePlate', event.currentTarget.value)
                }
              />
              <small>6–9 букв и цифр; пробелы и дефисы будут удалены.</small>
              {formErrors.licensePlate && (
                <small id="licensePlate-error" role="alert">
                  {formErrors.licensePlate}
                </small>
              )}
            </label>

            {submissionError && (
              <p className="checkout-form__error" role="alert">
                {submissionError}
              </p>
            )}

            <button className="checkout-button checkout-button--full" type="submit">
              Подтвердить запись
            </button>
          </form>

          <aside className="checkout-summary" aria-labelledby="summary-title">
            <p className="checkout-summary__eyebrow">ВАША ЗАПИСЬ</p>
            <h2 id="summary-title">Детали заказа</h2>
            <dl className="checkout-summary__details">
              <div>
                <dt>Услуга</dt>
                <dd>
                  {service.name}
                  {selection.wax ? ' · воск' : ''}
                </dd>
              </div>
              <div>
                <dt>Класс машины</dt>
                <dd>{selection.carClass}</dd>
              </div>
              <div>
                <dt>Дата и время</dt>
                <dd>{formatDateTime(selection.startsAt)}</dd>
              </div>
              <div>
                <dt>Бокс</dt>
                <dd>{selection.box}</dd>
              </div>
              <div>
                <dt>Длительность</dt>
                <dd>{durationMinutes} мин</dd>
              </div>
              <div>
                <dt>Стоимость</dt>
                <dd>{formatPrice(price)}</dd>
              </div>
            </dl>
          </aside>
        </div>
      </div>
    </main>
  );
}
