import { describe, expect, it } from 'vitest';
import { serviceCatalog } from '../../data/serviceCatalog';
import type { Service } from '../../types/service';
import {
  calculateServiceDuration,
  calculateServicePrice,
} from '../pricing';

describe('calculateServiceDuration', () => {
  it('adds 15 minutes when wax is selected', () => {
    const complexService = serviceCatalog.services.find(
      (service) => service.id === 'complex',
    );

    if (!complexService) {
      throw new Error('В каталоге отсутствует услуга «комплекс»');
    }

    expect(
      calculateServiceDuration(
        complexService,
        true,
        serviceCatalog.wax,
      ),
    ).toBe(75);
    expect(
      calculateServiceDuration(
        complexService,
        false,
        serviceCatalog.wax,
      ),
    ).toBe(60);
  });
});

describe('calculateServicePrice', () => {
  it('adds wax before applying the car-class multiplier', () => {
    const complexService = serviceCatalog.services.find(
      (service) => service.id === 'complex',
    );

    if (!complexService) {
      throw new Error('В каталоге отсутствует услуга «комплекс»');
    }

    expect(
      calculateServicePrice(
        complexService,
        'кроссовер',
        true,
        serviceCatalog,
      ),
    ).toBe(13_200);
  });

  it('applies the car-class multiplier without wax', () => {
    const complexService = serviceCatalog.services.find(
      (service) => service.id === 'complex',
    );

    if (!complexService) {
      throw new Error('В каталоге отсутствует услуга «комплекс»');
    }

    expect(
      calculateServicePrice(
        complexService,
        'минивэн',
        false,
        serviceCatalog,
      ),
    ).toBe(13_500);
  });

  it('rounds a non-hundred price up to the next 100 ₸', () => {
    const service: Service = {
      id: 'express',
      name: 'экспресс',
      durationMinutes: 20,
      basePrice: 1_001,
      onlineBookingAvailable: true,
    };
    const pricing = {
      ...serviceCatalog,
      carClassPriceMultipliers: {
        ...serviceCatalog.carClassPriceMultipliers,
        легковая: 1.1,
      },
    };

    expect(
      calculateServicePrice(service, 'легковая', false, pricing),
    ).toBe(1_200);
  });

  it('does not round an exact hundred up again', () => {
    const service: Service = {
      id: 'express',
      name: 'экспресс',
      durationMinutes: 20,
      basePrice: 250,
      onlineBookingAvailable: true,
    };
    const pricing = {
      ...serviceCatalog,
      carClassPriceMultipliers: {
        ...serviceCatalog.carClassPriceMultipliers,
        легковая: 1.2,
      },
    };

    expect(
      calculateServicePrice(service, 'легковая', false, pricing),
    ).toBe(300);
  });
});
