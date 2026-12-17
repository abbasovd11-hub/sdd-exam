import type { CarClass } from '../types/vehicle';
import type {
  Service,
  ServiceCatalog,
  WaxOption,
} from '../types/service';

type ServicePricingConfig = Pick<
  ServiceCatalog,
  'wax' | 'carClassPriceMultipliers'
>;

export function calculateServiceDuration(
  service: Service,
  waxSelected: boolean,
  waxOption: WaxOption,
): number {
  return (
    service.durationMinutes +
    (waxSelected ? waxOption.additionalDurationMinutes : 0)
  );
}

export function calculateServicePrice(
  service: Service,
  carClass: CarClass,
  waxSelected: boolean,
  pricing: ServicePricingConfig,
): number {
  const priceBeforeMultiplier =
    service.basePrice +
    (waxSelected ? pricing.wax.additionalPrice : 0);
  const price = priceBeforeMultiplier * pricing.carClassPriceMultipliers[carClass];

  return Math.ceil(price / 100) * 100;
}
