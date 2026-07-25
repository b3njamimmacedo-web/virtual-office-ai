// Painel administrativo: resumo, gestão de questões, importação e editais.
let bancasAdmin = [];

document.getElementById('btn-sair').onclick = () => Sessao.sair();

// ---------- Login ----------
document.getElementById('form-admin-login').onsubmit = async (e) => {
  e.preventDefault();
  try {
    const dados = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: document.getElementById('adm-email').value, senha: document.getElementById('adm-senha').value }),
    });
    if (dados.user.role !== 'admin') {
      document.getElementById('admin-auth-msg').innerHTML = '<div class="msg-erro">Essa conta não tem acesso administrativo.</div>';
      return;
    }
    Sessao.token = dados.token;
    Sessao.user = dados.user;
    iniciaPainel();
  } catch (err) {
    document.getElementById('admin-auth-msg').innerHTML = `<div class="msg-erro">${esc(err.message)}</div>`;
  }
};

// ---------- Abas ----------
document.querySelectorAll('.abas button').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.abas button').forEach(b => b.classList.toggle('ativa', b === btn));
    ['resumo', 'questoes', 'nova', 'importar', 'editais'].forEach(aba => {
      document.getElementById(`adm-${aba}`).classList.toggle('oculto', aba !== btn.dataset.aba);
    });
    if (btn.dataset.aba === 'resumo') carregaResumo();
    if (btn.dataset.aba === 'questoes') carregaQuestoesAdmin();
    if (btn.dataset.aba === 'editais') carregaEditaisAdmin();
  };
});

// ---------- Resumo ----------
async function carregaResumo() {
  const alvo = document.getElementById('adm-resumo');
  const r = await api('/admin/resumo');
  alvo.innerHTML = `
    <div class="stats-grid">
      <div class="cartao stat"><div class="valor">${r.questoes_ativas}</div><div class="rotulo">questões ativas</div></div>
      <div class="cartao stat"><div class="valor">${r.questoes_desatualizadas}</div><div class="rotulo">desatualizadas</div></div>
      <div class="cartao stat"><div class="valor">${r.editais}</div><div class="rotulo">editais</div></div>
      <div class="cartao stat"><div class="valor">${r.alunos}</div><div class="rotulo">alunos</div></div>
      <div class="cartao stat"><div class="valor">${r.premium}</div><div class="rotulo">assinantes premium</div></div>
      <div class="cartao stat"><div class="valor">${r.respostas}</div><div class="rotulo">respostas registradas</div></div>
      <div class="cartao stat"><div class="valor">${reais(r.receita_centavos)}</div><div class="rotulo">receita (demonstração)</div></div>
    </div>`;
}

// ---------- Questões ----------
async function carregaQuestoesAdmin() {
  const alvo = document.getElementById('adm-lista-questoes');
  alvo.innerHTML = '<div class="vazio">Carregando...</div>';
  const { questoes } = await api('/admin/questoes');
  const corStatus = { ativa: 'verde', desatualizada: 'ambar', anulada: 'vermelho' };
  alvo.innerHTML = `
    <table class="tabela">
      <thead><tr><th>ID</th><th>Enunciado</th><th>Banca</th><th>Disciplina</th><th>Ano</th><th>Status</th><th>Ações</th></tr></thead>
      <tbody>
        ${questoes.map(q => `
          <tr>
            <td>Q${q.id}</td>
            <td style="max-width:340px;" title="${esc(q.enunciado)}">${esc(q.enunciado.slice(0, 90))}${q.enunciado.length > 90 ? '…' : ''}</td>
            <td>${esc(q.banca_sigla)}</td>
            <td>${esc(q.disciplina)}</td>
            <td>${q.ano}</td>
            <td><span class="chip ${corStatus[q.status] || ''}" title="${esc(q.motivo_status || '')}">${esc(q.status)}</span></td>
            <td>
              <div class="linha-flex" style="gap:6px;">
                ${q.status === 'ativa'
                  ? `<button class="btn btn-mini" style="background:var(--ambar-claro); color:var(--ambar);" onclick="mudaStatus(${q.id}, 'desatualizada')">Desatualizar</button>`
                  : `<button class="btn btn-mini btn-suave" onclick="mudaStatus(${q.id}, 'ativa')">Reativar</button>`}
                <button class="btn btn-mini btn-perigo" onclick="removeQuestao(${q.id})">Excluir</button>
              </div>
            </td>
          </tr>`).join('')}
      </tbody>
    </table>`;
}

async function mudaStatus(id, status) {
  let motivo = null;
  if (status !== 'ativa') {
    motivo = prompt('Motivo da atualização (ex.: "Retificação do edital de 10/03 alterou o conteúdo de Informática"):');
    if (motivo === null) return;
  }
  try {
    await api(`/admin/questoes/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status, motivo }) });
    toast(`Questão Q${id} marcada como ${status}.`);
    carregaQuestoesAdmin();
  } catch (err) {
    toast(err.message);
  }
}

async function removeQuestao(id) {
  if (!confirm(`Excluir definitivamente a questão Q${id}? As respostas dos alunos a ela também serão removidas.`)) return;
  try {
    await api(`/admin/questoes/${id}`, { method: 'DELETE' });
    toast(`Questão Q${id} excluída.`);
    carregaQuestoesAdmin();
  } catch (err) {
    toast(err.message);
  }
}

// ---------- Nova questão ----------
document.getElementById('nq-tipo').onchange = function () {
  document.getElementById('nq-alternativas').classList.toggle('oculto', this.value === 'certo_errado');
};

document.getElementById('form-nova-questao').onsubmit = async (e) => {
  e.preventDefault();
  const tipo = document.getElementById('nq-tipo').value;
  const corpo = {
    enunciado: document.getElementById('nq-enunciado').value,
    tipo,
    banca_id: Number(document.getElementById('nq-banca').value),
    ano: Number(document.getElementById('nq-ano').value),
    disciplina: document.getElementById('nq-disciplina').value,
    assunto: document.getElementById('nq-assunto').value || null,
    gabarito: document.getElementById('nq-gabarito').value.toUpperCase(),
    comentario: document.getElementById('nq-comentario').value || null,
  };
  if (tipo === 'multipla') {
    corpo.alternativas = document.getElementById('nq-alts').value.split('\n')
      .map(l => l.trim()).filter(Boolean)
      .map(l => {
        const m = l.match(/^([A-Ea-e])[).:-]?\s*(.+)$/);
        return m ? { letra: m[1].toUpperCase(), texto: m[2] } : null;
      }).filter(Boolean);
  }
  const editais = document.getElementById('nq-editais').value.split(',').map(s => Number(s.trim())).filter(Boolean);
  if (editais.length) corpo.editais_ids = editais;
  const msg = document.getElementById('nova-msg');
  try {
    const r = await api('/admin/questoes', { method: 'POST', body: JSON.stringify(corpo) });
    msg.innerHTML = `<div class="msg-ok">Questão Q${r.id} cadastrada com sucesso.</div>`;
    document.getElementById('form-nova-questao').reset();
  } catch (err) {
    msg.innerHTML = `<div class="msg-erro">${esc(err.message)}</div>`;
  }
};

// ---------- Importação ----------
document.getElementById('btn-importar').onclick = async () => {
  const msg = document.getElementById('importar-msg');
  let corpo;
  try {
    corpo = JSON.parse(document.getElementById('importar-json').value);
  } catch {
    msg.innerHTML = '<div class="msg-erro">JSON inválido. Verifique a sintaxe.</div>';
    return;
  }
  try {
    const r = await api('/admin/questoes/importar', { method: 'POST', body: JSON.stringify(corpo) });
    msg.innerHTML = `<div class="msg-ok">${r.importadas} questão(ões) importada(s).</div>` +
      (r.erros.length ? `<div class="msg-erro">Erros: ${r.erros.map(e => `item ${e.indice}: ${esc(e.erro)}`).join(' · ')}</div>` : '');
  } catch (err) {
    const detalhes = err.dados && err.dados.erros ? ' — ' + err.dados.erros.map(e => `item ${e.indice}: ${e.erro}`).join(' · ') : '';
    msg.innerHTML = `<div class="msg-erro">${esc(err.message + detalhes)}</div>`;
  }
};

// ---------- Editais ----------
async function carregaEditaisAdmin() {
  const alvo = document.getElementById('adm-lista-editais');
  const { editais } = await api('/admin/editais');
  alvo.innerHTML = `
    <table class="tabela">
      <thead><tr><th>ID</th><th>Título</th><th>Banca</th><th>Ano</th><th>Status</th><th>Tópicos</th><th>Questões</th><th>Última verificação</th><th>Ações</th></tr></thead>
      <tbody>
        ${editais.map(e => `
          <tr>
            <td>${e.id}</td>
            <td>${esc(e.titulo)}</td>
            <td>${esc(e.banca_sigla)}</td>
            <td>${e.ano}</td>
            <td><span class="chip">${esc(e.status)}</span></td>
            <td>${e.total_topicos}</td>
            <td>${e.total_questoes}</td>
            <td>${e.ultima_verificacao ? esc(e.ultima_verificacao) + ' UTC' : '—'}</td>
            <td><button class="btn btn-mini btn-suave" onclick="verificaEdital(${e.id})">Verificar atualização</button></td>
          </tr>`).join('')}
      </tbody>
    </table>`;
}

async function verificaEdital(id) {
  try {
    const r = await api(`/admin/editais/${id}/verificar`, { method: 'POST' });
    toast(r.mensagem, 6000);
    carregaEditaisAdmin();
  } catch (err) {
    toast(err.message);
  }
}

document.getElementById('form-novo-edital').onsubmit = async (e) => {
  e.preventDefault();
  const topicos = document.getElementById('ne-topicos').value.split('\n')
    .map(l => l.trim()).filter(Boolean)
    .map(l => {
      const [disciplina, ...resto] = l.split('|');
      return resto.length ? { disciplina: disciplina.trim(), topico: resto.join('|').trim() } : null;
    }).filter(Boolean);
  const msg = document.getElementById('edital-msg');
  try {
    const r = await api('/admin/editais', {
      method: 'POST',
      body: JSON.stringify({
        titulo: document.getElementById('ne-titulo').value,
        orgao: document.getElementById('ne-orgao').value,
        cargo: document.getElementById('ne-cargo').value,
        banca_id: Number(document.getElementById('ne-banca').value),
        ano: Number(document.getElementById('ne-ano').value),
        status: document.getElementById('ne-status').value,
        url: document.getElementById('ne-url').value || null,
        topicos,
      }),
    });
    msg.innerHTML = `<div class="msg-ok">Edital #${r.id} cadastrado.</div>`;
    document.getElementById('form-novo-edital').reset();
    carregaEditaisAdmin();
  } catch (err) {
    msg.innerHTML = `<div class="msg-erro">${esc(err.message)}</div>`;
  }
};

// ---------- Inicialização ----------
async function iniciaPainel() {
  document.getElementById('admin-login').classList.add('oculto');
  document.getElementById('admin-painel').classList.remove('oculto');
  const cat = await api('/catalogo');
  bancasAdmin = cat.bancas;
  for (const id of ['nq-banca', 'ne-banca']) {
    const sel = document.getElementById(id);
    sel.innerHTML = bancasAdmin.map(b => `<option value="${b.id}">${esc(b.sigla)}</option>`).join('');
  }
  carregaResumo();
}

(async function init() {
  if (Sessao.token) {
    try {
      const { user } = await api('/auth/me');
      Sessao.user = user;
      if (user.role === 'admin') {
        iniciaPainel();
        return;
      }
    } catch { /* token expirado */ }
  }
  document.getElementById('admin-login').classList.remove('oculto');
})();
