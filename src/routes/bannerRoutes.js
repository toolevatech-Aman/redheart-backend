import express from "express";
import authMiddleware from "../middlewares/authMiddleware.js";
import { checkAccess } from "../middlewares/checkAccess.js";
import { cacheResponse } from "../middlewares/cacheMiddleware.js";
import {
  getActiveBanners, listBanners, createBanner, updateBanner, reorderBanners, deleteBanner,
} from "../controllers/bannerController.js";

const router = express.Router();
const admin = [authMiddleware, checkAccess("overall")];

// Public: the live home-page banners. Short cache; admin saves bust it.
router.get("/active", cacheResponse(60), getActiveBanners);

router.get("/admin", ...admin, listBanners);
router.post("/admin", ...admin, createBanner);
router.put("/admin/reorder", ...admin, reorderBanners);
router.put("/admin/:id", ...admin, updateBanner);
router.delete("/admin/:id", ...admin, deleteBanner);

export default router;
