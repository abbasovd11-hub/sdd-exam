import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { loadBookings, saveBookings } from '../data/bookingStorage';
import { serviceCatalog } from '../data/serviceCatalog';
import {
  cancelBooking,
  getCancellationEligibility,
} from '../domain/cancellation';
import type { Booking } from '../types/booking';
import './BookingsPage.css';

function getServiceName(serviceId: Booking['serviceId']): string {
  const service = serviceCatalog.services.find(
    (item) => item.id === serviceId,
  );

  if (!service) {
    throw new Error(`В каталоге отсутствует услуга с id "${serviceId}"`);
  }

  return service.name;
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

function getStatusClass(status: Booking['status']): string {
  switch (status) {
    case 'запланирована':
      return 'booking-card__status--planned';
    case 'в работе':
      return 'booking-card__status--in-progress';
    case 'готово':
      return 'booking-card__status--completed';
    case 'не приехал':
      return 'booking-card__status--no-show';
    case 'отменена':
      return 'booking-card__status--cancelled';
  }
}

export default function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>(() => loadBookings());
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [messages, setMessages] = useState<Record<string, string>>({});

  useEffect(() => {
    const intervalId = window.setInterval(
      () => setCurrentTime(new Date()),
      30_000,
    );

    return () => window.clearInterval(intervalId);
  }, []);

  function handleCancel(bookingId: string) {
    const latestBookings = loadBookings();
    const booking = latestBookings.find((item) => item.id === bookingId);

    if (!booking) {
      setBookings(latestBookings);
      setMessages((currentMessages) => ({
        ...currentMessages,
        [bookingId]: 'Запись не найдена в хранилище. Обновите страницу.',
      }));
      return;
    }

    const now = new Date();
    const eligibility = getCancellationEligibility(booking, now);
    setCurrentTime(now);

    if (!eligibility.canCancel) {
      setBookings(latestBookings);
      setMessages((currentMessages) => ({
        ...currentMessages,
        [bookingId]: eligibility.reason,
      }));
      return;
    }

    const updatedBookings = latestBookings.map((item) =>
      item.id === bookingId ? cancelBooking(item, now) : item,
    );

    try {
      saveBookings(updatedBookings);
    } catch (error) {
      setMessages((currentMessages) => ({
        ...currentMessages,
        [bookingId]:
          error instanceof Error
            ? `Не удалось сохранить отмену: ${error.message}`
            : 'Не удалось сохранить отмену.',
      }));
      return;
    }

    setBookings(updatedBookings);
    setMessages((currentMessages) => ({
      ...currentMessages,
      [bookingId]: 'Запись отменена. Бокс снова свободен.',
    }));
  }

  const sortedBookings = [...bookings].sort(
    (first, second) =>
      new Date(first.startsAt).getTime() - new Date(second.startsAt).getTime(),
  );

  return (
    <main className="bookings-page">
      <div className="bookings-page__container">
        <header className="bookings-page__header">
          <Link className="bookings-page__back" to="/">
            <span aria-hidden="true">←</span> На главную
          </Link>
          <h1>Мои записи</h1>
          <Link className="bookings-page__new" to="/">
            Новая запись
          </Link>
        </header>

        {sortedBookings.length === 0 ? (
          <section className="bookings-empty">
            <h2>Пока нет записей</h2>
            <p>Выберите услугу, чтобы записаться на автомойку.</p>
            <Link className="bookings-page__button" to="/">
              Выбрать услугу
            </Link>
          </section>
        ) : (
          <section
            className="booking-list"
            aria-label="Список моих записей"
          >
            {sortedBookings.map((booking) => {
              const eligibility = getCancellationEligibility(
                booking,
                currentTime,
              );

              return (
                <article className="booking-card" key={booking.id}>
                  <div className="booking-card__top">
                    <div>
                      <p className="booking-card__eyebrow">ЗАПИСЬ НА МОЙКУ</p>
                      <h2>
                        {getServiceName(booking.serviceId)}
                        {booking.wax ? ' · воск' : ''}
                      </h2>
                    </div>
                    <span
                      className={`booking-card__status ${getStatusClass(
                        booking.status,
                      )}`}
                    >
                      {booking.status}
                    </span>
                  </div>

                  <dl className="booking-card__details">
                    <div>
                      <dt>Дата и время</dt>
                      <dd>{formatDateTime(booking.startsAt)}</dd>
                    </div>
                    <div>
                      <dt>Класс машины</dt>
                      <dd>{booking.carClass}</dd>
                    </div>
                    <div>
                      <dt>Госномер</dt>
                      <dd>{booking.licensePlate}</dd>
                    </div>
                    <div>
                      <dt>Бокс</dt>
                      <dd>{booking.box}</dd>
                    </div>
                    <div>
                      <dt>Стоимость</dt>
                      <dd>{formatPrice(booking.price)}</dd>
                    </div>
                  </dl>

                  <div className="booking-card__actions">
                    <button
                      className="bookings-page__button bookings-page__button--cancel"
                      type="button"
                      disabled={!eligibility.canCancel}
                      onClick={() => handleCancel(booking.id)}
                    >
                      Отменить запись
                    </button>
                    {!eligibility.canCancel && (
                      <p className="booking-card__message">
                        {eligibility.reason}
                      </p>
                    )}
                    {messages[booking.id] && (
                      <p
                        className="booking-card__message"
                        role="status"
                      >
                        {messages[booking.id]}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
}
