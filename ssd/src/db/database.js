const path = require("path");
const crypto = require("crypto");
const sqlite3 = require("sqlite3").verbose();
const argon2 = require("argon2");
const bcrypt = require("bcryptjs");

const dbPath = path.join(__dirname, "voting.db");
const db = new sqlite3.Database(dbPath);
const DEFAULT_ADMIN_CNIC = "99999-9999999-9";
const DEFAULT_ADMIN_NAME = "Election Admin";
const DEFAULT_ADMIN_MOTHER_NAME = "Admin Mother";

const run = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.run(sql, params, function onRun(err) {
      if (err) return reject(err);
      resolve(this);
    });
  });

const get = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });

const all = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });

async function seedAdmin() {
  const adminUser = await get(
    "SELECT id, cnic, full_name, mother_name, password_hash FROM users WHERE role = 'admin' LIMIT 1"
  );
  const configuredPassword = process.env.ADMIN_PASSWORD;

  if (!adminUser) {
    const generatedPassword = configuredPassword || `${crypto.randomBytes(12).toString("base64")}@A1`;
    const hash = await argon2.hash(generatedPassword, { type: argon2.argon2id });

    await run(
      "INSERT INTO users (cnic, full_name, mother_name, password_hash, role) VALUES (?, ?, ?, ?, ?)",
      [DEFAULT_ADMIN_CNIC, DEFAULT_ADMIN_NAME, DEFAULT_ADMIN_MOTHER_NAME, hash, "admin"]
    );

    if (!configuredPassword) {
      console.warn("Admin account created with generated credentials:");
      console.warn(generatedPassword);
      console.warn("Set ADMIN_PASSWORD in environment and rotate password immediately.");
    }
    return;
  }

  const isDefaultWeakAdminHash =
    adminUser.cnic === DEFAULT_ADMIN_CNIC &&
    adminUser.full_name === DEFAULT_ADMIN_NAME &&
    adminUser.mother_name === DEFAULT_ADMIN_MOTHER_NAME &&
    (await bcrypt.compare("Admin@123", adminUser.password_hash));

  const isDefaultWeakAdminArgon =
    adminUser.cnic === DEFAULT_ADMIN_CNIC &&
    adminUser.full_name === DEFAULT_ADMIN_NAME &&
    adminUser.mother_name === DEFAULT_ADMIN_MOTHER_NAME &&
    String(adminUser.password_hash || "").startsWith("$argon2") &&
    (await argon2.verify(adminUser.password_hash, "Admin@123"));

  const isDefaultWeakAdmin = isDefaultWeakAdminHash || isDefaultWeakAdminArgon;

  if (isDefaultWeakAdmin && configuredPassword) {
    const newHash = await argon2.hash(configuredPassword, { type: argon2.argon2id });
    await run("UPDATE users SET password_hash = ? WHERE id = ?", [newHash, adminUser.id]);
    console.warn("Default admin password rotated from ADMIN_PASSWORD.");
  } else if (isDefaultWeakAdmin) {
    console.warn("Security warning: default admin password is still active.");
    console.warn("Set ADMIN_PASSWORD and restart server to rotate it.");
  }
}

async function seedElections() {
  const existingElection = await get("SELECT id FROM elections LIMIT 1");
  if (existingElection) return;

  const now = new Date();
  const end = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const startISO = now.toISOString();
  const endISO = end.toISOString();

  const electionResult = await run(
    "INSERT INTO elections (title, description, starts_at, ends_at, status, created_by) VALUES (?, ?, ?, ?, 'active', 1)",
    [
      "General Council Election 2026",
      "Vote for student council representatives.",
      startISO,
      endISO,
    ]
  );

  const electionId = electionResult.lastID;
  await run("INSERT INTO candidates (election_id, name, party) VALUES (?, ?, ?)", [
    electionId,
    "Ayesha Khan",
    "Unity Panel",
  ]);
  await run("INSERT INTO candidates (election_id, name, party) VALUES (?, ?, ?)", [
    electionId,
    "Hamza Ali",
    "Progress Group",
  ]);
  await run("INSERT INTO candidates (election_id, name, party) VALUES (?, ?, ?)", [
    electionId,
    "Sara Ahmed",
    "Independent",
  ]);
}

async function ensureAuditHashColumns() {
  const columns = await all("PRAGMA table_info(audit_logs)");
  const hasPrev = columns.some((column) => column.name === "previous_hash");
  const hasCurrent = columns.some((column) => column.name === "current_hash");

  if (!hasPrev) {
    await run("ALTER TABLE audit_logs ADD COLUMN previous_hash TEXT");
  }
  if (!hasCurrent) {
    await run("ALTER TABLE audit_logs ADD COLUMN current_hash TEXT");
  }
}

async function initDb() {
  await run("PRAGMA foreign_keys = ON");
  await run(
    `CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cnic TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      mother_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'voter',
      is_verified INTEGER NOT NULL DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`
  );

  await run(
    `CREATE TABLE IF NOT EXISTS elections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      starts_at DATETIME NOT NULL,
      ends_at DATETIME NOT NULL,
      status TEXT NOT NULL DEFAULT 'scheduled',
      created_by INTEGER,
      FOREIGN KEY (created_by) REFERENCES users(id)
    )`
  );

  await run(
    `CREATE TABLE IF NOT EXISTS candidates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      election_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      party TEXT,
      FOREIGN KEY (election_id) REFERENCES elections(id) ON DELETE CASCADE
    )`
  );

  await run(
    `CREATE TABLE IF NOT EXISTS votes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      election_id INTEGER NOT NULL,
      candidate_id INTEGER NOT NULL,
      encrypted_vote TEXT NOT NULL,
      vote_hash TEXT NOT NULL,
      submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (election_id) REFERENCES elections(id),
      FOREIGN KEY (candidate_id) REFERENCES candidates(id)
    )`
  );

  await run(
    `CREATE TABLE IF NOT EXISTS voter_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      election_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      has_voted INTEGER NOT NULL DEFAULT 0,
      UNIQUE(election_id, user_id),
      FOREIGN KEY (election_id) REFERENCES elections(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )`
  );

  await run(
    `CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      action TEXT NOT NULL,
      metadata TEXT,
      ip_address TEXT,
      previous_hash TEXT,
      current_hash TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`
  );

  await ensureAuditHashColumns();
  await seedAdmin();
  await seedElections();
}

module.exports = { db, run, get, all, initDb };
