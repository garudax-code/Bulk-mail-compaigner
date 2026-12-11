import {Router} from "express";

import {
  uploadImage // new
} from "../controllers/upload.controller";

import {
  imageUpload, // new
} from "../middleware/upload.middleware";
import { uploadCsv } from "../controllers/campaign.controller";

const router = Router();

router.post(
 "/upload",
 imageUpload.single("imageFile"),
 uploadImage
);
router.post("/upload", imageUpload.single("file"), uploadImage);

export default router;