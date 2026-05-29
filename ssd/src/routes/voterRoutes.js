const express = require("express");
const { ensureAuthenticated } = require("../middleware/auth");
const { all, get, run } = require("../db/database");
const { encryptVote, hashVote } = require("../services/cryptoService");
const { logAction } = require("../services/auditService");
const { logSecurityError } = require("../services/securityLogger");

const router = express.Router();

router.get("/dashboard", ensureAuthenticated, async (req, res) => {
  const elections = await all("SELECT * FROM elections ORDER BY id DESC");
  const eligibility = {};
  for (const election of elections) {
    const token = await get(
      "SELECT has_voted FROM voter_tokens WHERE election_id = ? AND user_id = ?",
      [election.id, req.session.user.id]
    );
    eligibility[election.id] = token?.has_voted === 1 ? "voted" : "can_vote";
  }
  res.render("dashboard", { user: req.session.user, elections, eligibility });
});

router.get("/vote/:electionId", ensureAuthenticated, async (req, res) => {
  const electionId = Number(req.params.electionId);
  const election = await get("SELECT * FROM elections WHERE id = ?", [electionId]);
  const candidates = await all("SELECT * FROM candidates WHERE election_id = ?", [electionId]);

  if (!election) return res.render("error", { message: "Election not found." });
  if (election.status !== "active") return res.render("error", { message: "Election is not active." });

  const now = new Date();
  if (now < new Date(election.starts_at) || now > new Date(election.ends_at)) {
    return res.render("error", { message: "Election is outside voting window." });
  }

  const token = await get(
    "SELECT has_voted FROM voter_tokens WHERE election_id = ? AND user_id = ?",
    [electionId, req.session.user.id]
  );

  if (token && token.has_voted === 1) {
    return res.render("error", { message: "You have already voted in this election." });
  }

  res.render("vote", { election, candidates, error: null });
});

router.post("/vote/:electionId", ensureAuthenticated, async (req, res) => {
  const electionId = Number(req.params.electionId);
  const candidateId = Number(req.body.candidateId);
  if (!Number.isInteger(electionId) || electionId <= 0 || !Number.isInteger(candidateId) || candidateId <= 0) {
    return res.render("error", { message: "Invalid request." });
  }

  try {
    const election = await get("SELECT * FROM elections WHERE id = ?", [electionId]);
    if (!election || election.status !== "active") {
      return res.render("error", { message: "Election is not active." });
    }
    const candidate = await get("SELECT id FROM candidates WHERE id = ? AND election_id = ?", [
      candidateId,
      electionId,
    ]);
    if (!candidate) {
      return res.render("error", { message: "Invalid candidate selection." });
    }
    const now = new Date();
    if (now < new Date(election.starts_at) || now > new Date(election.ends_at)) {
      return res.render("error", { message: "Election is outside voting window." });
    }

    const token = await get(
      "SELECT has_voted FROM voter_tokens WHERE election_id = ? AND user_id = ?",
      [electionId, req.session.user.id]
    );
    if (token && token.has_voted === 1) {
      return res.render("error", { message: "Duplicate voting blocked." });
    }

    const encryptedVote = encryptVote({
      electionId,
      candidateId,
      castAt: new Date().toISOString(),
    });
    const voteHash = hashVote(encryptedVote);

    await run(
      "INSERT INTO votes (election_id, candidate_id, encrypted_vote, vote_hash) VALUES (?, ?, ?, ?)",
      [electionId, candidateId, encryptedVote, voteHash]
    );

    await run(
      `INSERT INTO voter_tokens (election_id, user_id, has_voted)
       VALUES (?, ?, 1)
       ON CONFLICT(election_id, user_id) DO UPDATE SET has_voted = 1`,
      [electionId, req.session.user.id]
    );

    await logAction(req.session.user.id, "VOTE_CAST", { electionId }, req.ip);
    return res.redirect("/dashboard");
  } catch (error) {
    logSecurityError("VOTE_SUBMISSION_FAILED", error, { userId: req.session.user?.id, ip: req.ip });
    const election = await get("SELECT * FROM elections WHERE id = ?", [electionId]);
    const candidates = await all("SELECT * FROM candidates WHERE election_id = ?", [electionId]);
    return res.render("vote", { election, candidates, error: "Vote submission failed." });
  }
});

module.exports = router;
