import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login } from "@/api/auth/auth";
import BrandLogo from "@/components/BrandLogo";
import { setAuthToken } from "@/helpers/authToken";

const homeForRole = (role) => {
  if (role === "admin" || role === "sales_executive") return "/dashboard";
  return "/";
};

const Login = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await login(form);
      if (data.token) setAuthToken(data.token);
      navigate(homeForRole(data.user?.role));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to login");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-[420px]">
        <BrandLogo className="mb-8" />

        <div className="rounded-2xl bg-card/90 p-7 shadow-[0_20px_50px_-28px_oklch(0.35_0.05_150/0.45)] ring-1 ring-border/70 backdrop-blur-sm">
          <div className="mb-6">
            <h1 className="text-[28px] font-bold tracking-tight text-foreground">
              Welcome back
            </h1>
            <p className="mt-1.5 text-[15px] text-muted-foreground">
              Sign in to continue shopping.
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label htmlFor="email" className="text-[14px] font-semibold">
                Email
              </Label>
              <Input
                id="email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                className="h-11 rounded-xl px-3.5 text-[15px]"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-[14px] font-semibold">
                Password
              </Label>
              <Input
                id="password"
                name="password"
                type="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Enter your password"
                className="h-11 rounded-xl px-3.5 text-[15px]"
                required
              />
            </div>

            {error && (
              <p className="text-[14px] font-medium text-destructive">{error}</p>
            )}

            <Button
              type="submit"
              disabled={loading}
              className="h-11 w-full rounded-xl text-[15px] font-semibold"
            >
              {loading ? "Signing in..." : "Sign in"}
            </Button>
          </form>

          <p className="mt-6 text-center text-[14px] text-muted-foreground">
            New here?{" "}
            <Link
              to="/register"
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
