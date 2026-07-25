# QuestõesPro — SaaS de questões de concursos

Plataforma de venda de acesso a um banco de questões de concursos públicos, com o diferencial
central de manter as questões **atualizadas conforme o edital e a banca**: cada questão é
vinculada aos tópicos do edital verticalizado e, quando há retificação de edital ou mudança
de legislação, o admin marca as questões afetadas como *desatualizadas* (com o motivo),
sinalizado imediatamente para os alunos.

## Como rodar

Requisitos: Node.js 22+ (usa o SQLite nativo do Node, sem dependências de compilação).

```bash
cd saas-questoes
npm install
npm start          # http://localhost:3000
```

Na primeira execução o banco (`data/questoes.db`) é criado e populado com dados de
demonstração: 5 bancas, 5 disciplinas, 3 editais verticalizados e 20 questões originais
comentadas.

### Contas de demonstração

| Perfil | E-mail                  | Senha    |
|--------|-------------------------|----------|
| Admin  | admin@questoespro.com   | admin123 |
| Aluno  | aluno@demo.com          | demo123  |

> Em produção, troque essas senhas e defina `JWT_SECRET` no ambiente.

## Páginas

- `/` — landing page de vendas (planos carregados da API)
- `/app.html` — área do aluno: resolver questões com filtros, editais verticalizados com
  desempenho por tópico, simulados, estatísticas e assinatura
- `/admin.html` — painel admin: resumo do negócio, CRUD de questões, importação em massa
  via JSON, cadastro de editais e verificação de atualização

## Modelo de negócio implementado

- **Free**: 10 questões/dia, gabarito imediato, sem comentários.
- **Premium mensal (R$ 29,90)** e **anual (R$ 239,00)**: questões ilimitadas, comentários
  dos professores, simulados completos e edital verticalizado com desempenho.
- O checkout atual é de **demonstração** (ativa o plano na hora). Os pontos de integração
  com um gateway real (Stripe, Mercado Pago, Pagar.me) estão comentados em
  `src/routes/api.js` (`POST /api/billing/checkout`): criar a sessão de pagamento e ativar
  o plano apenas no webhook de confirmação.

## API (resumo)

| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/auth/registrar` · `/api/auth/login` | Autenticação (token Bearer) |
| GET | `/api/catalogo` | Bancas, disciplinas, assuntos, editais, anos e planos |
| GET | `/api/questoes` | Lista com filtros (`banca_id`, `disciplina_id`, `assunto_id`, `ano`, `edital_id`, `tipo`, `busca`, `status`, paginação) |
| POST | `/api/questoes/:id/responder` | Corrige, registra estatística e aplica limite do plano free |
| GET | `/api/editais/:id/verticalizado` | Tópicos do edital com desempenho do aluno |
| GET | `/api/simulados/gerar` · POST `/api/simulados/corrigir` | Simulados por edital |
| GET | `/api/stats/me` | Desempenho geral, por disciplina e últimos 7 dias |
| POST | `/api/billing/checkout` | Assinatura (demonstração) |
| * | `/api/admin/...` | Questões (CRUD, importação, status), editais, resumo — exige role admin |

### Formato de importação em massa

```json
{
  "questoes": [
    {
      "enunciado": "Julgue o item...",
      "tipo": "certo_errado",
      "banca_sigla": "CEBRASPE",
      "ano": 2026,
      "disciplina": "Direito Constitucional",
      "assunto": "Princípios fundamentais",
      "gabarito": "C",
      "comentario": "Art. 2º da CF/88...",
      "editais_ids": [1]
    },
    {
      "enunciado": "Assinale a alternativa correta...",
      "tipo": "multipla",
      "banca_sigla": "FGV",
      "ano": 2026,
      "disciplina": "Informática",
      "gabarito": "B",
      "alternativas": [
        { "letra": "A", "texto": "..." },
        { "letra": "B", "texto": "..." }
      ]
    }
  ]
}
```

## Roteiro de evolução (próximos passos)

1. **Pagamentos reais** — integrar gateway (Mercado Pago/Stripe) com webhook de confirmação
   e gestão de cancelamento/renovação.
2. **Monitoramento automático de editais** — robô que acompanha o Diário Oficial e os sites
   das bancas, detecta retificações e sugere ao admin quais questões revisar. O ponto de
   integração já existe em `POST /api/admin/editais/:id/verificar`.
3. **Cadernos personalizados** — o aluno salva filtros e monta cadernos de revisão.
4. **Revisão espaçada** — refazer automaticamente as questões erradas após N dias.
5. **E-mail transacional** — boas-vindas, recibo, alerta de edital retificado.
6. **Migração para Postgres** — quando o volume justificar (o SQLite atende bem o MVP).
