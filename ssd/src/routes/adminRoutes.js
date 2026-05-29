const express = require("express");
const { ensureAuthenticated, ensureAdmin } = require("../middleware/auth");
const { all, run } = require("../db/database");
const { logAction } = require("../services/auditService");
const { logSecurityError } = require("../services/securityLogger");
const { sanitizeText, isSafeElectionStatus, hasSqlInjectionRisk } = require("../utils/validation");

const router = express.Router();

router.get("/admin", ensureAuthenticated, ensureAdmin, async (req, res) => {
  const elections = await all("SELECT * FROM elections ORDER BY id DESC");
  const auditLogs = await all("SELECT * FROM audit_logs ORDER BY id DESC LIMIT 20");
  const voterCountRow = await all("SELECT COUNT(*) as total FROM users WHERE role = 'voter'");
  const voteCountRow = await all("SELECT COUNT(*) as total FROM votes");
  const candidateCountRow = await all("SELECT COUNT(*) as total FROM candidates");
  const electionStatsRows = await all(
    `SELECT
      SUM(CASE WHEN status = 'scheduled' THEN 1 ELSE 0 END) AS scheduled,
      SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active,
      SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END) AS closed
     FROM elections`
  );
  const electionStats = electionStatsRows[0] || {};

  res.render("admin", {
    user: req.session.user,
    elections,
    auditLogs,
    metrics: {
      voters: voterCountRow[0]?.total || 0,
      votes: voteCountRow[0]?.total || 0,
      candidates: candidateCountRow[0]?.total || 0,
      scheduledElections: electionStats.scheduled || 0,
      activeElections: electionStats.active || 0,
      closedElections: electionStats.closed || 0,
    },
  });
});

router.post("/admin/elections", ensureAuthenticated, ensureAdmin, async (req, res) => {
  const title = sanitizeText(req.body.title);
  const description = sanitizeText(req.body.description);
  const startsAt = sanitizeText(req.body.startsAt);
  const endsAt = sanitizeText(req.body.endsAt);

  if (!title || title.length > 120 || description.length > 500) {
    return res.render("error", { message: "Invalid election data." });
  }
  if (hasSqlInjectionRisk(title) || hasSqlInjectionRisk(description)) {
    return res.render("error", { message: "Invalid election data." });
  }
  if (Number.isNaN(Date.parse(startsAt)) || Number.isNaN(Date.parse(endsAt))) {
    return res.render("error", { message: "Invalid election schedule." });
  }
  if (new Date(startsAt) >= new Date(endsAt)) {
    return res.render("error", { message: "Election start time must be before end time." });
  }
  await run(
    "INSERT INTO elections (title, description, starts_at, ends_at, status, created_by) VALUES (?, ?, ?, ?, 'scheduled', ?)",
    [title, description, startsAt, endsAt, req.session.user.id]
  );
  await logAction(req.session.user.id, "ELECTION_CREATED", { title }, req.ip);
  res.redirect("/admin");
});

router.post("/admin/elections/:id/status", ensureAuthenticated, ensureAdmin, async (req, res) => {
  const electionId = Number(req.params.id);
  const status = sanitizeText(req.body.status);
  if (!Number.isInteger(electionId) || electionId <= 0 || !isSafeElectionStatus(status)) {
    return res.render("error", { message: "Invalid election status." });
  }
  await run("UPDATE elections SET status = ? WHERE id = ?", [status, electionId]);
  await logAction(req.session.user.id, "ELECTION_STATUS_UPDATED", { electionId, status }, req.ip);
  return res.redirect("/admin");
});

router.post("/admin/elections/reset", ensureAuthenticated, ensureAdmin, async (req, res) => {
  await run("DELETE FROM votes");
  await run("DELETE FROM voter_tokens");
  await run("DELETE FROM candidates");
  await run("DELETE FROM elections");
  await run("DELETE FROM sqlite_sequence WHERE name IN ('votes','voter_tokens','candidates','elections')");
  await logAction(req.session.user.id, "ELECTIONS_RESET", { scope: "all_elections" }, req.ip);
  return res.redirect("/admin");
});

router.post("/admin/candidates", ensureAuthenticated, ensureAdmin, async (req, res) => {
  const electionId = Number(req.body.electionId);
  const name = sanitizeText(req.body.name);
  const party = sanitizeText(req.body.party);
  if (!Number.isInteger(electionId) || electionId <= 0 || !name || name.length > 80 || party.length > 80) {
    return res.render("error", { message: "Invalid candidate data." });
  }
  if (hasSqlInjectionRisk(name) || hasSqlInjectionRisk(party)) {
    return res.render("error", { message: "Invalid candidate data." });
  } 

  
  const election = await all("SELECT id FROM elections WHERE id = ?", [electionId]);
  if (!election.length) {
    return res.render("error", { message: "Selected election does not exist." });
  }
  await run(
    "INSERT INTO candidates (election_id, name, party) VALUES (?, ?, ?)",
    [electionId, name, party]
  );
  await logAction(req.session.user.id, "CANDIDATE_ADDED", { electionId, name }, req.ip);
  res.redirect("/admin");
});

router.get("/admin/results/:electionId", ensureAuthenticated, ensureAdmin, async (req, res) => {
  try {
    const electionId = Number(req.params.electionId);
    if (!Number.isInteger(electionId) || electionId <= 0) {
      return res.render("error", { message: "Invalid election identifier." });
    }
    const electionRows = await all("SELECT * FROM elections WHERE id = ?", [electionId]);
    const election = electionRows[0];
    if (!election) {
      return res.render("error", { message: "Election not found." });
    }
    const now = new Date();
    const ended = now > new Date(election.ends_at) || election.status === "closed";
    if (!ended) {
      return res.render("error", { message: "Results are available only after election ends." });
    }

    const results = await all(
      `SELECT c.name, c.party, COUNT(v.id) as total_votes
       FROM candidates c
       LEFT JOIN votes v ON c.id = v.candidate_id
       WHERE c.election_id = ?
       GROUP BY c.id
       ORDER BY total_votes DESC`,
      [electionId]
    );

    res.render("results", { results, electionId, election });
  } catch (error) {
    logSecurityError("ADMIN_RESULTS_VIEW_FAILED", error, { userId: req.session.user?.id, ip: req.ip });
    return res.render("error", { message: "Unable to fetch results right now." });
  }
});

module.exports = router;
