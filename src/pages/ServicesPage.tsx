import { useState } from 'react';
import servicesData from '../data/services.json';
import {
  calculateServiceDuration,
  calculateServicePrice,
} from '../domain/pricing';
import type { CarClass } from '../types/vehicle';
import type {
  Service,
  ServiceCatalog,
  WaxOption,
} from '../types/service';
import './ServicesPage.css';

const carClasses: CarClass[] = ['легковая', 'кроссовер', 'минивэн'];
const serviceIds = new Set<string>(['express', 'complex', 'dry-cleaning']);
const serviceNames = new Set<string>(['экспресс', 'комплекс', 'химчистка']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isService(value: unknown): value is Service {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    serviceIds.has(value.id) &&
    typeof value.name === 'string' &&
    serviceNames.has(value.name) &&
    typeof value.durationMinutes === 'number' &&
    typeof value.basePrice === 'number' &&
    typeof value.onlineBookingAvailable === 'boolean'
  );
}

function isWaxOption(value: unknown): value is WaxOption {
  return (
    isRecord(value) &&
    typeof value.additionalPrice === 'number' &&
    typeof value.additionalDurationMinutes === 'number'
  );
}

function isServiceCatalog(value: unknown): value is ServiceCatalog {
  if (
    !isRecord(value) ||
    !Array.isArray(value.services) ||
    !value.services.every(isService) ||
    !isWaxOption(value.wax)
  ) {
    return false;
  }

  const multipliers = value.carClassPriceMultipliers;

  if (!isRecord(multipliers)) {
    return false;
  }

  return carClasses.every(
    (carClass) => typeof multipliers[carClass] === 'number',
  );
}

const catalogValue: unknown = servicesData;

if (!isServiceCatalog(catalogValue)) {
  throw new Error('Каталог услуг содержит данные неверного формата');
}

const catalog = catalogValue;
const onlineServices = catalog.services.filter(
  (service) => service.onlineBookingAvailable,
);
const defaultService = onlineServices.find(
  (service) => service.id === 'express',
);
const phoneOnlyService = catalog.services.find(
  (service) => service.id === 'dry-cleaning',
);

function requireService(
  service: Service | undefined,
  serviceName: string,
): Service {
  if (!service) {
    throw new Error(`В каталоге отсутствует услуга "${serviceName}"`);
  }

  return service;
}

const requiredDefaultService = requireService(defaultService, 'экспресс');
const requiredPhoneOnlyService = requireService(phoneOnlyService, 'химчистка');

function formatPrice(price: number): string {
  return `${new Intl.NumberFormat('ru-KZ').format(price)} ₸`;
}

export default function ServicesPage() {
  const [selectedService, setSelectedService] =
    useState<Service>(requiredDefaultService);
  const [selectedCarClass, setSelectedCarClass] =
    useState<CarClass>('легковая');
  const [waxSelected, setWaxSelected] = useState(false);

  const serviceDuration = calculateServiceDuration(
    selectedService,
    waxSelected,
    catalog.wax,
  );
  const servicePrice = calculateServicePrice(
    selectedService,
    selectedCarClass,
    waxSelected,
    catalog,
  );

  return (
    <main className="services-page">
      <div className="services-page__container">
        <header className="page-header">
          <a className="page-header__brand" href="/" aria-label="Автомойка — главная">
            <span className="page-header__mark" aria-hidden="true">А</span>
            <span>Автомойка</span>
          </a>
          <span className="page-header__availability">
            Онлайн-запись открыта
          </span>
        </header>

        <section className="intro" aria-labelledby="page-title">
          <p className="intro__eyebrow">УХОД ЗА АВТОМОБИЛЕМ</p>
          <h1 id="page-title">Выберите услугу</h1>
          <p className="intro__description">
            Выберите мойку, класс машины и опцию — цена и длительность
            обновятся сразу.
          </p>
        </section>

        <div className="booking-layout">
          <div className="booking-options">
            <fieldset className="option-group">
              <legend>
                <span className="option-group__step">1</span>
                Услуга
              </legend>
              <div className="service-cards">
                {onlineServices.map((service) => (
                  <label
                    className={`service-card ${
                      selectedService.id === service.id
                        ? 'service-card--selected'
                        : ''
                    }`}
                    key={service.id}
                  >
                    <input
                      type="radio"
                      name="service"
                      value={service.id}
                      checked={selectedService.id === service.id}
                      onChange={() => setSelectedService(service)}
                    />
                    <span className="service-card__content">
                      <span className="service-card__name">{service.name}</span>
                      <span className="service-card__details">
                        {service.durationMinutes} мин
                      </span>
                    </span>
                    <span className="service-card__price">
                      {formatPrice(service.basePrice)}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="option-group">
              <legend>
                <span className="option-group__step">2</span>
                Класс машины
              </legend>
              <div className="car-classes">
                {carClasses.map((carClass) => (
                  <label
                    className={`car-class ${
                      selectedCarClass === carClass
                        ? 'car-class--selected'
                        : ''
                    }`}
                    key={carClass}
                  >
                    <input
                      type="radio"
                      name="carClass"
                      value={carClass}
                      checked={selectedCarClass === carClass}
                      onChange={() => setSelectedCarClass(carClass)}
                    />
                    <span>{carClass}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="option-group option-group--last">
              <legend>
                <span className="option-group__step">3</span>
                Дополнительная опция
              </legend>
              <label className="wax-option">
                <input
                  type="checkbox"
                  checked={waxSelected}
                  onChange={(event) => setWaxSelected(event.currentTarget.checked)}
                />
                <span className="wax-option__copy">
                  <span className="wax-option__name">Воск</span>
                  <span className="wax-option__details">
                    +2 000 ₸ · +15 мин
                  </span>
                </span>
                <span className="wax-option__add">Добавить</span>
              </label>
            </fieldset>
          </div>

          <aside className="price-summary" aria-labelledby="summary-title">
            <p className="price-summary__eyebrow">ВАШ ВЫБОР</p>
            <h2 id="summary-title">Итого</h2>
            <div className="price-summary__selection">
              <span>
                {selectedService.name}
                {waxSelected ? ' · воск' : ''}
              </span>
              <span>{selectedCarClass}</span>
            </div>
            <div className="price-summary__total">
              <span>Стоимость</span>
              <strong>{formatPrice(servicePrice)}</strong>
            </div>
            <div className="price-summary__duration">
              <span>Длительность</span>
              <strong>{serviceDuration} мин</strong>
            </div>
            <p className="price-summary__hint">
              Итоговая стоимость зависит от выбранного класса машины и опции.
            </p>
          </aside>
        </div>

        <aside className="phone-only-notice" aria-label="Химчистка по телефону">
          <span className="phone-only-notice__icon" aria-hidden="true">i</span>
          <p>
            <strong>Химчистка</strong> — {requiredPhoneOnlyService.durationMinutes} мин,{' '}
            {formatPrice(requiredPhoneOnlyService.basePrice)}. Онлайн-запись недоступна —
            услуга оформляется только по телефону.
          </p>
        </aside>
      </div>
    </main>
  );
}
