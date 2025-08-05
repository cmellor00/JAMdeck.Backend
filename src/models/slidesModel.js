import db from "../db/db.js";

export const getAllSlides = () => {
    return db.query("SELECT * FROM slides ORDER BY updated_at DESC");
};

export const getSlideById = (id) => {
    return db.query("SELECT * FROM slides WHERE id = $1", [id]);
};

export const insertSlide = (title, type, content_url, content_html, userId) => {
    return db.query(
        `INSERT INTO slides (title, type, content_url, content_html, created_by)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [title, type, content_url, content_html, userId]
    );
};

export const updateSlideById = (id, title, type, content_url, content_html) => {
    return db.query(
        `UPDATE slides
     SET title=$1, type=$2, content_url=$3, content_html=$4, updated_at=now()
     WHERE id=$5 RETURNING *`,
        [title, type, content_url, content_html, id]
    );
};

export const deleteSlideById = (id) => {
    return db.query("DELETE FROM slides WHERE id=$1", [id]);
};
