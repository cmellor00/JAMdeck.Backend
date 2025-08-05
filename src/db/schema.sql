-- =========================================
-- USERS TABLE
-- =========================================
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT DEFAULT 'admin', -- future-proof for roles like 'viewer', 'editor'
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now()
);

-- =========================================
-- SLIDES TABLE (Master Slide Library)
-- =========================================
CREATE TABLE slides (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('image', 'html')), -- only 'image' or 'html'
    content_url TEXT,     -- for image-based slides (S3/Supabase URL)
    content_html TEXT,    -- for HTML slides
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now()
);

-- =========================================
-- DECKS TABLE (Collection of Slides)
-- =========================================
CREATE TABLE decks (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now()
);

-- =========================================
-- DECK_SLIDES TABLE (Mapping + Order)
-- =========================================
CREATE TABLE deck_slides (
    id SERIAL PRIMARY KEY,
    deck_id INTEGER REFERENCES decks(id) ON DELETE CASCADE,
    slide_id INTEGER REFERENCES slides(id) ON DELETE CASCADE,
    position INTEGER NOT NULL, -- order in deck
    UNIQUE(deck_id, slide_id, position)
);

-- =========================================
-- INDEXES FOR PERFORMANCE
-- =========================================
CREATE INDEX idx_slides_created_by ON slides(created_by);
CREATE INDEX idx_decks_created_by ON decks(created_by);
CREATE INDEX idx_deck_slides_deck_id ON deck_slides(deck_id);
CREATE INDEX idx_deck_slides_slide_id ON deck_slides(slide_id);
