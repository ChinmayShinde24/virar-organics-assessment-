import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { addToCart, decrementCartItem, getCart } from "@/api/cart";
import { useCheckout } from "@/context/CheckoutContext";

const formatPrice = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN")}`;

const formatVariantLabel = (variant, fallbackUnit) => {
  if (variant?.quantity) {
    return `${variant.quantity.value} ${variant.quantity.unit}`;
  }
  return fallbackUnit || "";
};

const Cart = () => {
  const navigate = useNavigate();
  const { startCheckout } = useCheckout();
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyKey, setBusyKey] = useState("");

  const loadCart = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getCart();
      setCart(data.cart || { items: [], totalPrice: 0, itemCount: 0 });
    } catch (err) {
      if (err.response?.status === 401) {
        toast.add({
          type: "error",
          title: "Sign in required",
          description: "Please log in to view your cart.",
        });
        navigate("/login");
        return;
      }

      setError(err.response?.data?.message || "Failed to load cart");
      setCart({ items: [], totalPrice: 0, itemCount: 0 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCart();
  }, []);

  const handleIncrement = async (item) => {
    const key = String(item.variantId);
    if (busyKey || item.remainingStock <= 0) return;

    setBusyKey(key);

    try {
      const data = await addToCart({
        productId: item.productId,
        variantId: item.variantId,
        quantity: 1,
      });

      if (data.warning || data.message === "No stock available") {
        toast.add({
          type: "warning",
          title: "No stock available",
          description: "You've reached the maximum quantity for this item.",
        });
      }

      await loadCart();
    } catch (err) {
      toast.add({
        type: "warning",
        title: "No stock available",
        description:
          err.response?.data?.message || "Not enough stock for this item.",
      });
      await loadCart();
    } finally {
      setBusyKey("");
    }
  };

  const handleDecrement = async (item) => {
    const key = String(item.variantId);
    if (busyKey) return;

    setBusyKey(key);

    try {
      await decrementCartItem({
        productId: item.productId,
        variantId: item.variantId,
        quantity: 1,
      });
      await loadCart();
    } catch (err) {
      toast.add({
        type: "error",
        title: "Could not update cart",
        description: err.response?.data?.message || "Please try again.",
      });
    } finally {
      setBusyKey("");
    }
  };

  const handleCheckout = () => {
    const items = cart?.items || [];
    if (!items.length) return;

    startCheckout({
      items,
      totalPrice: cart.totalPrice || 0,
      itemCount: cart.itemCount || 0,
    });
    navigate("/checkout");
  };

  const items = cart?.items || [];
  const totalPrice = cart?.totalPrice || 0;
  const itemCount = cart?.itemCount || 0;

  return (
    <div className="auth-shell min-h-[calc(100dvh-4rem)] px-4 py-8 sm:py-10">
      <div className="mx-auto w-full max-w-3xl">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[24px] font-bold tracking-tight text-foreground sm:text-[28px]">
              Cart
            </h1>
            {!loading && !error && items.length > 0 && (
              <p className="mt-1 text-[14px] text-muted-foreground">
                {itemCount} {itemCount === 1 ? "item" : "items"}
              </p>
            )}
          </div>
          <Link
            to="/"
            className="text-[13px] font-semibold text-primary hover:underline"
          >
            Continue shopping
          </Link>
        </div>

        {loading && (
          <p className="text-[15px] text-muted-foreground">Loading cart...</p>
        )}

        {!loading && error && (
          <div className="rounded-2xl bg-card p-6 ring-1 ring-border/70">
            <p className="text-[15px] font-medium text-destructive">{error}</p>
            <Button
              type="button"
              variant="outline"
              onClick={loadCart}
              className="mt-4 h-10 rounded-xl px-4 text-[14px] font-semibold"
            >
              Try again
            </Button>
          </div>
        )}

        {!loading && !error && items.length === 0 && (
          <div className="rounded-2xl bg-card px-6 py-12 text-center ring-1 ring-border/70">
            <p className="text-[16px] font-semibold text-foreground">
              Your cart is empty
            </p>
            <p className="mt-2 text-[14px] text-muted-foreground">
              Browse categories and add items to get started.
            </p>
            <Button
              type="button"
              onClick={() => navigate("/")}
              className="mt-6 h-10 rounded-xl px-5 text-[14px] font-semibold"
            >
              Shop now
            </Button>
          </div>
        )}

        {!loading && !error && items.length > 0 && (
          <div className="space-y-4">
            <ul className="space-y-3">
              {items.map((item) => {
                const key = String(item.variantId);
                const isBusy = busyKey === key;
                const name = item.product?.name || "Product unavailable";
                const image = item.product?.image;
                const label = formatVariantLabel(item.variant, item.unit);
                const canIncrement = (item.remainingStock ?? 0) > 0;

                return (
                  <li
                    key={key}
                    className="flex gap-3 rounded-2xl bg-card p-3 ring-1 ring-border/70 sm:gap-4 sm:p-4"
                  >
                    <div className="size-20 shrink-0 overflow-hidden rounded-xl bg-muted sm:size-24">
                      {image ? (
                        <img
                          src={image}
                          alt={name}
                          className="size-full object-cover"
                        />
                      ) : (
                        <div className="flex size-full items-center justify-center text-[11px] text-muted-foreground">
                          No image
                        </div>
                      )}
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <h2 className="truncate text-[15px] font-semibold text-foreground">
                          {name}
                        </h2>
                        {label && (
                          <p className="mt-0.5 text-[13px] text-muted-foreground">
                            {label}
                          </p>
                        )}
                        <p className="mt-2 text-[15px] font-bold text-foreground">
                          {formatPrice(item.price)}
                        </p>
                        {item.unitPrice != null && (
                          <p className="text-[12px] text-muted-foreground">
                            {formatPrice(item.unitPrice)} each
                          </p>
                        )}
                      </div>

                      <div className="flex items-center self-start overflow-hidden rounded-lg border border-primary bg-card sm:self-center">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDecrement(item)}
                          className="px-3 py-1.5 text-[15px] font-bold text-primary disabled:opacity-50"
                          aria-label="Decrease quantity"
                        >
                          −
                        </button>
                        <span className="min-w-7 px-1 text-center text-[13px] font-bold text-primary">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={isBusy || !canIncrement}
                          onClick={() => handleIncrement(item)}
                          className="px-3 py-1.5 text-[15px] font-bold text-primary disabled:opacity-50"
                          aria-label="Increase quantity"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="sticky bottom-4 rounded-2xl bg-card p-4 shadow-lg ring-1 ring-border/70 sm:static sm:shadow-none">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[13px] text-muted-foreground">Total</p>
                  <p className="text-[22px] font-bold tracking-tight text-foreground">
                    {formatPrice(totalPrice)}
                  </p>
                </div>
                <Button
                  type="button"
                  onClick={handleCheckout}
                  className="h-11 rounded-xl px-6 text-[14px] font-semibold"
                >
                  Checkout
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Cart;
