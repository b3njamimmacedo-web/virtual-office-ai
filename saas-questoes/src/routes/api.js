// Rotas da área do aluno: catálogo, questões, respostas, simulados, estatísticas e planos.
const express = require('express');
const db = require('../db');
const { exigeLogin, ehPremium } = require('../auth');

const router = express.Router();

const LIMITE_DIARIO_FREE = 10;
const PLANOS = [
  {
    id: 'free', nome: 'Gratuito', preco_centavos: 0, periodo: 'para sempre',
    beneficios: [`Até ${LIMITE_DIARIO_FREE} questões por dia`, 'Filtros por banca, disciplina e ano', 'Gabarito imediato'],
  },
  {
    id: 'premium_mensal', nome: 'Premium Mensal', preco_centavos: 2990, periodo: 'mês',
    beneficios: ['Questões ilimitadas', 'Comentários dos professores', 'Edital verticalizado com desempenho', 'Simulados por edital', 'Estatísticas completas', 'Alertas de questões desatualizadas'],
  },
  {
    id: 'premium_anual', nome: 'Premium Anual', preco_centavos: 23900, periodo: 'ano',
    beneficios: ['Tudo do Premium Mensal', '2 meses grátis (economia de 33%)', 'Acesso antecipado a novos editais'],
  },
];

function respostasHoje(userId) {
  return db.prepare("SELECT COUNT(*) AS n FROM respostas WHERE user_id = ? AND date(respondida_em) = date('now')").get(userId).n;
}

function alternativasDe(questaoIds) {
  if (questaoIds.length === 0) return new Map();
  const marcadores = questaoIds.map(() => '?').join(',');
  const rows = db.prepare(`SELECT questao_id, letra, texto FROM alternativas WHERE questao_id IN (${marcadores}) ORDER BY letra`).all(...questaoIds);
  const map = new Map();
  for (const r of rows) {
    if (!map.has(r.questao_id)) map.set(r.questao_id, []);
    map.get(r.questao_id).push({ letra: r.letra, texto: r.texto });
  }
  return map;
}

function montaFiltro(query) {
  const cond = [];
  const params = [];
  if (query.banca_id) { cond.push('q.banca_id = ?'); params.push(Number(query.banca_id)); }
  if (query.disciplina_id) { cond.push('q.disciplina_id = ?'); params.push(Number(query.disciplina_id)); }
  if (query.assunto_id) { cond.push('q.assunto_id = ?'); params.push(Number(query.assunto_id)); }
  if (query.ano) { cond.push('q.ano = ?'); params.push(Number(query.ano)); }
  if (query.tipo) { cond.push('q.tipo = ?'); params.push(String(query.tipo)); }
  if (query.edital_id) { cond.push('q.id IN (SELECT questao_id FROM questao_editais WHERE edital_id = ?)'); params.push(Number(query.edital_id)); }
  if (query.busca) { cond.push('q.enunciado LIKE ?'); params.push(`%${String(query.busca)}%`); }
  // Por padrão só questões ativas; "todas" inclui desatualizadas/anuladas (sinalizadas na interface)
  if (query.status && query.status !== 'todas') { cond.push('q.status = ?'); params.push(String(query.status)); }
  else if (!query.status) { cond.push("q.status = 'ativa'"); }
  return { where: cond.length ? `WHERE ${cond.join(' AND ')}` : '', params };
}

// ---------- Catálogo ----------
router.get('/catalogo', (req, res) => {
  const bancas = db.prepare('SELECT id, nome, sigla, estilo FROM bancas ORDER BY sigla').all();
  const disciplinas = db.prepare('SELECT id, nome FROM disciplinas ORDER BY nome').all();
  const assuntos = db.prepare('SELECT id, disciplina_id, nome FROM assuntos ORDER BY nome').all();
  const editais = db.prepare(`
    SELECT e.id, e.titulo, e.orgao, e.cargo, e.ano, e.status, e.url, e.ultima_verificacao, b.sigla AS banca_sigla,
      (SELECT COUNT(*) FROM questao_editais qe JOIN questoes q ON q.id = qe.questao_id WHERE qe.edital_id = e.id AND q.status = 'ativa') AS total_questoes
    FROM editais e JOIN bancas b ON b.id = e.banca_id ORDER BY e.ano DESC, e.titulo`).all();
  const anos = db.prepare('SELECT DISTINCT ano FROM questoes ORDER BY ano DESC').all().map(r => r.ano);
  res.json({ bancas, disciplinas, assuntos, editais, anos, planos: PLANOS });
});

// ---------- Questões ----------
router.get('/questoes', (req, res) => {
  const porPagina = Math.min(Math.max(Number(req.query.por_pagina) || 10, 1), 50);
  const pagina = Math.max(Number(req.query.pagina) || 1, 1);
  const { where, params } = montaFiltro(req.query);

  const total = db.prepare(`SELECT COUNT(*) AS n FROM questoes q ${where}`).get(...params).n;
  const rows = db.prepare(`
    SELECT q.id, q.enunciado, q.tipo, q.ano, q.orgao, q.cargo, q.status, q.motivo_status, q.atualizada_em,
           b.sigla AS banca_sigla, d.nome AS disciplina, a.nome AS assunto
    FROM questoes q
    JOIN bancas b ON b.id = q.banca_id
    JOIN disciplinas d ON d.id = q.disciplina_id
    LEFT JOIN assuntos a ON a.id = q.assunto_id
    ${where}
    ORDER BY q.atualizada_em DESC, q.id DESC
    LIMIT ? OFFSET ?`).all(...params, porPagina, (pagina - 1) * porPagina);

  const alts = alternativasDe(rows.map(r => r.id));
  for (const r of rows) r.alternativas = alts.get(r.id) || [];
  res.json({ total, pagina, por_pagina: porPagina, questoes: rows });
});

router.post('/questoes/:id/responder', exigeLogin, (req, res) => {
  const questao = db.prepare('SELECT * FROM questoes WHERE id = ?').get(Number(req.params.id));
  if (!questao) return res.status(404).json({ erro: 'Questão não encontrada.' });
  const resposta = String((req.body || {}).resposta || '').trim().toUpperCase();
  if (!resposta) return res.status(400).json({ erro: 'Informe a resposta.' });

  const premium = ehPremium(req.user);
  if (!premium && respostasHoje(req.user.id) >= LIMITE_DIARIO_FREE) {
    return res.status(402).json({
      erro: `Você atingiu o limite de ${LIMITE_DIARIO_FREE} questões por dia do plano gratuito.`,
      upgrade: true,
    });
  }

  const correta = resposta === questao.gabarito ? 1 : 0;
  db.prepare('INSERT INTO respostas (user_id, questao_id, resposta, correta, origem) VALUES (?, ?, ?, ?, ?)')
    .run(req.user.id, questao.id, resposta, correta, 'pratica');

  const stats = db.prepare('SELECT COUNT(*) AS total, SUM(correta) AS acertos FROM respostas WHERE questao_id = ?').get(questao.id);
  res.json({
    correta: Boolean(correta),
    gabarito: questao.gabarito,
    comentario: premium ? questao.comentario : null,
    comentario_bloqueado: !premium && Boolean(questao.comentario),
    percentual_acerto: stats.total ? Math.round((stats.acertos / stats.total) * 100) : null,
    restantes_hoje: premium ? null : Math.max(0, LIMITE_DIARIO_FREE - respostasHoje(req.user.id)),
  });
});

// ---------- Edital verticalizado ----------
router.get('/editais/:id/verticalizado', exigeLogin, (req, res) => {
  const edital = db.prepare(`
    SELECT e.*, b.sigla AS banca_sigla FROM editais e JOIN bancas b ON b.id = e.banca_id WHERE e.id = ?`)
    .get(Number(req.params.id));
  if (!edital) return res.status(404).json({ erro: 'Edital não encontrado.' });

  const topicos = db.prepare(`
    SELECT t.id, t.topico, d.id AS disciplina_id, d.nome AS disciplina
    FROM edital_topicos t JOIN disciplinas d ON d.id = t.disciplina_id
    WHERE t.edital_id = ? ORDER BY d.nome, t.id`).all(edital.id);

  const desempenho = db.prepare(`
    SELECT q.disciplina_id, COUNT(*) AS respondidas, SUM(r.correta) AS acertos
    FROM respostas r
    JOIN questoes q ON q.id = r.questao_id
    JOIN questao_editais qe ON qe.questao_id = q.id AND qe.edital_id = ?
    WHERE r.user_id = ?
    GROUP BY q.disciplina_id`).all(edital.id, req.user.id);
  const porDisciplina = new Map(desempenho.map(d => [d.disciplina_id, d]));

  const questoesPorDisciplina = db.prepare(`
    SELECT q.disciplina_id, COUNT(*) AS n
    FROM questao_editais qe JOIN questoes q ON q.id = qe.questao_id AND q.status = 'ativa'
    WHERE qe.edital_id = ?
    GROUP BY q.disciplina_id`).all(edital.id);
  const qtdPorDisciplina = new Map(questoesPorDisciplina.map(d => [d.disciplina_id, d.n]));

  res.json({
    edital,
    topicos: topicos.map(t => {
      const d = porDisciplina.get(t.disciplina_id);
      return {
        ...t,
        questoes_disponiveis: qtdPorDisciplina.get(t.disciplina_id) || 0,
        respondidas: d ? d.respondidas : 0,
        percentual_acerto: d && d.respondidas ? Math.round((d.acertos / d.respondidas) * 100) : null,
      };
    }),
  });
});

// ---------- Simulados ----------
router.get('/simulados/gerar', exigeLogin, (req, res) => {
  const premium = ehPremium(req.user);
  const maximo = premium ? 120 : LIMITE_DIARIO_FREE;
  const qtd = Math.min(Math.max(Number(req.query.qtd) || 10, 1), maximo);
  const cond = ["q.status = 'ativa'"];
  const params = [];
  if (req.query.edital_id) {
    cond.push('q.id IN (SELECT questao_id FROM questao_editais WHERE edital_id = ?)');
    params.push(Number(req.query.edital_id));
  }
  if (req.query.disciplina_id) { cond.push('q.disciplina_id = ?'); params.push(Number(req.query.disciplina_id)); }
  const rows = db.prepare(`
    SELECT q.id, q.enunciado, q.tipo, q.ano, b.sigla AS banca_sigla, d.nome AS disciplina
    FROM questoes q JOIN bancas b ON b.id = q.banca_id JOIN disciplinas d ON d.id = q.disciplina_id
    WHERE ${cond.join(' AND ')} ORDER BY RANDOM() LIMIT ?`).all(...params, qtd);
  const alts = alternativasDe(rows.map(r => r.id));
  for (const r of rows) r.alternativas = alts.get(r.id) || [];
  res.json({ questoes: rows, maximo_permitido: maximo, premium });
});

router.post('/simulados/corrigir', exigeLogin, (req, res) => {
  const respostas = (req.body || {}).respostas;
  if (!Array.isArray(respostas) || respostas.length === 0) return res.status(400).json({ erro: 'Envie as respostas do simulado.' });
  const premium = ehPremium(req.user);
  if (!premium && respostasHoje(req.user.id) + respostas.length > LIMITE_DIARIO_FREE) {
    return res.status(402).json({ erro: `O plano gratuito permite ${LIMITE_DIARIO_FREE} questões por dia. Faça upgrade para simulados completos.`, upgrade: true });
  }

  const grava = db.prepare('INSERT INTO respostas (user_id, questao_id, resposta, correta, origem) VALUES (?, ?, ?, ?, ?)');
  const resultado = [];
  let acertos = 0;
  for (const item of respostas) {
    const questao = db.prepare('SELECT id, gabarito, comentario FROM questoes WHERE id = ?').get(Number(item.questao_id));
    if (!questao) continue;
    const marcada = String(item.resposta || '').trim().toUpperCase();
    const correta = marcada && marcada === questao.gabarito ? 1 : 0;
    if (marcada) grava.run(req.user.id, questao.id, marcada, correta, 'simulado');
    if (correta) acertos++;
    resultado.push({
      questao_id: questao.id,
      resposta: marcada || null,
      gabarito: questao.gabarito,
      correta: Boolean(correta),
      comentario: premium ? questao.comentario : null,
    });
  }
  res.json({
    total: resultado.length,
    acertos,
    percentual: resultado.length ? Math.round((acertos / resultado.length) * 100) : 0,
    itens: resultado,
  });
});

// ---------- Estatísticas ----------
router.get('/stats/me', exigeLogin, (req, res) => {
  const geral = db.prepare('SELECT COUNT(*) AS total, COALESCE(SUM(correta),0) AS acertos FROM respostas WHERE user_id = ?').get(req.user.id);
  const porDisciplina = db.prepare(`
    SELECT d.nome AS disciplina, COUNT(*) AS total, SUM(r.correta) AS acertos
    FROM respostas r JOIN questoes q ON q.id = r.questao_id JOIN disciplinas d ON d.id = q.disciplina_id
    WHERE r.user_id = ? GROUP BY d.id ORDER BY total DESC`).all(req.user.id);
  const ultimos7 = db.prepare(`
    SELECT date(respondida_em) AS dia, COUNT(*) AS total, SUM(correta) AS acertos
    FROM respostas WHERE user_id = ? AND respondida_em >= datetime('now', '-7 days')
    GROUP BY dia ORDER BY dia`).all(req.user.id);
  res.json({
    total: geral.total,
    acertos: geral.acertos,
    percentual: geral.total ? Math.round((geral.acertos / geral.total) * 100) : 0,
    respondidas_hoje: respostasHoje(req.user.id),
    limite_diario: ehPremium(req.user) ? null : LIMITE_DIARIO_FREE,
    por_disciplina: porDisciplina.map(d => ({ ...d, percentual: d.total ? Math.round((d.acertos / d.total) * 100) : 0 })),
    ultimos_7_dias: ultimos7,
  });
});

// ---------- Planos e checkout (demonstração) ----------
router.get('/planos', (req, res) => res.json({ planos: PLANOS }));

// Checkout de demonstração: ativa o plano imediatamente e registra o pagamento como aprovado.
// Em produção, substitua por integração real (Stripe, Mercado Pago, Pagar.me...):
//  1. criar a preferência/sessão de pagamento aqui e devolver a URL de checkout;
//  2. confirmar via webhook do provedor antes de ativar o plano.
router.post('/billing/checkout', exigeLogin, (req, res) => {
  const plano = PLANOS.find(p => p.id === (req.body || {}).plano && p.id !== 'free');
  if (!plano) return res.status(400).json({ erro: 'Plano inválido.' });
  const meses = plano.id === 'premium_anual' ? 12 : 1;
  const ate = new Date();
  ate.setMonth(ate.getMonth() + meses);
  db.prepare('INSERT INTO pagamentos (user_id, plano, valor_centavos, status, provider) VALUES (?, ?, ?, ?, ?)')
    .run(req.user.id, plano.id, plano.preco_centavos, 'aprovado', 'demo');
  db.prepare("UPDATE users SET plano = 'premium', premium_ate = ? WHERE id = ?").run(ate.toISOString(), req.user.id);
  res.json({ ok: true, plano: plano.id, premium_ate: ate.toISOString(), mensagem: 'Pagamento de demonstração aprovado. Premium ativado!' });
});

module.exports = router;
