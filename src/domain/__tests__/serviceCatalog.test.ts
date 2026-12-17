import { describe, expect, it } from 'vitest';
import { serviceCatalog } from '../../data/serviceCatalog';

describe('customer v1.1 service catalog rules', () => {
  it('keeps dry cleaning phone-only and online booking limited to express and complex', () => {
    const onlineServiceIds = serviceCatalog.services
      .filter((service) => service.onlineBookingAvailable)
      .map((service) => service.id);
    const dryCleaning = serviceCatalog.services.find(
      (service) => service.id === 'dry-cleaning',
    );

    expect(onlineServiceIds).toEqual(['express', 'complex']);
    expect(dryCleaning).toMatchObject({
      durationMinutes: 120,
      basePrice: 25_000,
      onlineBookingAvailable: false,
    });
  });

  it('uses the v1.1 wax price and duration additions', () => {
    expect(serviceCatalog.wax).toEqual({
      additionalPrice: 2_000,
      additionalDurationMinutes: 15,
    });
  });
});
