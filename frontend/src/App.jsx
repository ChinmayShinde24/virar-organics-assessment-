import { BrowserRouter, Route, Routes } from "react-router";
import Login from "@/components/auth/Login";
import CreateAccount from "@/components/auth/CreateAccount";
import Home from "@/components/auth/Home";
import Dashboard from "@/components/dashboard/Dashboard";
import Cart from "@/components/cart/Cart";
import Checkout from "@/components/checkout/Checkout";
import OrdersPage from "@/components/orders/OrdersPage";
import AddProductsPage from "@/components/products/AddProductsPage";
import Leads from "@/components/leads/Leads";
import BulkEnquiryPage from "@/components/bulk/BulkEnquiryPage";
import StoreLayout from "@/components/StoreLayout";
import { CheckoutProvider } from "@/context/CheckoutContext";
import { Toaster } from "@/components/ui/toast";

const App = () => {
  return (
    <Toaster>
      <CheckoutProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<StoreLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/bulk-enquiry" element={<BulkEnquiryPage />} />
              <Route path="/leads" element={<Leads />} />
              <Route path="/add-products" element={<AddProductsPage />} />
            </Route>

            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<CreateAccount />} />
          </Routes>
        </BrowserRouter>
      </CheckoutProvider>
    </Toaster>
  );
};

export default App;
