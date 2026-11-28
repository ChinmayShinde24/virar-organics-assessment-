import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router";
import { getMe } from "@/api/auth/auth";

const SALES_ALLOWED = new Set(["/dashboard", "/leads"]);

/**
 * Keeps sales_executive on dashboard + leads only. Admin/customer pass through.
 */
const SalesGuard = ({ children }) => {
  const location = useLocation();
  const [role, setRole] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const data = await getMe();
        if (active) setRole(data.user?.role || "customer");
      } catch {
        if (active) setRole("customer");
      } finally {
        if (active) setChecking(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [location.pathname]);

  if (checking) {
    return (
      <div className="flex min-h-[calc(100dvh-4rem)] items-center justify-center px-4">
        <p className="text-[15px] text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (role === "sales_executive" && !SALES_ALLOWED.has(location.pathname)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default SalesGuard;
