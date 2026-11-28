import { Router } from "express";
import { searchCatalog } from "../controller/search.controller.js";

const router = Router();

router.get("/", searchCatalog);

export default router;
