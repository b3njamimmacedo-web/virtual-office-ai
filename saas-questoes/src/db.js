// Banco de dados SQLite usando o módulo nativo do Node.js (node:sqlite).
// O arquivo fica em data/questoes.db; o seed roda automaticamente na primeira execução.
const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const path = require('node:path');

const DATA_DIR = path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new DatabaseSync(path.join(DATA_DIR, 'questoes.db'));
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  senha_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'aluno',            -- aluno | admin
  plano TEXT NOT NULL DEFAULT 'free',            -- free | premium
  premium_ate TEXT,
  criado_em TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS bancas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  sigla TEXT NOT NULL UNIQUE,
  estilo TEXT NOT NULL DEFAULT 'multipla'        -- estilo predominante: multipla | certo_errado
);

CREATE TABLE IF NOT EXISTS disciplinas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS assuntos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  disciplina_id INTEGER NOT NULL REFERENCES disciplinas(id),
  nome TEXT NOT NULL,
  UNIQUE (disciplina_id, nome)
);

CREATE TABLE IF NOT EXISTS editais (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo TEXT NOT NULL,
  orgao TEXT NOT NULL,
  cargo TEXT NOT NULL,
  banca_id INTEGER NOT NULL REFERENCES bancas(id),
  ano INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'publicado',      -- previsto | publicado | encerrado
  url TEXT,
  ultima_verificacao TEXT,
  criado_em TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS edital_topicos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  edital_id INTEGER NOT NULL REFERENCES editais(id) ON DELETE CASCADE,
  disciplina_id INTEGER NOT NULL REFERENCES disciplinas(id),
  topico TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS questoes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  enunciado TEXT NOT NULL,
  tipo TEXT NOT NULL DEFAULT 'multipla',         -- multipla | certo_errado
  banca_id INTEGER NOT NULL REFERENCES bancas(id),
  ano INTEGER NOT NULL,
  orgao TEXT,
  cargo TEXT,
  disciplina_id INTEGER NOT NULL REFERENCES disciplinas(id),
  assunto_id INTEGER REFERENCES assuntos(id),
  gabarito TEXT NOT NULL,                        -- letra (A..E) ou C/E
  comentario TEXT,
  status TEXT NOT NULL DEFAULT 'ativa',          -- ativa | desatualizada | anulada
  motivo_status TEXT,
  atualizada_em TEXT NOT NULL DEFAULT (datetime('now')),
  criado_em TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS alternativas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  questao_id INTEGER NOT NULL REFERENCES questoes(id) ON DELETE CASCADE,
  letra TEXT NOT NULL,
  texto TEXT NOT NULL,
  UNIQUE (questao_id, letra)
);

CREATE TABLE IF NOT EXISTS questao_editais (
  questao_id INTEGER NOT NULL REFERENCES questoes(id) ON DELETE CASCADE,
  edital_id INTEGER NOT NULL REFERENCES editais(id) ON DELETE CASCADE,
  PRIMARY KEY (questao_id, edital_id)
);

CREATE TABLE IF NOT EXISTS respostas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  questao_id INTEGER NOT NULL REFERENCES questoes(id),
  resposta TEXT NOT NULL,
  correta INTEGER NOT NULL,
  origem TEXT NOT NULL DEFAULT 'pratica',        -- pratica | simulado
  respondida_em TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS pagamentos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  plano TEXT NOT NULL,
  valor_centavos INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pendente',       -- pendente | aprovado | recusado
  provider TEXT NOT NULL DEFAULT 'demo',
  criado_em TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_questoes_filtros ON questoes (banca_id, disciplina_id, ano, status);
CREATE INDEX IF NOT EXISTS idx_respostas_user ON respostas (user_id, respondida_em);
`);

module.exports = db;
