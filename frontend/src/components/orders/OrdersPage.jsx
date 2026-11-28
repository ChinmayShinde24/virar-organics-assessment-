import { useEffect, useState } from "react";
import { getMe } from "@/api/auth/auth";
import MyOrders from "@/components/orders/MyOrders";
import AdminOrders from "@/components/orders/AdminOrders";

const OrdersPage = () => {
  const [role, setRole] = useState(null);

  useEffect(() => {
    const loadRole = async () => {
      try {
        const data = await getMe();
        setRole(data.user?.role || "customer");
      } catch {
        setRole("customer");
      }
    };

    loadRole();
  }, []);

  if (!role) {
    return (
      <div className="auth-shell flex min-h-[calc(100dvh-4rem)] items-center justify-center px-4">
        <p className="text-[15px] text-muted-foreground">Loading orders...</p>
      </div>
    );
  }

  if (role === "admin") {
    return <AdminOrders />;
  }

  return <MyOrders />;
};

export default OrdersPage;
