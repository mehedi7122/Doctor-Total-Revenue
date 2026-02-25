import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import * as XLSX from "xlsx";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("patients.db");

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS daily_stats (
    date TEXT PRIMARY KEY,
    new_patients INTEGER DEFAULT 0,
    old_patients INTEGER DEFAULT 0,
    total_patients INTEGER DEFAULT 0,
    revenue REAL DEFAULT 0
  )
`);

// Migration: Add total_patients if it doesn't exist
try {
  db.exec("ALTER TABLE daily_stats ADD COLUMN total_patients INTEGER DEFAULT 0");
} catch (e) {
  // Column likely already exists
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/stats/:date", (req, res) => {
    const { date } = req.params;
    let stats = db.prepare("SELECT * FROM daily_stats WHERE date = ?").get(date) as any;
    
    if (!stats) {
      stats = { date: date, new_patients: 0, old_patients: 0, total_patients: 0, revenue: 0 };
      db.prepare("INSERT INTO daily_stats (date, new_patients, old_patients, total_patients, revenue) VALUES (?, ?, ?, ?, ?)")
        .run(date, 0, 0, 0, 0);
    }
    
    res.json(stats);
  });

  app.post("/api/stats/:date", (req, res) => {
    try {
      const { date } = req.params;
      const { new_patients, old_patients, total_patients, revenue } = req.body;
      
      db.prepare(`
        INSERT OR REPLACE INTO daily_stats (date, new_patients, old_patients, total_patients, revenue)
        VALUES (?, ?, ?, ?, ?)
      `).run(
        date, 
        Number(new_patients) || 0, 
        Number(old_patients) || 0, 
        Number(total_patients) || 0, 
        Number(revenue) || 0
      );
      
      res.json({ success: true });
    } catch (error) {
      console.error("Database error:", error);
      res.status(500).json({ error: "Failed to save data" });
    }
  });

  app.get("/api/stats/month/:year/:month", (req, res) => {
    const { year, month } = req.params;
    const monthStr = `${year}-${month.padStart(2, "0")}`;
    const stats = db.prepare("SELECT * FROM daily_stats WHERE date LIKE ?").all(`${monthStr}%`);
    res.json(stats);
  });

  app.get("/api/export/monthly", (req, res) => {
    const stats = db.prepare("SELECT * FROM daily_stats ORDER BY date DESC").all();
    
    const worksheet = XLSX.utils.json_to_sheet(stats);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Monthly Stats");
    
    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
    
    res.setHeader("Content-Disposition", "attachment; filename=patient_stats.xlsx");
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.send(buffer);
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
