import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth';
import { Layout } from './components/Layout';
import { Calculator } from './pages/Calculator';
import { Report } from './pages/Report';
import { MyReports } from './pages/MyReports';
import { Login, Register } from './pages/Auth';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Calculator />} />
            <Route path="/reporte/:id" element={<Report />} />
            <Route path="/mis-reportes" element={<MyReports />} />
            <Route path="/login" element={<Login />} />
            <Route path="/registro" element={<Register />} />
            <Route path="*" element={<Calculator />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AuthProvider>
  );
}
