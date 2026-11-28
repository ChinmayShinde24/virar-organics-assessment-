import Category from "../models/Category.js";
import {
  createCategorySchema,
  updateCategorySchema,
  mongoIdSchema,
} from "../types/category.js";
import { uploadToCloudinary } from "../helpers/cloudinary.js";
import { upload, parseFormData } from "../helpers/multer.js";
import { normalizeFormBody } from "../helpers/formData.js";
import { generateSlug } from "../helpers/generateSlug.js";

const formatZodError = (error) =>
  error.issues.map((issue) => issue.message).join(", ");

export const getCategories = async (req, res) => {
  try {
    const categories = await Category.find({ isActive: true })
      .select("name slug image description")
      .sort({ name: 1 });

    return res.status(200).json({
      success: true,
      categories,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch categories",
      error: error.message,
    });
  }
};

export const createCategory = async (req, res) => {
  try {
    await parseFormData(upload.single("image"))(req, res);

    const body = normalizeFormBody(req.body);
    const parsed = createCategorySchema.safeParse(body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(parsed.error),
      });
    }

    let image = "";

    if (req.file) {
      const uploaded = await uploadToCloudinary(req.file.buffer);
      image = uploaded.url;
    }

    const slug = parsed.data.slug || generateSlug(parsed.data.name);

    if (!slug) {
      return res.status(400).json({
        success: false,
        message: "Could not generate a valid slug from name",
      });
    }

    const category = await Category.create({
      ...parsed.data,
      slug,
      image,
    });

    return res.status(201).json({
      success: true,
      message: "Category created successfully",
      category,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Category name or slug already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create category",
      error: error.message,
    });
  }
};

export const updateCategory = async (req, res) => {
  try {
    const params = mongoIdSchema.safeParse(req.params);

    if (!params.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(params.error),
      });
    }

    await parseFormData(upload.single("image"))(req, res);

    const body = normalizeFormBody(req.body);
    const parsed = updateCategorySchema.safeParse(body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(parsed.error),
      });
    }

    const category = await Category.findById(params.data.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    Object.assign(category, parsed.data);

    if (!category.slug && category.name) {
      category.slug = generateSlug(category.name);
    }

    if (req.file) {
      const uploaded = await uploadToCloudinary(req.file.buffer);
      category.image = uploaded.url;
    }

    await category.save();

    return res.status(200).json({
      success: true,
      message: "Category updated successfully",
      category,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Category name or slug already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update category",
      error: error.message,
    });
  }
};

export const deleteCategory = async (req, res) => {
  try {
    const params = mongoIdSchema.safeParse(req.params);

    if (!params.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(params.error),
      });
    }

    const category = await Category.findByIdAndUpdate(
      params.data.id,
      { isActive: false },
      { new: true }
    );

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Category deleted successfully",
      category,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete category",
      error: error.message,
    });
  }
};
