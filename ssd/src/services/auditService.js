const crypto = require("crypto");
const { get, run } = require("../db/database");

async function logAction(userId, action, metadata, ipAddress) {
  const previousLog = await get("SELECT current_hash FROM audit_logs ORDER BY id DESC LIMIT 1");
  const previousHash = previousLog?.current_hash || "GENESIS";
  const metadataText = metadata ? JSON.stringify(metadata) : null;
  const hashInput = `${userId || "N/A"}|${action}|${metadataText || ""}|${ipAddress || ""}|${previousHash}`;
  const currentHash = crypto.createHash("sha256").update(hashInput).digest("hex");

  await run(
    "INSERT INTO audit_logs (user_id, action, metadata, ip_address, previous_hash, current_hash) VALUES (?, ?, ?, ?, ?, ?)",
    [userId || null, action, metadataText, ipAddress || null, previousHash, currentHash]
  );
}

module.exports = { logAction };
