// Autenticação sem dependências externas: senha com scrypt e token assinado com HMAC-SHA256.
const crypto = require('node:crypto');
const db = require('./db');

const SECRET = process.env.JWT_SECRET || 'questoespro-dev-secret-troque-em-producao';
const TOKEN_TTL_SEC = 60 * 60 * 24 * 7; // 7 dias

function hashSenha(senha) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(senha, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verificaSenha(senha, armazenada) {
  const [salt, hash] = String(armazenada).split(':');
  if (!salt || !hash) return false;
  const calculado = crypto.scryptSync(senha, salt, 64);
  const original = Buffer.from(hash, 'hex');
  return calculado.length === original.length && crypto.timingSafeEqual(calculado, original);
}

function b64url(buf) {
  return Buffer.from(buf).toString('base64url');
}

function assinaToken(payload) {
  const corpo = b64url(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SEC }));
  const assinatura = crypto.createHmac('sha256', SECRET).update(corpo).digest('base64url');
  return `${corpo}.${assinatura}`;
}

function verificaToken(token) {
  if (!token || typeof token !== 'string') return null;
  const [corpo, assinatura] = token.split('.');
  if (!corpo || !assinatura) return null;
  const esperada = crypto.createHmac('sha256', SECRET).update(corpo).digest('base64url');
  const a = Buffer.from(assinatura);
  const b = Buffer.from(esperada);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(corpo, 'base64url').toString());
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

function usuarioAtual(req) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  const payload = verificaToken(token);
  if (!payload) return null;
  return db.prepare('SELECT id, nome, email, role, plano, premium_ate FROM users WHERE id = ?').get(payload.sub) || null;
}

function ehPremium(user) {
  if (!user) return false;
  if (user.plano !== 'premium') return false;
  if (!user.premium_ate) return true;
  return new Date(user.premium_ate).getTime() > Date.now();
}

// Middlewares
function exigeLogin(req, res, next) {
  const user = usuarioAtual(req);
  if (!user) return res.status(401).json({ erro: 'Faça login para continuar.' });
  req.user = user;
  next();
}

function exigeAdmin(req, res, next) {
  const user = usuarioAtual(req);
  if (!user || user.role !== 'admin') return res.status(403).json({ erro: 'Acesso restrito ao administrador.' });
  req.user = user;
  next();
}

module.exports = { hashSenha, verificaSenha, assinaToken, verificaToken, usuarioAtual, ehPremium, exigeLogin, exigeAdmin };
