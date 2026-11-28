import Order from "../models/Order.js";
import Lead from "../models/Lead.js";
import {
  getIndiaDayRange,
  getIndiaMonthRange,
  toIndiaDateString,
  INDIA_TZ,
} from "./indiaTime.js";

/** Count orders created on today's India calendar date */
export const countOrdersToday = async (now = new Date()) => {
  const { start, end } = getIndiaDayRange(now);

  return Order.countDocuments({
    createdAt: { $gte: start, $lte: end },
  });
};

/** Sum totalPrice of paid orders in the current India calendar month */
export const sumPaidRevenueThisMonth = async (now = new Date()) => {
  const { start, end } = getIndiaMonthRange(now);

  const [result] = await Order.aggregate([
    {
      $match: {
        paymentStatus: "paid",
        createdAt: { $gte: start, $lte: end },
      },
    },
    {
      $group: {
        _id: null,
        revenue: { $sum: "$totalPrice" },
      },
    },
  ]);

  return result?.revenue || 0;
};

/** Total lead documents (each enquiry counts, even from same user) */
export const countAllLeads = async () => Lead.countDocuments();

/**
 * Leads with a follow-up note due on today's India calendar date.
 * Returns one row per matching note (lead + note details).
 */
export const getTodaysFollowUps = async (now = new Date()) => {
  const today = toIndiaDateString(now);

  return Lead.aggregate([
    { $unwind: "$notes" },
    {
      $match: {
        "notes.followUpRequired": true,
        "notes.followUpDate": { $ne: null },
      },
    },
    {
      $match: {
        $expr: {
          $eq: [
            {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$notes.followUpDate",
                timezone: INDIA_TZ,
              },
            },
            today,
          ],
        },
      },
    },
    {
      $project: {
        _id: 0,
        leadId: "$_id",
        name: 1,
        email: 1,
        phone: 1,
        status: 1,
        message: 1,
        items: 1,
        noteId: "$notes._id",
        noteText: "$notes.text",
        noteDate: "$notes.date",
        followUpDate: "$notes.followUpDate",
      },
    },
    { $sort: { followUpDate: 1, name: 1 } },
  ]);
};

export const getDashboardStats = async (now = new Date()) => {
  const [ordersToday, revenueThisMonth, newLeads, todaysFollowUps] =
    await Promise.all([
      countOrdersToday(now),
      sumPaidRevenueThisMonth(now),
      countAllLeads(),
      getTodaysFollowUps(now),
    ]);

  return {
    ordersToday,
    revenueThisMonth,
    newLeads,
    todaysFollowUps,
    todaysFollowUpCount: todaysFollowUps.length,
  };
};
