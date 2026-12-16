const jwt = require("jsonwebtoken");

function requireAuth(req, res, next) {
  const cookieToken = req.cookies?.billing_access;
  const [scheme, bearerToken] = String(req.headers.authorization || "").split(" ");
  const token = cookieToken || (scheme === "Bearer" ? bearerToken : null);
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
