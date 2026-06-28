import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import ProtectedRoute from "./ProtectedRoute";

import AuthLayout from "../layout/AuthLayout";
import MainLayout from "../layout/MainLayout";

import Login from "../pages/Auth/Login";
import BuildingSelection from "../pages/Building/BuildingSelection";

import Dashboard from "../pages/Dashboard/Dashboard";
import Buildings from "../pages/Building";
import Rooms from "../pages/Rooms";
import Beds from "../pages/Beds";
import Students from "../pages/Students";
import Rent from "../pages/Rent";
import Expenses from "../pages/Expenses";

// New Modules
import Inventory from "../pages/Inventory/Inventory";
import Food from "../pages/Food/Food";
import Maintenance from "../pages/Maintenance/Maintenance";
import Complaints from "../pages/Complaints/Complaints";
import Reports from "../pages/Reports/Reports";
import Settings from "../pages/Settings/Settings";

// Building Context & Toaster
import { BuildingProvider } from "../context/BuildingContext";
import { Toaster } from "sonner";

function AppRouter() {
  return (
    <BuildingProvider>
      <BrowserRouter>
        <Toaster position="top-right" richColors />
        <Routes>

          {/* Authentication */}
          <Route element={<AuthLayout />}>
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<Login />} />
          </Route>

          {/* Building Selection (NO SIDEBAR) */}
          <Route
            path="/building"
            element={
              <ProtectedRoute>
                <BuildingSelection />
              </ProtectedRoute>
            }
          />

          {/* Dashboard Layout */}
          <Route
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/buildings" element={<Buildings />} />
            <Route path="/rooms" element={<Rooms />} />
            <Route path="/beds" element={<Beds />} />
            <Route path="/students" element={<Students />} />
            <Route path="/rent" element={<Rent />} />
            <Route path="/expenses" element={<Expenses />} />
            
            {/* New Routes */}
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/food" element={<Food />} />
            <Route path="/maintenance" element={<Maintenance />} />
            <Route path="/complaints" element={<Complaints />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/settings" element={<Settings />} />
          </Route>

        </Routes>
      </BrowserRouter>
    </BuildingProvider>
  );
}

export default AppRouter;