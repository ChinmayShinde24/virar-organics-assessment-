import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { MoreVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import { toast } from "@/components/ui/toast";
import { cancelOrder, getMyOrders } from "@/api/orders";

const formatPrice = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN")}`;

const formatDate = (value) => {
  if (!value) return "";
  return new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const labelize = (value) => {
  if (!value) return "—";
  return String(value)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

const statusClass = (status) => {
  switch (status) {
    case "paid":
    case "delivered":
      return "bg-emerald-50 text-emerald-800 ring-emerald-200";
    case "pending":
    case "placed":
    case "shipped":
      return "bg-amber-50 text-amber-900 ring-amber-200";
    case "failed":
    case "cancelled":
    case "refunded":
      return "bg-red-50 text-red-800 ring-red-200";
    default:
      return "bg-muted text-muted-foreground ring-border";
  }
};

const orderNameLabel = (order) => {
  const names = (order.items || [])
    .map((item) => item.productName || item.sku)
    .filter(Boolean);

  if (!names.length) return "";
  if (names.length === 1) return names[0];
  return `${names[0]} +${names.length - 1} more`;
};

const MyOrders = () => {
  const navigate = useNavigate();
  const menuRef = useRef(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [menuOpenId, setMenuOpenId] = useState("");
  const [cancellingId, setCancellingId] = useState("");
  const [orderToCancel, setOrderToCancel] = useState(null);

  const loadOrders = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getMyOrders();
      setOrders(data.orders || []);
    } catch (err) {
      if (err.response?.status === 401) {
        toast.add({
          type: "error",
          title: "Sign in required",
          description: "Please log in to view your orders.",
        });
        navigate("/login");
        return;
      }

      setError(err.response?.data?.message || "Failed to load orders");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  useEffect(() => {
    if (!menuOpenId) return;

    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpenId("");
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpenId]);

  const openCancelDialog = (order) => {
    setMenuOpenId("");
    setOrderToCancel(order);
  };

  const closeCancelDialog = () => {
    if (cancellingId) return;
    setOrderToCancel(null);
  };

  const handleConfirmCancel = async () => {
    if (!orderToCancel) return;

    const order = orderToCancel;
    setCancellingId(order._id);

    try {
      const data = await cancelOrder(order._id);
      const updated = data.order;

      setOrders((prev) =>
        prev.map((item) =>
          item._id === order._id
            ? {
                ...item,
                orderStatus: updated?.orderStatus || "cancelled",
                paymentStatus: updated?.paymentStatus || item.paymentStatus,
                razorpayRefundId: updated?.razorpayRefundId,
              }
            : item
        )
      );

      setOrderToCancel(null);

      const wasPaidOnline =
        order.paymentStatus === "paid" && order.paymentMode !== "cod";
      const isRefunded = updated?.paymentStatus === "refunded";

      if (wasPaidOnline || isRefunded) {
        toast.add({
          type: "success",
          title: "Order cancelled",
          description:
            "Refund has been initiated and will be credited in 3 working days.",
        });
      } else {
        toast.add({
          type: "success",
          title: "Order cancelled",
          description: "Your order was cancelled successfully.",
        });
      }
    } catch (err) {
      toast.add({
        type: "error",
        title: "Could not cancel order",
        description: err.response?.data?.message || "Please try again.",
      });
    } finally {
      setCancellingId("");
    }
  };

  return (
    <div className="auth-shell min-h-[calc(100dvh-4rem)] px-4 py-8 sm:py-10">
      <div className="mx-auto w-full max-w-3xl">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[24px] font-bold tracking-tight text-foreground sm:text-[28px]">
              My Orders
            </h1>
            {!loading && !error && orders.length > 0 && (
              <p className="mt-1 text-[14px] text-muted-foreground">
                {orders.length} {orders.length === 1 ? "order" : "orders"}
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
          <p className="text-[15px] text-muted-foreground">Loading orders...</p>
        )}

        {!loading && error && (
          <div className="rounded-2xl bg-card p-6 ring-1 ring-border/70">
            <p className="text-[15px] font-medium text-destructive">{error}</p>
            <Button
              type="button"
              variant="outline"
              onClick={loadOrders}
              className="mt-4 h-10 rounded-xl px-4 text-[14px] font-semibold"
            >
              Try again
            </Button>
          </div>
        )}

        {!loading && !error && orders.length === 0 && (
          <div className="rounded-2xl bg-card px-6 py-12 text-center ring-1 ring-border/70">
            <p className="text-[16px] font-semibold text-foreground">
              No orders yet
            </p>
            <p className="mt-2 text-[14px] text-muted-foreground">
              When you checkout, your orders will show up here.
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

        <ConfirmDialog
          open={Boolean(orderToCancel)}
          title="Cancel this order?"
          description="If you paid online, the refund will be credited in 3 working days."
          confirmLabel="Yes"
          cancelLabel="No"
          confirming={Boolean(cancellingId)}
          onConfirm={handleConfirmCancel}
          onCancel={closeCancelDialog}
        />

        {!loading && !error && orders.length > 0 && (
          <ul className="space-y-3">
            {orders.map((order) => {
              const canCancel = order.orderStatus === "placed";
              const isCancelling = cancellingId === order._id;
              const isMenuOpen = menuOpenId === order._id;

              return (
                <li
                  key={order._id}
                  className="rounded-2xl bg-card p-4 ring-1 ring-border/70 sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      {orderNameLabel(order) && (
                        <p className="text-[15px] font-semibold text-foreground">
                          {orderNameLabel(order)}
                        </p>
                      )}
                      <p className="mt-1 text-[12px] font-medium text-muted-foreground">
                        Order ID
                      </p>
                      <p className="mt-0.5 break-all font-mono text-[13px] font-semibold text-foreground">
                        {order._id}
                      </p>
                      <p className="mt-2 text-[13px] text-muted-foreground">
                        {formatDate(order.createdAt)}
                      </p>
                    </div>

                    <div className="flex items-start gap-2">
                      <p className="text-[20px] font-bold tracking-tight text-foreground">
                        {formatPrice(order.totalPrice)}
                      </p>

                      {canCancel && (
                        <div
                          className="relative"
                          ref={isMenuOpen ? menuRef : null}
                        >
                          <button
                            type="button"
                            disabled={isCancelling}
                            onClick={() =>
                              setMenuOpenId((prev) =>
                                prev === order._id ? "" : order._id
                              )
                            }
                            className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-50"
                            aria-label="Order actions"
                          >
                            <MoreVertical className="size-5" />
                          </button>

                          {isMenuOpen && (
                            <div className="absolute right-0 z-20 mt-1 min-w-[140px] overflow-hidden rounded-xl border border-border bg-card py-1 shadow-lg">
                              <button
                                type="button"
                                disabled={isCancelling}
                                onClick={() => openCancelDialog(order)}
                                className="w-full px-3 py-2 text-left text-[13px] font-semibold text-destructive hover:bg-muted disabled:opacity-50"
                              >
                                {isCancelling ? "Cancelling..." : "Cancel order"}
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-[12px] font-semibold ring-1 ${statusClass(order.orderStatus)}`}
                    >
                      {labelize(order.orderStatus)}
                    </span>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-[12px] font-semibold ring-1 ${statusClass(order.paymentStatus)}`}
                    >
                      Payment: {labelize(order.paymentStatus)}
                    </span>
                    <span className="inline-flex rounded-full bg-muted px-2.5 py-1 text-[12px] font-semibold text-muted-foreground ring-1 ring-border">
                      {labelize(order.paymentMode)}
                    </span>
                  </div>

                  {order.razorpayPaymentId && (
                    <p className="mt-3 text-[12px] text-muted-foreground">
                      Payment ID:{" "}
                      <span className="font-mono">{order.razorpayPaymentId}</span>
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};

export default MyOrders;
