import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { loadBookings, saveBookings } from '../data/bookingStorage';
import { serviceCatalog } from '../data/serviceCatalog';
import {
  completeBooking,
  getBookingsForToday,
  getWasherActionEligibility,
  markBookingNoShow,
  startBooking,
} from '../domain/washer';
import type { Booking } from '../types/booking';
import './WasherPage.css';

type WasherAction = 'start' | 'complete' | 'no-show';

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

function formatTime(startsAt: string): string {
  return new Intl.DateTimeFormat('ru-KZ', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(startsAt));
}

function getStatusClass(status: Booking['status']): string {
  switch (status) {
    case 'запланирована':
      return 'washer-booking__status--planned';
    case 'в работе':
      return 'washer-booking__status--in-progress';
    case 'готово':
      return 'washer-booking__status--completed';
    case 'не приехал':
      return 'washer-booking__status--no-show';
    case 'отменена':
      return 'washer-booking__status--cancelled';
  }
}

export default function WasherPage() {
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

  const todayBookings = getBookingsForToday(bookings, currentTime).sort(
    (first, second) =>
      new Date(first.startsAt).getTime() - new Date(second.startsAt).getTime(),
  );

  function changeStatus(bookingId: string, action: WasherAction) {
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
    const eligibility = getWasherActionEligibility(booking, now);
    const isActionAllowed =
      (action === 'start' && eligibility.canStart) ||
      (action === 'complete' && eligibility.canComplete) ||
      (action === 'no-show' && eligibility.canMarkNoShow);

    if (!isActionAllowed) {
      setBookings(latestBookings);
      setCurrentTime(now);
      setMessages((currentMessages) => ({
        ...currentMessages,
        [bookingId]:
          action === 'no-show'
            ? eligibility.noShowReason ??
              '«Не приехал» недоступно для текущего статуса записи.'
            : 'Действие недоступно для текущего статуса записи.',
      }));
      return;
    }

    let updatedBooking: Booking;

    try {
      switch (action) {
        case 'start':
          updatedBooking = startBooking(booking);
          break;
        case 'complete':
          updatedBooking = completeBooking(booking);
          break;
        case 'no-show':
          updatedBooking = markBookingNoShow(booking, now);
          break;
      }
    } catch (error) {
      setMessages((currentMessages) => ({
        ...currentMessages,
        [bookingId]:
          error instanceof Error
            ? error.message
            : 'Не удалось изменить статус записи.',
      }));
      return;
    }

    const updatedBookings = latestBookings.map((item) =>
      item.id === bookingId ? updatedBooking : item,
    );

    try {
      saveBookings(updatedBookings);
    } catch (error) {
      setMessages((currentMessages) => ({
        ...currentMessages,
        [bookingId]:
          error instanceof Error
            ? `Не удалось сохранить статус: ${error.message}`
            : 'Не удалось сохранить статус записи.',
      }));
      return;
    }

    setBookings(updatedBookings);
    setCurrentTime(now);
    setMessages((currentMessages) => ({
      ...currentMessages,
      [bookingId]: `Статус записи изменён: ${updatedBooking.status}.`,
    }));
  }

  return (
    <main className="washer-page">
      <div className="washer-page__container">
        <header className="washer-page__header">
          <Link className="washer-page__back" to="/">
            <span aria-hidden="true">←</span> На главную
          </Link>
          <div className="washer-page__heading">
            <p>РАБОЧИЙ РЕЖИМ</p>
            <h1>Записи на сегодня</h1>
          </div>
          <Link className="washer-page__bookings" to="/bookings">
            Мои записи
          </Link>
        </header>

        {todayBookings.length === 0 ? (
          <section className="washer-empty">
            <h2>На сегодня записей нет</h2>
            <p>Новые записи появятся здесь после оформления.</p>
          </section>
        ) : (
          <section
            className="washer-list"
            aria-label="Записи на сегодня"
          >
            {todayBookings.map((booking) => {
              const eligibility = getWasherActionEligibility(
                booking,
                currentTime,
              );

              return (
                <article className="washer-booking" key={booking.id}>
                  <div className="washer-booking__top">
                    <div className="washer-booking__time">
                      {formatTime(booking.startsAt)}
                    </div>
                    <span
                      className={`washer-booking__status ${getStatusClass(
                        booking.status,
                      )}`}
                    >
                      {booking.status}
                    </span>
                  </div>

                  <h2>
                    {getServiceName(booking.serviceId)}
                    {booking.wax ? ' · воск' : ''}
                  </h2>

                  <dl className="washer-booking__details">
                    <div>
                      <dt>Клиент</dt>
                      <dd>{booking.customerName}</dd>
                    </div>
                    <div>
                      <dt>Госномер</dt>
                      <dd>{booking.licensePlate}</dd>
                    </div>
                    <div>
                      <dt>Класс машины</dt>
                      <dd>{booking.carClass}</dd>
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

                  {booking.status === 'запланирована' && (
                    <div className="washer-booking__actions">
                      <button
                        className="washer-button"
                        type="button"
                        onClick={() => changeStatus(booking.id, 'start')}
                      >
                        Начать
                      </button>
                      <button
                        className="washer-button washer-button--secondary"
                        type="button"
                        disabled={!eligibility.canMarkNoShow}
                        onClick={() => changeStatus(booking.id, 'no-show')}
                      >
                        Не приехал
                      </button>
                      {eligibility.noShowReason && (
                        <p className="washer-booking__message">
                          {eligibility.noShowReason}
                        </p>
                      )}
                    </div>
                  )}

                  {booking.status === 'в работе' && (
                    <div className="washer-booking__actions">
                      <button
                        className="washer-button"
                        type="button"
                        onClick={() => changeStatus(booking.id, 'complete')}
                      >
                        Готово
                      </button>
                    </div>
                  )}

                  {messages[booking.id] && (
                    <p className="washer-booking__message" role="status">
                      {messages[booking.id]}
                    </p>
                  )}
                </article>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
}
