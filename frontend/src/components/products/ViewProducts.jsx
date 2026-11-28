import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  deleteProduct,
  getCategories,
  getProducts,
  updateProduct,
} from "@/api/products";
import { generateSku } from "@/helpers/generateSku";
import { toast } from "@/components/ui/toast";

const emptyVariant = () => ({
  sku: "",
  stock: "",
  quantityValue: "",
  quantityUnit: "g",
  price: "",
  skuManual: false,
});

const formatPrice = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN")}`;

const totalStock = (variants = []) =>
  variants.reduce((sum, variant) => sum + Number(variant.stock || 0), 0);

const priceLabel = (variants = []) => {
  if (!variants.length) return "—";
  const prices = variants.map((variant) => Number(variant.price || 0));
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return min === max
    ? formatPrice(min)
    : `${formatPrice(min)} – ${formatPrice(max)}`;
};

const mapProductVariants = (variants = []) =>
  variants.map((variant) => ({
    sku: variant.sku || "",
    stock: String(variant.stock ?? ""),
    quantityValue: String(variant.quantity?.value ?? ""),
    quantityUnit: variant.quantity?.unit || "g",
    price: String(variant.price ?? ""),
    skuManual: false,
  }));

const ViewProducts = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: "",
    description: "",
    category: "",
  });
  const [variants, setVariants] = useState([emptyVariant()]);
  const [images, setImages] = useState([]);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const loadProducts = async (page = 1) => {
    setLoading(true);
    setError("");

    try {
      const data = await getProducts({ page, limit: 10 });
      setProducts(data.products || []);
      setPagination({
        page: data.pagination?.page || page,
        totalPages: data.pagination?.totalPages || 1,
      });
    } catch (err) {
      setProducts([]);
      setError(err.response?.data?.message || "Failed to load products");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts(1);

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

  const startEdit = (product) => {
    setEditingId(product._id);
    setForm({
      name: product.name || "",
      description: product.description || "",
      category: product.category?._id || product.category || "",
    });
    setVariants(
      product.variants?.length
        ? mapProductVariants(product.variants)
        : [emptyVariant()]
    );
    setImages([]);
    setError("");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm({ name: "", description: "", category: "" });
    setVariants([emptyVariant()]);
    setImages([]);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));

    if (name === "name") {
      setVariants((prev) =>
        prev.map((variant) =>
          variant.skuManual
            ? variant
            : {
                ...variant,
                sku: generateSku(
                  value,
                  variant.quantityValue,
                  variant.quantityUnit
                ),
              }
        )
      );
    }
  };

  const handleVariantChange = (index, field, value) => {
    setVariants((prev) =>
      prev.map((variant, i) => {
        if (i !== index) return variant;

        if (field === "sku") {
          return { ...variant, sku: value, skuManual: true };
        }

        const next = { ...variant, [field]: value };

        if (
          !variant.skuManual &&
          (field === "quantityValue" || field === "quantityUnit")
        ) {
          next.sku = generateSku(
            form.name,
            field === "quantityValue" ? value : variant.quantityValue,
            field === "quantityUnit" ? value : variant.quantityUnit
          );
        }

        return next;
      })
    );
  };

  const addVariant = () => {
    setVariants((prev) => [...prev, emptyVariant()]);
  };

  const removeVariant = (index) => {
    setVariants((prev) =>
      prev.length === 1 ? prev : prev.filter((_, i) => i !== index)
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editingId) return;

    setSaving(true);
    setError("");

    try {
      const payloadVariants = variants.map((variant) => ({
        sku:
          variant.sku ||
          generateSku(form.name, variant.quantityValue, variant.quantityUnit),
        quantity: {
          value: Number(variant.quantityValue),
          unit: variant.quantityUnit,
        },
        price: Number(variant.price),
        stock: Number(variant.stock || 0),
      }));

      const formData = new FormData();
      formData.append("name", form.name);
      formData.append("description", form.description);
      formData.append("category", form.category);
      formData.append("variants", JSON.stringify(payloadVariants));

      for (const file of images) {
        formData.append("images", file);
      }

      const data = await updateProduct(editingId, formData);

      toast.add({
        type: "success",
        title: "Product updated",
        description: data.product?.name || "Saved successfully",
      });

      cancelEdit();
      await loadProducts(pagination.page);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update product");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product) => {
    const confirmed = window.confirm(
      `Delete product "${product.name}"? This soft-deletes it from the store.`
    );
    if (!confirmed) return;

    setDeletingId(product._id);
    setError("");

    try {
      await deleteProduct(product._id);
      toast.add({
        type: "success",
        title: "Product deleted",
        description: product.name,
      });

      if (editingId === product._id) {
        cancelEdit();
      }

      await loadProducts(pagination.page);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete product");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="rounded-2xl bg-card/90 p-6 ring-1 ring-border/70 sm:p-7">
      <div className="mb-5">
        <h2 className="text-[22px] font-bold tracking-tight text-foreground">
          View Products
        </h2>
        <p className="mt-1 text-[14px] text-muted-foreground">
          Edit or delete existing products and variants.
        </p>
      </div>

      {loading && (
        <p className="text-[15px] text-muted-foreground">Loading products...</p>
      )}

      {!loading && error && !editingId && (
        <p className="mb-4 text-[14px] font-medium text-destructive">{error}</p>
      )}

      {!loading && products.length === 0 && !error && (
        <p className="text-[15px] text-muted-foreground">No products found.</p>
      )}

      {!loading && products.length > 0 && (
        <div className="space-y-3">
          {products.map((product) => (
            <div
              key={product._id}
              className="rounded-xl border border-border/80 p-4"
            >
              {editingId === product._id ? (
                <form className="space-y-4" onSubmit={handleSave}>
                  <div className="space-y-2">
                    <Label className="text-[14px] font-semibold">Name</Label>
                    <Input
                      name="name"
                      type="text"
                      value={form.name}
                      onChange={handleFormChange}
                      className="h-11 rounded-xl px-3.5 text-[15px]"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[14px] font-semibold">
                      Description
                    </Label>
                    <textarea
                      name="description"
                      rows={3}
                      value={form.description}
                      onChange={handleFormChange}
                      className="w-full rounded-xl border border-input bg-transparent px-3.5 py-2.5 text-[15px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[14px] font-semibold">
                      Category
                    </Label>
                    <select
                      name="category"
                      value={form.category}
                      onChange={handleFormChange}
                      className="h-11 w-full rounded-xl border border-input bg-transparent px-3.5 text-[15px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                      required
                    >
                      <option value="">Select category</option>
                      {categories.map((category) => (
                        <option key={category._id} value={category._id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[14px] font-semibold">
                      Replace images
                    </Label>
                    <Input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) =>
                        setImages(Array.from(e.target.files || []))
                      }
                      className="h-11 rounded-xl px-3.5 text-[15px] file:mr-3 file:border-0 file:bg-transparent file:text-[14px] file:font-medium"
                    />
                    {product.images?.length > 0 && images.length === 0 && (
                      <p className="text-[13px] text-muted-foreground">
                        Leave empty to keep current {product.images.length}{" "}
                        image(s).
                      </p>
                    )}
                  </div>

                  <div className="space-y-4">
                    {variants.map((variant, index) => (
                      <div
                        key={index}
                        className="rounded-xl border border-border/80 p-4"
                      >
                        <div className="mb-3 flex items-center justify-between gap-3">
                          <p className="text-[14px] font-semibold text-foreground">
                            Variant {index + 1}
                          </p>
                          {variants.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeVariant(index)}
                              className="text-[13px] font-semibold text-destructive hover:underline"
                            >
                              Remove
                            </button>
                          )}
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                          <div className="space-y-2">
                            <Label className="text-[14px] font-semibold">
                              SKU
                            </Label>
                            <Input
                              type="text"
                              value={variant.sku}
                              onChange={(e) =>
                                handleVariantChange(
                                  index,
                                  "sku",
                                  e.target.value
                                )
                              }
                              className="h-11 rounded-xl px-3.5 text-[15px]"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label className="text-[14px] font-semibold">
                              Stock
                            </Label>
                            <Input
                              type="number"
                              value={variant.stock}
                              onChange={(e) =>
                                handleVariantChange(
                                  index,
                                  "stock",
                                  e.target.value
                                )
                              }
                              className="h-11 rounded-xl px-3.5 text-[15px]"
                              required
                            />
                          </div>

                          <div className="space-y-2">
                            <Label className="text-[14px] font-semibold">
                              Quantity value
                            </Label>
                            <Input
                              type="number"
                              value={variant.quantityValue}
                              onChange={(e) =>
                                handleVariantChange(
                                  index,
                                  "quantityValue",
                                  e.target.value
                                )
                              }
                              className="h-11 rounded-xl px-3.5 text-[15px]"
                              required
                            />
                          </div>

                          <div className="space-y-2">
                            <Label className="text-[14px] font-semibold">
                              Unit
                            </Label>
                            <select
                              value={variant.quantityUnit}
                              onChange={(e) =>
                                handleVariantChange(
                                  index,
                                  "quantityUnit",
                                  e.target.value
                                )
                              }
                              className="h-11 w-full rounded-xl border border-input bg-transparent px-3.5 text-[15px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                            >
                              <option value="g">g</option>
                              <option value="kg">kg</option>
                              <option value="ml">ml</option>
                              <option value="l">l</option>
                              <option value="pcs">pcs</option>
                              <option value="pack">pack</option>
                            </select>
                          </div>

                          <div className="space-y-2 sm:col-span-2">
                            <Label className="text-[14px] font-semibold">
                              Price (paise)
                            </Label>
                            <Input
                              type="number"
                              value={variant.price}
                              onChange={(e) =>
                                handleVariantChange(
                                  index,
                                  "price",
                                  e.target.value
                                )
                              }
                              className="h-11 rounded-xl px-3.5 text-[15px]"
                              required
                            />
                          </div>
                        </div>
                      </div>
                    ))}

                    <Button
                      type="button"
                      variant="outline"
                      onClick={addVariant}
                      className="h-10 rounded-xl text-[14px] font-semibold"
                    >
                      Add another variant
                    </Button>
                  </div>

                  {error && (
                    <p className="text-[14px] font-medium text-destructive">
                      {error}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="submit"
                      disabled={saving}
                      className="h-10 rounded-xl px-4 text-[14px] font-semibold"
                    >
                      {saving ? "Saving..." : "Save changes"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={cancelEdit}
                      disabled={saving}
                      className="h-10 rounded-xl px-4 text-[14px] font-semibold"
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="flex items-center gap-4">
                  <div className="size-14 shrink-0 overflow-hidden rounded-xl bg-muted ring-1 ring-border/60">
                    {product.images?.[0] ? (
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        className="size-full object-cover"
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center text-[11px] text-muted-foreground">
                        No img
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[16px] font-bold text-foreground">
                      {product.name}
                    </p>
                    <p className="truncate text-[13px] text-muted-foreground">
                      {product.category?.name || "Uncategorized"}
                      {product.variants?.length > 1
                        ? ` · ${product.variants.length} variants`
                        : ""}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
                      <p>
                        <span className="text-muted-foreground">Price: </span>
                        <span className="font-semibold text-foreground">
                          {priceLabel(product.variants)}
                        </span>
                      </p>
                      <p>
                        <span className="text-muted-foreground">
                          Available qty:{" "}
                        </span>
                        <span className="font-semibold text-foreground">
                          {totalStock(product.variants)}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => startEdit(product)}
                      className="h-9 rounded-xl px-3 text-[13px] font-semibold"
                    >
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={deletingId === product._id}
                      onClick={() => handleDelete(product)}
                      className="h-9 rounded-xl px-3 text-[13px] font-semibold text-destructive hover:text-destructive"
                    >
                      {deletingId === product._id ? "Deleting..." : "Delete"}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {!loading && pagination.totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={pagination.page <= 1}
            onClick={() => loadProducts(pagination.page - 1)}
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
            onClick={() => loadProducts(pagination.page + 1)}
            className="h-10 rounded-xl px-4 text-[14px] font-semibold"
          >
            Next
          </Button>
        </div>
      )}
    </section>
  );
};

export default ViewProducts;
