const crypto = require('node:crypto');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const jwt = require('jsonwebtoken');

function security(app) {
  app.disable('x-powered-by');
  app.use(helmet({ contentSecurityPolicy: { directives: {
    'img-src': ["'self'", 'data:', 'https:'],
    'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
    'font-src': ["'self'", 'https://fonts.gstatic.com'],
    'connect-src': ["'self'"],
    'upgrade-insecure-requests': process.env.ENFORCE_HTTPS === 'true' ? [] : null
  } }, strictTransportSecurity: process.env.ENFORCE_HTTPS === 'true' ? undefined : false }));
  app.use(cors({ origin: (process.env.WEB_ORIGIN || 'http://localhost:5173').split(',') }));
  app.use((req, res, next) => {
    req.requestId = crypto.randomUUID();
    res.setHeader('X-Request-Id', req.requestId);
    next();
  });
}
function errors(app) {
  app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
  app.use((err, req, res, next) => {
    console.error(JSON.stringify({ requestId: req.requestId, error: err.message }));
    const status = err.status || (err.name === 'ValidationError' || err.name === 'CastError' ? 400 : 500);
    res.status(status).json({ message: status < 500 ? err.message : 'Service unavailable. Please try again.', requestId: req.requestId });
  });
}
function fail(status, message) { return Object.assign(new Error(message), { status }); }
function validateSecret() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must contain at least 32 characters');
}
function tokenUser(req) {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) throw fail(401, 'Please sign in');
  try { return jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'], issuer: 'zaika', audience: 'zaika-api' }); }
  catch { throw fail(401, 'Session expired. Please sign in again.'); }
}
// Other domains ask the identity service for current role and approval state.
async function authenticate(req, res, next) {
  const response = await fetch(`${process.env.USER_ORDER_SERVICE_URL || 'http://localhost:5001'}/api/auth/me`, {
    headers: { authorization: req.headers.authorization || '' }, signal: AbortSignal.timeout(5000)
  });
  if (!response.ok) throw fail(response.status === 401 ? 401 : 403, 'An active account is required');
  req.user = (await response.json()).user;
  next();
}
function roles(...allowed) {
  return (req, res, next) => {
    if (!allowed.includes(req.user.role) || !req.user.approved) throw fail(403, 'This action requires an approved account with the appropriate role');
    next();
  };
}
const authLimiter = () => rateLimit({ windowMs: 15 * 60 * 1000, limit: 40, standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Too many attempts. Try again in 15 minutes.' } });
module.exports = { security, errors, fail, validateSecret, tokenUser, authenticate, roles, authLimiter };
