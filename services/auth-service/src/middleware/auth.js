const jwt = require("jsonwebtoken");

function readToken(req) {
  if (req.cookies?.billing_access) return req.cookies.billing_access;
  const [scheme, token] = String(req.headers.authorization || "").split(" ");
  return scheme === "Bearer" ? token : null;
}

function requireAuth(req, res, next) {
  const token = readToken(req);
  if (!token) return res.status(401).json({ success: false, message: "Authentication required" });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: "mini-billing-auth",
      audience: "mini-billing-app",
    });
    req.user = { id: String(decoded.id), email: decoded.email, name: decoded.name };
    return next();
  } catch (_error) {
    return res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
}

module.exports = { requireAuth };
