import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Signup from './pages/Signup';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import TrainingMenu from './pages/TrainingMenu';
import TrainingModule from './pages/TrainingModule';
import Background3D from './components/Background3D';

function App() {
  return (
    <BrowserRouter>
      <Background3D />
      <Routes>
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/training" element={<TrainingMenu />} />
        <Route path="/training/:module" element={<TrainingModule />} />
        <Route path="/" element={<Navigate to="/signup" replace />} />
        <Route path="*" element={<Navigate to="/signup" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
