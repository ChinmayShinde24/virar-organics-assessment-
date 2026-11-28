import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { getCategories, getProductById, getProducts } from "@/api/products";
import { addToCart, decrementCartItem, getCart } from "@/api/cart";

const formatPrice = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN")}`;

const formatVariantLabel = (variant) => {
  if (!variant?.quantity) return "";
  return `${variant.quantity.value} ${variant.quantity.unit}`;
};

const flattenProductVariants = (products = []) =>
  products.flatMap((product) =>
    (product.variants || []).map((variant) => ({
      product,
      variant,
      key: `${product._id}-${variant._id}`,
    }))
  );

const cartQtyMap = (items = []) => {
  const map = {};
  for (const item of items) {
    map[String(item.variantId)] = item.quantity;
  }
  return map;
};

const Home = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const categorySlug = searchParams.get("category");
  const productId = searchParams.get("product");

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedProductName, setSelectedProductName] = useState("");
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cartQtys, setCartQtys] = useState({});
  const [remainingStock, setRemainingStock] = useState({});
  const [busyVariantId, setBusyVariantId] = useState("");

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const data = await getCategories();
        setCategories(data.categories || []);
      } catch {
        setCategories([]);
      }
    };

    loadCategories();
  }, []);

  useEffect(() => {
    const loadCart = async () => {
      try {
        const data = await getCart();
        setCartQtys(cartQtyMap(data.cart?.items));
      } catch (err) {
        if (err.response?.status !== 401) {
          setCartQtys({});
        }
      }
    };

    loadCart();
  }, []);

  useEffect(() => {
    if (!categorySlug && !productId) {
      setProducts([]);
      setSelectedProductName("");
      setError("");
      setLoading(false);
      return;
    }

    const syncStock = (nextProducts) => {
      setRemainingStock((prev) => {
        const next = { ...prev };
        for (const product of nextProducts) {
          for (const variant of product.variants || []) {
            const id = String(variant._id);
            if (next[id] === undefined) {
              next[id] = variant.stock;
            }
          }
        }
        return next;
      });
    };

    const loadProducts = async (page = 1) => {
      setLoading(true);
      setError("");

      try {
        // Search selection: show only that one product
        if (productId) {
          const data = await getProductById(productId);
          const product = data.product;
          const nextProducts = product ? [product] : [];
          setProducts(nextProducts);
          setSelectedProductName(product?.name || "");
          setPagination({ page: 1, totalPages: 1 });
          syncStock(nextProducts);
          return;
        }

        setSelectedProductName("");
        const data = await getProducts({
          category: categorySlug,
          page,
          limit: 12,
        });
        const nextProducts = data.products || [];
        setProducts(nextProducts);
        setPagination({
          page: data.pagination?.page || page,
          totalPages: data.pagination?.totalPages || 1,
        });
        syncStock(nextProducts);
      } catch (err) {
        setProducts([]);
        setSelectedProductName("");
        setError(err.response?.data?.message || "Failed to load products");
      } finally {
        setLoading(false);
      }
    };

    loadProducts(1);
  }, [categorySlug, productId]);

  const loadProductsPage = async (page) => {
    if (!categorySlug) return;

    setLoading(true);
    setError("");

    try {
      const data = await getProducts({
        category: categorySlug,
        page,
        limit: 12,
      });
      const nextProducts = data.products || [];
      setProducts(nextProducts);
      setPagination({
        page: data.pagination?.page || page,
        totalPages: data.pagination?.totalPages || 1,
      });

      setRemainingStock((prev) => {
        const next = { ...prev };
        for (const product of nextProducts) {
          for (const variant of product.variants || []) {
            const id = String(variant._id);
            if (next[id] === undefined) {
              next[id] = variant.stock;
            }
          }
        }
        return next;
      });
    } catch (err) {
      setProducts([]);
      setError(err.response?.data?.message || "Failed to load products");
    } finally {
      setLoading(false);
    }
  };

  const syncFromCartResponse = (data, variantId) => {
    setCartQtys(cartQtyMap(data.cart?.items));
    if (typeof data.remainingStock === "number") {
      setRemainingStock((prev) => ({
        ...prev,
        [String(variantId)]: data.remainingStock,
      }));
    }
    if (data.warning || data.message === "No stock available") {
      toast.add({
        type: "warning",
        title: "No stock available",
        description: "You've reached the maximum quantity for this item.",
      });
    }
  };

  const handleAdd = async (product, variant) => {
    if (!variant?._id || busyVariantId) return;

    const variantId = String(variant._id);
    setBusyVariantId(variantId);

    try {
      const data = await addToCart({
        productId: product._id,
        variantId,
        quantity: 1,
      });
      syncFromCartResponse(data, variantId);
    } catch (err) {
      if (err.response?.status === 401) {
        toast.add({
          type: "error",
          title: "Sign in required",
          description: "Please log in to add items to your cart.",
        });
        navigate("/login");
        return;
      }

      toast.add({
        type: "warning",
        title: "No stock available",
        description:
          err.response?.data?.message || "Not enough stock for this item.",
      });

      if (typeof err.response?.data?.remainingStock === "number") {
        setRemainingStock((prev) => ({
          ...prev,
          [variantId]: err.response.data.remainingStock,
        }));
      }
    } finally {
      setBusyVariantId("");
    }
  };

  const handleDecrement = async (product, variant) => {
    if (!variant?._id || busyVariantId) return;

    const variantId = String(variant._id);
    const currentQty = cartQtys[variantId] || 0;
    if (currentQty <= 0) return;

    setBusyVariantId(variantId);

    try {
      const data = await decrementCartItem({
        productId: product._id,
        variantId,
        quantity: 1,
      });
      syncFromCartResponse(data, variantId);
    } catch (err) {
      if (err.response?.status === 401) {
        navigate("/login");
        return;
      }

      toast.add({
        type: "error",
        title: "Could not update cart",
        description: err.response?.data?.message || "Please try again.",
      });
    } finally {
      setBusyVariantId("");
    }
  };

  const activeCategory = categories.find(
    (category) => category.slug === categorySlug
  );

  if (!categorySlug && !productId) {
    return (
      <div className="auth-shell min-h-[calc(100dvh-4rem)] px-4 py-10">
        <div className="mx-auto w-full max-w-6xl">
          <div className="mb-6 flex items-center justify-between gap-4">
            <h1 className="text-[22px] font-bold tracking-tight text-foreground sm:text-[26px]">
              Shop by Category
            </h1>
          </div>

          {loading && (
            <p className="text-[15px] text-muted-foreground">
              Loading categories...
            </p>
          )}

          {!loading && categories.length === 0 && (
            <p className="text-[15px] text-muted-foreground">
              No categories available yet.
            </p>
          )}

          {categories.length > 0 && (
            <div className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
              {categories.map((category) => (
                <Link
                  key={category._id}
                  to={`/?category=${category.slug}`}
                  className="group flex flex-col items-center gap-2 text-center"
                >
                  <div className="aspect-square w-full overflow-hidden rounded-2xl bg-muted/80 ring-1 ring-border/50 transition group-hover:ring-primary/30">
                    {category.image ? (
                      <img
                        src={category.image}
                        alt={category.name}
                        className="size-full object-cover"
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center px-2 text-[12px] font-medium text-muted-foreground">
                        No image
                      </div>
                    )}
                  </div>
                  <span className="line-clamp-2 text-[13px] font-semibold leading-snug text-foreground sm:text-[14px]">
                    {category.name}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="auth-shell min-h-[calc(100dvh-4rem)] px-4 py-10">
      <div className="mx-auto w-full max-w-6xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              to="/"
              className="text-[13px] font-semibold text-primary hover:underline"
            >
              ← Shop by Category
            </Link>
            <h1 className="mt-2 text-[22px] font-bold tracking-tight text-foreground sm:text-[26px]">
              {productId
                ? selectedProductName || "Product"
                : activeCategory?.name || categorySlug}
            </h1>
            <p className="mt-1 text-[14px] text-muted-foreground">
              {productId
                ? `Showing “${selectedProductName || "selected product"}” only`
                : `Showing results for “${activeCategory?.name || categorySlug}”`}
            </p>
          </div>
        </div>

        {loading && (
          <p className="text-[15px] text-muted-foreground">Loading products...</p>
        )}

        {!loading && error && (
          <p className="text-[15px] font-medium text-destructive">{error}</p>
        )}

        {!loading && !error && products.length === 0 && (
          <p className="text-[15px] text-muted-foreground">
            {productId
              ? "Product not found."
              : "No products in this category yet."}
          </p>
        )}

        {!loading && !error && products.length > 0 && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {flattenProductVariants(products).map(({ product, variant, key }) => {
                const image = product.images?.[0];
                const variantId = String(variant._id);
                const qty = cartQtys[variantId] || 0;
                const stockLeft =
                  variantId in remainingStock
                    ? remainingStock[variantId]
                    : variant.stock ?? 0;
                const isBusy = busyVariantId === variantId;
                const canIncrement = stockLeft > 0;

                return (
                  <article
                    key={key}
                    className="overflow-hidden rounded-2xl bg-card ring-1 ring-border/70"
                  >
                    <div className="relative aspect-square bg-muted">
                      {image ? (
                        <img
                          src={image}
                          alt={product.name}
                          className="size-full object-cover"
                        />
                      ) : (
                        <div className="flex size-full items-center justify-center text-[12px] text-muted-foreground">
                          No image
                        </div>
                      )}

                      {qty > 0 ? (
                        <div className="absolute bottom-2 right-2 flex items-center overflow-hidden rounded-lg border border-primary bg-card shadow-sm">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDecrement(product, variant)}
                            className="px-2.5 py-1 text-[14px] font-bold text-primary disabled:opacity-50"
                            aria-label="Decrease quantity"
                          >
                            −
                          </button>
                          <span className="min-w-6 px-1 text-center text-[12px] font-bold text-primary">
                            {qty}
                          </span>
                          <button
                            type="button"
                            disabled={isBusy || !canIncrement}
                            onClick={() => handleAdd(product, variant)}
                            className="px-2.5 py-1 text-[14px] font-bold text-primary disabled:opacity-50"
                            aria-label="Increase quantity"
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy || !canIncrement}
                          onClick={() => handleAdd(product, variant)}
                          className="absolute bottom-2 right-2 rounded-lg border border-primary bg-card px-2.5 py-1 text-[12px] font-bold uppercase tracking-wide text-primary shadow-sm disabled:opacity-50"
                        >
                          Add
                        </button>
                      )}
                    </div>

                    <div className="space-y-1.5 p-3">
                      <p className="inline-flex rounded-md bg-primary px-2 py-0.5 text-[13px] font-bold text-primary-foreground">
                        {formatPrice(variant.price)}
                      </p>
                      <h2 className="line-clamp-3 text-[13px] font-semibold leading-snug text-foreground sm:text-[14px]">
                        {product.name}
                      </h2>
                      <p className="text-[12px] text-muted-foreground">
                        {formatVariantLabel(variant)}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>

            {!productId && pagination.totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  disabled={pagination.page <= 1}
                  onClick={() => loadProductsPage(pagination.page - 1)}
                  className="h-10 rounded-xl px-4 text-[14px] font-semibold"
                >
                  Previous
                </Button>
                <p className="text-[14px] font-medium text-muted-foreground">
                  Page {pagination.page} of {pagination.totalPages}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => loadProductsPage(pagination.page + 1)}
                  className="h-10 rounded-xl px-4 text-[14px] font-semibold"
                >
                  Next
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Home;
