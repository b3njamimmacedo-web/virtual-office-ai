const express = require('express');
const db = require('../db');
const { hashSenha, verificaSenha, assinaToken, exigeLogin, ehPremium } = require('../auth');

const router = express.Router();

function publicUser(u) {
  return { id: u.id, nome: u.nome, email: u.email, role: u.role, plano: u.plano, premium_ate: u.premium_ate, premium: ehPremium(u) };
}

router.post('/registrar', (req, res) => {
  const { nome, email, senha } = req.body || {};
  if (!nome || !email || !senha) return res.status(400).json({ erro: 'Informe nome, e-mail e senha.' });
  if (String(senha).length < 6) return res.status(400).json({ erro: 'A senha deve ter pelo menos 6 caracteres.' });
  const emailNorm = String(email).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNorm)) return res.status(400).json({ erro: 'E-mail inválido.' });
  const existe = db.prepare('SELECT id FROM users WHERE email = ?').get(emailNorm);
  if (existe) return res.status(409).json({ erro: 'Já existe uma conta com esse e-mail.' });
  const info = db.prepare('INSERT INTO users (nome, email, senha_hash) VALUES (?, ?, ?)').run(String(nome).trim(), emailNorm, hashSenha(senha));
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ token: assinaToken({ sub: user.id }), user: publicUser(user) });
});

router.post('/login', (req, res) => {
  const { email, senha } = req.body || {};
  if (!email || !senha) return res.status(400).json({ erro: 'Informe e-mail e senha.' });
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(String(email).trim().toLowerCase());
  if (!user || !verificaSenha(senha, user.senha_hash)) return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
  res.json({ token: assinaToken({ sub: user.id }), user: publicUser(user) });
});

router.get('/me', exigeLogin, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

module.exports = router;
