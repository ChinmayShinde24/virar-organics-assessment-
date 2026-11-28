import { useState } from "react";
import AddCategoryForm from "@/components/products/AddCategoryForm";
import AddProductForm from "@/components/products/AddProductForm";
import ViewCategories from "@/components/products/ViewCategories";
import ViewProducts from "@/components/products/ViewProducts";

const tabs = [
  { id: "category", label: "Add Category" },
  { id: "product", label: "Add Product" },
  { id: "view-categories", label: "View Categories" },
  { id: "view-products", label: "View Products" },
];

const AddProductsPage = () => {
  const [activeTab, setActiveTab] = useState("category");

  const content =
    activeTab === "category" ? (
      <AddCategoryForm />
    ) : activeTab === "product" ? (
      <AddProductForm />
    ) : activeTab === "view-categories" ? (
      <ViewCategories />
    ) : (
      <ViewProducts />
    );

  return (
    <div className="auth-shell min-h-[calc(100dvh-4rem)] px-4 py-10">
      <div className="mx-auto w-full max-w-3xl">
        <div className="mb-8">
          <h1 className="text-[28px] font-bold tracking-tight text-foreground sm:text-[32px]">
            Add Products
          </h1>
          <p className="mt-1.5 text-[15px] text-muted-foreground">
            Manage categories and products for the store catalog.
          </p>
        </div>

        <div className="mb-6 flex flex-wrap gap-2 rounded-2xl bg-muted/70 p-1.5 ring-1 ring-border/60">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={[
                "flex-1 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-colors sm:text-[14px]",
                activeTab === tab.id
                  ? "bg-card text-primary shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              ].join(" ")}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {content}
      </div>
    </div>
  );
};

export default AddProductsPage;
