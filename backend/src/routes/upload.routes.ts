import { Router } from "express";
import { createCloudinaryUploadSignature } from "../config/cloudinary";
import { requireAuth } from "../middleware/auth";

const router = Router();

router.get("/signature", requireAuth, (req, res) => {
  const folder = typeof req.query.folder === "string" ? req.query.folder : "dinefast/menu";
  res.json({ success: true, data: createCloudinaryUploadSignature(folder) });
});

export default router;
