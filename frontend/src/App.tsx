
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Login from "./pages/Login";


import CustomerMenu from "./pages/customer/CustomerMenu";
import CustomerCart from "./pages/customer/CustomerCart";
import CustomerCheckout from "./pages/customer/CustomerCheckout";
import CustomerOrderSuccess from "./pages/customer/CustomerOrderSuccess";
import CustomerOrderTracking from "./pages/customer/CustomerOrderTracking";
import StaffOrders from "./pages/staff/StaffOrders";
import KitchenDashboard from "./pages/kitchen/KitchenDashboard";
import AdminDashboard from "./pages/admin/AdminDashboard";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Customer Routes */}
        <Route path="/table/:qrToken" element={<CustomerMenu />} />
        <Route path="/table/:qrToken/cart" element={<CustomerCart />} />
        <Route path="/table/:qrToken/checkout" element={<CustomerCheckout />} />
        <Route path="/table/:qrToken/order-success" element={<CustomerOrderSuccess />}/>
        <Route path="/table/:qrToken/track" element={<CustomerOrderTracking />} />
        <Route path="/staff/orders" element={<StaffOrders />} />
        <Route path="/kitchen/dashboard" element={<KitchenDashboard />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />

        {/* Staff Routes */}
        <Route path="/login" element={<Login />} />
        

        {/* Default Route */}
        <Route path="*" element={<Login />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
