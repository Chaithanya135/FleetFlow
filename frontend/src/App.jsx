import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';

// Pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Vehicles from './pages/Vehicles';
import VehicleRegistration from './pages/VehicleRegistration';
import Drivers from './pages/Drivers';
import Users from './pages/Users';
import Profile from './pages/Profile';
import Unauthorized from './pages/Unauthorized';
import Shipments from './pages/Shipments';
import ShipmentDetails from './pages/ShipmentDetails';
import Trips from './pages/Trips';
import RoutePlanner from './pages/RoutePlanner';
import LiveTracking from './pages/LiveTracking';
import Maintenance from './pages/Maintenance';
import Alerts from './pages/Alerts';
import Attendance from './pages/Attendance';
import FuelMonitoring from './pages/FuelMonitoring';
import Analytics from './pages/Analytics';
import Reports from './pages/Reports';
import BackgroundJobs from './pages/BackgroundJobs';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Auth Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/unauthorized" element={<Unauthorized />} />

          {/* Protected Application Routes with Dashboard Layout */}
          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/vehicles" element={<Vehicles />} />
              <Route path="/register-vehicle" element={<VehicleRegistration />} />
              <Route path="/shipments" element={<Shipments />} />
              <Route path="/shipments/:id" element={<ShipmentDetails />} />
              <Route path="/trips" element={<Trips />} />
              <Route path="/route-planner" element={<RoutePlanner />} />
              <Route path="/tracking" element={<LiveTracking />} />
              <Route path="/drivers" element={<Drivers />} />
              <Route path="/maintenance" element={<Maintenance />} />
              <Route path="/alerts" element={<Alerts />} />
              <Route path="/attendance" element={<Attendance />} />
              <Route path="/fuel" element={<FuelMonitoring />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/background-jobs" element={<BackgroundJobs />} />
              <Route path="/users" element={<Users />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
