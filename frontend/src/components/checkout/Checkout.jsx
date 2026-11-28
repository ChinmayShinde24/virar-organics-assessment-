import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { getMe, updateProfile } from "@/api/auth/auth";
import { checkoutOrder, placeCodOrder, verifyOrder } from "@/api/orders";
import { loadRazorpay } from "@/helpers/loadRazorpay";
import { useCheckout } from "@/context/CheckoutContext";

const formatPrice = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN")}`;

const formatVariantLabel = (variant, fallbackUnit) => {
  if (variant?.quantity) {
    return `${variant.quantity.value} ${variant.quantity.unit}`;
  }
  return fallbackUnit || "";
};

const isAddressComplete = (address) =>
  Boolean(
    address?.line1?.trim() &&
      address?.line2?.trim() &&
      address?.city?.trim() &&
      address?.state?.trim() &&
      address?.pincode?.trim()
  );

const Checkout = () => {
  const navigate = useNavigate();
  const {
    checkoutItems,
    checkoutTotal,
    checkoutItemCount,
    address,
    updateAddressField,
    setAddressFromUser,
    clearCheckout,
  } = useCheckout();

  const [loadingAddress, setLoadingAddress] = useState(true);
  const [hasExistingAddress, setHasExistingAddress] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [payBusy, setPayBusy] = useState(false);
  const saveTimerRef = useRef(null);
  const profileRef = useRef({ name: "", phone: "", email: "" });

  useEffect(() => {
    if (!checkoutItems.length) {
      navigate("/cart", { replace: true });
    }
  }, [checkoutItems.length, navigate]);

  useEffect(() => {
    let cancelled = false;

    const loadAddress = async () => {
      setLoadingAddress(true);

      try {
        const data = await getMe();
        if (cancelled) return;

        const user = data.user;
        profileRef.current = {
          name: user?.name || "",
          phone: user?.phone || "",
          email: user?.email || "",
        };

        if (user?.address && isAddressComplete(user.address)) {
          setAddressFromUser(user.address);
          setHasExistingAddress(true);
        } else {
          setAddressFromUser(user?.address || null);
          setHasExistingAddress(false);
        }
      } catch (err) {
        if (cancelled) return;
        if (err.response?.status === 401) {
          navigate("/login");
          return;
        }
        toast.add({
          type: "error",
          title: "Could not load profile",
          description: "Please try again.",
        });
      } finally {
        if (!cancelled) setLoadingAddress(false);
      }
    };

    loadAddress();

    return () => {
      cancelled = true;
    };
    // Load profile/address once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  const persistAddress = async (nextAddress) => {
    if (!isAddressComplete(nextAddress)) return;

    setSavingAddress(true);

    try {
      const formData = new FormData();
      formData.append("name", profileRef.current.name);
      formData.append("phone", profileRef.current.phone);
      formData.append("email", profileRef.current.email);
      formData.append(
        "address",
        JSON.stringify({
          line1: nextAddress.line1.trim(),
          line2: nextAddress.line2.trim(),
          line3: nextAddress.line3.trim() || undefined,
          city: nextAddress.city.trim(),
          state: nextAddress.state.trim(),
          pincode: nextAddress.pincode.trim(),
        })
      );

      await updateProfile(formData);
      setHasExistingAddress(true);
    } catch (err) {
      toast.add({
        type: "error",
        title: "Address not saved",
        description: err.response?.data?.message || "Please try again.",
      });
    } finally {
      setSavingAddress(false);
    }
  };

  const handleAddressChange = (e) => {
    const { name, value } = e.target;
    updateAddressField(name, value);

    const next = { ...address, [name]: value };

    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      persistAddress(next);
    }, 700);
  };

  const openRazorpayCheckout = async (checkoutData) => {
    const ready = await loadRazorpay();

    if (!ready || !window.Razorpay) {
      toast.add({
        type: "error",
        title: "Payment unavailable",
        description: "Could not load Razorpay. Please try again.",
      });
      setPayBusy(false);
      return;
    }

    const options = {
      key: checkoutData.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID || "",
      amount: checkoutData.amount,
      currency: checkoutData.currency || "INR",
      name: "Virar Organics",
      description: "Order payment",
      order_id: checkoutData.razorpayOrderId,
      handler: async (response) => {
        try {
          await verifyOrder({
            orderId: checkoutData.orderId,
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });

          toast.add({
            type: "success",
            title: "Payment successful",
            description: "Your order has been placed.",
          });

          clearCheckout();
          navigate("/orders");
        } catch (err) {
          toast.add({
            type: "error",
            title: "Payment verification failed",
            description:
              err.response?.data?.message ||
              "Payment may still be processing. Check My Orders shortly.",
          });
        } finally {
          setPayBusy(false);
        }
      },
      modal: {
        ondismiss: () => setPayBusy(false),
      },
      theme: { color: "#1f5c3a" },
    };

    const rzp = new window.Razorpay(options);
    rzp.on("payment.failed", () => {
      toast.add({
        type: "error",
        title: "Payment failed",
        description: "Please try again or use cash on delivery.",
      });
      setPayBusy(false);
    });
    rzp.open();
  };

  const handlePayOnline = async () => {
    if (payBusy) return;

    if (!isAddressComplete(address)) {
      toast.add({
        type: "warning",
        title: "Address required",
        description: "Please add a complete delivery address first.",
      });
      return;
    }

    setPayBusy(true);

    try {
      await persistAddress(address);
      const data = await checkoutOrder();
      await openRazorpayCheckout(data);
    } catch (err) {
      if (err.response?.status === 401) {
        navigate("/login");
        return;
      }
      toast.add({
        type: "error",
        title: "Checkout failed",
        description: err.response?.data?.message || "Please try again.",
      });
      setPayBusy(false);
    }
  };

  const handleCod = async () => {
    if (payBusy) return;

    if (!isAddressComplete(address)) {
      toast.add({
        type: "warning",
        title: "Address required",
        description: "Please add a complete delivery address first.",
      });
      return;
    }

    setPayBusy(true);

    try {
      await persistAddress(address);
      await placeCodOrder();
      toast.add({
        type: "success",
        title: "Order placed",
        description: "Pay cash on delivery when your order arrives.",
      });
      clearCheckout();
      navigate("/orders");
    } catch (err) {
      if (err.response?.status === 401) {
        navigate("/login");
        return;
      }
      toast.add({
        type: "error",
        title: "Could not place COD order",
        description: err.response?.data?.message || "Please try again.",
      });
    } finally {
      setPayBusy(false);
    }
  };

  if (!checkoutItems.length) {
    return null;
  }

  const addressReady = isAddressComplete(address);

  return (
    <div className="auth-shell min-h-[calc(100dvh-4rem)] px-4 py-8 sm:py-10">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <Link
              to="/cart"
              className="text-[13px] font-semibold text-primary hover:underline"
            >
              ← Back to cart
            </Link>
            <h1 className="mt-2 text-[24px] font-bold tracking-tight text-foreground sm:text-[28px]">
              Checkout
            </h1>
            <p className="mt-1 text-[14px] text-muted-foreground">
              Review your items and confirm delivery address.
            </p>
          </div>
        </div>

        <section className="rounded-2xl bg-card p-4 ring-1 ring-border/70 sm:p-5">
          <h2 className="text-[16px] font-bold text-foreground">
            Selected items
          </h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {checkoutItemCount}{" "}
            {checkoutItemCount === 1 ? "item" : "items"} ·{" "}
            {formatPrice(checkoutTotal)}
          </p>

          <ul className="mt-4 space-y-3">
            {checkoutItems.map((item) => {
              const name = item.product?.name || "Product";
              const image = item.product?.image;
              const label = formatVariantLabel(item.variant, item.unit);

              return (
                <li
                  key={String(item.variantId)}
                  className="flex gap-3 rounded-xl bg-muted/40 p-3"
                >
                  <div className="size-16 shrink-0 overflow-hidden rounded-lg bg-muted">
                    {image ? (
                      <img
                        src={image}
                        alt={name}
                        className="size-full object-cover"
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center text-[10px] text-muted-foreground">
                        No image
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold text-foreground">
                      {name}
                    </p>
                    {label && (
                      <p className="text-[12px] text-muted-foreground">{label}</p>
                    )}
                    <p className="mt-1 text-[13px] text-muted-foreground">
                      Qty {item.quantity}
                    </p>
                  </div>
                  <p className="text-[14px] font-bold text-foreground">
                    {formatPrice(item.price)}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="rounded-2xl bg-card p-4 ring-1 ring-border/70 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[16px] font-bold text-foreground">
              Delivery address
            </h2>
            {savingAddress && (
              <span className="text-[12px] text-muted-foreground">Saving...</span>
            )}
            {!savingAddress && hasExistingAddress && addressReady && (
              <span className="text-[12px] font-medium text-emerald-700">
                Saved
              </span>
            )}
          </div>

          {loadingAddress ? (
            <p className="mt-4 text-[14px] text-muted-foreground">
              Loading address...
            </p>
          ) : (
            <>
              {!hasExistingAddress && (
                <p className="mt-2 text-[13px] text-muted-foreground">
                  No address on file. Add one below to continue.
                </p>
              )}

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="line1">Address line 1</Label>
                  <Input
                    id="line1"
                    name="line1"
                    value={address.line1}
                    onChange={handleAddressChange}
                    placeholder="House / flat / building"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="line2">Address line 2</Label>
                  <Input
                    id="line2"
                    name="line2"
                    value={address.line2}
                    onChange={handleAddressChange}
                    placeholder="Street / area"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="line3">Address line 3 (optional)</Label>
                  <Input
                    id="line3"
                    name="line3"
                    value={address.line3}
                    onChange={handleAddressChange}
                    placeholder="Landmark"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    name="city"
                    value={address.city}
                    onChange={handleAddressChange}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="state">State</Label>
                  <Input
                    id="state"
                    name="state"
                    value={address.state}
                    onChange={handleAddressChange}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pincode">Pincode</Label>
                  <Input
                    id="pincode"
                    name="pincode"
                    value={address.pincode}
                    onChange={handleAddressChange}
                  />
                </div>
              </div>
            </>
          )}
        </section>

        <div className="sticky bottom-4 rounded-2xl bg-card p-4 shadow-lg ring-1 ring-border/70 sm:static sm:shadow-none">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[13px] text-muted-foreground">Total</p>
              <p className="text-[22px] font-bold tracking-tight text-foreground">
                {formatPrice(checkoutTotal)}
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button
                type="button"
                variant="outline"
                disabled={payBusy || !addressReady}
                onClick={handleCod}
                className="h-11 rounded-xl px-5 text-[14px] font-semibold"
              >
                {payBusy ? "Please wait..." : "Cash on Delivery"}
              </Button>
              <Button
                type="button"
                disabled={payBusy || !addressReady}
                onClick={handlePayOnline}
                className="h-11 rounded-xl px-6 text-[14px] font-semibold"
              >
                {payBusy ? "Opening..." : "Pay online"}
              </Button>
            </div>
          </div>
          {!addressReady && !loadingAddress && (
            <p className="mt-2 text-[12px] text-muted-foreground">
              Complete the address to place your order.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Checkout;
