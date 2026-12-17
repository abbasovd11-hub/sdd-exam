import type { CarClass } from './vehicle';
import type { ServiceId } from './service';

export type Box = 'Бокс 1' | 'Бокс 2';
export type BookingStatus =
  | 'запланирована'
  | 'в работе'
  | 'готово'
  | 'не приехал'
  | 'отменена';

export interface Booking {
  id: string;
  serviceId: ServiceId;
  carClass: CarClass;
  wax: boolean;
  startsAt: string;
  box: Box;
  customerName: string;
  phone: string;
  licensePlate: string;
  price: number;
  status: BookingStatus;
}
