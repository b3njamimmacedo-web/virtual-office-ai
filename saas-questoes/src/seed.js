// Popula o banco com o conteúdo focado nas carreiras policiais do Maranhão:
// PMMA, CBMMA, PCMA e Polícia Penal (SEAP-MA). Todas as bancas recentes dessas
// corporações são o Cebraspe (itens de CERTO/ERRADO), e as questões abaixo são
// INÉDITAS, escritas no padrão da banca e alinhadas ao conteúdo dos editais.
// Roda automaticamente na primeira inicialização (ou com `npm run seed`).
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
  const cebraspe = insBanca.run('Centro Brasileiro de Pesquisa em Avaliação e Seleção e de Promoção de Eventos', 'CEBRASPE', 'certo_errado').lastInsertRowid;

  const insDisc = db.prepare('INSERT INTO disciplinas (nome) VALUES (?)');
  const disc = {
    portugues: insDisc.run('Língua Portuguesa').lastInsertRowid,
    rlm: insDisc.run('Raciocínio Lógico e Quantitativo').lastInsertRowid,
    histBR: insDisc.run('História do Brasil').lastInsertRowid,
    histMA: insDisc.run('História do Maranhão').lastInsertRowid,
    geoBR: insDisc.run('Geografia do Brasil').lastInsertRowid,
    geoMA: insDisc.run('Geografia do Maranhão').lastInsertRowid,
    informatica: insDisc.run('Noções de Informática').lastInsertRowid,
    legInstitucional: insDisc.run('Legislação Institucional (PMMA/CBMMA)').lastInsertRowid,
    constitucional: insDisc.run('Direito Constitucional').lastInsertRowid,
    penal: insDisc.run('Direito Penal').lastInsertRowid,
    processoPenal: insDisc.run('Direito Processual Penal').lastInsertRowid,
    administrativo: insDisc.run('Direito Administrativo').lastInsertRowid,
    dh: insDisc.run('Direitos Humanos').lastInsertRowid,
    legEspecial: insDisc.run('Legislação Penal Especial e Execução Penal').lastInsertRowid,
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
    imperio: insAssunto.run(disc.histBR, 'Brasil Império').lastInsertRowid,
    republica: insAssunto.run(disc.histBR, 'Brasil República').lastInsertRowid,
    maColonial: insAssunto.run(disc.histMA, 'Maranhão colonial e França Equinocial').lastInsertRowid,
    balaiada: insAssunto.run(disc.histMA, 'Período regencial: Balaiada').lastInsertRowid,
    adesao: insAssunto.run(disc.histMA, 'Adesão do Maranhão à Independência').lastInsertRowid,
    regioes: insAssunto.run(disc.geoBR, 'Regiões do Brasil').lastInsertRowid,
    clima: insAssunto.run(disc.geoBR, 'Clima').lastInsertRowid,
    hidrografia: insAssunto.run(disc.geoMA, 'Litoral e hidrografia do Maranhão').lastInsertRowid,
    biomas: insAssunto.run(disc.geoMA, 'Parques e biomas do Maranhão').lastInsertRowid,
    windows: insAssunto.run(disc.informatica, 'Sistemas operacionais').lastInsertRowid,
    seguranca: insAssunto.run(disc.informatica, 'Segurança da informação').lastInsertRowid,
    excel: insAssunto.run(disc.informatica, 'Planilhas eletrônicas').lastInsertRowid,
    redes: insAssunto.run(disc.informatica, 'Redes e internet').lastInsertRowid,
    forcasSeguranca: insAssunto.run(disc.legInstitucional, 'Forças de segurança na CF/88 (art. 144)').lastInsertRowid,
    estatutoPM: insAssunto.run(disc.legInstitucional, 'Estatuto dos Policiais Militares do MA (Lei nº 6.513/1995)').lastInsertRowid,
    poderes: insAssunto.run(disc.constitucional, 'Poderes da União').lastInsertRowid,
    segurancaPublica: insAssunto.run(disc.constitucional, 'Segurança pública (art. 144)').lastInsertRowid,
    direitosFundamentais: insAssunto.run(disc.constitucional, 'Direitos e garantias fundamentais').lastInsertRowid,
    crimesAdm: insAssunto.run(disc.penal, 'Crimes contra a Administração Pública').lastInsertRowid,
    ilicitude: insAssunto.run(disc.penal, 'Excludentes de ilicitude').lastInsertRowid,
    flagrante: insAssunto.run(disc.processoPenal, 'Prisão em flagrante').lastInsertRowid,
    inquerito: insAssunto.run(disc.processoPenal, 'Inquérito policial').lastInsertRowid,
    principiosAdm: insAssunto.run(disc.administrativo, 'Princípios da Administração Pública').lastInsertRowid,
    poderesAdm: insAssunto.run(disc.administrativo, 'Poderes administrativos').lastInsertRowid,
    dudh: insAssunto.run(disc.dh, 'Declaração Universal dos Direitos Humanos').lastInsertRowid,
    tortura: insAssunto.run(disc.dh, 'Tortura e dignidade da pessoa humana').lastInsertRowid,
    lep: insAssunto.run(disc.legEspecial, 'Lei de Execução Penal (Lei nº 7.210/1984)').lastInsertRowid,
    abuso: insAssunto.run(disc.legEspecial, 'Abuso de autoridade (Lei nº 13.869/2019)').lastInsertRowid,
    policiaPenal: insAssunto.run(disc.legEspecial, 'Polícia penal (EC nº 104/2019)').lastInsertRowid,
  };

  // Editais reais das quatro corporações (dados públicos dos certames — confira
  // sempre no site do Cebraspe; use o painel admin para retificações).
  const insEdital = db.prepare('INSERT INTO editais (titulo, orgao, cargo, banca_id, ano, status, url) VALUES (?, ?, ?, ?, ?, ?, ?)');
  const editalPM = insEdital.run('Concurso PMMA 2026 — Soldado (1.000 vagas · prova 11/10/2026)', 'Polícia Militar do Maranhão', 'Soldado Combatente e Músico', cebraspe, 2026, 'publicado', 'https://www.cebraspe.org.br').lastInsertRowid;
  const editalCBM = insEdital.run('Concurso CBMMA 2026 — Praça (800 vagas · prova 18/10/2026)', 'Corpo de Bombeiros Militar do Maranhão', 'Praça Combatente e Músico', cebraspe, 2026, 'publicado', 'https://www.cebraspe.org.br').lastInsertRowid;
  const editalPC = insEdital.run('Concurso PCMA 2025 — Delegado e Oficial Investigador (provas aplicadas)', 'Polícia Civil do Maranhão', 'Delegado e Oficial Investigador', cebraspe, 2025, 'encerrado', 'https://www.cebraspe.org.br').lastInsertRowid;
  const editalPP = insEdital.run('Concurso Polícia Penal MA 2026 — Inspetor (1.041 vagas · provas 13/12/2026)', 'SEAP-MA — Polícia Penal', 'Inspetor de Polícia Penal', cebraspe, 2026, 'publicado', 'https://www.cebraspe.org.br').lastInsertRowid;

  const insTopico = db.prepare('INSERT INTO edital_topicos (edital_id, disciplina_id, topico) VALUES (?, ?, ?)');
  const topicos = [
    // PMMA — P1 Conhecimentos Gerais (50 itens) + P2 Específicos (70 itens)
    [editalPM, disc.portugues, 'Compreensão de textos, ortografia, crase, concordância e pontuação'],
    [editalPM, disc.rlm, 'Raciocínio lógico e quantitativo: proposições, conjuntos e porcentagem'],
    [editalPM, disc.histBR, 'História do Brasil: Império e República'],
    [editalPM, disc.histMA, 'História do Maranhão: França Equinocial, Adesão e Balaiada'],
    [editalPM, disc.geoBR, 'Geografia do Brasil: regiões, clima e população'],
    [editalPM, disc.geoMA, 'Geografia do Maranhão: litoral, hidrografia, biomas e economia'],
    [editalPM, disc.legInstitucional, 'Legislação institucional: CF art. 144 e Estatuto dos PMs do MA (Lei nº 6.513/1995)'],
    [editalPM, disc.informatica, 'Noções de informática: sistemas, Office, redes e segurança da informação'],
    // CBMMA — 100 itens em dois blocos
    [editalCBM, disc.portugues, 'Compreensão de textos, ortografia, crase, concordância e pontuação'],
    [editalCBM, disc.rlm, 'Raciocínio lógico e quantitativo'],
    [editalCBM, disc.histBR, 'História do Brasil'],
    [editalCBM, disc.histMA, 'História do Maranhão'],
    [editalCBM, disc.geoBR, 'Geografia do Brasil'],
    [editalCBM, disc.geoMA, 'Geografia do Maranhão'],
    [editalCBM, disc.legInstitucional, 'Legislação institucional: CF art. 144, §§ 5º e 6º, e legislação do CBMMA'],
    [editalCBM, disc.informatica, 'Noções de informática'],
    // PCMA
    [editalPC, disc.portugues, 'Língua portuguesa: interpretação, gramática e redação oficial'],
    [editalPC, disc.rlm, 'Raciocínio lógico'],
    [editalPC, disc.informatica, 'Noções de informática'],
    [editalPC, disc.constitucional, 'Direito constitucional: direitos fundamentais e segurança pública'],
    [editalPC, disc.penal, 'Direito penal: teoria do crime e crimes em espécie'],
    [editalPC, disc.processoPenal, 'Direito processual penal: inquérito, prisões e provas'],
    [editalPC, disc.administrativo, 'Direito administrativo: princípios, atos e poderes'],
    [editalPC, disc.dh, 'Direitos humanos'],
    [editalPC, disc.legEspecial, 'Legislação penal especial'],
    // Polícia Penal MA
    [editalPP, disc.portugues, 'Língua portuguesa'],
    [editalPP, disc.rlm, 'Raciocínio lógico'],
    [editalPP, disc.informatica, 'Noções de informática'],
    [editalPP, disc.constitucional, 'Direito constitucional: art. 144 e polícias penais (EC nº 104/2019)'],
    [editalPP, disc.penal, 'Direito penal'],
    [editalPP, disc.processoPenal, 'Direito processual penal'],
    [editalPP, disc.administrativo, 'Direito administrativo'],
    [editalPP, disc.dh, 'Direitos humanos'],
    [editalPP, disc.legEspecial, 'Lei de Execução Penal, abuso de autoridade, tortura, drogas e pacote anticrime'],
  ];
  for (const t of topicos) insTopico.run(...t);

  const insQ = db.prepare(`INSERT INTO questoes (enunciado, tipo, banca_id, ano, orgao, cargo, disciplina_id, assunto_id, gabarito, comentario)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const insQE = db.prepare('INSERT INTO questao_editais (questao_id, edital_id) VALUES (?, ?)');

  function questao(q) {
    const id = insQ.run(q.enunciado, 'certo_errado', cebraspe, 2026, q.orgao || 'Carreiras policiais do MA', q.cargo || null, q.disciplina, q.assunto || null, q.gabarito, q.comentario || null).lastInsertRowid;
    for (const e of q.editais) insQE.run(id, e);
    return id;
  }

  const TODOS = [editalPM, editalCBM, editalPC, editalPP];
  const MILITARES = [editalPM, editalCBM];
  const CIVIS = [editalPC, editalPP];

  const questoes = [
    // ---------- Língua Portuguesa (todos os editais) ----------
    {
      enunciado: 'Julgue o item a seguir.\n\nNa frase "O comandante referiu-se à ocorrência registrada na madrugada", o emprego do acento grave indicativo de crase está de acordo com a norma-padrão.',
      disciplina: disc.portugues, assunto: assunto.crase, gabarito: 'C', editais: TODOS,
      comentario: 'O verbo "referir-se" exige a preposição "a", e "ocorrência" é substantivo feminino determinado pelo artigo "a". Preposição + artigo = crase: "à ocorrência". Item CERTO.',
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nNa oração "Fazem dez anos que o policial ingressou na corporação", a concordância verbal está adequada à norma-padrão.',
      disciplina: disc.portugues, assunto: assunto.concordancia, gabarito: 'E', editais: TODOS,
      comentario: 'O verbo "fazer" indicando tempo decorrido é impessoal e permanece na 3ª pessoa do singular: "Faz dez anos que o policial ingressou". Item ERRADO.',
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nNa frase "Os policiais militares, que estavam de serviço, atenderam à ocorrência", as vírgulas indicam que todos os policiais mencionados estavam de serviço.',
      disciplina: disc.portugues, assunto: assunto.pontuacao, gabarito: 'C', editais: TODOS,
      comentario: 'A oração adjetiva entre vírgulas é EXPLICATIVA: acrescenta informação sobre a totalidade do grupo (todos estavam de serviço). Sem as vírgulas, seria restritiva — apenas os que estavam de serviço atenderam. Item CERTO.',
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nEm "O delegado retificou a portaria anterior", o verbo "retificou" indica que a portaria foi confirmada.',
      disciplina: disc.portugues, assunto: assunto.semantica, gabarito: 'E', editais: TODOS,
      comentario: '"Retificar" significa corrigir, emendar. Confirmar seria "ratificar" — parônimos frequentemente cobrados pelo Cebraspe. Item ERRADO.',
    },

    // ---------- Raciocínio Lógico e Quantitativo (todos) ----------
    {
      enunciado: 'Julgue o item a seguir.\n\nConsiderando verdadeira a proposição "Se o suspeito estava no local, então a câmera o registrou", e sabendo-se que a câmera não o registrou, conclui-se corretamente que o suspeito não estava no local.',
      disciplina: disc.rlm, assunto: assunto.logica, gabarito: 'C', editais: TODOS,
      comentario: 'Trata-se do modus tollens: de P→Q e ¬Q conclui-se ¬P. Se a consequência não ocorreu, a condição não pode ter ocorrido. Item CERTO.',
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nA negação da proposição "Todos os candidatos foram aprovados no TAF" é "Nenhum candidato foi aprovado no TAF".',
      disciplina: disc.rlm, assunto: assunto.logica, gabarito: 'E', editais: TODOS,
      comentario: 'A negação de "todos são" é "pelo menos um não é" (existe algum candidato que não foi aprovado), e não "nenhum é". Item ERRADO.',
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nEm um batalhão com 120 policiais, 45 atuam no policiamento ostensivo, 30 no serviço administrativo e 15 acumulam as duas funções. Nessa situação, 60 policiais não atuam em nenhuma das duas funções.',
      disciplina: disc.rlm, assunto: assunto.conjuntos, gabarito: 'C', editais: TODOS,
      comentario: 'Pelo princípio da inclusão-exclusão: 45 + 30 − 15 = 60 policiais em pelo menos uma função. Logo, 120 − 60 = 60 não atuam em nenhuma. Item CERTO.',
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nSe um efetivo de 800 bombeiros militares for ampliado em 15%, o novo efetivo passará a ser de 920 bombeiros.',
      disciplina: disc.rlm, assunto: assunto.porcentagem, gabarito: 'C', editais: TODOS,
      comentario: '15% de 800 = 120. Novo efetivo: 800 + 120 = 920. Item CERTO.',
    },

    // ---------- História do Brasil (PMMA/CBMMA) ----------
    {
      enunciado: 'Julgue o item a seguir.\n\nA Independência do Brasil foi proclamada em 1822, durante o período em que o país passou a ser governado por Dom Pedro II.',
      disciplina: disc.histBR, assunto: assunto.imperio, gabarito: 'E', editais: MILITARES,
      comentario: 'A Independência (7 de setembro de 1822) foi proclamada por Dom Pedro I, que se tornou o primeiro imperador do Brasil. Dom Pedro II só assumiu o trono após o Golpe da Maioridade, em 1840. Item ERRADO.',
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nA Proclamação da República, em 15 de novembro de 1889, teve à frente o marechal Deodoro da Fonseca, que se tornou o primeiro presidente do Brasil.',
      disciplina: disc.histBR, assunto: assunto.republica, gabarito: 'C', editais: MILITARES,
      comentario: 'O marechal Deodoro da Fonseca liderou o movimento que depôs a monarquia em 15/11/1889 e chefiou o governo provisório, tornando-se o primeiro presidente do Brasil. Item CERTO.',
    },

    // ---------- História do Maranhão (PMMA/CBMMA) ----------
    {
      enunciado: 'Julgue o item a seguir.\n\nSão Luís, capital do Maranhão, foi fundada em 1612 por franceses, no contexto da tentativa de estabelecimento da colônia denominada França Equinocial.',
      disciplina: disc.histMA, assunto: assunto.maColonial, gabarito: 'C', editais: MILITARES,
      comentario: 'A expedição de Daniel de La Touche fundou São Luís em 1612 como núcleo da França Equinocial. Os franceses foram expulsos pelos portugueses em 1615. Item CERTO — tema recorrente nas provas de História do Maranhão.',
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nA Balaiada foi uma revolta popular ocorrida no Maranhão na primeira metade do século XIX, durante o período regencial.',
      disciplina: disc.histMA, assunto: assunto.balaiada, gabarito: 'C', editais: MILITARES,
      comentario: 'A Balaiada (1838–1841) eclodiu no Maranhão durante as Regências, reunindo vaqueiros, lavradores e escravizados fugidos, e foi reprimida por Luís Alves de Lima e Silva, futuro Duque de Caxias. Item CERTO.',
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nA adesão do Maranhão à Independência do Brasil ocorreu somente em 28 de julho de 1823, data comemorada como feriado estadual.',
      disciplina: disc.histMA, assunto: assunto.adesao, gabarito: 'C', editais: MILITARES,
      comentario: 'As elites de São Luís permaneceram fiéis a Portugal após o 7 de setembro de 1822; a adesão só se consolidou em 28 de julho de 1823, com a chegada das forças de Lord Cochrane. A data é feriado estadual no Maranhão. Item CERTO.',
    },

    // ---------- Geografia do Brasil (PMMA/CBMMA) ----------
    {
      enunciado: 'Julgue o item a seguir.\n\nNa divisão regional do IBGE, o Brasil é dividido em cinco regiões, e o Maranhão integra a Região Nordeste.',
      disciplina: disc.geoBR, assunto: assunto.regioes, gabarito: 'C', editais: MILITARES,
      comentario: 'O IBGE divide o Brasil em cinco regiões (Norte, Nordeste, Centro-Oeste, Sudeste e Sul). O Maranhão é um dos nove estados do Nordeste, fazendo transição com a Amazônia. Item CERTO.',
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nO clima predominante na maior parte do território brasileiro é o temperado.',
      disciplina: disc.geoBR, assunto: assunto.clima, gabarito: 'E', editais: MILITARES,
      comentario: 'A maior parte do território brasileiro situa-se na zona intertropical, com predomínio de climas quentes (equatorial, tropical e semiárido). O clima subtropical/temperado restringe-se ao Sul do país. Item ERRADO.',
    },

    // ---------- Geografia do Maranhão (PMMA/CBMMA) ----------
    {
      enunciado: 'Julgue o item a seguir.\n\nO rio Parnaíba marca a divisa natural entre os estados do Maranhão e do Piauí.',
      disciplina: disc.geoMA, assunto: assunto.hidrografia, gabarito: 'C', editais: MILITARES,
      comentario: 'O rio Parnaíba separa o Maranhão do Piauí em toda a fronteira leste. A oeste, o rio Gurupi faz divisa com o Pará, e o rio Tocantins baliza trecho da divisa com o estado do Tocantins. Item CERTO.',
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nO Parque Nacional dos Lençóis Maranhenses, famoso por suas dunas e lagoas de água doce, localiza-se no litoral oriental do Maranhão.',
      disciplina: disc.geoMA, assunto: assunto.biomas, gabarito: 'C', editais: MILITARES,
      comentario: 'Os Lençóis Maranhenses ficam no litoral oriental do estado, abrangendo municípios como Barreirinhas e Santo Amaro do Maranhão. Item CERTO.',
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nO Maranhão possui um dos maiores litorais do Brasil, sendo o seu território banhado pelo Oceano Atlântico.',
      disciplina: disc.geoMA, assunto: assunto.hidrografia, gabarito: 'C', editais: MILITARES,
      comentario: 'Com cerca de 640 km de costa, o litoral maranhense é o segundo mais extenso do país, atrás apenas do da Bahia. Item CERTO.',
    },

    // ---------- Noções de Informática (todos) ----------
    {
      enunciado: 'Julgue o item a seguir.\n\nNo Microsoft Windows, o atalho de teclado Ctrl+C copia o item selecionado para a área de transferência.',
      disciplina: disc.informatica, assunto: assunto.windows, gabarito: 'C', editais: TODOS,
      comentario: 'Ctrl+C copia, Ctrl+X recorta e Ctrl+V cola o conteúdo da área de transferência. Item CERTO.',
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nPhishing é um tipo de ataque que consiste em criptografar os arquivos do computador da vítima e exigir pagamento de resgate para liberá-los.',
      disciplina: disc.informatica, assunto: assunto.seguranca, gabarito: 'E', editais: TODOS,
      comentario: 'A descrição corresponde ao ransomware. Phishing é a fraude que usa mensagens falsas (e-mail, SMS, sites clonados) para induzir a vítima a fornecer dados pessoais ou credenciais. Item ERRADO.',
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nNo Microsoft Excel, a função SOMASE permite somar apenas os valores de um intervalo que atendam a um critério especificado.',
      disciplina: disc.informatica, assunto: assunto.excel, gabarito: 'C', editais: TODOS,
      comentario: 'SOMASE(intervalo; critério; [intervalo_soma]) realiza soma condicional. Para contar células que atendem a um critério, usa-se CONT.SE. Item CERTO.',
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nO protocolo SMTP é utilizado para o recebimento de mensagens de correio eletrônico, enquanto o POP3 é utilizado para o envio.',
      disciplina: disc.informatica, assunto: assunto.redes, gabarito: 'E', editais: TODOS,
      comentario: 'É o inverso: o SMTP é o protocolo de ENVIO de e-mails; POP3 e IMAP são protocolos de RECEBIMENTO/acesso às mensagens. Item ERRADO.',
    },

    // ---------- Legislação Institucional (PMMA/CBMMA) ----------
    {
      enunciado: 'Julgue o item a seguir.\n\nNos termos da Constituição Federal de 1988, as polícias militares e os corpos de bombeiros militares são forças auxiliares e reserva do Exército.',
      disciplina: disc.legInstitucional, assunto: assunto.forcasSeguranca, gabarito: 'C', editais: MILITARES,
      comentario: 'É a literalidade do art. 144, § 6º, da CF/88, que também os subordina, juntamente com as polícias civis e penais, aos Governadores dos Estados e do DF. Item CERTO.',
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nConforme a Constituição Federal, às polícias militares cabem a polícia ostensiva e a preservação da ordem pública, e aos corpos de bombeiros militares, além das atribuições definidas em lei, incumbe a execução de atividades de defesa civil.',
      disciplina: disc.legInstitucional, assunto: assunto.forcasSeguranca, gabarito: 'C', editais: MILITARES,
      comentario: 'Reprodução do art. 144, § 5º, da CF/88 — dispositivo mais cobrado da legislação institucional das carreiras militares estaduais. Item CERTO.',
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nO Estatuto dos Policiais Militares do Maranhão, previsto na Lei Estadual nº 6.513/1995, disciplina a situação, as obrigações, os deveres, os direitos e as prerrogativas dos policiais militares do estado.',
      disciplina: disc.legInstitucional, assunto: assunto.estatutoPM, gabarito: 'C', editais: MILITARES,
      comentario: 'A Lei Estadual nº 6.513/1995 é o Estatuto dos Policiais Militares do Maranhão — norma expressamente exigida no conteúdo programático do concurso PMMA 2026. Item CERTO.',
    },

    // ---------- Direito Constitucional (PCMA/PP + geral) ----------
    {
      enunciado: 'Julgue o item a seguir.\n\nConforme a Constituição Federal de 1988, são Poderes da União, independentes e harmônicos entre si, o Legislativo, o Executivo e o Judiciário.',
      disciplina: disc.constitucional, assunto: assunto.poderes, gabarito: 'C', editais: CIVIS,
      comentario: 'Reprodução literal do art. 2º da CF/88. Item CERTO.',
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nA segurança pública, dever do Estado, direito e responsabilidade de todos, é exercida, entre outros órgãos, pelas polícias militares, pelas polícias civis e pelas polícias penais.',
      disciplina: disc.constitucional, assunto: assunto.segurancaPublica, gabarito: 'C', editais: TODOS,
      comentario: 'Com a EC nº 104/2019, as polícias penais federal, estaduais e distrital passaram a integrar expressamente o rol de órgãos da segurança pública do art. 144 da CF/88. Item CERTO.',
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nEntre os direitos sociais previstos expressamente no art. 6º da Constituição Federal inclui-se o direito à propriedade.',
      disciplina: disc.constitucional, assunto: assunto.direitosFundamentais, gabarito: 'E', editais: CIVIS,
      comentario: 'A propriedade é direito INDIVIDUAL (art. 5º, caput e XXII). O art. 6º elenca educação, saúde, alimentação, trabalho, moradia, transporte, lazer, segurança, previdência social, proteção à maternidade e à infância e assistência aos desamparados. Item ERRADO.',
    },

    // ---------- Direito Penal (PCMA/PP) ----------
    {
      enunciado: 'Julgue o item a seguir.\n\nPratica peculato o funcionário público que se apropria de dinheiro ou de qualquer outro bem móvel, público ou particular, de que tem a posse em razão do cargo, em proveito próprio ou alheio.',
      disciplina: disc.penal, assunto: assunto.crimesAdm, gabarito: 'C', editais: CIVIS,
      comentario: 'É a definição do peculato-apropriação, prevista no art. 312 do Código Penal. Item CERTO.',
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nO funcionário público que EXIGE, para si, vantagem indevida em razão da função pratica o crime de corrupção passiva.',
      disciplina: disc.penal, assunto: assunto.crimesAdm, gabarito: 'E', editais: CIVIS,
      comentario: 'Exigir vantagem indevida caracteriza CONCUSSÃO (art. 316 do CP). A corrupção passiva (art. 317) consiste em solicitar ou receber vantagem indevida, ou aceitar promessa dela. Item ERRADO.',
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nSegundo o Código Penal, a legítima defesa é causa de exclusão da ilicitude.',
      disciplina: disc.penal, assunto: assunto.ilicitude, gabarito: 'C', editais: CIVIS,
      comentario: 'O art. 23 do CP prevê como excludentes de ilicitude: estado de necessidade, legítima defesa, estrito cumprimento de dever legal e exercício regular de direito. Item CERTO.',
    },

    // ---------- Direito Processual Penal (PCMA/PP) ----------
    {
      enunciado: 'Julgue o item a seguir.\n\nNos termos do Código de Processo Penal, qualquer do povo PODERÁ prender quem esteja em flagrante delito, ao passo que as autoridades policiais e seus agentes DEVERÃO fazê-lo.',
      disciplina: disc.processoPenal, assunto: assunto.flagrante, gabarito: 'C', editais: CIVIS,
      comentario: 'É a literalidade do art. 301 do CPP: flagrante facultativo para o particular, obrigatório (compulsório) para as autoridades policiais e seus agentes. Item CERTO.',
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nO inquérito policial é peça indispensável para o oferecimento da denúncia pelo Ministério Público.',
      disciplina: disc.processoPenal, assunto: assunto.inquerito, gabarito: 'E', editais: CIVIS,
      comentario: 'O inquérito policial é DISPENSÁVEL: se o titular da ação penal já dispõe de elementos suficientes (justa causa), pode oferecer a denúncia sem ele (art. 39, § 5º, do CPP). Item ERRADO.',
    },

    // ---------- Direito Administrativo (PCMA/PP) ----------
    {
      enunciado: 'Julgue o item a seguir.\n\nA administração pública direta e indireta de qualquer dos Poderes da União, dos Estados, do Distrito Federal e dos Municípios obedecerá, entre outros, aos princípios de legalidade, impessoalidade, moralidade, publicidade e eficiência.',
      disciplina: disc.administrativo, assunto: assunto.principiosAdm, gabarito: 'C', editais: CIVIS,
      comentario: 'Reprodução do caput do art. 37 da CF/88 — os princípios expressos conhecidos pelo mnemônico LIMPE. Item CERTO.',
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nO poder disciplinar autoriza a Administração Pública a apurar infrações funcionais e a aplicar penalidades aos seus servidores.',
      disciplina: disc.administrativo, assunto: assunto.poderesAdm, gabarito: 'C', editais: CIVIS,
      comentario: 'O poder disciplinar alcança servidores e particulares com vínculo específico com a Administração. Não se confunde com o poder hierárquico (organização interna) nem com o poder de polícia (restrição de atividades privadas). Item CERTO.',
    },

    // ---------- Direitos Humanos (PCMA/PP) ----------
    {
      enunciado: 'Julgue o item a seguir.\n\nA Declaração Universal dos Direitos Humanos foi adotada pela Assembleia Geral das Nações Unidas em 1948.',
      disciplina: disc.dh, assunto: assunto.dudh, gabarito: 'C', editais: CIVIS,
      comentario: 'A DUDH foi proclamada pela Resolução 217-A da Assembleia Geral da ONU, em 10 de dezembro de 1948. Item CERTO.',
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nA Declaração Universal dos Direitos Humanos é um tratado internacional juridicamente vinculante, ratificado pelo Brasil mediante decreto legislativo.',
      disciplina: disc.dh, assunto: assunto.dudh, gabarito: 'E', editais: CIVIS,
      comentario: 'A DUDH é uma DECLARAÇÃO (resolução da Assembleia Geral da ONU), e não um tratado sujeito a ratificação — embora boa parte de seu conteúdo seja hoje reconhecida como costume internacional. Item ERRADO — pegadinha clássica do Cebraspe.',
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nNos termos da Constituição Federal de 1988, a prática da tortura é crime inafiançável e insuscetível de graça ou anistia.',
      disciplina: disc.dh, assunto: assunto.tortura, gabarito: 'C', editais: CIVIS,
      comentario: 'É o que dispõe o art. 5º, XLIII, da CF/88, que abrange também o tráfico de drogas, o terrorismo e os crimes hediondos. Item CERTO.',
    },

    // ---------- Legislação Penal Especial e Execução Penal (PP/PCMA) ----------
    {
      enunciado: 'Julgue o item a seguir.\n\nA Lei de Execução Penal (Lei nº 7.210/1984) assegura ao preso, entre outras, as assistências material, à saúde, jurídica, educacional, social e religiosa.',
      disciplina: disc.legEspecial, assunto: assunto.lep, gabarito: 'C', editais: CIVIS,
      comentario: 'O art. 11 da LEP enumera exatamente essas espécies de assistência, devidas ao preso, ao internado e ao egresso. Tema central para a Polícia Penal. Item CERTO.',
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nPara a configuração dos crimes previstos na Lei de Abuso de Autoridade (Lei nº 13.869/2019), basta a prática da conduta descrita no tipo penal, sendo dispensável qualquer finalidade específica do agente.',
      disciplina: disc.legEspecial, assunto: assunto.abuso, gabarito: 'E', editais: CIVIS,
      comentario: 'O art. 1º, § 1º, da Lei nº 13.869/2019 exige finalidade específica: prejudicar outrem, beneficiar a si mesmo ou a terceiro, ou agir por mero capricho ou satisfação pessoal. Sem esse dolo específico, não há crime de abuso de autoridade. Item ERRADO.',
    },
    {
      enunciado: 'Julgue o item a seguir.\n\nA Emenda Constitucional nº 104/2019 criou as polícias penais federal, estaduais e distrital, às quais cabe a segurança dos estabelecimentos penais.',
      disciplina: disc.legEspecial, assunto: assunto.policiaPenal, gabarito: 'C', editais: CIVIS,
      comentario: 'A EC nº 104/2019 incluiu as polícias penais no art. 144 da CF/88, atribuindo-lhes a segurança dos estabelecimentos penais — fundamento da carreira de Inspetor de Polícia Penal do MA. Item CERTO.',
    },
  ];

  for (const q of questoes) questao(q);

  // Usuários iniciais (troque as senhas em produção!)
  const insUser = db.prepare('INSERT INTO users (nome, email, senha_hash, role, plano) VALUES (?, ?, ?, ?, ?)');
  insUser.run('Administrador', 'admin@questoespro.com', hashSenha('admin123'), 'admin', 'premium');
  insUser.run('Aluno Demonstração', 'aluno@demo.com', hashSenha('demo123'), 'aluno', 'free');

  console.log(`Seed concluído: ${questoes.length} questões inéditas (padrão Cebraspe), 4 editais (PMMA, CBMMA, PCMA e Polícia Penal MA), 14 disciplinas.`);
}

if (require.main === module) seed();

module.exports = seed;
