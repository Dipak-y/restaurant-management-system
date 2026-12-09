
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login";
import ChangePassword from "./pages/ChangePassword";

import CustomerMenu from "./pages/customer/CustomerMenu";
import CustomerHome from "./pages/customer/CustomerHome";
import CustomerCart from "./pages/customer/CustomerCart";
import CustomerCheckout from "./pages/customer/CustomerCheckout";
import CustomerOrderSuccess from "./pages/customer/CustomerOrderSuccess";

import StaffOrders from "./pages/staff/StaffOrders";
import KitchenDashboard from "./pages/kitchen/KitchenDashboard";
import AdminDashboard from "./pages/admin/AdminDashboard";

import ProtectedRoute from "./components/ProtectedRoute";
import CustomerMyOrder from "./pages/customer/CustomerMyOrder";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Customer Routes */}
        <Route path="/table/:qrToken" element={<CustomerHome />} />
        <Route path="/table/:qrToken/menu" element={<CustomerMenu />} />
        <Route path="/table/:qrToken/cart" element={<CustomerCart />} />
        <Route path="/table/:qrToken/checkout" element={<CustomerCheckout />} />
        <Route path="/table/:qrToken/order-success" element={<CustomerOrderSuccess />} />
        <Route path="/table/:qrToken/track" element={<CustomerMyOrder />} />

        {/* Public Login */}
        <Route path="/login" element={<Login />} />

        {/* Admin Protected Routes */}
        <Route element={<ProtectedRoute allowedRoles={["ADMIN", "SUPERUSER", "WAITER", "MANAGER", "KITCHEN"]} />}>
          <Route path="/change-password" element={<ChangePassword />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={["ADMIN", "SUPERUSER"]} />}>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
        </Route>

        {/* Staff Protected Routes */}
        <Route element={<ProtectedRoute allowedRoles={["WAITER", "MANAGER"]} />}>
          <Route path="/staff/orders" element={<StaffOrders />} />
        </Route>

        {/* Kitchen Protected Routes */}
        <Route element={<ProtectedRoute allowedRoles={["KITCHEN"]} />}>
          <Route path="/kitchen/dashboard" element={<KitchenDashboard />} />
        </Route>

        {/* Unauthorized */}
        <Route
          path="/unauthorized"
          element={
            <div className="flex min-h-screen items-center justify-center">
              <div className="text-center">
                <h1 className="text-3xl font-bold">403 - Access Denied</h1>
                <p className="mt-2">You don't have permission to access this page.</p>
                <a href="/login" className="mt-4 inline-block text-blue-600">
                  Back to Login
                </a>
              </div>
            </div>
          }
        />

        {/* Default Route */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
