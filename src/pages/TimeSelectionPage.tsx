import { useEffect, useMemo, useState } from 'react';
import {
  Link,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';
import { loadBookings } from '../data/bookingStorage';
import { carClasses, serviceCatalog } from '../data/serviceCatalog';
import {
  calculateServiceDuration,
  calculateServicePrice,
} from '../domain/pricing';
import {
  generateAvailableSlots,
  type AvailableSlot,
} from '../domain/availability';
import type { Booking, Box } from '../types/booking';
import type { CarClass } from '../types/vehicle';
import type { Service } from '../types/service';
import './TimeSelectionPage.css';

interface TimeSelection {
  service: Service;
  carClass: CarClass;
  waxSelected: boolean;
}

function readTimeSelection(searchParams: URLSearchParams): TimeSelection | null {
  const serviceId = searchParams.get('serviceId');
  const carClassValue = searchParams.get('carClass');
  const waxValue = searchParams.get('wax');
  const service = serviceCatalog.services.find(
    (item) => item.id === serviceId && item.onlineBookingAvailable,
  );
  const carClass = carClasses.find((item) => item === carClassValue);

  if (
    !service ||
    !carClass ||
    (waxValue !== 'true' && waxValue !== 'false')
  ) {
    return null;
  }

  return {
    service,
    carClass,
    waxSelected: waxValue === 'true',
  };
}

function toDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function parseDateInputValue(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day, 12);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

function formatPrice(price: number): string {
  return `${new Intl.NumberFormat('ru-KZ').format(price)} ₸`;
}

function formatTime(date: Date): string {
  return new Intl.DateTimeFormat('ru-KZ', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('ru-KZ', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
}

export default function TimeSelectionPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const selection = useMemo(
    () => readTimeSelection(searchParams),
    [searchParams],
  );
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(() =>
    toDateInputValue(new Date()),
  );
  const [bookings, setBookings] = useState<Booking[]>(() => loadBookings());
  const [selectedStart, setSelectedStart] = useState<string | null>(null);
  const [selectedBox, setSelectedBox] = useState<Box | null>(null);
  const [slotMessage, setSlotMessage] = useState('');

  useEffect(() => {
    const intervalId = window.setInterval(
      () => setCurrentTime(new Date()),
      30_000,
    );

    return () => window.clearInterval(intervalId);
  }, []);

  const latestDate = new Date(
    currentTime.getFullYear(),
    currentTime.getMonth(),
    currentTime.getDate() + 7,
  );
  const slots = useMemo(() => {
    const date = parseDateInputValue(selectedDate);

    if (!selection || !date) {
      return [];
    }

    return generateAvailableSlots({
      date,
      now: currentTime,
      serviceId: selection.service.id,
      waxSelected: selection.waxSelected,
      bookings,
      catalog: serviceCatalog,
    });
  }, [bookings, currentTime, selectedDate, selection]);
  const selectedSlot = slots.find(
    (slot) =>
      slot.startsAt.toISOString() === selectedStart &&
      slot.box === selectedBox,
  );

  function chooseDate(value: string) {
    setSelectedDate(value);
    setSelectedStart(null);
    setSelectedBox(null);
    setSlotMessage('');
  }

  function continueToCheckout() {
    if (!selection || !selectedSlot) {
      return;
    }

    const date = parseDateInputValue(selectedDate);

    if (!date) {
      setSlotMessage('Выберите корректную дату.');
      return;
    }

    const latestBookings = loadBookings();
    const now = new Date();
    const latestSlots = generateAvailableSlots({
      date,
      now,
      serviceId: selection.service.id,
      waxSelected: selection.waxSelected,
      bookings: latestBookings,
      catalog: serviceCatalog,
    });
    const confirmedSlot = latestSlots.find(
      (slot) =>
        slot.startsAt.toISOString() === selectedStart &&
        slot.box === selectedBox,
    );

    setBookings(latestBookings);
    setCurrentTime(now);

    if (!confirmedSlot) {
      setSelectedStart(null);
      setSelectedBox(null);
      setSlotMessage(
        'Выбранное время или бокс больше недоступны. Пожалуйста, выберите другой вариант.',
      );
      return;
    }

    const query = new URLSearchParams({
      serviceId: selection.service.id,
      carClass: selection.carClass,
      wax: String(selection.waxSelected),
      startsAt: confirmedSlot.startsAt.toISOString(),
      box: confirmedSlot.box,
    });

    navigate(`/checkout?${query.toString()}`, {
      state: {
        serviceId: selection.service.id,
        carClass: selection.carClass,
        wax: selection.waxSelected,
        startsAt: confirmedSlot.startsAt.toISOString(),
        box: confirmedSlot.box,
      },
    });
  }

  if (!selection) {
    return (
      <main className="time-page">
        <section className="time-page__notice">
          <h1>Сначала выберите услугу</h1>
          <p>
            Для выбора времени укажите услугу, класс машины и опцию на главной
            странице.
          </p>
          <Link className="time-page__button" to="/">
            Вернуться к услугам
          </Link>
        </section>
      </main>
    );
  }

  const selectedDateValue = parseDateInputValue(selectedDate);
  const serviceDuration = calculateServiceDuration(
    selection.service,
    selection.waxSelected,
    serviceCatalog.wax,
  );
  const servicePrice = calculateServicePrice(
    selection.service,
    selection.carClass,
    selection.waxSelected,
    serviceCatalog,
  );

  return (
    <main className="time-page">
      <div className="time-page__container">
        <header className="time-page__header">
          <Link className="time-page__back" to="/">
            <span aria-hidden="true">←</span> К услугам
          </Link>
          <span className="time-page__step">ШАГ 2 ИЗ 3</span>
        </header>

        <section className="time-page__intro" aria-labelledby="time-title">
          <p className="time-page__eyebrow">ВЫБОР ВРЕМЕНИ</p>
          <h1 id="time-title">Когда вам удобно?</h1>
          <p>
            Выберите дату, время и один из свободных боксов.
          </p>
        </section>

        <div className="time-page__layout">
          <section className="time-picker" aria-label="Доступное время">
            <label className="time-picker__date">
              <span>Дата мойки</span>
              <input
                type="date"
                min={toDateInputValue(currentTime)}
                max={toDateInputValue(latestDate)}
                value={selectedDate}
                onChange={(event) => chooseDate(event.currentTarget.value)}
              />
            </label>

            <div className="time-picker__slots-heading">
              <div>
                <h2>Свободное время</h2>
                <p>
                  {selectedDateValue
                    ? formatDate(selectedDateValue)
                    : 'Выберите дату'}
                </p>
              </div>
              <span className="time-picker__hours">09:00 — 21:00</span>
            </div>

            {slots.length > 0 ? (
              <div className="time-slots">
                {slots.map((slot: AvailableSlot) => {
                  const slotId = slot.startsAt.toISOString();
                  const isSelected =
                    selectedStart === slotId && selectedBox === slot.box;

                  return (
                    <button
                      className={`time-slot ${
                        isSelected ? 'time-slot--selected' : ''
                      }`}
                      type="button"
                      key={`${slotId}-${slot.box}`}
                      aria-pressed={isSelected}
                      onClick={() => {
                        setSelectedStart(slotId);
                        setSelectedBox(slot.box);
                        setSlotMessage('');
                      }}
                    >
                      <span>{formatTime(slot.startsAt)}</span>
                      <small>{slot.box}</small>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="time-picker__empty">
                На эту дату нет подходящих свободных слотов. Попробуйте выбрать
                другой день.
              </p>
            )}

            <p className="time-picker__box-note">
              {selectedDateValue?.getDay() === 2
                ? 'По вторникам Бокс 2 закрыт на обслуживание и недоступен для выбора. Доступен только Бокс 1.'
                : 'Выберите Бокс 1 или Бокс 2 из доступных вариантов для выбранного времени.'}
            </p>

            {slotMessage && (
              <p className="time-picker__message" role="alert">
                {slotMessage}
              </p>
            )}
          </section>

          <aside className="time-summary" aria-labelledby="time-summary-title">
            <p className="time-summary__eyebrow">ВАША ЗАПИСЬ</p>
            <h2 id="time-summary-title">Детали услуги</h2>
            <dl className="time-summary__details">
              <div>
                <dt>Услуга</dt>
                <dd>
                  {selection.service.name}
                  {selection.waxSelected ? ' · воск' : ''}
                </dd>
              </div>
              <div>
                <dt>Класс машины</dt>
                <dd>{selection.carClass}</dd>
              </div>
              <div>
                <dt>Длительность</dt>
                <dd>{serviceDuration} мин</dd>
              </div>
              <div>
                <dt>Стоимость</dt>
                <dd>{formatPrice(servicePrice)}</dd>
              </div>
              {selectedSlot && (
                <div>
                  <dt>Время и бокс</dt>
                  <dd>
                    {formatTime(selectedSlot.startsAt)} · {selectedSlot.box}
                  </dd>
                </div>
              )}
            </dl>
            <button
              className="time-page__button time-page__button--full"
              type="button"
              disabled={!selectedSlot}
              onClick={continueToCheckout}
            >
              Перейти к оформлению
            </button>
          </aside>
        </div>
      </div>
    </main>
  );
}
