import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  deleteCategory,
  getCategories,
  updateCategory,
} from "@/api/products";
import { generateSlug } from "@/helpers/generateSlug";
import { toast } from "@/components/ui/toast";

const emptyForm = {
  name: "",
  slug: "",
  description: "",
};

const ViewCategories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [image, setImage] = useState(null);
  const [slugManual, setSlugManual] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const loadCategories = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getCategories();
      setCategories(data.categories || []);
    } catch (err) {
      setCategories([]);
      setError(err.response?.data?.message || "Failed to load categories");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const startEdit = (category) => {
    setEditingId(category._id);
    setForm({
      name: category.name || "",
      slug: category.slug || "",
      description: category.description || "",
    });
    setImage(null);
    setSlugManual(false);
    setError("");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(emptyForm);
    setImage(null);
    setSlugManual(false);
  };

  const handleNameChange = (e) => {
    const name = e.target.value;
    setForm((prev) => ({
      ...prev,
      name,
      slug: slugManual ? prev.slug : generateSlug(name),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editingId) return;

    setSaving(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("name", form.name);
      formData.append("slug", form.slug || generateSlug(form.name));
      formData.append("description", form.description);
      if (image) {
        formData.append("image", image);
      }

      const data = await updateCategory(editingId, formData);

      toast.add({
        type: "success",
        title: "Category updated",
        description: data.category?.name || "Saved successfully",
      });

      cancelEdit();
      await loadCategories();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update category");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (category) => {
    const confirmed = window.confirm(
      `Delete category "${category.name}"? This soft-deletes it from the store.`
    );
    if (!confirmed) return;

    setDeletingId(category._id);
    setError("");

    try {
      await deleteCategory(category._id);
      toast.add({
        type: "success",
        title: "Category deleted",
        description: category.name,
      });

      if (editingId === category._id) {
        cancelEdit();
      }

      await loadCategories();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete category");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="rounded-2xl bg-card/90 p-6 ring-1 ring-border/70 sm:p-7">
      <div className="mb-5">
        <h2 className="text-[22px] font-bold tracking-tight text-foreground">
          View Categories
        </h2>
        <p className="mt-1 text-[14px] text-muted-foreground">
          Edit or delete existing categories.
        </p>
      </div>

      {loading && (
        <p className="text-[15px] text-muted-foreground">Loading categories...</p>
      )}

      {!loading && error && !editingId && (
        <p className="mb-4 text-[14px] font-medium text-destructive">{error}</p>
      )}

      {!loading && categories.length === 0 && !error && (
        <p className="text-[15px] text-muted-foreground">
          No categories found.
        </p>
      )}

      {!loading && categories.length > 0 && (
        <div className="space-y-3">
          {categories.map((category) => (
            <div
              key={category._id}
              className="rounded-xl border border-border/80 p-4"
            >
              {editingId === category._id ? (
                <form className="space-y-4" onSubmit={handleSave}>
                  <div className="flex items-start gap-3">
                    {category.image && (
                      <img
                        src={category.image}
                        alt={form.name || category.name}
                        className="size-16 shrink-0 rounded-xl object-cover ring-1 ring-border/60"
                      />
                    )}
                    <div className="min-w-0 flex-1 space-y-4">
                      <div className="space-y-2">
                        <Label className="text-[14px] font-semibold">Name</Label>
                        <Input
                          type="text"
                          value={form.name}
                          onChange={handleNameChange}
                          className="h-11 rounded-xl px-3.5 text-[15px]"
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label className="text-[14px] font-semibold">Slug</Label>
                        <Input
                          type="text"
                          value={form.slug}
                          onChange={(e) => {
                            setSlugManual(true);
                            setForm((prev) => ({
                              ...prev,
                              slug: e.target.value,
                            }));
                          }}
                          className="h-11 rounded-xl px-3.5 text-[15px]"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label className="text-[14px] font-semibold">
                          Description
                        </Label>
                        <textarea
                          rows={3}
                          value={form.description}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              description: e.target.value,
                            }))
                          }
                          className="w-full rounded-xl border border-input bg-transparent px-3.5 py-2.5 text-[15px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label className="text-[14px] font-semibold">
                          Image
                        </Label>
                        <Input
                          type="file"
                          accept="image/*"
                          onChange={(e) =>
                            setImage(e.target.files?.[0] || null)
                          }
                          className="h-11 rounded-xl px-3.5 text-[15px] file:mr-3 file:border-0 file:bg-transparent file:text-[14px] file:font-medium"
                        />
                      </div>
                    </div>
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
                    {category.image ? (
                      <img
                        src={category.image}
                        alt={category.name}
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
                      {category.name}
                    </p>
                    <p className="truncate text-[13px] text-muted-foreground">
                      {category.slug}
                    </p>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => startEdit(category)}
                      className="h-9 rounded-xl px-3 text-[13px] font-semibold"
                    >
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={deletingId === category._id}
                      onClick={() => handleDelete(category)}
                      className="h-9 rounded-xl px-3 text-[13px] font-semibold text-destructive hover:text-destructive"
                    >
                      {deletingId === category._id ? "Deleting..." : "Delete"}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default ViewCategories;
