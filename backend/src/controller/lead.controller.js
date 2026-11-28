import Lead from "../models/Lead.js";
import Product from "../models/Product.js";
import {
  addLeadNoteSchema,
  createLeadSchema,
  leadIdParamSchema,
  updateLeadStatusSchema,
} from "../types/lead.js";

const formatZodError = (error) =>
  error.issues.map((issue) => issue.message).join(", ");

export const createLead = async (req, res) => {
  try {
    const parsed = createLeadSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(parsed.error),
      });
    }

    const { items, message } = parsed.data;
    const user = req.user;

    const productIds = items.map((item) => item.productId);
    const products = await Product.find({
      _id: { $in: productIds },
      isActive: true,
    }).select("_id name");

    if (products.length !== productIds.length) {
      return res.status(400).json({
        success: false,
        message: "One or more selected products are invalid or inactive",
      });
    }

    const productNameById = Object.fromEntries(
      products.map((product) => [String(product._id), product.name])
    );

    const leadItems = items.map((item) => ({
      productId: item.productId,
      productName: productNameById[item.productId],
      quantity: item.quantity,
    }));

    const lead = await Lead.create({
      userId: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      items: leadItems,
      message: message || "",
      status: "new",
      notes: [],
    });

    return res.status(201).json({
      success: true,
      message: "Enquiry submitted successfully",
      lead,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to submit enquiry",
      error: error.message,
    });
  }
};

export const getMyLeads = async (req, res) => {
  try {
    const leads = await Lead.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .select("-notes")
      .lean();

    return res.status(200).json({
      success: true,
      count: leads.length,
      leads,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch your enquiries",
      error: error.message,
    });
  }
};

export const getLeads = async (req, res) => {
  try {
    const leads = await Lead.find()
      .sort({ createdAt: -1 })
      .populate("userId", "name email phone")
      .populate("notes.createdBy", "name email role")
      .lean();

    return res.status(200).json({
      success: true,
      count: leads.length,
      leads,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch leads",
      error: error.message,
    });
  }
};

export const updateLeadStatus = async (req, res) => {
  try {
    const params = leadIdParamSchema.safeParse(req.params);
    if (!params.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(params.error),
      });
    }

    const body = updateLeadStatusSchema.safeParse(req.body);
    if (!body.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(body.error),
      });
    }

    const lead = await Lead.findById(params.data.id);
    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Lead not found",
      });
    }

    lead.status = body.data.status;
    await lead.save();

    const populated = await Lead.findById(lead._id)
      .populate("userId", "name email phone")
      .populate("notes.createdBy", "name email role")
      .lean();

    return res.status(200).json({
      success: true,
      message: "Lead status updated",
      lead: populated,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update lead status",
      error: error.message,
    });
  }
};

export const addLeadNote = async (req, res) => {
  try {
    const params = leadIdParamSchema.safeParse(req.params);
    if (!params.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(params.error),
      });
    }

    const body = addLeadNoteSchema.safeParse(req.body);
    if (!body.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(body.error),
      });
    }

    const lead = await Lead.findById(params.data.id);
    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Lead not found",
      });
    }

    const { text, followUpRequired, followUpDate } = body.data;

    lead.notes.push({
      text,
      date: new Date(),
      followUpRequired: Boolean(followUpRequired),
      followUpDate:
        followUpRequired && followUpDate ? new Date(followUpDate) : null,
      createdBy: req.user._id,
    });

    await lead.save();

    const populated = await Lead.findById(lead._id)
      .populate("userId", "name email phone")
      .populate("notes.createdBy", "name email role")
      .lean();

    return res.status(201).json({
      success: true,
      message: "Note added",
      lead: populated,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to add note",
      error: error.message,
    });
  }
};
