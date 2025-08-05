import express from "express";
import {
    getDecks,
    getDeckById,
    createDeck,
    updateDeck,
    deleteDeck,
    addSlideToDeck,
    moveSlideInDeck,
    removeSlideFromDeck
} from "../controllers/decksController.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

// Public routes
router.get("/", getDecks);
router.get("/:id", getDeckById);

// Protected routes
router.post("/", verifyToken, createDeck);
router.put("/:id", verifyToken, updateDeck);
router.delete("/:id", verifyToken, deleteDeck);
router.post("/:id/slides", verifyToken, addSlideToDeck);
router.put("/:deckId/slides/:slideId/move", verifyToken, moveSlideInDeck);
router.delete("/:deckId/slides/:slideId", verifyToken, removeSlideFromDeck);

export default router;
