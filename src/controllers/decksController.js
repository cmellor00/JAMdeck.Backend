import db from "../db/db.js";

// GET all decks
export const getDecks = async (req, res) => {
    try {
        const result = await db.query("SELECT * FROM decks");
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// GET single deck by ID (with slides ordered by position)
export const getDeckById = async (req, res) => {
    try {
        const deckRes = await db.query("SELECT * FROM decks WHERE id = $1", [req.params.id]);
        const slidesRes = await db.query(
            `SELECT s.*, ds.id AS deck_slide_id, ds.position
     FROM slides s
     JOIN deck_slides ds ON s.id = ds.slide_id
     WHERE ds.deck_id = $1
     ORDER BY ds.position ASC`,
            [req.params.id]
        );
        if (deckRes.rows.length === 0) return res.status(404).json({ error: "Deck not found" });
        const deck = deckRes.rows[0];
        deck.slides = slidesRes.rows;
        res.json(deck);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// CREATE a new deck
export const createDeck = async (req, res) => {
    const { name, description } = req.body;
    try {
        const result = await db.query(
            "INSERT INTO decks (name, description, created_by) VALUES ($1, $2, $3) RETURNING *",
            [name, description, req.user.id]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// UPDATE a deck
export const updateDeck = async (req, res) => {
    const { name, description } = req.body;
    try {
        const result = await db.query(
            "UPDATE decks SET name = $1, description = $2, updated_at = NOW() WHERE id = $3 RETURNING *",
            [name, description, req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: "Deck not found" });
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// DELETE a deck
export const deleteDeck = async (req, res) => {
    try {
        const result = await db.query("DELETE FROM decks WHERE id = $1 RETURNING *", [req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: "Deck not found" });
        res.json({ message: "Deck deleted" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// ADD slide to a deck
export const addSlideToDeck = async (req, res) => {
    const { id } = req.params; // deck_id
    const { slide_id } = req.body;

    if (!slide_id) {
        return res.status(400).json({ error: "slide_id is required" });
    }

    try {
        // Find next available position in deck
        const posResult = await db.query(
            `SELECT COALESCE(MAX(position), 0) + 1 AS next_pos 
             FROM deck_slides WHERE deck_id = $1`,
            [id]
        );
        const nextPos = posResult.rows[0].next_pos;

        // Insert slide into deck_slides
        const insertResult = await db.query(
            `INSERT INTO deck_slides (deck_id, slide_id, position)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [id, slide_id, nextPos]
        );

        res.status(201).json(insertResult.rows[0]);
    } catch (err) {
        console.error("❌ Error adding slide to deck:", err);
        res.status(500).json({ error: "Failed to add slide to deck" });
    }
};

export const moveSlideInDeck = async (req, res) => {
    const { deckId, slideId } = req.params;
    const { direction } = req.body;

    if (!["up", "down"].includes(direction)) {
        return res.status(400).json({ error: "Invalid direction" });
    }

    const client = await db.connect();

    try {
        await client.query("BEGIN");

        // Get current position
        const posRes = await client.query(
            "SELECT position FROM deck_slides WHERE deck_id = $1 AND slide_id = $2",
            [deckId, slideId]
        );
        if (posRes.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({ error: "Slide not found in deck" });
        }
        const currentPos = posRes.rows[0].position;
        const targetPos = direction === "up" ? currentPos - 1 : currentPos + 1;

        // Prevent moving past top/bottom
        const maxPosRes = await client.query(
            "SELECT MAX(position) AS max_pos FROM deck_slides WHERE deck_id = $1",
            [deckId]
        );
        const maxPos = maxPosRes.rows[0].max_pos;
        if (targetPos < 1 || targetPos > maxPos) {
            await client.query("ROLLBACK");
            return res.status(400).json({ error: `Cannot move slide further ${direction}` });
        }

        // Get the slide currently in target position
        const swapRes = await client.query(
            "SELECT slide_id FROM deck_slides WHERE deck_id = $1 AND position = $2",
            [deckId, targetPos]
        );
        const swapSlideId = swapRes.rows[0].slide_id;

        // 1️⃣ Temporarily move current slide to a safe position
        await client.query(
            "UPDATE deck_slides SET position = -1 WHERE deck_id = $1 AND slide_id = $2",
            [deckId, slideId]
        );

        // 2️⃣ Move swap slide into current slide's position
        await client.query(
            "UPDATE deck_slides SET position = $1 WHERE deck_id = $2 AND slide_id = $3",
            [currentPos, deckId, swapSlideId]
        );

        // 3️⃣ Move current slide into target position
        await client.query(
            "UPDATE deck_slides SET position = $1 WHERE deck_id = $2 AND slide_id = $3",
            [targetPos, deckId, slideId]
        );

        await client.query("COMMIT");

        res.json({ message: `Slide moved ${direction}` });
    } catch (err) {
        await client.query("ROLLBACK");
        console.error("Error moving slide:", err);
        res.status(500).json({ error: "Failed to move slide" });
    } finally {
        client.release();
    }
};


// REMOVE slide from a deck
export const removeSlideFromDeck = async (req, res) => {
    const { deckId, slideId } = req.params;

    try {
        const result = await db.query(
            "DELETE FROM deck_slides WHERE deck_id = $1 AND slide_id = $2 RETURNING *",
            [deckId, slideId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Slide not found in deck" });
        }

        res.json({ message: "Slide removed from deck" });
    } catch (err) {
        console.error("❌ Error removing slide from deck:", err);
        res.status(500).json({ error: "Failed to remove slide from deck" });
    }
};

