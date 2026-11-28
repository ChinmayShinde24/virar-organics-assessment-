import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createCategory } from "@/api/products";
import { generateSlug } from "@/helpers/generateSlug";
import { toast } from "@/components/ui/toast";

const AddCategoryForm = () => {
  const [form, setForm] = useState({
    name: "",
    slug: "",
    description: "",
  });
  const [image, setImage] = useState(null);
  const [slugManual, setSlugManual] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleNameChange = (e) => {
    const name = e.target.value;
    setForm((prev) => ({
      ...prev,
      name,
      slug: slugManual ? prev.slug : generateSlug(name),
    }));
  };

  const handleSlugChange = (e) => {
    setSlugManual(true);
    setForm((prev) => ({ ...prev, slug: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("name", form.name);
      formData.append("slug", form.slug || generateSlug(form.name));
      formData.append("description", form.description);
      if (image) {
        formData.append("image", image);
      }

      const data = await createCategory(formData);

      toast.add({
        type: "success",
        title: "Category created",
        description: data.category?.name || "Saved successfully",
      });

      setForm({ name: "", slug: "", description: "" });
      setImage(null);
      setSlugManual(false);
      e.target.reset();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create category");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-2xl bg-card/90 p-6 ring-1 ring-border/70 sm:p-7">
      <div className="mb-5">
        <h2 className="text-[22px] font-bold tracking-tight text-foreground">
          Add Category
        </h2>
        <p className="mt-1 text-[14px] text-muted-foreground">
          Create a new product category for the store.
        </p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="space-y-2">
          <Label htmlFor="category-name" className="text-[14px] font-semibold">
            Name
          </Label>
          <Input
            id="category-name"
            name="name"
            type="text"
            value={form.name}
            onChange={handleNameChange}
            placeholder="Grains & Cereals"
            className="h-11 rounded-xl px-3.5 text-[15px]"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="category-slug" className="text-[14px] font-semibold">
            Slug
          </Label>
          <Input
            id="category-slug"
            name="slug"
            type="text"
            value={form.slug}
            onChange={handleSlugChange}
            placeholder="grains-cereals"
            className="h-11 rounded-xl px-3.5 text-[15px]"
          />
        </div>

        <div className="space-y-2">
          <Label
            htmlFor="category-description"
            className="text-[14px] font-semibold"
          >
            Description
          </Label>
          <textarea
            id="category-description"
            name="description"
            rows={3}
            value={form.description}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, description: e.target.value }))
            }
            placeholder="Organic grains and cereals"
            className="w-full rounded-xl border border-input bg-transparent px-3.5 py-2.5 text-[15px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="category-image" className="text-[14px] font-semibold">
            Image
          </Label>
          <Input
            id="category-image"
            name="image"
            type="file"
            accept="image/*"
            onChange={(e) => setImage(e.target.files?.[0] || null)}
            className="h-11 rounded-xl px-3.5 text-[15px] file:mr-3 file:border-0 file:bg-transparent file:text-[14px] file:font-medium"
          />
        </div>

        {error && (
          <p className="text-[14px] font-medium text-destructive">{error}</p>
        )}

        <Button
          type="submit"
          disabled={loading}
          className="h-11 w-full rounded-xl text-[15px] font-semibold sm:w-auto sm:px-6"
        >
          {loading ? "Creating..." : "Create category"}
        </Button>
      </form>
    </section>
  );
};

export default AddCategoryForm;
