const path = require("path");
require("dotenv").config();
const express = require("express");
const session = require("express-session");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const cookieParser = require("cookie-parser");
const csrf = require("csurf");

const authRoutes = require("./routes/authRoutes");
const voterRoutes = require("./routes/voterRoutes");
const adminRoutes = require("./routes/adminRoutes");
const { initDb } = require("./db/database");

const app = express();
const PORT = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === "production";

if (!process.env.SESSION_SECRET) {
  console.warn("SESSION_SECRET is not set. Configure it in environment for production.");
}
if (!process.env.VOTE_SECRET) {
  console.warn("VOTE_SECRET is not set. Configure it in environment for strong encryption key management.");
}
if (isProduction && (!process.env.SESSION_SECRET || !process.env.VOTE_SECRET || !process.env.ADMIN_PASSWORD)) {
  throw new Error("Production requires SESSION_SECRET, VOTE_SECRET, and ADMIN_PASSWORD.");
}

app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        imgSrc: ["'self'", "data:"],
      },
    },
    referrerPolicy: { policy: "no-referrer" },
    hsts: isProduction
      ? {
          maxAge: 31536000,
          includeSubDomains: true,
          preload: true,
        }
      : false,
  })
);
app.use(express.urlencoded({ extended: false, limit: "10kb" }));
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());
app.use((req, res, next) => {
  if (req.headers["content-type"] && req.headers["content-type"].includes("multipart/form-data")) {
    return res.status(415).render("error", { message: "File uploads are not allowed." });
  }
  return next();
});
app.use((req, res, next) => {
  if (isProduction) {
    const forwardedProto = req.headers["x-forwarded-proto"];
    if (!req.secure && forwardedProto !== "https") {
      return res.redirect(301, `https://${req.headers.host}${req.originalUrl}`);
    }
  }
  return next();
});
app.use(
  session({
    name: "sv.sid",
    secret: process.env.SESSION_SECRET || "dev-session-secret-change",
    resave: false,
    saveUninitialized: false,
    rolling: true,
    proxy: isProduction,
    cookie: {
      httpOnly: true,
      sameSite: "strict",
      secure: isProduction,
      path: "/",
      maxAge: 15 * 60 * 1000,
    },
  })
);

app.use((req, res, next) => {
  if (req.session?.cookie) {
    if (!req.session.cookie.path) req.session.cookie.path = "/";
    if (!req.session.cookie.expires && typeof req.session.cookie.maxAge === "number") {
      req.session.cookie.expires = new Date(Date.now() + req.session.cookie.maxAge);
    }
  }
  next();
});

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));

app.use(csrf({ cookie: true }));
app.use((req, res, next) => {
  res.locals.csrfToken = req.csrfToken();
  res.locals.currentUser = req.session.user || null;
  res.locals.loginContext = req.session.loginContext || null;
  next();
});

app.get("/", (req, res) => {
  if (!req.session.user) return res.redirect("/login");
  return res.redirect(req.session.user.role === "admin" ? "/admin" : "/dashboard");
});

app.use(authRoutes);
app.use(voterRoutes);
app.use(adminRoutes);

app.use((err, req, res, next) => {
  if (err) {
    console.error("Request error:", err.name, err.type, err.status || err.statusCode, err.message);
  }
  if (
    err?.type === "entity.too.large" ||
    err?.status === 413 ||
    err?.statusCode === 413 ||
    err?.name === "PayloadTooLargeError"
  ) {
    return res.status(413).render("error", { message: "Request payload too large." });
  }
  if (err instanceof SyntaxError && "body" in err) {
    return res.status(400).render("error", { message: "Invalid request body format." });
  }
  if (err.code === "EBADCSRFTOKEN") {
    return res.status(403).render("error", { message: "Invalid CSRF token." });
  }
  console.error("Internal error:", err);
  return res.status(500).render("error", { message: "Something went wrong. Please try again later." });
});

app.use((req, res) => {
  res.status(404).render("error", { message: "Page not found." });
});

initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Secure Voting App running at http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("DB initialization failed:", error);
  });
