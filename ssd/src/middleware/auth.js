function ensureAuthenticated(req, res, next) {
  if (!req.session.user) return res.redirect("/login");
  return next();
}

function ensureAdmin(req, res, next) {
  if (!req.session.user || req.session.user.role !== "admin") {
    return res.status(403).render("error", { message: "Access denied" });
  }
  return next();
}

module.exports = { ensureAuthenticated, ensureAdmin };
