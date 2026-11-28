import Product from "../models/Product.js";
import Category from "../models/Category.js";
import {
  createProductSchema,
  updateProductSchema,
  getProductsQuerySchema,
  mongoIdSchema,
} from "../types/product.js";
import { uploadToCloudinary } from "../helpers/cloudinary.js";
import { upload, parseFormData } from "../helpers/multer.js";
import { normalizeFormBody } from "../helpers/formData.js";
import { generateSku } from "../helpers/generateSku.js";

const formatZodError = (error) =>
  error.issues.map((issue) => issue.message).join(", ");

export const createProduct = async (req, res) => {
  try {
    await parseFormData(upload.array("images", 5))(req, res);

    const body = normalizeFormBody(req.body);
    const parsed = createProductSchema.safeParse(body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(parsed.error),
      });
    }

    const category = await Category.findById(parsed.data.category);

    if (!category || !category.isActive) {
      return res.status(400).json({
        success: false,
        message: "Category not found or inactive",
      });
    }

    const files = req.files || [];
    const images = [];

    for (const file of files) {
      const uploaded = await uploadToCloudinary(file.buffer);
      images.push(uploaded.url);
    }

    const variants = parsed.data.variants.map((variant) => ({
      ...variant,
      sku:
        variant.sku ||
        generateSku(
          parsed.data.name,
          variant.quantity.value,
          variant.quantity.unit
        ),
    }));

    if (variants.some((variant) => !variant.sku)) {
      return res.status(400).json({
        success: false,
        message: "Could not generate a valid SKU for one or more variants",
      });
    }

    const product = await Product.create({
      ...parsed.data,
      variants,
      images,
    });

    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      product,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Duplicate SKU is not allowed",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create product",
      error: error.message,
    });
  }
};

export const getProducts = async (req, res) => {
  try {
    const parsed = getProductsQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(parsed.error),
      });
    }

    const { page, limit, category, search } = parsed.data;
    const filter = { isActive: true };

    if (category) {
      const isObjectId = /^[a-fA-F0-9]{24}$/.test(category);

      if (isObjectId) {
        filter.category = category;
      } else {
        const categoryDoc = await Category.findOne({
          slug: category.toLowerCase(),
          isActive: true,
        }).select("_id");

        if (!categoryDoc) {
          return res.status(404).json({
            success: false,
            message: "Category not found",
          });
        }

        filter.category = categoryDoc._id;
      }
    }

    if (search) {
      filter.name = { $regex: search, $options: "i" };
    }

    const skip = (page - 1) * limit;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate("category", "name slug")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Product.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch products",
      error: error.message,
    });
  }
};

export const getProductById = async (req, res) => {
  try {
    const params = mongoIdSchema.safeParse(req.params);

    if (!params.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(params.error),
      });
    }

    const product = await Product.findOne({
      _id: params.data.id,
      isActive: true,
    }).populate("category", "name slug");

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch product",
      error: error.message,
    });
  }
};

export const updateProduct = async (req, res) => {
  try {
    const params = mongoIdSchema.safeParse(req.params);

    if (!params.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(params.error),
      });
    }

    await parseFormData(upload.array("images", 5))(req, res);

    const body = normalizeFormBody(req.body);
    const parsed = updateProductSchema.safeParse(body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(parsed.error),
      });
    }

    const product = await Product.findById(params.data.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    if (parsed.data.category) {
      const category = await Category.findById(parsed.data.category);

      if (!category || !category.isActive) {
        return res.status(400).json({
          success: false,
          message: "Category not found or inactive",
        });
      }
    }

    Object.assign(product, parsed.data);

    if (parsed.data.variants) {
      const productName = parsed.data.name || product.name;
      product.variants = parsed.data.variants.map((variant) => ({
        ...variant,
        sku:
          variant.sku ||
          generateSku(
            productName,
            variant.quantity.value,
            variant.quantity.unit
          ),
      }));
    }

    if (req.files?.length) {
      const images = [];

      for (const file of req.files) {
        const uploaded = await uploadToCloudinary(file.buffer);
        images.push(uploaded.url);
      }

      product.images = images;
    }

    await product.save();

    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      product,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Duplicate SKU is not allowed",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update product",
      error: error.message,
    });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const params = mongoIdSchema.safeParse(req.params);

    if (!params.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(params.error),
      });
    }

    const product = await Product.findByIdAndUpdate(
      params.data.id,
      { isActive: false },
      { new: true }
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully",
      product,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete product",
      error: error.message,
    });
  }
};
