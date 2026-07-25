// Área do aluno: questões, editais, simulados, estatísticas e planos.
let catalogo = null;
let paginaAtual = 1;

// ---------- Autenticação ----------
const modalAuth = document.getElementById('modal-auth');

function abreAuth(aba = 'login') {
  modalAuth.classList.remove('oculto');
  trocaAbaAuth(aba);
}

function trocaAbaAuth(aba) {
  document.getElementById('aba-login').classList.toggle('ativa', aba === 'login');
  document.getElementById('aba-cadastro').classList.toggle('ativa', aba === 'cadastro');
  document.getElementById('form-login').classList.toggle('oculto', aba !== 'login');
  document.getElementById('form-cadastro').classList.toggle('oculto', aba !== 'cadastro');
  document.getElementById('auth-msg').innerHTML = '';
}

document.getElementById('aba-login').onclick = () => trocaAbaAuth('login');
document.getElementById('aba-cadastro').onclick = () => trocaAbaAuth('cadastro');

document.getElementById('form-login').onsubmit = async (e) => {
  e.preventDefault();
  try {
    const dados = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: document.getElementById('login-email').value, senha: document.getElementById('login-senha').value }),
    });
    entraNaConta(dados);
  } catch (err) {
    document.getElementById('auth-msg').innerHTML = `<div class="msg-erro">${esc(err.message)}</div>`;
  }
};

document.getElementById('form-cadastro').onsubmit = async (e) => {
  e.preventDefault();
  try {
    const dados = await api('/auth/registrar', {
      method: 'POST',
      body: JSON.stringify({
        nome: document.getElementById('cad-nome').value,
        email: document.getElementById('cad-email').value,
        senha: document.getElementById('cad-senha').value,
      }),
    });
    entraNaConta(dados);
    toast('Conta criada! Bons estudos 🎯');
  } catch (err) {
    document.getElementById('auth-msg').innerHTML = `<div class="msg-erro">${esc(err.message)}</div>`;
  }
};

function entraNaConta({ token, user }) {
  Sessao.token = token;
  Sessao.user = user;
  modalAuth.classList.add('oculto');
  atualizaAvisoPlano();
  carregaAba(abaAtual());
}

document.getElementById('btn-sair').onclick = () => Sessao.sair();

function atualizaAvisoPlano() {
  const alvo = document.getElementById('aviso-plano');
  const u = Sessao.user;
  if (u && !u.premium) {
    alvo.innerHTML = `<div class="aviso">Você está no plano <strong>gratuito</strong> (10 questões/dia, sem comentários dos professores). <a href="#planos" data-aba="planos">Conheça o Premium →</a></div>`;
  } else {
    alvo.innerHTML = '';
  }
}

// ---------- Navegação por abas ----------
const ABAS = ['questoes', 'editais', 'simulado', 'stats', 'planos'];

function abaAtual() {
  const hash = window.location.hash.replace('#', '');
  if (hash === 'cadastro') return 'questoes';
  return ABAS.includes(hash) ? hash : 'questoes';
}

function carregaAba(aba) {
  ABAS.forEach(a => {
    document.getElementById(`view-${a}`).classList.toggle('oculto', a !== aba);
    document.querySelectorAll(`.nav a[data-aba]`).forEach(link => link.classList.toggle('ativo', link.dataset.aba === aba));
  });
  if (aba === 'questoes') carregaQuestoes(1);
  if (aba === 'editais') carregaEditais();
  if (aba === 'simulado') preparaSimulado();
  if (aba === 'stats') carregaStats();
  if (aba === 'planos') carregaPlanos();
}

window.addEventListener('hashchange', () => carregaAba(abaAtual()));

// ---------- Catálogo e filtros ----------
async function carregaCatalogo() {
  catalogo = await api('/catalogo');
  preenche('f-banca', catalogo.bancas.map(b => [b.id, b.sigla]));
  preenche('f-disciplina', catalogo.disciplinas.map(d => [d.id, d.nome]));
  preenche('f-ano', catalogo.anos.map(a => [a, a]));
  preenche('f-edital', catalogo.editais.map(e => [e.id, `${e.titulo} (${e.banca_sigla})`]));
  preenche('s-edital', catalogo.editais.map(e => [e.id, `${e.titulo} (${e.banca_sigla})`]));
  document.getElementById('f-disciplina').addEventListener('change', atualizaAssuntos);
  atualizaAssuntos();
}

function preenche(id, pares) {
  const sel = document.getElementById(id);
  const primeiro = sel.querySelector('option');
  sel.innerHTML = '';
  sel.appendChild(primeiro);
  for (const [valor, rotulo] of pares) {
    const opt = document.createElement('option');
    opt.value = valor;
    opt.textContent = rotulo;
    sel.appendChild(opt);
  }
}

function atualizaAssuntos() {
  const discId = Number(document.getElementById('f-disciplina').value) || null;
  const sel = document.getElementById('f-assunto');
  sel.innerHTML = '<option value="">Todos</option>';
  for (const a of catalogo.assuntos.filter(a => !discId || a.disciplina_id === discId)) {
    const opt = document.createElement('option');
    opt.value = a.id;
    opt.textContent = a.nome;
    sel.appendChild(opt);
  }
}

document.getElementById('btn-filtrar').onclick = () => carregaQuestoes(1);

// ---------- Questões ----------
function chipsQuestao(q) {
  let extra = '';
  if (q.status === 'desatualizada') extra = `<span class="chip ambar" title="${esc(q.motivo_status || '')}">⚠ Desatualizada</span>`;
  if (q.status === 'anulada') extra = `<span class="chip vermelho">Anulada</span>`;
  return `
    <span class="chip">${esc(q.banca_sigla)}</span>
    <span class="chip">${esc(q.disciplina)}</span>
    ${q.assunto ? `<span class="chip">${esc(q.assunto)}</span>` : ''}
    <span class="chip">${q.ano}</span>
    ${q.status === 'ativa' ? '<span class="chip verde">✔ Atualizada</span>' : extra}`;
}

function htmlAlternativas(q, prefixo = '') {
  if (q.tipo === 'certo_errado') {
    return ['C', 'E'].map(letra => `
      <div class="alternativa" data-questao="${q.id}" data-letra="${letra}" id="${prefixo}alt-${q.id}-${letra}">
        <span class="letra">${letra}</span><span>${letra === 'C' ? 'Certo' : 'Errado'}</span>
      </div>`).join('');
  }
  return q.alternativas.map(a => `
    <div class="alternativa" data-questao="${q.id}" data-letra="${esc(a.letra)}" id="${prefixo}alt-${q.id}-${esc(a.letra)}">
      <span class="letra">${esc(a.letra)}</span><span>${esc(a.texto)}</span>
    </div>`).join('');
}

async function carregaQuestoes(pagina) {
  paginaAtual = pagina;
  const alvo = document.getElementById('lista-questoes');
  alvo.innerHTML = '<div class="vazio">Carregando questões...</div>';
  const params = new URLSearchParams({ pagina, por_pagina: 5 });
  const filtros = { banca_id: 'f-banca', disciplina_id: 'f-disciplina', assunto_id: 'f-assunto', ano: 'f-ano', edital_id: 'f-edital', status: 'f-status', busca: 'f-busca' };
  for (const [chave, id] of Object.entries(filtros)) {
    const v = document.getElementById(id).value;
    if (v) params.set(chave, v);
  }
  const dados = await api(`/questoes?${params}`);
  if (!dados.questoes.length) {
    alvo.innerHTML = '<div class="cartao vazio">Nenhuma questão encontrada com esses filtros.</div>';
    document.getElementById('paginacao').innerHTML = '';
    return;
  }
  alvo.innerHTML = dados.questoes.map(q => `
    <div class="cartao questao" id="questao-${q.id}">
      <div class="questao-meta">${chipsQuestao(q)}<span class="espaco"></span><span style="color:var(--texto-suave); font-size:.8rem;">Q${q.id}</span></div>
      <div class="enunciado">${esc(q.enunciado)}</div>
      <div class="alternativas">${htmlAlternativas(q)}</div>
      <div class="linha-flex mt">
        <button class="btn btn-primario btn-mini" data-responder="${q.id}" disabled>Responder</button>
      </div>
      <div class="resultado-slot"></div>
    </div>`).join('');

  // Seleção de alternativa
  alvo.querySelectorAll('.alternativa').forEach(el => {
    el.onclick = () => {
      const card = el.closest('.questao');
      if (card.dataset.respondida) return;
      card.querySelectorAll('.alternativa').forEach(a => a.classList.remove('marcada'));
      el.classList.add('marcada');
      card.querySelector('[data-responder]').disabled = false;
    };
  });

  // Botão responder
  alvo.querySelectorAll('[data-responder]').forEach(btn => {
    btn.onclick = () => responde(Number(btn.dataset.responder));
  });

  // Paginação
  const totalPaginas = Math.max(1, Math.ceil(dados.total / dados.por_pagina));
  document.getElementById('paginacao').innerHTML = `
    <button class="btn btn-suave btn-mini" ${pagina <= 1 ? 'disabled' : ''} onclick="carregaQuestoes(${pagina - 1})">← Anterior</button>
    <span style="color:var(--texto-suave); font-size:.9rem;">Página ${pagina} de ${totalPaginas} — ${dados.total} questões</span>
    <button class="btn btn-suave btn-mini" ${pagina >= totalPaginas ? 'disabled' : ''} onclick="carregaQuestoes(${pagina + 1})">Próxima →</button>`;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function responde(questaoId) {
  if (!exigeSessao()) return;
  const card = document.getElementById(`questao-${questaoId}`);
  const marcada = card.querySelector('.alternativa.marcada');
  if (!marcada) return;
  const letra = marcada.dataset.letra;
  try {
    const r = await api(`/questoes/${questaoId}/responder`, { method: 'POST', body: JSON.stringify({ resposta: letra }) });
    card.dataset.respondida = '1';
    card.querySelector('[data-responder]').disabled = true;
    card.querySelectorAll('.alternativa').forEach(a => {
      if (a.dataset.letra === r.gabarito) a.classList.add('certa');
      else if (a.classList.contains('marcada') && !r.correta) a.classList.add('errada');
    });
    const slot = card.querySelector('.resultado-slot');
    slot.innerHTML = `
      <div class="resultado ${r.correta ? 'ok' : 'erro'}">
        <strong>${r.correta ? '✔ Você acertou!' : `✘ Você errou. Gabarito: ${esc(r.gabarito)}`}</strong>
        ${r.percentual_acerto != null ? ` · ${r.percentual_acerto}% dos alunos acertaram` : ''}
        ${r.comentario ? `<div class="comentario"><strong>Comentário do professor:</strong> ${esc(r.comentario)}</div>` : ''}
        ${r.comentario_bloqueado ? `<div class="comentario">🔒 O comentário do professor é exclusivo para assinantes. <a href="#planos">Assinar Premium →</a></div>` : ''}
        ${r.restantes_hoje != null ? `<div class="comentario">Você ainda pode responder ${r.restantes_hoje} questão(ões) hoje no plano gratuito.</div>` : ''}
      </div>`;
  } catch (err) {
    if (err.status === 402) {
      toast(err.message);
      window.location.hash = 'planos';
    } else if (err.status === 401) {
      abreAuth('login');
    } else {
      toast(err.message);
    }
  }
}

function exigeSessao() {
  if (!Sessao.token) {
    abreAuth('login');
    return false;
  }
  return true;
}

// ---------- Editais ----------
async function carregaEditais() {
  const alvo = document.getElementById('lista-editais');
  const rotuloStatus = { previsto: ['ambar', 'Previsto'], publicado: ['verde', 'Publicado'], encerrado: ['vermelho', 'Encerrado'] };
  alvo.innerHTML = catalogo.editais.map(e => {
    const [cor, rotulo] = rotuloStatus[e.status] || ['', e.status];
    return `
      <div class="cartao">
        <div class="questao-meta">
          <span class="chip">${esc(e.banca_sigla)}</span>
          <span class="chip">${e.ano}</span>
          <span class="chip ${cor}">${esc(rotulo)}</span>
        </div>
        <h3 style="margin-bottom:6px;">${esc(e.titulo)}</h3>
        <p style="color:var(--texto-suave); font-size:.9rem; margin-bottom:12px;">${esc(e.orgao)} · ${esc(e.cargo)}<br>${e.total_questoes} questões vinculadas</p>
        <button class="btn btn-suave btn-mini" onclick="abreVerticalizado(${e.id})">Ver edital verticalizado</button>
      </div>`;
  }).join('');
  document.getElementById('detalhe-edital').innerHTML = '';
}

async function abreVerticalizado(editalId) {
  if (!exigeSessao()) return;
  const alvo = document.getElementById('detalhe-edital');
  alvo.innerHTML = '<div class="vazio">Carregando...</div>';
  try {
    const { edital, topicos } = await api(`/editais/${editalId}/verticalizado`);
    const linhas = topicos.map(t => {
      const pct = t.percentual_acerto;
      const cor = pct == null ? '' : pct >= 70 ? '' : pct >= 50 ? 'medio' : 'baixo';
      return `
        <tr>
          <td>${esc(t.disciplina)}</td>
          <td>${esc(t.topico)}</td>
          <td>${t.respondidas}</td>
          <td style="min-width:140px;">
            ${pct == null ? '<span style="color:var(--texto-suave)">Sem respostas</span>' : `${pct}%<div class="barra"><div class="${cor}" style="width:${pct}%"></div></div>`}
          </td>
        </tr>`;
    }).join('');
    alvo.innerHTML = `
      <div class="cartao">
        <h3 class="mb">📋 ${esc(edital.titulo)} — edital verticalizado</h3>
        <table class="tabela">
          <thead><tr><th>Disciplina</th><th>Tópico do edital</th><th>Respondidas</th><th>Aproveitamento</th></tr></thead>
          <tbody>${linhas}</tbody>
        </table>
        <div class="mt">
          <button class="btn btn-primario btn-mini" onclick="praticaDoEdital(${edital.id})">Praticar questões deste edital</button>
        </div>
      </div>`;
    alvo.scrollIntoView({ behavior: 'smooth' });
  } catch (err) {
    alvo.innerHTML = `<div class="msg-erro">${esc(err.message)}</div>`;
  }
}

function praticaDoEdital(editalId) {
  document.getElementById('f-edital').value = editalId;
  window.location.hash = 'questoes';
  carregaAba('questoes');
}

// ---------- Simulado ----------
let simuladoQuestoes = [];

function preparaSimulado() {
  document.getElementById('simulado-area').innerHTML = '';
}

document.getElementById('btn-gerar-simulado').onclick = async () => {
  if (!exigeSessao()) return;
  const qtd = Number(document.getElementById('s-qtd').value) || 10;
  const editalId = document.getElementById('s-edital').value;
  const params = new URLSearchParams({ qtd });
  if (editalId) params.set('edital_id', editalId);
  const alvo = document.getElementById('simulado-area');
  alvo.innerHTML = '<div class="vazio">Montando seu simulado...</div>';
  try {
    const dados = await api(`/simulados/gerar?${params}`);
    simuladoQuestoes = dados.questoes;
    if (!simuladoQuestoes.length) {
      alvo.innerHTML = '<div class="cartao vazio">Não há questões suficientes para esse filtro.</div>';
      return;
    }
    if (!dados.premium && qtd > dados.maximo_permitido) {
      toast(`Plano gratuito: simulado limitado a ${dados.maximo_permitido} questões.`);
    }
    alvo.innerHTML = simuladoQuestoes.map((q, i) => `
      <div class="cartao questao" id="sim-q-${q.id}">
        <div class="questao-meta">
          <span class="chip">Questão ${i + 1} de ${simuladoQuestoes.length}</span>
          <span class="chip">${esc(q.banca_sigla)}</span>
          <span class="chip">${esc(q.disciplina)}</span>
        </div>
        <div class="enunciado">${esc(q.enunciado)}</div>
        <div class="alternativas">${htmlAlternativas(q, 'sim-')}</div>
        <div class="resultado-slot"></div>
      </div>`).join('') + `
      <div class="linha-flex" style="justify-content:center;">
        <button class="btn btn-verde" id="btn-corrigir">Finalizar e corrigir simulado</button>
      </div>`;

    alvo.querySelectorAll('.alternativa').forEach(el => {
      el.onclick = () => {
        const card = el.closest('.questao');
        if (card.dataset.respondida) return;
        card.querySelectorAll('.alternativa').forEach(a => a.classList.remove('marcada'));
        el.classList.add('marcada');
      };
    });
    document.getElementById('btn-corrigir').onclick = corrigeSimulado;
    alvo.scrollIntoView({ behavior: 'smooth' });
  } catch (err) {
    alvo.innerHTML = `<div class="msg-erro">${esc(err.message)}</div>`;
  }
};

async function corrigeSimulado() {
  const respostas = simuladoQuestoes.map(q => {
    const marcada = document.querySelector(`#sim-q-${q.id} .alternativa.marcada`);
    return { questao_id: q.id, resposta: marcada ? marcada.dataset.letra : null };
  });
  const emBranco = respostas.filter(r => !r.resposta).length;
  if (emBranco && !confirm(`Você deixou ${emBranco} questão(ões) em branco. Corrigir mesmo assim?`)) return;
  try {
    const r = await api('/simulados/corrigir', { method: 'POST', body: JSON.stringify({ respostas }) });
    for (const item of r.itens) {
      const card = document.getElementById(`sim-q-${item.questao_id}`);
      if (!card) continue;
      card.dataset.respondida = '1';
      card.querySelectorAll('.alternativa').forEach(a => {
        if (a.dataset.letra === item.gabarito) a.classList.add('certa');
        else if (a.classList.contains('marcada') && !item.correta) a.classList.add('errada');
      });
      card.querySelector('.resultado-slot').innerHTML = `
        <div class="resultado ${item.correta ? 'ok' : 'erro'}">
          <strong>${item.correta ? '✔ Acertou' : item.resposta ? `✘ Errou — gabarito ${esc(item.gabarito)}` : `— Em branco — gabarito ${esc(item.gabarito)}`}</strong>
          ${item.comentario ? `<div class="comentario">${esc(item.comentario)}</div>` : ''}
        </div>`;
    }
    document.getElementById('btn-corrigir').outerHTML = `
      <div class="cartao" style="text-align:center; width:100%;">
        <div class="stat"><div class="valor">${r.percentual}%</div><div class="rotulo">de aproveitamento — ${r.acertos} de ${r.total} questões</div></div>
      </div>`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    toast(`Simulado corrigido: ${r.acertos}/${r.total} (${r.percentual}%)`);
  } catch (err) {
    if (err.status === 402) {
      toast(err.message);
      window.location.hash = 'planos';
    } else {
      toast(err.message);
    }
  }
}

// ---------- Estatísticas ----------
async function carregaStats() {
  if (!exigeSessao()) return;
  const alvo = document.getElementById('stats-area');
  alvo.innerHTML = '<div class="vazio">Carregando...</div>';
  const s = await api('/stats/me');
  const linhas = s.por_disciplina.map(d => {
    const cor = d.percentual >= 70 ? '' : d.percentual >= 50 ? 'medio' : 'baixo';
    return `<tr><td>${esc(d.disciplina)}</td><td>${d.total}</td><td>${d.acertos}</td>
      <td style="min-width:140px;">${d.percentual}%<div class="barra"><div class="${cor}" style="width:${d.percentual}%"></div></div></td></tr>`;
  }).join('');
  alvo.innerHTML = `
    <div class="stats-grid">
      <div class="cartao stat"><div class="valor">${s.total}</div><div class="rotulo">questões respondidas</div></div>
      <div class="cartao stat"><div class="valor">${s.acertos}</div><div class="rotulo">acertos</div></div>
      <div class="cartao stat"><div class="valor">${s.percentual}%</div><div class="rotulo">aproveitamento geral</div></div>
      <div class="cartao stat"><div class="valor">${s.respondidas_hoje}${s.limite_diario ? '/' + s.limite_diario : ''}</div><div class="rotulo">respondidas hoje${s.limite_diario ? ' (plano gratuito)' : ''}</div></div>
    </div>
    ${s.por_disciplina.length ? `
      <table class="tabela">
        <thead><tr><th>Disciplina</th><th>Respondidas</th><th>Acertos</th><th>Aproveitamento</th></tr></thead>
        <tbody>${linhas}</tbody>
      </table>` : '<div class="cartao vazio">Responda questões para ver suas estatísticas por disciplina.</div>'}`;
}

// ---------- Planos ----------
async function carregaPlanos() {
  const alvo = document.getElementById('planos-area');
  const { planos } = await api('/planos');
  const u = Sessao.user;
  alvo.innerHTML = planos.map(p => `
    <div class="cartao plano ${p.id === 'premium_mensal' ? 'destaque' : ''}">
      ${p.id === 'premium_mensal' ? '<span class="tag">Mais popular</span>' : ''}
      <h3>${esc(p.nome)}</h3>
      <div class="preco">${p.preco_centavos === 0 ? 'R$ 0' : reais(p.preco_centavos)}</div>
      <div class="periodo">${p.preco_centavos === 0 ? esc(p.periodo) : 'por ' + esc(p.periodo)}</div>
      <ul>${p.beneficios.map(b => `<li>${esc(b)}</li>`).join('')}</ul>
      ${p.id === 'free'
        ? `<button class="btn btn-suave" disabled>${u && !u.premium ? 'Seu plano atual' : 'Plano básico'}</button>`
        : u && u.premium
          ? `<button class="btn btn-suave" disabled>Você já é Premium ✔</button>`
          : `<button class="btn btn-primario" onclick="assina('${p.id}')">Assinar agora</button>`}
    </div>`).join('');
}

async function assina(planoId) {
  if (!exigeSessao()) return;
  try {
    const r = await api('/billing/checkout', { method: 'POST', body: JSON.stringify({ plano: planoId }) });
    const { user } = await api('/auth/me');
    Sessao.user = user;
    toast(r.mensagem);
    atualizaAvisoPlano();
    carregaPlanos();
  } catch (err) {
    toast(err.message);
  }
}

// ---------- Inicialização ----------
(async function init() {
  await carregaCatalogo();
  if (Sessao.token) {
    try {
      const { user } = await api('/auth/me');
      Sessao.user = user;
    } catch {
      Sessao.token = null;
      Sessao.user = null;
    }
  }
  atualizaAvisoPlano();
  if (!Sessao.token) {
    abreAuth(window.location.hash === '#cadastro' ? 'cadastro' : 'login');
  }
  carregaAba(abaAtual());
})();
