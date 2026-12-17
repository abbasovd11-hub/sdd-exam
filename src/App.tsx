import { Route, Routes } from 'react-router-dom';
import ServicesPage from './pages/ServicesPage';
import TimeSelectionPage from './pages/TimeSelectionPage';
import CheckoutPage from './pages/CheckoutPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<ServicesPage />} />
      <Route path="/time" element={<TimeSelectionPage />} />
      <Route path="/checkout" element={<CheckoutPage />} />
    </Routes>
  );
}
