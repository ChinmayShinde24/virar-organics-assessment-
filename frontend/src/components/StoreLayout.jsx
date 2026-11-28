import { Outlet } from "react-router";
import Navbar from "@/components/auth/Navbar";
import SalesGuard from "@/components/auth/SalesGuard";

const StoreLayout = () => {
  return (
    <div className="min-h-dvh">
      <Navbar />
      <SalesGuard>
        <Outlet />
      </SalesGuard>
    </div>
  );
};

export default StoreLayout;
