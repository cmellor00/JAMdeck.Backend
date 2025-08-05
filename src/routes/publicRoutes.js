import express from "express";
import db from "../db/db.js";

const router = express.Router();

// Public GET deck by ID with slides
router.get("/decks/:id", async (req, res) => {
    try {
        const deckRes = await db.query(
            "SELECT * FROM decks WHERE id = $1",
            [req.params.id]
        );
        if (deckRes.rows.length === 0) {
            return res.status(404).json({ error: "Deck not found" });
        }

        const slidesRes = await db.query(
            `SELECT s.*, ds.position
             FROM slides s
             JOIN deck_slides ds ON s.id = ds.slide_id
             WHERE ds.deck_id = $1
             ORDER BY ds.position ASC`,
            [req.params.id]
        );

        const deck = deckRes.rows[0];
        deck.slides = slidesRes.rows;

        res.json(deck);
    } catch (err) {
        console.error("Error fetching public deck:", err);
        res.status(500).json({ error: "Server error" });
    }
});

// Optional: public list of all slides
router.get("/slides", async (req, res) => {
    try {
        const result = await db.query("SELECT * FROM slides ORDER BY id DESC");
        res.json(result.rows);
    } catch (err) {
        console.error("Error fetching slides:", err);
        res.status(500).json({ error: "Server error" });
    }
});

export default router;
