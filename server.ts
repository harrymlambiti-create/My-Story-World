import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import pg from "pg";
import { fileURLToPath } from "url";
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const initializeDatabase = async () => {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT,
        email TEXT UNIQUE,
        role TEXT DEFAULT 'user',
        subscription_tier TEXT DEFAULT 'free',
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS hero_characters (
        id TEXT PRIMARY KEY,
        user_id TEXT REFERENCES users(id),
        name TEXT,
        age INTEGER,
        gender TEXT,
        skin_tone TEXT,
        hair_style TEXT,
        outfit_description TEXT,
        personality_traits JSONB,
        reference_image_url TEXT,
        portrait_url TEXT,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS stories (
        id TEXT PRIMARY KEY,
        user_id TEXT REFERENCES users(id),
        title TEXT,
        theme TEXT,
        hero_character_id TEXT REFERENCES hero_characters(id),
        age_group TEXT,
        voice TEXT,
        language TEXT,
        art_style TEXT,
        total_pages INTEGER,
        status TEXT DEFAULT 'draft',
        is_interactive BOOLEAN DEFAULT false,
        template_id TEXT,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS story_pages (
        id TEXT PRIMARY KEY,
        story_id TEXT REFERENCES stories(id),
        page_number INTEGER,
        text_content TEXT,
        illustration_url TEXT,
        audio_url TEXT,
        choices JSONB,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS voice_profiles (
        id TEXT PRIMARY KEY,
        user_id TEXT REFERENCES users(id),
        name TEXT,
        sample_url TEXT,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);
  } finally {
    client.release();
  }
};

async function startServer() {
  await initializeDatabase();
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '100mb' }));

  const MOCK_USER_ID = 'user_123';
  await pool.query('INSERT INTO users (id, name, email) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING', [MOCK_USER_ID, 'Parent User', 'parent@example.com']);

  app.get("/api/characters", async (req, res) => {
    const { rows } = await pool.query('SELECT * FROM hero_characters WHERE user_id = $1', [MOCK_USER_ID]);
    res.json(rows);
  });

  app.post("/api/characters", async (req, res) => {
    const { id, name, age, gender, skin_tone, hair_style, outfit_description, personality_traits, portrait_url, reference_image_url } = req.body;
    await pool.query(`
      INSERT INTO hero_characters (id, user_id, name, age, gender, skin_tone, hair_style, outfit_description, personality_traits, portrait_url, reference_image_url)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
    `, [id, MOCK_USER_ID, name, age, gender, skin_tone, hair_style, outfit_description, JSON.stringify(personality_traits), portrait_url, reference_image_url]);
    res.json({ success: true });
  });

  app.get("/api/stories", async (req, res) => {
    const { rows } = await pool.query(`
      SELECT s.*, c.name as character_name 
      FROM stories s 
      JOIN hero_characters c ON s.hero_character_id = c.id 
      WHERE s.user_id = $1
      ORDER BY s.created_at DESC
    `, [MOCK_USER_ID]);
    res.json(rows);
  });

  app.get("/api/stories/:id", async (req, res) => {
    const { rows: storyRows } = await pool.query('SELECT * FROM stories WHERE id = $1', [req.params.id]);
    const story = storyRows[0];
    if (!story) return res.status(404).json({ error: "Story not found" });
    
    const { rows: pages } = await pool.query('SELECT * FROM story_pages WHERE story_id = $1 ORDER BY page_number ASC', [req.params.id]);
    const { rows: characterRows } = await pool.query('SELECT * FROM hero_characters WHERE id = $1', [story.hero_character_id]);
    const character = characterRows[0];
    
    res.json({ ...story, pages, character });
  });

  app.post("/api/stories", async (req, res) => {
    const { id, title, theme, hero_character_id, age_group, voice, language, art_style, total_pages, status, is_interactive, template_id } = req.body;
    await pool.query(`
      INSERT INTO stories (id, user_id, title, theme, hero_character_id, age_group, voice, language, art_style, total_pages, status, is_interactive, template_id)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
    `, [id, MOCK_USER_ID, title, theme, hero_character_id, age_group, voice, language, art_style, total_pages, status || 'draft', is_interactive || false, template_id]);
    res.json({ success: true });
  });

  app.patch("/api/stories/:id", async (req, res) => {
    const { status, title, theme } = req.body;
    if (status) {
      await pool.query('UPDATE stories SET status = $1 WHERE id = $2', [status, req.params.id]);
    }
    if (title) {
      await pool.query('UPDATE stories SET title = $1 WHERE id = $2', [title, req.params.id]);
    }
    if (theme) {
      await pool.query('UPDATE stories SET theme = $1 WHERE id = $2', [theme, req.params.id]);
    }
    res.json({ success: true });
  });

  app.post("/api/stories/:id/pages", async (req, res) => {
    const { id: pageId, page_number, text_content, illustration_url, audio_url, choices } = req.body;
    await pool.query(`
      INSERT INTO story_pages (id, story_id, page_number, text_content, illustration_url, audio_url, choices)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
    `, [pageId, req.params.id, page_number, text_content, illustration_url, audio_url, choices ? JSON.stringify(choices) : null]);
    res.json({ success: true });
  });

  app.patch("/api/stories/:storyId/pages/:pageId", async (req, res) => {
    const { audio_url } = req.body;
    await pool.query('UPDATE story_pages SET audio_url = $1 WHERE id = $2 AND story_id = $3', [audio_url, req.params.pageId, req.params.storyId]);
    res.json({ success: true });
  });

  app.delete("/api/stories/:id", async (req, res) => {
    await pool.query('DELETE FROM story_pages WHERE story_id = $1', [req.params.id]);
    await pool.query('DELETE FROM stories WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  });

  app.get("/api/voice-profiles", async (req, res) => {
    const { rows } = await pool.query('SELECT * FROM voice_profiles WHERE user_id = $1', [MOCK_USER_ID]);
    res.json(rows);
  });

  app.post("/api/voice-profiles", async (req, res) => {
    const { id, name, sample_url } = req.body;
    await pool.query('INSERT INTO voice_profiles (id, user_id, name, sample_url) VALUES ($1, $2, $3, $4)', [id, MOCK_USER_ID, name, sample_url]);
    res.json({ success: true });
  });

  app.delete("/api/voice-profiles/:id", async (req, res) => {
    await pool.query('DELETE FROM voice_profiles WHERE id = $1 AND user_id = $2', [req.params.id, MOCK_USER_ID]);
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
