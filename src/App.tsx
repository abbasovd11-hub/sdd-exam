import { Route, Routes } from 'react-router-dom';
import ServicesPage from './pages/ServicesPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<ServicesPage />} />
    </Routes>
  );
}
