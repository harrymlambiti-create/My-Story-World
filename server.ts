import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import Database from "better-sqlite3";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("storyworld.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT,
    email TEXT UNIQUE,
    role TEXT DEFAULT 'user',
    subscription_tier TEXT DEFAULT 'free',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS hero_characters (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    name TEXT,
    age INTEGER,
    gender TEXT,
    skin_tone TEXT,
    hair_style TEXT,
    outfit_description TEXT,
    personality_traits TEXT, -- JSON string
    reference_image_url TEXT,
    portrait_url TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS stories (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    title TEXT,
    theme TEXT,
    hero_character_id TEXT,
    age_group TEXT,
    voice TEXT,
    language TEXT,
    art_style TEXT,
    total_pages INTEGER,
    status TEXT DEFAULT 'draft', -- 'draft' or 'published'
    is_interactive INTEGER DEFAULT 0,
    template_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(hero_character_id) REFERENCES hero_characters(id)
  );

  CREATE TABLE IF NOT EXISTS story_pages (
    id TEXT PRIMARY KEY,
    story_id TEXT,
    page_number INTEGER,
    text_content TEXT,
    illustration_url TEXT,
    audio_url TEXT,
    choices TEXT, -- JSON string for interactive stories
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(story_id) REFERENCES stories(id)
  );

  CREATE TABLE IF NOT EXISTS voice_profiles (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    name TEXT,
    sample_url TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '100mb' }));

  // Mock User for Dev (since we don't have real auth yet)
  const MOCK_USER_ID = 'user_123';
  db.prepare('INSERT OR IGNORE INTO users (id, name, email) VALUES (?, ?, ?)').run(MOCK_USER_ID, 'Parent User', 'parent@example.com');

  // --- API Routes ---

  // Characters
  app.get("/api/characters", (req, res) => {
    const characters = db.prepare('SELECT * FROM hero_characters WHERE user_id = ?').all(MOCK_USER_ID);
    res.json(characters);
  });

  app.post("/api/characters", (req, res) => {
    const { id, name, age, gender, skin_tone, hair_style, outfit_description, personality_traits, portrait_url, reference_image_url } = req.body;
    db.prepare(`
      INSERT INTO hero_characters (id, user_id, name, age, gender, skin_tone, hair_style, outfit_description, personality_traits, portrait_url, reference_image_url)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, MOCK_USER_ID, name, age, gender, skin_tone, hair_style, outfit_description, JSON.stringify(personality_traits), portrait_url, reference_image_url);
    res.json({ success: true });
  });

  // Stories
  app.get("/api/stories", (req, res) => {
    const stories = db.prepare(`
      SELECT s.*, c.name as character_name 
      FROM stories s 
      JOIN hero_characters c ON s.hero_character_id = c.id 
      WHERE s.user_id = ?
      ORDER BY s.created_at DESC
    `).all(MOCK_USER_ID);
    res.json(stories);
  });

  app.get("/api/stories/:id", (req, res) => {
    const story = db.prepare('SELECT * FROM stories WHERE id = ?').get(req.params.id);
    if (!story) return res.status(404).json({ error: "Story not found" });
    
    const pages = db.prepare('SELECT * FROM story_pages WHERE story_id = ? ORDER BY page_number ASC').all(req.params.id);
    const character = db.prepare('SELECT * FROM hero_characters WHERE id = ?').get(story.hero_character_id);
    
    res.json({ ...story, pages, character });
  });

  app.post("/api/stories", (req, res) => {
    const { id, title, theme, hero_character_id, age_group, voice, language, art_style, total_pages, status, is_interactive, template_id } = req.body;
    db.prepare(`
      INSERT INTO stories (id, user_id, title, theme, hero_character_id, age_group, voice, language, art_style, total_pages, status, is_interactive, template_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, MOCK_USER_ID, title, theme, hero_character_id, age_group, voice, language, art_style, total_pages, status || 'draft', is_interactive ? 1 : 0, template_id);
    res.json({ success: true });
  });

  app.patch("/api/stories/:id", (req, res) => {
    const { status, title, theme } = req.body;
    if (status) {
      db.prepare('UPDATE stories SET status = ? WHERE id = ?').run(status, req.params.id);
    }
    if (title) {
      db.prepare('UPDATE stories SET title = ? WHERE id = ?').run(title, req.params.id);
    }
    if (theme) {
      db.prepare('UPDATE stories SET theme = ? WHERE id = ?').run(theme, req.params.id);
    }
    res.json({ success: true });
  });

  app.post("/api/stories/:id/pages", (req, res) => {
    const { id: pageId, page_number, text_content, illustration_url, audio_url, choices } = req.body;
    db.prepare(`
      INSERT INTO story_pages (id, story_id, page_number, text_content, illustration_url, audio_url, choices)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(pageId, req.params.id, page_number, text_content, illustration_url, audio_url, choices ? JSON.stringify(choices) : null);
    res.json({ success: true });
  });

  app.patch("/api/stories/:storyId/pages/:pageId", (req, res) => {
    const { audio_url } = req.body;
    db.prepare('UPDATE story_pages SET audio_url = ? WHERE id = ? AND story_id = ?')
      .run(audio_url, req.params.pageId, req.params.storyId);
    res.json({ success: true });
  });

  app.delete("/api/stories/:id", (req, res) => {
    db.prepare('DELETE FROM story_pages WHERE story_id = ?').run(req.params.id);
    db.prepare('DELETE FROM stories WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  });

  // Voice Profiles
  app.get("/api/voice-profiles", (req, res) => {
    const profiles = db.prepare('SELECT * FROM voice_profiles WHERE user_id = ?').all(MOCK_USER_ID);
    res.json(profiles);
  });

  app.post("/api/voice-profiles", (req, res) => {
    const { id, name, sample_url } = req.body;
    db.prepare('INSERT INTO voice_profiles (id, user_id, name, sample_url) VALUES (?, ?, ?, ?)')
      .run(id, MOCK_USER_ID, name, sample_url);
    res.json({ success: true });
  });

  app.delete("/api/voice-profiles/:id", (req, res) => {
    db.prepare('DELETE FROM voice_profiles WHERE id = ? AND user_id = ?').run(req.params.id, MOCK_USER_ID);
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
