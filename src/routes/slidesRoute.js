import express from "express";
import multer from "multer";
import path from "path";
import {
    getSlides,
    getSlideById,
    createSlide,
    updateSlide,
    deleteSlide
} from "../controllers/slidesController.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import db from "../db/db.js";

const router = express.Router();

// Multer storage configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, "uploads/"),
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// Public GET routes
router.get("/", getSlides);
router.get("/:id", getSlideById);
router.delete("/:id", verifyToken, deleteSlide);

// Protected create slide (JSON only)
router.post("/", verifyToken, createSlide);


router.post("/upload", verifyToken, upload.single("file"), async (req, res) => {
    try {
        const title = req.body.title || req.file.originalname;
        const type = req.file.mimetype.includes("pdf") ? "pdf" : "image";
        const contentUrl = `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`;

        const result = await db.query(
            `INSERT INTO slides (title, type, content_url, created_by)
             VALUES ($1, $2, $3, $4) RETURNING *`,
            [title, type, contentUrl, req.user.id]
        );

        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error("❌ Upload error:", err);
        res.status(500).json({ error: "File upload failed" });
    }
});


router.put("/:id", verifyToken, updateSlide);
router.delete("/:id", verifyToken, deleteSlide);

export default router;
