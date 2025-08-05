// routes/uploadRoutes.js
import express from "express";
import multer from "multer";
import path from "path";

const router = express.Router();

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, "uploads/"),
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});

const upload = multer({ storage });

router.post("/slides/upload", upload.array("files"), (req, res) => {
    const fileUrls = req.files.map(file => `/uploads/${file.filename}`);
    res.json({ uploaded: fileUrls });
});

export default router;
