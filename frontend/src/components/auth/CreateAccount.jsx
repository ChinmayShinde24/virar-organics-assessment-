import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createAccount } from "@/api/auth/auth";
import { setAuthToken } from "@/helpers/authToken";
import { toast } from "@/components/ui/toast";
import BrandLogo from "@/components/BrandLogo";

const CreateAccount = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  });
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
      const data = await createAccount(form);
      if (data.token) setAuthToken(data.token);
      toast.add({
        type: "success",
        title: "Account created",
        description: "Welcome to Virar Organics!",
      });
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create account");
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
              Create account
            </h1>
            <p className="mt-1.5 text-[15px] text-muted-foreground">
              A few details and you&apos;re ready to shop.
            </p>
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label htmlFor="name" className="text-[14px] font-semibold">
                Full name
              </Label>
              <Input
                id="name"
                name="name"
                type="text"
                value={form.name}
                onChange={handleChange}
                placeholder="Priya Sharma"
                className="h-11 rounded-xl px-3.5 text-[15px]"
                required
              />
            </div>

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
              <Label htmlFor="phone" className="text-[14px] font-semibold">
                Phone
              </Label>
              <Input
                id="phone"
                name="phone"
                type="tel"
                value={form.phone}
                onChange={handleChange}
                placeholder="9876543210"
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
                placeholder="At least 6 characters"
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
              className="mt-2 h-11 w-full rounded-xl text-[15px] font-semibold"
            >
              {loading ? "Creating..." : "Create account"}
            </Button>
          </form>

          <p className="mt-6 text-center text-[14px] text-muted-foreground">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default CreateAccount;
