export const isAdminOrSales = (req, res, next) => {
  const role = req.user?.role;

  if (role !== "admin" && role !== "sales_executive") {
    return res.status(403).json({
      success: false,
      message: "Access denied. Admin or sales executive only.",
    });
  }

  next();
};
