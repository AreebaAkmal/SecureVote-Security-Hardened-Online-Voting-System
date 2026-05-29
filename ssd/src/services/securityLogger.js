function logSecurityError(context, error, extra = {}) {
  const log = {
    at: new Date().toISOString(),
    context,
    message: error?.message || "Unknown error",
    stack: error?.stack,
    ...extra,
  };
  console.error("[SECURITY_LOG]", JSON.stringify(log));
}

module.exports = { logSecurityError };
