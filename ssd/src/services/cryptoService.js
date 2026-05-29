const crypto = require("crypto");

const algorithm = "aes-256-gcm";
const secret = process.env.VOTE_SECRET || "dev-secret-change-in-production";
const key = crypto.createHash("sha256").update(secret).digest();

function encryptVote(payload) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(algorithm, key, iv);
  const data = JSON.stringify(payload);
  const encrypted = Buffer.concat([cipher.update(data, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

function hashVote(encryptedVote) {
  return crypto.createHash("sha256").update(encryptedVote).digest("hex");
}

module.exports = { encryptVote, hashVote };
