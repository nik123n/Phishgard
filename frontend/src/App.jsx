import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import Home           from './pages/Home';
import Login          from './pages/Login';
import Register       from './pages/Register';
import UserPortal     from './pages/UserPortal';
import AdminDashboard from './pages/AdminDashboard';
import ScanHistory    from './pages/ScanHistory';
import Profile        from './pages/Profile';

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          {/* Public */}
          <Route path="/"         element={<Home />} />
          <Route path="/login"    element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected */}
          <Route path="/user-portal"     element={<ProtectedRoute><UserPortal /></ProtectedRoute>} />
          <Route path="/admin-dashboard" element={<ProtectedRoute requiredRole="Security Analyst"><AdminDashboard /></ProtectedRoute>} />
          <Route path="/history"         element={<ProtectedRoute><ScanHistory /></ProtectedRoute>} />
          <Route path="/profile"         element={<ProtectedRoute><Profile /></ProtectedRoute>} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;