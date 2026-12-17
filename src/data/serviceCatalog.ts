import servicesData from './services.json';
import type { CarClass } from '../types/vehicle';
import type { Service, ServiceCatalog, WaxOption } from '../types/service';

export const carClasses: CarClass[] = ['легковая', 'кроссовер', 'минивэн'];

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
    !isWaxOption(value.wax) ||
    !isRecord(value.carClassPriceMultipliers)
  ) {
    return false;
  }

  const multipliers = value.carClassPriceMultipliers;

  return carClasses.every(
    (carClass) => typeof multipliers[carClass] === 'number',
  );
}

const catalogValue: unknown = servicesData;

if (!isServiceCatalog(catalogValue)) {
  throw new Error('Каталог услуг содержит данные неверного формата');
}

export const serviceCatalog = catalogValue;
