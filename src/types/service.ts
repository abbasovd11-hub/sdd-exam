import type { CarClass } from './vehicle';

export type ServiceId = 'express' | 'complex' | 'dry-cleaning';
export type ServiceName = 'экспресс' | 'комплекс' | 'химчистка';

export interface Service {
  id: ServiceId;
  name: ServiceName;
  durationMinutes: number;
  basePrice: number;
  onlineBookingAvailable: boolean;
}

export interface WaxOption {
  additionalPrice: number;
  additionalDurationMinutes: number;
}

export interface ServiceCatalog {
  services: Service[];
  wax: WaxOption;
  carClassPriceMultipliers: Record<CarClass, number>;
}
