import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { getMe } from "@/api/auth/auth";
import { getDashboardStats } from "@/api/dashboard";
import StatCard from "./StatCard";
import TodaysFollowUps from "./TodaysFollowUps";
import { buildStatCards } from "./statsConfig";

const Dashboard = () => {
  const navigate = useNavigate();
  const [role, setRole] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      setError("");

      try {
        const me = await getMe();
        const userRole = me.user?.role || "customer";

        if (userRole !== "admin" && userRole !== "sales_executive") {
          navigate("/");
          return;
        }

        setRole(userRole);

        const data = await getDashboardStats();
        setStats(data.stats || null);
      } catch (err) {
        if (err.response?.status === 401) {
          navigate("/login");
          return;
        }

        setError(err.response?.data?.message || "Failed to load dashboard");
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, [navigate]);

  if (loading || !role) {
    return (
      <div className="auth-shell flex min-h-[calc(100dvh-4rem)] items-center justify-center px-4">
        <div className="text-center">
          <div className="mx-auto size-10 animate-pulse rounded-full bg-primary/15" />
          <p className="mt-4 text-[15px] text-muted-foreground">
            Loading dashboard...
          </p>
        </div>
      </div>
    );
  }

  const isSales = role === "sales_executive";
  const cards = isSales ? [] : buildStatCards(stats);
  const followUps = stats?.todaysFollowUps || [];

  return (
    <div className="auth-shell min-h-[calc(100dvh-4rem)] px-4 py-8 sm:py-10">
      <div className="mx-auto w-full max-w-6xl">
        <h1 className="mb-8 text-[28px] font-bold tracking-tight text-foreground sm:text-[32px]">
          Dashboard
        </h1>

        {error && (
          <div className="mb-5 rounded-2xl bg-destructive/10 px-4 py-3 text-[14px] font-medium text-destructive ring-1 ring-destructive/20">
            {error}
          </div>
        )}

        {!isSales && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {cards.map((card) => (
              <StatCard
                key={card.key}
                label={card.label}
                hint={card.hint}
                value={card.value}
                icon={card.icon}
                tone={card.tone}
              />
            ))}
          </div>
        )}

        <div className={isSales ? "" : "mt-10"}>
          <TodaysFollowUps items={followUps} />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
