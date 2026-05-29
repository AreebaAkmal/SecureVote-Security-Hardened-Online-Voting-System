const PASSWORD_MAX_LENGTH = 64;

function sanitizeText(value) {
  return String(value || "").trim().replace(/\s+/g, " ");
}

function sanitizeCnic(value) {
  return sanitizeText(value);
}

function isValidCnic(cnic) {
  return /^\d{5}-\d{7}-\d{1}$/.test(cnic);
}

function isValidName(name) {
  return /^[A-Za-z][A-Za-z\s.'/\-]{1,79}$/.test(name);
}

function isStrongPassword(password) {
  return new RegExp(
    `^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,${PASSWORD_MAX_LENGTH}}$`
  ).test(password || "");
}

function isValidOtp(otp) {
  return /^\d{6}$/.test(String(otp || ""));
}

function isSafeElectionStatus(status) {
  return ["scheduled", "active", "closed"].includes(status);
}

function hasSqlInjectionRisk(value) {
  const text = String(value || "").toLowerCase();
  if (!text) return false;

  const riskyPattern =
    /(--|;|\/\*|\*\/|\bunion\b|\bselect\b|\binsert\b|\bupdate\b|\bdelete\b|\bdrop\b|\bor\s+1\s*=\s*1\b|\bxp_)/i;
  return riskyPattern.test(text);
}

module.exports = {
  PASSWORD_MAX_LENGTH,
  sanitizeText,
  sanitizeCnic,
  isValidCnic,
  isValidName,
  isStrongPassword,
  isValidOtp,
  isSafeElectionStatus,
  hasSqlInjectionRisk,
};
