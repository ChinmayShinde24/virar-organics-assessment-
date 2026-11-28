import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import {
  getAdminOrders,
  updateOrderStatus,
  updatePaymentStatus,
} from "@/api/orders";

const ORDER_STATUSES = ["placed", "shipped", "delivered", "cancelled"];
const PAYMENT_STATUSES = ["pending", "paid", "failed", "refunded"];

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

const customerLabel = (user) => {
  if (!user || typeof user !== "object") return "Unknown customer";
  return user.name || user.email || "Unknown customer";
};

const AdminOrders = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState("");

  const loadOrders = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getAdminOrders();
      setOrders(data.orders || []);
    } catch (err) {
      if (err.response?.status === 401) {
        navigate("/login");
        return;
      }

      if (err.response?.status === 403) {
        setError("Admin access required to view all orders.");
        setOrders([]);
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

  const handleStatusChange = async (orderId, nextStatus) => {
    const current = orders.find((order) => order._id === orderId);
    if (!current || current.orderStatus === nextStatus) return;

    setUpdatingId(orderId);

    try {
      const data = await updateOrderStatus(orderId, nextStatus);
      setOrders((prev) =>
        prev.map((order) =>
          order._id === orderId
            ? { ...order, orderStatus: data.order?.orderStatus || nextStatus }
            : order
        )
      );
      toast.add({
        type: "success",
        title: "Status updated",
        description: `Order marked as ${labelize(nextStatus)}.`,
      });
    } catch (err) {
      toast.add({
        type: "error",
        title: "Update failed",
        description: err.response?.data?.message || "Please try again.",
      });
    } finally {
      setUpdatingId("");
    }
  };

  const handlePaymentStatusChange = async (orderId, nextStatus) => {
    const current = orders.find((order) => order._id === orderId);
    if (!current || current.paymentStatus === nextStatus) return;

    setUpdatingId(orderId);

    try {
      const data = await updatePaymentStatus(orderId, nextStatus);
      setOrders((prev) =>
        prev.map((order) =>
          order._id === orderId
            ? {
                ...order,
                paymentStatus: data.order?.paymentStatus || nextStatus,
              }
            : order
        )
      );
      toast.add({
        type: "success",
        title: "Payment updated",
        description: `Payment marked as ${labelize(nextStatus)}.`,
      });
    } catch (err) {
      toast.add({
        type: "error",
        title: "Update failed",
        description: err.response?.data?.message || "Please try again.",
      });
    } finally {
      setUpdatingId("");
    }
  };

  return (
    <div className="auth-shell min-h-[calc(100dvh-4rem)] px-4 py-8 sm:py-10">
      <div className="mx-auto w-full max-w-5xl">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[24px] font-bold tracking-tight text-foreground sm:text-[28px]">
              Orders
            </h1>
            <p className="mt-1 text-[14px] text-muted-foreground">
              All customer orders. Update status from the dropdown.
            </p>
          </div>
          {!loading && !error && (
            <p className="text-[14px] font-medium text-muted-foreground">
              {orders.length} {orders.length === 1 ? "order" : "orders"}
            </p>
          )}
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
              Customer checkouts will appear here.
            </p>
          </div>
        )}

        {!loading && !error && orders.length > 0 && (
          <ul className="space-y-3">
            {orders.map((order) => {
              const customer = order.userId;
              const isUpdating = updatingId === order._id;

              return (
                <li
                  key={order._id}
                  className="rounded-2xl bg-card p-4 ring-1 ring-border/70 sm:p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-[15px] font-semibold text-foreground">
                            {customerLabel(customer)}
                          </p>
                          {customer?.email && (
                            <p className="mt-0.5 text-[13px] text-muted-foreground">
                              {customer.email}
                              {customer.phone ? ` · ${customer.phone}` : ""}
                            </p>
                          )}
                          <p className="mt-2 font-mono text-[12px] text-muted-foreground">
                            {order._id}
                          </p>
                          <p className="mt-1 text-[13px] text-muted-foreground">
                            {formatDate(order.createdAt)}
                          </p>
                        </div>
                        <p className="text-[20px] font-bold tracking-tight text-foreground">
                          {formatPrice(order.totalPrice)}
                        </p>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <span className="inline-flex rounded-full bg-muted px-2.5 py-1 text-[12px] font-semibold text-muted-foreground ring-1 ring-border">
                          {labelize(order.paymentMode)}
                        </span>
                        {order.paymentMode !== "cod" && (
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-[12px] font-semibold ring-1 ${statusClass(order.paymentStatus)}`}
                          >
                            Payment: {labelize(order.paymentStatus)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex w-full shrink-0 flex-col gap-3 sm:w-52">
                      {order.paymentMode === "cod" && (
                        <div>
                          <label
                            htmlFor={`payment-${order._id}`}
                            className="mb-1.5 block text-[12px] font-semibold text-muted-foreground"
                          >
                            Payment status
                          </label>
                          <select
                            id={`payment-${order._id}`}
                            value={order.paymentStatus || "pending"}
                            disabled={isUpdating}
                            onChange={(e) =>
                              handlePaymentStatusChange(
                                order._id,
                                e.target.value
                              )
                            }
                            className="h-11 w-full rounded-xl border border-border bg-background px-3 text-[14px] font-semibold text-foreground outline-none ring-primary/30 focus:ring-2 disabled:opacity-60"
                          >
                            {PAYMENT_STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {labelize(status)}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div>
                        <label
                          htmlFor={`status-${order._id}`}
                          className="mb-1.5 block text-[12px] font-semibold text-muted-foreground"
                        >
                          Order status
                        </label>
                        <select
                          id={`status-${order._id}`}
                          value={order.orderStatus || "placed"}
                          disabled={isUpdating}
                          onChange={(e) =>
                            handleStatusChange(order._id, e.target.value)
                          }
                          className="h-11 w-full rounded-xl border border-border bg-background px-3 text-[14px] font-semibold text-foreground outline-none ring-primary/30 focus:ring-2 disabled:opacity-60"
                        >
                          {ORDER_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {labelize(status)}
                            </option>
                          ))}
                        </select>
                      </div>

                      {isUpdating && (
                        <p className="text-[12px] text-muted-foreground">
                          Saving...
                        </p>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};

export default AdminOrders;
