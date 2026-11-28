import { useEffect, useRef, useState } from "react";
import { ChevronDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { getProducts } from "@/api/products";
import { createLead } from "@/api/leads";

const formatVariantLabel = (variant) => {
  if (!variant?.quantity) return "";
  return `${variant.quantity.value} ${variant.quantity.unit}`;
};

const BulkEnquiry = ({ open, onClose }) => {
  const dropdownRef = useRef(null);
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [quantities, setQuantities] = useState({});
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;

    const loadProducts = async () => {
      setLoadingProducts(true);
      try {
        const data = await getProducts({ limit: 100 });
        setProducts(data.products || []);
      } catch {
        setProducts([]);
        toast.add({
          type: "error",
          title: "Could not load products",
          description: "Please try again.",
        });
      } finally {
        setLoadingProducts(false);
      }
    };

    loadProducts();
  }, [open]);

  useEffect(() => {
    if (!open) {
      setDropdownOpen(false);
      setSelectedIds([]);
      setQuantities({});
      setMessage("");
    }
  }, [open]);

  useEffect(() => {
    if (!dropdownOpen) return;

    const handleClickOutside = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [dropdownOpen]);

  if (!open) return null;

  const selectedProducts = products.filter((product) =>
    selectedIds.includes(product._id)
  );

  const toggleProduct = (productId) => {
    setSelectedIds((prev) => {
      if (prev.includes(productId)) {
        setQuantities((qty) => {
          const next = { ...qty };
          delete next[productId];
          return next;
        });
        return prev.filter((id) => id !== productId);
      }

      setQuantities((qty) => ({ ...qty, [productId]: qty[productId] || "" }));
      return [...prev, productId];
    });
  };

  const handleQuantityChange = (productId, value) => {
    setQuantities((prev) => ({ ...prev, [productId]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedIds.length) {
      toast.add({
        type: "warning",
        title: "Select products",
        description: "Choose at least one product for your enquiry.",
      });
      return;
    }

    const missingQty = selectedProducts.find(
      (product) => !String(quantities[product._id] || "").trim()
    );

    if (missingQty) {
      toast.add({
        type: "warning",
        title: "Quantity required",
        description: `Please enter quantity for ${missingQty.name}.`,
      });
      return;
    }

    setSubmitting(true);

    try {
      await createLead({
        items: selectedProducts.map((product) => ({
          productId: product._id,
          quantity: String(quantities[product._id]).trim(),
        })),
        message: message.trim(),
      });

      toast.add({
        type: "success",
        title: "Enquiry submitted",
        description: "Our team will get back to you shortly.",
      });
      onClose?.();
    } catch (err) {
      toast.add({
        type: "error",
        title: "Could not submit enquiry",
        description:
          err.response?.data?.message ||
          (err.response?.status === 401
            ? "Please log in to submit an enquiry."
            : "Please try again."),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <button
        type="button"
        aria-label="Close bulk enquiry"
        className="absolute inset-0 bg-foreground/35 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 max-h-[90vh] w-full max-w-[520px] overflow-y-auto rounded-2xl bg-card p-6 shadow-[0_24px_60px_-28px_oklch(0.3_0.05_150/0.55)] ring-1 ring-border/70 sm:p-7">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[22px] font-bold tracking-tight text-foreground">
              Bulk Order Enquiry
            </h2>
            <p className="mt-1 text-[14px] text-muted-foreground">
              Select products, set quantity for each, and add a message.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2" ref={dropdownRef}>
            <Label className="text-[14px] font-semibold">Products</Label>
            <button
              type="button"
              onClick={() => setDropdownOpen((prev) => !prev)}
              className="flex h-11 w-full items-center justify-between rounded-xl border border-input bg-transparent px-3.5 text-left text-[15px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span
                className={
                  selectedProducts.length
                    ? "truncate text-foreground"
                    : "text-muted-foreground"
                }
              >
                {selectedProducts.length
                  ? `${selectedProducts.length} selected`
                  : "Select products"}
              </span>
              <ChevronDown
                className={`size-4 shrink-0 text-muted-foreground transition ${dropdownOpen ? "rotate-180" : ""}`}
              />
            </button>

            {dropdownOpen && (
              <div className="max-h-56 overflow-y-auto rounded-xl border border-border bg-card p-2 shadow-md">
                {loadingProducts && (
                  <p className="px-2 py-3 text-[13px] text-muted-foreground">
                    Loading products...
                  </p>
                )}

                {!loadingProducts && products.length === 0 && (
                  <p className="px-2 py-3 text-[13px] text-muted-foreground">
                    No products available.
                  </p>
                )}

                {!loadingProducts &&
                  products.map((product) => {
                    const checked = selectedIds.includes(product._id);
                    const variant = product.variants?.[0];
                    const variantLabel = formatVariantLabel(variant);

                    return (
                      <label
                        key={product._id}
                        className="flex cursor-pointer items-start gap-3 rounded-lg px-2 py-2 hover:bg-muted/70"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleProduct(product._id)}
                          className="mt-1 size-4 accent-primary"
                        />
                        <span className="min-w-0">
                          <span className="block text-[14px] font-semibold text-foreground">
                            {product.name}
                          </span>
                          {variantLabel && (
                            <span className="block text-[12px] text-muted-foreground">
                              {variantLabel}
                              {product.variants?.length > 1
                                ? ` · ${product.variants.length} sizes`
                                : ""}
                            </span>
                          )}
                        </span>
                      </label>
                    );
                  })}
              </div>
            )}
          </div>

          {selectedProducts.length > 0 && (
            <div className="space-y-3">
              <Label className="text-[14px] font-semibold">
                Quantity per product
              </Label>
              {selectedProducts.map((product) => (
                <div
                  key={product._id}
                  className="rounded-xl border border-border/70 p-3"
                >
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-semibold text-foreground">
                        {product.name}
                      </p>
                      {formatVariantLabel(product.variants?.[0]) && (
                        <p className="text-[12px] text-muted-foreground">
                          {formatVariantLabel(product.variants?.[0])}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleProduct(product._id)}
                      className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                      aria-label={`Remove ${product.name}`}
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                  <Input
                    type="text"
                    value={quantities[product._id] || ""}
                    onChange={(e) =>
                      handleQuantityChange(product._id, e.target.value)
                    }
                    placeholder="e.g. 50 kg / 100 packs"
                    className="h-10 rounded-xl px-3.5 text-[14px]"
                  />
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="bulk-message" className="text-[14px] font-semibold">
              Message
            </Label>
            <textarea
              id="bulk-message"
              name="message"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share delivery timeline or any special requirements"
              className="w-full rounded-xl border border-input bg-transparent px-3.5 py-2.5 text-[15px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </div>

          <Button
            type="submit"
            disabled={submitting}
            className="mt-2 h-11 w-full rounded-xl text-[15px] font-semibold"
          >
            {submitting ? "Submitting..." : "Submit enquiry"}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default BulkEnquiry;
