import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Search, X } from "lucide-react";
import { searchCatalog } from "@/api/search";

const SearchBox = ({ className = "" }) => {
  const rootRef = useRef(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);

  useEffect(() => {
    const trimmed = query.trim();

    if (trimmed.length < 2) {
      setCategories([]);
      setProducts([]);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);

    const timer = setTimeout(async () => {
      try {
        const data = await searchCatalog(trimmed);
        if (!active) return;
        setCategories(data.categories || []);
        setProducts(data.products || []);
        setOpen(true);
      } catch {
        if (!active) return;
        setCategories([]);
        setProducts([]);
      } finally {
        if (active) setLoading(false);
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const hasQuery = query.trim().length >= 2;
  const hasResults = categories.length > 0 || products.length > 0;
  const showPanel = open && hasQuery;

  const clearSearch = () => {
    setQuery("");
    setCategories([]);
    setProducts([]);
    setOpen(false);
  };

  const closeAfterSelect = () => {
    setOpen(false);
  };

  return (
    <div ref={rootRef} className={`relative w-full max-w-md ${className}`}>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => {
            if (query.trim().length >= 2) setOpen(true);
          }}
          placeholder="Search products or categories"
          className="h-10 w-full rounded-xl border border-border/80 bg-background/90 pr-9 pl-9 text-[14px] outline-none transition focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          aria-label="Search products or categories"
        />
        {query && (
          <button
            type="button"
            onClick={clearSearch}
            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Clear search"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      {showPanel && (
        <div className="absolute z-50 mt-2 max-h-[70vh] w-full overflow-y-auto rounded-2xl border border-border bg-card p-2 shadow-lg">
          {loading && (
            <p className="px-3 py-3 text-[13px] text-muted-foreground">
              Searching...
            </p>
          )}

          {!loading && !hasResults && (
            <p className="px-3 py-3 text-[13px] text-muted-foreground">
              No results for &quot;{query.trim()}&quot;
            </p>
          )}

          {!loading && categories.length > 0 && (
            <div className="mb-1">
              <p className="px-3 py-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                Categories
              </p>
              <ul>
                {categories.map((category) => (
                  <li key={category._id}>
                    <Link
                      to={`/?category=${category.slug}`}
                      onClick={() => {
                        clearSearch();
                        closeAfterSelect();
                      }}
                      className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-muted"
                    >
                      <div className="size-9 overflow-hidden rounded-lg bg-muted">
                        {category.image ? (
                          <img
                            src={category.image}
                            alt=""
                            className="size-full object-cover"
                          />
                        ) : null}
                      </div>
                      <span className="text-[14px] font-semibold text-foreground">
                        {category.name}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {!loading && products.length > 0 && (
            <div>
              <p className="px-3 py-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                Products
              </p>
              <ul>
                {products.map((product) => {
                  const categorySlug = product.category?.slug;
                  const lowest = (product.variants || []).reduce(
                    (min, variant) =>
                      !min || variant.price < min.price ? variant : min,
                    null
                  );

                  return (
                    <li key={product._id}>
                      <Link
                        to={`/?product=${product._id}${
                          categorySlug ? `&category=${categorySlug}` : ""
                        }`}
                        onClick={() => {
                          clearSearch();
                          closeAfterSelect();
                        }}
                        className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-muted"
                      >
                        <div className="size-9 overflow-hidden rounded-lg bg-muted">
                          {product.images?.[0] ? (
                            <img
                              src={product.images[0]}
                              alt=""
                              className="size-full object-cover"
                            />
                          ) : null}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[14px] font-semibold text-foreground">
                            {product.name}
                          </p>
                          <p className="truncate text-[12px] text-muted-foreground">
                            {product.category?.name || "Product"}
                            {lowest
                              ? ` · ₹${Number(lowest.price).toLocaleString("en-IN")}`
                              : ""}
                          </p>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchBox;
