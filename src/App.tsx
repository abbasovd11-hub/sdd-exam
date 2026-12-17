import { Route, Routes } from 'react-router-dom';
import ServicesPage from './pages/ServicesPage';
import TimeSelectionPage from './pages/TimeSelectionPage';
import CheckoutPage from './pages/CheckoutPage';
import BookingsPage from './pages/BookingsPage';
import WasherPage from './pages/WasherPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<ServicesPage />} />
      <Route path="/time" element={<TimeSelectionPage />} />
      <Route path="/checkout" element={<CheckoutPage />} />
      <Route path="/bookings" element={<BookingsPage />} />
      <Route path="/washer" element={<WasherPage />} />
    </Routes>
  );
}
