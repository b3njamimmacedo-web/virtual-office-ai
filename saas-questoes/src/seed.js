// Popula o banco com dados de demonstração: bancas, disciplinas, editais e questões
// originais comentadas. Roda automaticamente na primeira inicialização do servidor
// (ou manualmente com `npm run seed`).
const db = require('./db');
const { hashSenha } = require('./auth');

function jaPopulado() {
  return db.prepare('SELECT COUNT(*) AS n FROM bancas').get().n > 0;
}

function seed() {
  if (jaPopulado()) {
    console.log('Seed ignorado: banco já populado.');
    return;
  }

  const insBanca = db.prepare('INSERT INTO bancas (nome, sigla, estilo) VALUES (?, ?, ?)');
  const bancas = {
    cebraspe: insBanca.run('Centro Brasileiro de Pesquisa em Avaliação e Seleção e de Promoção de Eventos', 'CEBRASPE', 'certo_errado').lastInsertRowid,
    fgv: insBanca.run('Fundação Getulio Vargas', 'FGV', 'multipla').lastInsertRowid,
    fcc: insBanca.run('Fundação Carlos Chagas', 'FCC', 'multipla').lastInsertRowid,
    vunesp: insBanca.run('Fundação Vunesp', 'VUNESP', 'multipla').lastInsertRowid,
    ibfc: insBanca.run('Instituto Brasileiro de Formação e Capacitação', 'IBFC', 'multipla').lastInsertRowid,
  };

  const insDisc = db.prepare('INSERT INTO disciplinas (nome) VALUES (?)');
  const disc = {
    portugues: insDisc.run('Língua Portuguesa').lastInsertRowid,
    rlm: insDisc.run('Raciocínio Lógico-Matemático').lastInsertRowid,
    constitucional: insDisc.run('Direito Constitucional').lastInsertRowid,
    administrativo: insDisc.run('Direito Administrativo').lastInsertRowid,
    informatica: insDisc.run('Informática').lastInsertRowid,
  };

  const insAssunto = db.prepare('INSERT INTO assuntos (disciplina_id, nome) VALUES (?, ?)');
  const assunto = {
    crase: insAssunto.run(disc.portugues, 'Crase').lastInsertRowid,
    concordancia: insAssunto.run(disc.portugues, 'Concordância verbal').lastInsertRowid,
    pontuacao: insAssunto.run(disc.portugues, 'Pontuação').lastInsertRowid,
    semantica: insAssunto.run(disc.portugues, 'Semântica e vocabulário').lastInsertRowid,
    logica: insAssunto.run(disc.rlm, 'Lógica proposicional').lastInsertRowid,
    conjuntos: insAssunto.run(disc.rlm, 'Conjuntos').lastInsertRowid,
    porcentagem: insAssunto.run(disc.rlm, 'Porcentagem').lastInsertRowid,
    principios_cf: insAssunto.run(disc.constitucional, 'Princípios fundamentais').lastInsertRowid,
    direitos_sociais: insAssunto.run(disc.constitucional, 'Direitos e garantias fundamentais').lastInsertRowid,
    poder_executivo: insAssunto.run(disc.constitucional, 'Poder Executivo').lastInsertRowid,
    remedios: insAssunto.run(disc.constitucional, 'Remédios constitucionais').lastInsertRowid,
    principios_adm: insAssunto.run(disc.administrativo, 'Princípios da Administração Pública').lastInsertRowid,
    atos: insAssunto.run(disc.administrativo, 'Atos administrativos').lastInsertRowid,
    licitacoes: insAssunto.run(disc.administrativo, 'Licitações (Lei nº 14.133/2021)').lastInsertRowid,
    poderes_adm: insAssunto.run(disc.administrativo, 'Poderes administrativos').lastInsertRowid,
    windows: insAssunto.run(disc.informatica, 'Sistemas operacionais').lastInsertRowid,
    seguranca: insAssunto.run(disc.informatica, 'Segurança da informação').lastInsertRowid,
    excel: insAssunto.run(disc.informatica, 'Planilhas eletrônicas').lastInsertRowid,
    redes: insAssunto.run(disc.informatica, 'Redes e internet').lastInsertRowid,
  };

  // Editais de exemplo (dados de demonstração — cadastre os editais reais pelo painel admin)
  const insEdital = db.prepare('INSERT INTO editais (titulo, orgao, cargo, banca_id, ano, status, url) VALUES (?, ?, ?, ?, ?, ?, ?)');
  const editalPF = insEdital.run('Concurso Polícia Federal — Agente Administrativo (demonstração)', 'Polícia Federal', 'Agente Administrativo', bancas.cebraspe, 2025, 'publicado', null).lastInsertRowid;
  const editalTJ = insEdital.run('Concurso TJ-SP — Escrevente Técnico Judiciário (demonstração)', 'Tribunal de Justiça de São Paulo', 'Escrevente Técnico Judiciário', bancas.vunesp, 2025, 'publicado', null).lastInsertRowid;
  const editalRF = insEdital.run('Concurso Receita Federal — Auditor Fiscal (demonstração)', 'Receita Federal do Brasil', 'Auditor Fiscal', bancas.fgv, 2026, 'previsto', null).lastInsertRowid;

  const insTopico = db.prepare('INSERT INTO edital_topicos (edital_id, disciplina_id, topico) VALUES (?, ?, ?)');
  const topicos = [
    [editalPF, disc.portugues, 'Compreensão e interpretação de textos'],
    [editalPF, disc.portugues, 'Emprego do sinal indicativo de crase'],
    [editalPF, disc.portugues, 'Concordância verbal e nominal'],
    [editalPF, disc.rlm, 'Estruturas lógicas e diagramas'],
    [editalPF, disc.constitucional, 'Princípios fundamentais e direitos e garantias'],
    [editalPF, disc.administrativo, 'Princípios e poderes da Administração Pública'],
    [editalPF, disc.informatica, 'Segurança da informação e noções de sistemas'],
    [editalTJ, disc.portugues, 'Pontuação e ortografia oficial'],
    [editalTJ, disc.portugues, 'Semântica: sinônimos, antônimos e parônimos'],
    [editalTJ, disc.rlm, 'Matemática básica: porcentagem e proporção'],
    [editalTJ, disc.constitucional, 'Remédios constitucionais'],
    [editalTJ, disc.informatica, 'Editores de planilha e correio eletrônico'],
    [editalRF, disc.portugues, 'Interpretação e reescrita de textos'],
    [editalRF, disc.rlm, 'Lógica proposicional e conjuntos'],
    [editalRF, disc.constitucional, 'Organização dos Poderes'],
    [editalRF, disc.administrativo, 'Licitações e contratos (Lei nº 14.133/2021)'],
    [editalRF, disc.informatica, 'Redes de computadores e protocolos'],
  ];
  for (const t of topicos) insTopico.run(...t);

  const insQ = db.prepare(`INSERT INTO questoes (enunciado, tipo, banca_id, ano, orgao, cargo, disciplina_id, assunto_id, gabarito, comentario)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const insAlt = db.prepare('INSERT INTO alternativas (questao_id, letra, texto) VALUES (?, ?, ?)');
  const insQE = db.prepare('INSERT INTO questao_editais (questao_id, edital_id) VALUES (?, ?)');

  function questao(q) {
    const id = insQ.run(q.enunciado, q.tipo, q.banca, q.ano, q.orgao || null, q.cargo || null, q.disciplina, q.assunto || null, q.gabarito, q.comentario || null).lastInsertRowid;
    if (q.alternativas) for (const [letra, texto] of q.alternativas) insAlt.run(id, letra, texto);
    if (q.editais) for (const e of q.editais) insQE.run(id, e);
    return id;
  }

  const CE = 'certo_errado';
  const ME = 'multipla';

  const questoes = [
    // ---------- Língua Portuguesa ----------
    {
      enunciado: 'Julgue o item a seguir.\n\nNa frase "Refiro-me à proposta apresentada ontem", o emprego do acento grave indicativo de crase está de acordo com a norma-padrão.',
      tipo: CE, banca: bancas.cebraspe, ano: 2024, disciplina: disc.portugues, assunto: assunto.crase, gabarito: 'C',
      comentario: 'O verbo "referir-se" exige a preposição "a", e "proposta" é substantivo feminino determinado pelo artigo "a". Preposição + artigo = crase: "à proposta". Item CERTO.',
      editais: [editalPF],
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nNa oração "Fazem dez anos que ele ingressou no serviço público", a concordância verbal está adequada à norma-padrão.',
      tipo: CE, banca: bancas.cebraspe, ano: 2023, disciplina: disc.portugues, assunto: assunto.concordancia, gabarito: 'E',
      comentario: 'O verbo "fazer" indicando tempo decorrido é impessoal e permanece na 3ª pessoa do singular: "Faz dez anos que ele ingressou". Item ERRADO.',
      editais: [editalPF],
    },
    {
      enunciado: 'Assinale a alternativa em que o emprego da vírgula está de acordo com a norma-padrão.',
      tipo: ME, banca: bancas.fgv, ano: 2024, disciplina: disc.portugues, assunto: assunto.pontuacao, gabarito: 'B',
      comentario: 'Em "Maria, traga os documentos, por favor", as vírgulas isolam corretamente o vocativo ("Maria") e a expressão de cortesia ("por favor"). Nas demais, a vírgula separa indevidamente sujeito e verbo, verbo e complemento ou termos que não pedem pausa.',
      alternativas: [
        ['A', 'O candidato, estudou muito para a prova.'],
        ['B', 'Maria, traga os documentos, por favor.'],
        ['C', 'Os servidores que, chegaram cedo saíram tarde.'],
        ['D', 'O edital foi publicado, ontem à tarde.'],
        ['E', 'Ele comprou, canetas e cadernos.'],
      ],
      editais: [editalTJ, editalRF],
    },
    {
      enunciado: 'No trecho "O parecer foi RATIFICADO pela comissão", a palavra destacada pode ser substituída, sem alteração de sentido, por:',
      tipo: ME, banca: bancas.fcc, ano: 2023, disciplina: disc.portugues, assunto: assunto.semantica, gabarito: 'B',
      comentario: '"Ratificar" significa confirmar, validar. Não confundir com o parônimo "retificar", que significa corrigir.',
      alternativas: [
        ['A', 'corrigido'],
        ['B', 'confirmado'],
        ['C', 'anulado'],
        ['D', 'retificado'],
        ['E', 'adiado'],
      ],
      editais: [editalTJ],
    },
    {
      enunciado: 'Assinale a alternativa cuja frase está integralmente de acordo com a norma-padrão quanto ao emprego da crase.',
      tipo: ME, banca: bancas.vunesp, ano: 2024, disciplina: disc.portugues, assunto: assunto.crase, gabarito: 'D',
      comentario: 'Em "O documento foi entregue à diretora", há preposição "a" (exigida por "entregue") + artigo "a" (diretora): crase correta. Não ocorre crase antes de verbo ("a partir"), de palavra masculina ("a pé") nem de pronome de tratamento como "você".',
      alternativas: [
        ['A', 'O prazo começa à partir de hoje.'],
        ['B', 'Ele foi à pé para o trabalho.'],
        ['C', 'Entreguei o relatório à você.'],
        ['D', 'O documento foi entregue à diretora.'],
        ['E', 'Vou à um cartório da cidade.'],
      ],
      editais: [editalTJ],
    },

    // ---------- Raciocínio Lógico-Matemático ----------
    {
      enunciado: 'Julgue o item a seguir.\n\nConsiderando verdadeira a proposição "Se chove, então a rua fica molhada", e sabendo-se que a rua não ficou molhada, conclui-se corretamente que não choveu.',
      tipo: CE, banca: bancas.cebraspe, ano: 2024, disciplina: disc.rlm, assunto: assunto.logica, gabarito: 'C',
      comentario: 'Trata-se do modus tollens: de P→Q e ¬Q conclui-se ¬P. Se a consequência não ocorreu, a condição não pode ter ocorrido. Item CERTO.',
      editais: [editalPF, editalRF],
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nA negação da proposição "Todos os candidatos foram aprovados" é "Nenhum candidato foi aprovado".',
      tipo: CE, banca: bancas.cebraspe, ano: 2023, disciplina: disc.rlm, assunto: assunto.logica, gabarito: 'E',
      comentario: 'A negação de "todos são" é "pelo menos um não é" (existe algum candidato que não foi aprovado), e não "nenhum é". Item ERRADO.',
      editais: [editalPF, editalRF],
    },
    {
      enunciado: 'Em uma repartição com 120 servidores, 45 falam inglês, 30 falam espanhol e 15 falam os dois idiomas. O número de servidores que não falam nenhum dos dois idiomas é:',
      tipo: ME, banca: bancas.fgv, ano: 2024, disciplina: disc.rlm, assunto: assunto.conjuntos, gabarito: 'C',
      comentario: 'Pelo princípio da inclusão-exclusão: |I ∪ E| = 45 + 30 − 15 = 60. Logo, 120 − 60 = 60 servidores não falam nenhum dos dois idiomas.',
      alternativas: [
        ['A', '45'],
        ['B', '50'],
        ['C', '60'],
        ['D', '65'],
        ['E', '75'],
      ],
      editais: [editalRF],
    },
    {
      enunciado: 'Um produto custava R$ 80,00 e sofreu um aumento de 15%. O novo preço do produto é:',
      tipo: ME, banca: bancas.vunesp, ano: 2023, disciplina: disc.rlm, assunto: assunto.porcentagem, gabarito: 'C',
      comentario: '15% de R$ 80,00 = 0,15 × 80 = R$ 12,00. Novo preço: 80 + 12 = R$ 92,00.',
      alternativas: [
        ['A', 'R$ 88,00'],
        ['B', 'R$ 90,00'],
        ['C', 'R$ 92,00'],
        ['D', 'R$ 94,00'],
        ['E', 'R$ 96,00'],
      ],
      editais: [editalTJ],
    },

    // ---------- Direito Constitucional ----------
    {
      enunciado: 'Julgue o item a seguir.\n\nConforme a Constituição Federal de 1988, são Poderes da União, independentes e harmônicos entre si, o Legislativo, o Executivo e o Judiciário.',
      tipo: CE, banca: bancas.cebraspe, ano: 2024, disciplina: disc.constitucional, assunto: assunto.principios_cf, gabarito: 'C',
      comentario: 'Reprodução literal do art. 2º da CF/88. Item CERTO.',
      editais: [editalPF, editalRF],
    },
    {
      enunciado: 'São direitos sociais previstos expressamente no art. 6º da Constituição Federal de 1988, EXCETO:',
      tipo: ME, banca: bancas.fgv, ano: 2024, disciplina: disc.constitucional, assunto: assunto.direitos_sociais, gabarito: 'D',
      comentario: 'A propriedade é direito individual, prevista no art. 5º, caput e XXII, da CF/88. Educação, saúde, moradia e transporte constam expressamente do rol do art. 6º.',
      alternativas: [
        ['A', 'educação'],
        ['B', 'saúde'],
        ['C', 'moradia'],
        ['D', 'propriedade'],
        ['E', 'transporte'],
      ],
      editais: [editalPF, editalRF],
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nO mandato do Presidente da República é de quatro anos, vedada a reeleição para o período subsequente.',
      tipo: CE, banca: bancas.cebraspe, ano: 2023, disciplina: disc.constitucional, assunto: assunto.poder_executivo, gabarito: 'E',
      comentario: 'O art. 14, § 5º, da CF/88 permite a reeleição do Presidente da República para um único período subsequente. Item ERRADO.',
      editais: [editalPF],
    },
    {
      enunciado: 'O remédio constitucional adequado para assegurar o conhecimento de informações relativas à pessoa do impetrante, constantes de registros ou bancos de dados de entidades governamentais, é o(a):',
      tipo: ME, banca: bancas.fcc, ano: 2024, disciplina: disc.constitucional, assunto: assunto.remedios, gabarito: 'C',
      comentario: 'Nos termos do art. 5º, LXXII, da CF/88, o habeas data destina-se a assegurar o conhecimento (e a retificação) de informações pessoais em registros de entidades governamentais ou de caráter público.',
      alternativas: [
        ['A', 'mandado de segurança'],
        ['B', 'habeas corpus'],
        ['C', 'habeas data'],
        ['D', 'mandado de injunção'],
        ['E', 'ação popular'],
      ],
      editais: [editalTJ],
    },

    // ---------- Direito Administrativo ----------
    {
      enunciado: 'Julgue o item a seguir.\n\nA administração pública direta e indireta de qualquer dos Poderes da União, dos Estados, do Distrito Federal e dos Municípios obedecerá, entre outros, aos princípios de legalidade, impessoalidade, moralidade, publicidade e eficiência.',
      tipo: CE, banca: bancas.cebraspe, ano: 2024, disciplina: disc.administrativo, assunto: assunto.principios_adm, gabarito: 'C',
      comentario: 'Reprodução do caput do art. 37 da CF/88 — os princípios expressos conhecidos pelo mnemônico LIMPE. Item CERTO.',
      editais: [editalPF],
    },
    {
      enunciado: 'O atributo do ato administrativo que autoriza a Administração Pública a executar diretamente suas decisões, sem necessidade de prévia autorização judicial, é a:',
      tipo: ME, banca: bancas.fgv, ano: 2023, disciplina: disc.administrativo, assunto: assunto.atos, gabarito: 'C',
      comentario: 'A autoexecutoriedade permite que a Administração execute seus atos por meios próprios, independentemente do Judiciário (ex.: interdição de estabelecimento, apreensão de mercadorias).',
      alternativas: [
        ['A', 'presunção de legitimidade'],
        ['B', 'imperatividade'],
        ['C', 'autoexecutoriedade'],
        ['D', 'tipicidade'],
        ['E', 'motivação'],
      ],
      editais: [editalRF],
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nNos termos da Lei nº 14.133/2021 (nova Lei de Licitações e Contratos Administrativos), o pregão é uma das modalidades de licitação.',
      tipo: CE, banca: bancas.cebraspe, ano: 2024, disciplina: disc.administrativo, assunto: assunto.licitacoes, gabarito: 'C',
      comentario: 'O art. 28 da Lei nº 14.133/2021 prevê as modalidades: concorrência, concurso, leilão, pregão e diálogo competitivo. Item CERTO.',
      editais: [editalPF, editalRF],
    },
    {
      enunciado: 'O poder de que dispõe a Administração Pública para apurar infrações funcionais e aplicar penalidades aos seus servidores é o poder:',
      tipo: ME, banca: bancas.fcc, ano: 2023, disciplina: disc.administrativo, assunto: assunto.poderes_adm, gabarito: 'B',
      comentario: 'O poder disciplinar autoriza a Administração a apurar infrações e punir servidores e particulares com vínculo específico. O poder hierárquico organiza e escalona; o regulamentar edita atos normativos; o de polícia restringe atividades privadas em prol do interesse público.',
      alternativas: [
        ['A', 'hierárquico'],
        ['B', 'disciplinar'],
        ['C', 'regulamentar'],
        ['D', 'de polícia'],
        ['E', 'vinculado'],
      ],
      editais: [editalRF],
    },

    // ---------- Informática ----------
    {
      enunciado: 'Julgue o item a seguir.\n\nNo Microsoft Windows, o atalho de teclado Ctrl+C copia o item selecionado para a área de transferência.',
      tipo: CE, banca: bancas.cebraspe, ano: 2023, disciplina: disc.informatica, assunto: assunto.windows, gabarito: 'C',
      comentario: 'Ctrl+C copia, Ctrl+X recorta e Ctrl+V cola o conteúdo da área de transferência. Item CERTO.',
      editais: [editalPF],
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nPhishing é um tipo de ataque que consiste em criptografar os arquivos do computador da vítima e exigir pagamento de resgate para liberá-los.',
      tipo: CE, banca: bancas.cebraspe, ano: 2024, disciplina: disc.informatica, assunto: assunto.seguranca, gabarito: 'E',
      comentario: 'A descrição corresponde ao ransomware. Phishing é a fraude que usa mensagens falsas (e-mail, SMS, sites clonados) para induzir a vítima a fornecer dados pessoais ou credenciais. Item ERRADO.',
      editais: [editalPF],
    },
    {
      enunciado: 'No Microsoft Excel, a função utilizada para somar apenas os valores de um intervalo que atendem a um critério especificado é:',
      tipo: ME, banca: bancas.fgv, ano: 2024, disciplina: disc.informatica, assunto: assunto.excel, gabarito: 'B',
      comentario: 'SOMASE soma condicionalmente (intervalo; critério; [intervalo_soma]). SOMA soma tudo; CONT.SE conta células que atendem a um critério; PROCV pesquisa valores; MÉDIA calcula média aritmética.',
      alternativas: [
        ['A', 'SOMA'],
        ['B', 'SOMASE'],
        ['C', 'CONT.SE'],
        ['D', 'MÉDIA'],
        ['E', 'PROCV'],
      ],
      editais: [editalTJ, editalRF],
    },
    {
      enunciado: 'O protocolo padrão utilizado para o ENVIO de mensagens de correio eletrônico é o:',
      tipo: ME, banca: bancas.vunesp, ano: 2023, disciplina: disc.informatica, assunto: assunto.redes, gabarito: 'C',
      comentario: 'O SMTP (Simple Mail Transfer Protocol) é o protocolo de envio de e-mails. POP3 e IMAP são protocolos de recebimento/acesso; HTTP é para páginas web; FTP para transferência de arquivos; DNS resolve nomes de domínio.',
      alternativas: [
        ['A', 'HTTP'],
        ['B', 'FTP'],
        ['C', 'SMTP'],
        ['D', 'POP3'],
        ['E', 'DNS'],
      ],
      editais: [editalTJ, editalRF],
    },
  ];

  for (const q of questoes) questao(q);

  // Usuários iniciais (troque as senhas em produção!)
  const insUser = db.prepare('INSERT INTO users (nome, email, senha_hash, role, plano) VALUES (?, ?, ?, ?, ?)');
  insUser.run('Administrador', 'admin@questoespro.com', hashSenha('admin123'), 'admin', 'premium');
  insUser.run('Aluno Demonstração', 'aluno@demo.com', hashSenha('demo123'), 'aluno', 'free');

  console.log(`Seed concluído: ${questoes.length} questões, 3 editais, 5 bancas, 5 disciplinas.`);
}

if (require.main === module) seed();

module.exports = seed;
