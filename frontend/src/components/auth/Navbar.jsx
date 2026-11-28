import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router";
import { Menu, X } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import Profile from "@/components/auth/Profile";
import SearchBox from "@/components/search/SearchBox";
import { getMe } from "@/api/auth/auth";

const customerLinks = [
  { to: "/", label: "Home" },
  { to: "/orders", label: "My Orders" },
  { to: "/cart", label: "Cart" },
  { to: "/bulk-enquiry", label: "Bulk Enquiry" },
];

const adminLinks = [
  { to: "/", label: "Home" },
  { to: "/dashboard", label: "Dashboard" },
  { to: "/orders", label: "Orders" },
  { to: "/leads", label: "Leads" },
  { to: "/add-products", label: "Add Products" },
];

const salesLinks = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/leads", label: "Leads" },
];

const linkClass = ({ isActive }) =>
  [
    "text-[14px] font-semibold transition-colors",
    isActive ? "text-primary" : "text-foreground/75 hover:text-primary",
  ].join(" ");

const linksForRole = (role) => {
  if (role === "admin") return adminLinks;
  if (role === "sales_executive") return salesLinks;
  return customerLinks;
};

const Navbar = () => {
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [role, setRole] = useState("customer");

  useEffect(() => {
    const loadUser = async () => {
      try {
        const data = await getMe();
        setRole(data.user?.role || "customer");
      } catch {
        setRole("customer");
      }
    };

    loadUser();
  }, []);

  const navLinks = linksForRole(role);
  const homeTo = role === "sales_executive" ? "/dashboard" : "/";
  const showSearch = role !== "sales_executive";
  const closeMenu = () => setOpen(false);

  const openProfile = () => {
    closeMenu();
    setProfileOpen(true);
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link to={homeTo} onClick={closeMenu} className="shrink-0">
            <BrandLogo size="nav" />
          </Link>

          {showSearch && (
            <div className="hidden min-w-0 flex-1 justify-center px-2 md:flex">
              <SearchBox />
            </div>
          )}

          <div className="hidden items-center gap-7 md:flex">
            <nav className="flex items-center gap-7">
              {navLinks.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === "/"}
                  className={linkClass}
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>

            <button
              type="button"
              onClick={openProfile}
              className="rounded-xl bg-primary px-3.5 py-2 text-[14px] font-semibold text-primary-foreground transition hover:bg-primary/90"
            >
              Profile
            </button>
          </div>

          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((prev) => !prev)}
            className="inline-flex size-10 items-center justify-center rounded-xl border border-border/80 text-foreground md:hidden"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>

        {showSearch && (
          <div className="border-t border-border/50 px-4 py-2.5 md:hidden">
            <div className="mx-auto max-w-6xl">
              <SearchBox />
            </div>
          </div>
        )}

        {open && (
          <nav className="border-t border-border/70 bg-background px-4 py-4 md:hidden">
            <div className="mx-auto flex max-w-6xl flex-col gap-3">
              {navLinks.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === "/"}
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    [
                      "rounded-xl px-3 py-2.5 text-[15px] font-semibold",
                      isActive
                        ? "bg-primary/10 text-primary"
                        : "text-foreground/80 hover:bg-muted",
                    ].join(" ")
                  }
                >
                  {link.label}
                </NavLink>
              ))}
              <button
                type="button"
                onClick={openProfile}
                className="rounded-xl bg-primary px-3 py-2.5 text-left text-[15px] font-semibold text-primary-foreground"
              >
                Profile
              </button>
            </div>
          </nav>
        )}
      </header>

      <Profile open={profileOpen} onClose={() => setProfileOpen(false)} />
    </>
  );
};

export default Navbar;
