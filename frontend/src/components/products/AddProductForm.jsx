import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createProduct, getCategories } from "@/api/products";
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

const AddProductForm = () => {
  const [form, setForm] = useState({
    name: "",
    description: "",
    category: "",
  });
  const [variants, setVariants] = useState([emptyVariant()]);
  const [categories, setCategories] = useState([]);
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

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

      const data = await createProduct(formData);

      toast.add({
        type: "success",
        title: "Product created",
        description: data.product?.name || "Saved successfully",
      });

      setForm({ name: "", description: "", category: "" });
      setVariants([emptyVariant()]);
      setImages([]);
      e.target.reset();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create product");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-2xl bg-card/90 p-6 ring-1 ring-border/70 sm:p-7">
      <div className="mb-5">
        <h2 className="text-[22px] font-bold tracking-tight text-foreground">
          Add Product
        </h2>
        <p className="mt-1 text-[14px] text-muted-foreground">
          Add a product with one or more variants (price in paise).
        </p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="space-y-2">
          <Label htmlFor="product-name" className="text-[14px] font-semibold">
            Name
          </Label>
          <Input
            id="product-name"
            name="name"
            type="text"
            value={form.name}
            onChange={handleFormChange}
            placeholder="Organic Sugar"
            className="h-11 rounded-xl px-3.5 text-[15px]"
            required
          />
        </div>

        <div className="space-y-2">
          <Label
            htmlFor="product-description"
            className="text-[14px] font-semibold"
          >
            Description
          </Label>
          <textarea
            id="product-description"
            name="description"
            rows={3}
            value={form.description}
            onChange={handleFormChange}
            placeholder="Pure organic cane sugar"
            className="w-full rounded-xl border border-input bg-transparent px-3.5 py-2.5 text-[15px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </div>

        <div className="space-y-2">
          <Label
            htmlFor="product-category"
            className="text-[14px] font-semibold"
          >
            Category
          </Label>
          <select
            id="product-category"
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
          <Label htmlFor="product-images" className="text-[14px] font-semibold">
            Images
          </Label>
          <Input
            id="product-images"
            name="images"
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => setImages(Array.from(e.target.files || []))}
            className="h-11 rounded-xl px-3.5 text-[15px] file:mr-3 file:border-0 file:bg-transparent file:text-[14px] file:font-medium"
          />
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
                  <Label className="text-[14px] font-semibold">SKU</Label>
                  <Input
                    type="text"
                    value={variant.sku}
                    onChange={(e) =>
                      handleVariantChange(index, "sku", e.target.value)
                    }
                    placeholder="ORG-SUG-500G"
                    className="h-11 rounded-xl px-3.5 text-[15px]"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-[14px] font-semibold">Stock</Label>
                  <Input
                    type="number"
                    value={variant.stock}
                    onChange={(e) =>
                      handleVariantChange(index, "stock", e.target.value)
                    }
                    placeholder="40"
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
                      handleVariantChange(index, "quantityValue", e.target.value)
                    }
                    placeholder="500"
                    className="h-11 rounded-xl px-3.5 text-[15px]"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-[14px] font-semibold">Unit</Label>
                  <select
                    value={variant.quantityUnit}
                    onChange={(e) =>
                      handleVariantChange(index, "quantityUnit", e.target.value)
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
                      handleVariantChange(index, "price", e.target.value)
                    }
                    placeholder="8000"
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
          <p className="text-[14px] font-medium text-destructive">{error}</p>
        )}

        <Button
          type="submit"
          disabled={loading}
          className="h-11 w-full rounded-xl text-[15px] font-semibold sm:w-auto sm:px-6"
        >
          {loading ? "Creating..." : "Create product"}
        </Button>
      </form>
    </section>
  );
};

export default AddProductForm;
