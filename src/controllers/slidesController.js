import * as Slides from "../models/slidesModel.js";
import db from "../db/db.js";

export const getSlides = async (req, res) => {
    try {
        const result = await Slides.getAllSlides();
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const getSlideById = async (req, res) => {
    try {
        const result = await Slides.getSlideById(req.params.id);
        if (!result.rows.length) return res.status(404).json({ error: "Slide not found" });
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const createSlide = async (req, res) => {
    const { title, type, content_url, content_html } = req.body;
    try {
        const result = await Slides.insertSlide(title, type, content_url, content_html, req.user.id);
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const updateSlide = async (req, res) => {
    const { title, type, content_url, content_html } = req.body;
    try {
        const result = await Slides.updateSlideById(req.params.id, title, type, content_url, content_html);
        if (!result.rows.length) return res.status(404).json({ error: "Slide not found" });
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};


// DELETE slide from library
export const deleteSlide = async (req, res) => {
    const { id } = req.params;

    try {
        // First, remove it from any decks it's in
        await db.query("DELETE FROM deck_slides WHERE slide_id = $1", [id]);

        // Then, delete from slides table
        const result = await db.query("DELETE FROM slides WHERE id = $1 RETURNING *", [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Slide not found" });
        }

        res.json({ message: "Slide deleted successfully" });
    } catch (err) {
        console.error("❌ Error deleting slide:", err);
        res.status(500).json({ error: "Failed to delete slide" });
    }
};
