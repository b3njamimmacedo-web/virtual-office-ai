// Helper compartilhado: sessão do usuário e chamadas à API.
const Sessao = {
  get token() { return localStorage.getItem('qp_token'); },
  set token(v) { v ? localStorage.setItem('qp_token', v) : localStorage.removeItem('qp_token'); },
  get user() {
    try { return JSON.parse(localStorage.getItem('qp_user')); } catch { return null; }
  },
  set user(v) { v ? localStorage.setItem('qp_user', JSON.stringify(v)) : localStorage.removeItem('qp_user'); },
  sair() { this.token = null; this.user = null; window.location.href = '/'; },
};

async function api(caminho, opcoes = {}) {
  const headers = { 'Content-Type': 'application/json', ...(opcoes.headers || {}) };
  if (Sessao.token) headers.Authorization = `Bearer ${Sessao.token}`;
  const resp = await fetch(`/api${caminho}`, { ...opcoes, headers });
  let dados = null;
  try { dados = await resp.json(); } catch { /* respostas sem corpo */ }
  if (!resp.ok) {
    const erro = new Error((dados && dados.erro) || `Erro ${resp.status}`);
    erro.status = resp.status;
    erro.dados = dados;
    throw erro;
  }
  return dados;
}

function toast(mensagem, ms = 3200) {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = mensagem;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), ms);
}

function esc(texto) {
  const div = document.createElement('div');
  div.textContent = texto == null ? '' : String(texto);
  return div.innerHTML;
}

function reais(centavos) {
  return (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
