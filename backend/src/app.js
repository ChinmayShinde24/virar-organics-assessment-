import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import authRoutes from "./route/auth.routes.js";
import categoryRoutes from "./route/category.routes.js";
import productRoutes from "./route/product.routes.js";
import cartRoutes from "./route/cart.routes.js";
import orderRoutes from "./route/order.routes.js";
import leadRoutes from "./route/lead.routes.js";
import dashboardRoutes from "./route/dashboard.routes.js";
import searchRoutes from "./route/search.routes.js";

const app = express();

// Required on Render (proxy) so secure cookies work correctly
app.set("trust proxy", 1);

app.use(
  express.json({
    verify: (req, _res, buf) => {
      if (req.originalUrl === "/api/orders/webhook") {
        req.rawBody = buf;
      }
    },
  })
);
app.use(express.urlencoded({ extended: true }));
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(cookieParser());

app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/leads", leadRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/search", searchRoutes);

export default app;
