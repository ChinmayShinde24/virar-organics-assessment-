import Category from "../models/Category.js";
import Product from "../models/Product.js";
import { searchQuerySchema } from "../types/search.js";
import { escapeRegex } from "../helpers/escapeRegex.js";

const formatZodError = (error) =>
  error.issues.map((issue) => issue.message).join(", ");

export const searchCatalog = async (req, res) => {
  try {
    const parsed = searchQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(parsed.error),
      });
    }

    const { q, limit } = parsed.data;
    const pattern = escapeRegex(q);

    const [categories, products] = await Promise.all([
      Category.find({
        isActive: true,
        $or: [
          { name: { $regex: pattern, $options: "i" } },
          { slug: { $regex: pattern, $options: "i" } },
          { description: { $regex: pattern, $options: "i" } },
        ],
      })
        .select("name slug image description")
        .sort({ name: 1 })
        .limit(limit)
        .lean(),
      Product.find({
        isActive: true,
        $or: [
          { name: { $regex: pattern, $options: "i" } },
          { description: { $regex: pattern, $options: "i" } },
          { "variants.sku": { $regex: pattern, $options: "i" } },
        ],
      })
        .populate("category", "name slug")
        .select("name images category variants")
        .sort({ name: 1 })
        .limit(limit)
        .lean(),
    ]);

    return res.status(200).json({
      success: true,
      query: q,
      categories,
      products,
      counts: {
        categories: categories.length,
        products: products.length,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to search",
      error: error.message,
    });
  }
};
