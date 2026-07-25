// Painel administrativo: gestão de questões, editais e verificação de atualização.
const express = require('express');
const db = require('../db');
const { exigeAdmin } = require('../auth');

const router = express.Router();
router.use(exigeAdmin);

const TIPOS = ['multipla', 'certo_errado'];
const STATUS_QUESTAO = ['ativa', 'desatualizada', 'anulada'];

function idPorNome(tabela, nome) {
  const row = db.prepare(`SELECT id FROM ${tabela} WHERE nome = ?`).get(nome);
  if (row) return row.id;
  return db.prepare(`INSERT INTO ${tabela} (nome) VALUES (?)`).run(nome).lastInsertRowid;
}

function validaQuestao(q) {
  if (!q || typeof q !== 'object') return 'Questão inválida.';
  if (!q.enunciado) return 'Enunciado é obrigatório.';
  if (!TIPOS.includes(q.tipo)) return `Tipo deve ser um de: ${TIPOS.join(', ')}.`;
  if (!q.banca_id && !q.banca_sigla) return 'Informe banca_id ou banca_sigla.';
  if (!q.ano) return 'Ano é obrigatório.';
  if (!q.disciplina_id && !q.disciplina) return 'Informe disciplina_id ou disciplina (nome).';
  if (!q.gabarito) return 'Gabarito é obrigatório.';
  const gab = String(q.gabarito).toUpperCase();
  if (q.tipo === 'certo_errado' && !['C', 'E'].includes(gab)) return 'Para certo/errado o gabarito deve ser C ou E.';
  if (q.tipo === 'multipla') {
    if (!Array.isArray(q.alternativas) || q.alternativas.length < 2) return 'Questão de múltipla escolha precisa de pelo menos 2 alternativas.';
    if (!q.alternativas.some(a => String(a.letra).toUpperCase() === gab)) return 'O gabarito deve corresponder à letra de uma das alternativas.';
  }
  return null;
}

function insereQuestao(q) {
  let bancaId = q.banca_id;
  if (!bancaId && q.banca_sigla) {
    const b = db.prepare('SELECT id FROM bancas WHERE sigla = ?').get(String(q.banca_sigla).toUpperCase());
    if (!b) throw new Error(`Banca não cadastrada: ${q.banca_sigla}`);
    bancaId = b.id;
  }
  const disciplinaId = q.disciplina_id || idPorNome('disciplinas', q.disciplina);
  let assuntoId = q.assunto_id || null;
  if (!assuntoId && q.assunto) {
    const row = db.prepare('SELECT id FROM assuntos WHERE disciplina_id = ? AND nome = ?').get(disciplinaId, q.assunto);
    assuntoId = row ? row.id : db.prepare('INSERT INTO assuntos (disciplina_id, nome) VALUES (?, ?)').run(disciplinaId, q.assunto).lastInsertRowid;
  }
  const info = db.prepare(`INSERT INTO questoes (enunciado, tipo, banca_id, ano, orgao, cargo, disciplina_id, assunto_id, gabarito, comentario)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(q.enunciado, q.tipo, bancaId, Number(q.ano), q.orgao || null, q.cargo || null, disciplinaId, assuntoId, String(q.gabarito).toUpperCase(), q.comentario || null);
  const id = info.lastInsertRowid;
  if (Array.isArray(q.alternativas)) {
    const ins = db.prepare('INSERT INTO alternativas (questao_id, letra, texto) VALUES (?, ?, ?)');
    for (const a of q.alternativas) ins.run(id, String(a.letra).toUpperCase(), a.texto);
  }
  if (Array.isArray(q.editais_ids)) {
    const ins = db.prepare('INSERT OR IGNORE INTO questao_editais (questao_id, edital_id) VALUES (?, ?)');
    for (const e of q.editais_ids) ins.run(id, Number(e));
  }
  return id;
}

// ---------- Resumo ----------
router.get('/resumo', (req, res) => {
  const conta = (sql) => db.prepare(sql).get().n;
  res.json({
    questoes: conta('SELECT COUNT(*) AS n FROM questoes'),
    questoes_ativas: conta("SELECT COUNT(*) AS n FROM questoes WHERE status = 'ativa'"),
    questoes_desatualizadas: conta("SELECT COUNT(*) AS n FROM questoes WHERE status = 'desatualizada'"),
    editais: conta('SELECT COUNT(*) AS n FROM editais'),
    alunos: conta("SELECT COUNT(*) AS n FROM users WHERE role = 'aluno'"),
    premium: conta("SELECT COUNT(*) AS n FROM users WHERE plano = 'premium' AND role = 'aluno'"),
    respostas: conta('SELECT COUNT(*) AS n FROM respostas'),
    receita_centavos: db.prepare("SELECT COALESCE(SUM(valor_centavos),0) AS n FROM pagamentos WHERE status = 'aprovado'").get().n,
  });
});

// ---------- Questões ----------
router.get('/questoes', (req, res) => {
  const rows = db.prepare(`
    SELECT q.id, q.enunciado, q.tipo, q.ano, q.status, q.motivo_status, q.gabarito, q.atualizada_em,
           b.sigla AS banca_sigla, d.nome AS disciplina
    FROM questoes q JOIN bancas b ON b.id = q.banca_id JOIN disciplinas d ON d.id = q.disciplina_id
    ORDER BY q.id DESC LIMIT 500`).all();
  res.json({ questoes: rows });
});

router.post('/questoes', (req, res) => {
  const erro = validaQuestao(req.body);
  if (erro) return res.status(400).json({ erro });
  try {
    const id = insereQuestao(req.body);
    res.status(201).json({ ok: true, id });
  } catch (e) {
    res.status(400).json({ erro: e.message });
  }
});

// Importação em massa: { questoes: [ {...}, {...} ] } — mesmo formato do POST unitário.
router.post('/questoes/importar', (req, res) => {
  const lista = (req.body || {}).questoes;
  if (!Array.isArray(lista) || lista.length === 0) return res.status(400).json({ erro: 'Envie { "questoes": [...] }.' });
  const resultado = { importadas: 0, erros: [] };
  for (let i = 0; i < lista.length; i++) {
    const erro = validaQuestao(lista[i]);
    if (erro) { resultado.erros.push({ indice: i, erro }); continue; }
    try {
      insereQuestao(lista[i]);
      resultado.importadas++;
    } catch (e) {
      resultado.erros.push({ indice: i, erro: e.message });
    }
  }
  res.status(resultado.importadas ? 201 : 400).json(resultado);
});

// Atualização de status: marca questão como desatualizada/anulada (com motivo) ou reativa.
router.patch('/questoes/:id/status', (req, res) => {
  const { status, motivo } = req.body || {};
  if (!STATUS_QUESTAO.includes(status)) return res.status(400).json({ erro: `Status deve ser um de: ${STATUS_QUESTAO.join(', ')}.` });
  const info = db.prepare("UPDATE questoes SET status = ?, motivo_status = ?, atualizada_em = datetime('now') WHERE id = ?")
    .run(status, motivo || null, Number(req.params.id));
  if (!info.changes) return res.status(404).json({ erro: 'Questão não encontrada.' });
  res.json({ ok: true });
});

router.delete('/questoes/:id', (req, res) => {
  db.prepare('DELETE FROM respostas WHERE questao_id = ?').run(Number(req.params.id));
  const info = db.prepare('DELETE FROM questoes WHERE id = ?').run(Number(req.params.id));
  if (!info.changes) return res.status(404).json({ erro: 'Questão não encontrada.' });
  res.json({ ok: true });
});

// ---------- Editais ----------
router.get('/editais', (req, res) => {
  const editais = db.prepare(`
    SELECT e.*, b.sigla AS banca_sigla,
      (SELECT COUNT(*) FROM edital_topicos t WHERE t.edital_id = e.id) AS total_topicos,
      (SELECT COUNT(*) FROM questao_editais qe WHERE qe.edital_id = e.id) AS total_questoes
    FROM editais e JOIN bancas b ON b.id = e.banca_id ORDER BY e.ano DESC, e.id DESC`).all();
  res.json({ editais });
});

router.post('/editais', (req, res) => {
  const { titulo, orgao, cargo, banca_id, ano, status, url, topicos } = req.body || {};
  if (!titulo || !orgao || !cargo || !banca_id || !ano) return res.status(400).json({ erro: 'Informe titulo, orgao, cargo, banca_id e ano.' });
  const info = db.prepare('INSERT INTO editais (titulo, orgao, cargo, banca_id, ano, status, url) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(titulo, orgao, cargo, Number(banca_id), Number(ano), status || 'publicado', url || null);
  const editalId = info.lastInsertRowid;
  if (Array.isArray(topicos)) {
    const ins = db.prepare('INSERT INTO edital_topicos (edital_id, disciplina_id, topico) VALUES (?, ?, ?)');
    for (const t of topicos) {
      const disciplinaId = t.disciplina_id || idPorNome('disciplinas', t.disciplina);
      ins.run(editalId, disciplinaId, t.topico);
    }
  }
  res.status(201).json({ ok: true, id: editalId });
});

router.patch('/editais/:id', (req, res) => {
  const permitidos = ['titulo', 'orgao', 'cargo', 'ano', 'status', 'url'];
  const sets = [];
  const params = [];
  for (const campo of permitidos) {
    if (req.body && req.body[campo] !== undefined) { sets.push(`${campo} = ?`); params.push(req.body[campo]); }
  }
  if (!sets.length) return res.status(400).json({ erro: 'Nada para atualizar.' });
  params.push(Number(req.params.id));
  const info = db.prepare(`UPDATE editais SET ${sets.join(', ')} WHERE id = ?`).run(...params);
  if (!info.changes) return res.status(404).json({ erro: 'Edital não encontrado.' });
  res.json({ ok: true });
});

// Verificação de atualização do edital.
// Hoje registra a checagem manual; o ponto de integração para automação (robô que
// acompanha o Diário Oficial / site da banca e sinaliza retificações) é aqui.
router.post('/editais/:id/verificar', (req, res) => {
  const edital = db.prepare('SELECT * FROM editais WHERE id = ?').get(Number(req.params.id));
  if (!edital) return res.status(404).json({ erro: 'Edital não encontrado.' });
  db.prepare("UPDATE editais SET ultima_verificacao = datetime('now') WHERE id = ?").run(edital.id);
  res.json({
    ok: true,
    mensagem: 'Verificação registrada. Nenhuma retificação detectada automaticamente — o monitoramento automático (Diário Oficial / site da banca) é o próximo passo do roteiro.',
    ultima_verificacao: new Date().toISOString(),
  });
});

module.exports = router;
