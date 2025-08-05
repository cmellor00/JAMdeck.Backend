import db from "../db/db.js";

export const getAllDecks = () => {
    return db.query("SELECT * FROM decks ORDER BY updated_at DESC");
};

export const getDeckById = async (deckId) => {
    const deckResult = await db.query("SELECT * FROM decks WHERE id = $1", [deckId]);
    if (!deckResult.rows.length) return null;

    const slidesResult = await db.query(
        `SELECT s.*
     FROM deck_slides ds
     JOIN slides s ON ds.slide_id = s.id
     WHERE ds.deck_id = $1
     ORDER BY ds.position`,
        [deckId]
    );

    return {
        ...deckResult.rows[0],
        slides: slidesResult.rows
    };
};

export const insertDeck = async (name, description, userId, slide_order) => {
    const client = await db.connect();
    try {
        await client.query("BEGIN");

        const deckResult = await client.query(
            `INSERT INTO decks (name, description, created_by)
       VALUES ($1, $2, $3) RETURNING *`,
            [name, description, userId]
        );
        const deckId = deckResult.rows[0].id;

        for (let i = 0; i < slide_order.length; i++) {
            await client.query(
                `INSERT INTO deck_slides (deck_id, slide_id, position)
         VALUES ($1, $2, $3)`,
                [deckId, slide_order[i], i + 1]
            );
        }

        await client.query("COMMIT");
        return deckResult.rows[0];
    } catch (err) {
        await client.query("ROLLBACK");
        throw err;
    } finally {
        client.release();
    }
};

export const updateDeckById = async (deckId, name, description, slide_order) => {
    const client = await db.connect();
    try {
        await client.query("BEGIN");

        await client.query(
            `UPDATE decks SET name=$1, description=$2, updated_at=now() WHERE id=$3`,
            [name, description, deckId]
        );

        await client.query("DELETE FROM deck_slides WHERE deck_id=$1", [deckId]);

        for (let i = 0; i < slide_order.length; i++) {
            await client.query(
                `INSERT INTO deck_slides (deck_id, slide_id, position)
         VALUES ($1, $2, $3)`,
                [deckId, slide_order[i], i + 1]
            );
        }

        await client.query("COMMIT");
    } catch (err) {
        await client.query("ROLLBACK");
        throw err;
    } finally {
        client.release();
    }
};

export const deleteDeckById = (deckId) => {
    return db.query("DELETE FROM decks WHERE id=$1", [deckId]);
};
