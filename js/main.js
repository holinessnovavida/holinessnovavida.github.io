import { proximoEncontro, proximosDomingos } from "./schedule.js";
import { iniciarNavegacao } from "./navigation.js";
import { iniciarAnimacoes } from "./animations.js";

const NOME_DIA = { 0: "Domingo", 1: "Segunda", 2: "Terça", 3: "Quarta", 4: "Quinta", 5: "Sexta", 6: "Sábado" };
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const $ = (s) => document.querySelector(s);
const hora = (h) => { const [a, b] = h.split(":"); return `${Number(a)}h${b}`; };
const dataCurta = (d) => `${Number(d.slice(8))} ${MESES[Number(d.slice(5, 7)) - 1]}`;

// A prévia mostra avisos de pendência. Fora do computador local ela fica desligada (?publico simula).
const url = new URLSearchParams(location.search);
const previa = false;
if (previa) document.documentElement.classList.add("previa");
// Só na prévia: ?agora=2027-01-31T08:00-03:00 simula uma data.
const desvio = previa && url.has("agora") ? Date.parse(url.get("agora")) - Date.now() || 0 : 0;

function el(tag, classe, texto) {
  const n = document.createElement(tag);
  if (classe) n.className = classe;
  if (texto != null) n.textContent = texto;
  return n;
}

function montarSemana(c) {
  $("#semana").replaceChildren(...c.programacao.filter((e) => e.status === "confirmed").map((e) => {
    const li = el("li", "encontro"); li.dataset.dia = e.dia; li.dataset.entra = "";
    const onde = el("p", "encontro-onde");
    e.unidades.forEach((u, i) => onde.append(i ? " " : "", el("span", "", (i ? "e " : "") + c.unidades[u].nome)));
    li.append(el("h3", "encontro-dia", NOME_DIA[e.dia]), el("p", "encontro-hora", hora(e.hora)), el("p", "encontro-nome", e.nome), onde);
    return li;
  }));
}

async function copiar(botao, texto, aviso, feito) {
  const antes = botao.dataset.rotulo ??= botao.textContent;
  let ok = true;
  try { await navigator.clipboard.writeText(texto); } catch { ok = false; }
  botao.textContent = ok ? "Copiado" : "Copie manualmente";
  aviso.textContent = ok ? feito : "Não foi possível copiar.";
  setTimeout(() => (botao.textContent = antes), 2500);
}

const cidade = (u) => (u.municipio.status === "confirmed" ? u.municipio.valor : "");
function endereco(classe, u) {
  const p = el("p", classe, u.endereco);
  if (cidade(u)) p.append(document.createElement("br"), cidade(u));
  return p;
}

/** Rota no site só com mapa confirmado; em rascunho, aparece na prévia para conferir. */
function acaoUnidade(u, aviso, classe) {
  const f = document.createDocumentFragment();
  if (u.mapa.valor && visivel(u.mapa.status)) {
    const a = el("a", "botao " + classe, "Como chegar ↗");
    a.href = u.mapa.valor; a.target = "_blank"; a.rel = "noopener"; f.append(a);
    if (u.mapa.status !== "confirmed") f.append(el("p", "pendente", "Rota a conferir: abra e veja se o ponto está certo."));
  } else {
    const b = el("button", "botao " + classe, "Copiar endereço"); b.type = "button";
    b.addEventListener("click", () => copiar(b, [u.endereco, u.bairro, cidade(u)].filter(Boolean).join(", "), aviso, `Endereço do ${u.nome} copiado.`));
    f.append(b, el("p", "pendente", "Falta o link do mapa."));
  }
  return f;
}

function montarUnidades(c) {
  $("#lista-unidades").replaceChildren(...Object.values(c.unidades).map((u) => {
    const li = el("li", "unidade");
    li.append(el("h3", "", u.nome), endereco("", u), acaoUnidade(u, $("#aviso"), "botao-cobalto"));
    return li;
  }));
  $("#onde-lista").replaceChildren(...Object.entries(c.unidades).map(([id, u]) => {
    const art = el("article", "casa"); const horas = el("ul", "casa-horas"); const aviso = el("p", "so-leitor"); aviso.setAttribute("role", "status");
    c.programacao.filter((e) => e.status === "confirmed" && e.unidades.includes(id)).forEach((e) => {
      const li = el("li"); li.append(el("span", "", NOME_DIA[e.dia]), el("span", "", e.nome), el("strong", "", hora(e.hora))); horas.append(li);
    });
    art.append(el("h3", "", u.nome), endereco("casa-end", u), horas, acaoUnidade(u, aviso, id === "adelina" ? "botao-creme" : "botao-carvao"), aviso);
    return art;
  }));
}

// Aprovado aparece sempre. Rascunho e pendência só na prévia, com etiqueta.
const visivel = (status) => status === "confirmed" || previa;
const etiqueta = (status) => el("span", "etiqueta", status === "draft" ? "Texto a aprovar" : "Falta informação");
function mostrar(sel, status) {
  const n = $(sel);
  if (!n) return false;
  n.hidden = !visivel(status);
  if (!n.hidden && status !== "confirmed") n.prepend(etiqueta(status));
  return !n.hidden;
}

function montarTextos(c) {
  $("#perguntas").replaceChildren(...c.primeiraVisita.filter((p) => visivel(p.status)).map((p, i) => {
    const d = el("details"); d.open = i === 0;
    const s = el("summary", "", p.pergunta);
    if (p.status !== "confirmed") s.append(" ", etiqueta(p.status));
    d.append(s, el("p", "", p.resposta ?? "Esta pergunta fica oculta no site até a igreja responder."));
    return d;
  }));
  if (mostrar("#quem-somos", c.quemSomos.status)) {
    $("#quem-texto").replaceChildren(...c.quemSomos.paragrafos.map((t) => el("p", "", t)));
    $("#essencia").replaceChildren(...c.quemSomos.essencia.map((e, i) => {
      const li = el("li"); li.append(el("span", "essencia-n", String(i + 1)), el("h4", "", e.titulo), el("p", "", e.texto)); return li;
    }));
    if (mostrar("#lideranca", c.lideranca.status)) $("#lideranca-lista").replaceChildren(...c.lideranca.pessoas.map((p) => {
      const li = el("li"); li.append(el("span", "", p.funcao + " "), el("strong", "", p.nome)); return li;
    }));
  }
  if (mostrar("#oracao", c.oracao.status)) $("#oracao-texto").textContent = c.oracao.texto;
  const k = c.contribuicao;
  if (mostrar("#contribua", k.status)) {
    $("#pix").replaceChildren(...[["Pix, CNPJ", k.chave], ["Titular", k.titular], ["Banco", k.banco]].flatMap(([t, v]) => [el("dt", "", t), el("dd", "", v ?? "A confirmar")]));
    const b = $("#copiar-pix"); b.disabled = !(k.status === "confirmed" && k.chave);
    b.addEventListener("click", () => copiar(b, k.chave, $("#aviso-pix"), "Chave Pix copiada. Confira o titular antes de confirmar."));
  }
  // Nenhum link leva a uma seção oculta.
  document.querySelectorAll('nav a[href^="#"]').forEach((a) => { a.hidden = !!$(a.getAttribute("href"))?.hidden; });
}

let chave = "";
function atualizar(c) {
  const agora = new Date(Date.now() + desvio);
  const p = proximoEncontro(agora, c);
  const nova = p ? p.data + p.hora : "nada";
  if (nova === chave) return;
  chave = nova;
  if (p) {
    $("#prox-quando").textContent = `${NOME_DIA[p.dia]}, ${hora(p.hora)}`;
    $("#prox-data").textContent = dataCurta(p.data);
    $("#prox-data").dateTime = p.inicio.toISOString();
    $("#prox-nome").textContent = p.nome;
    $("#prox-onde").textContent = p.unidades.map((u) => c.unidades[u].nome).join(" e ");
    $("#proximo").dataset.cor = p.cor ?? "";
  }
  document.querySelectorAll(".encontro").forEach((li) => {
    const e = Number(li.dataset.dia) === p?.dia;
    li.classList.toggle("e-proximo", e);
    li.querySelector(".selo")?.remove();
    if (e) li.querySelector(".encontro-nome").append(" ", el("span", "selo", "Próximo"));
  });
  const domingos = proximosDomingos(agora, c);
  const primeiro = domingos.map((d) => d.data).filter(Boolean).sort()[0];
  $("#domingos").replaceChildren(...domingos.map((d) => {
    const li = el("li", "domingo"); li.dataset.cor = d.cor;
    li.append(el("p", "domingo-ordem", `${d.ordem}º`), el("h4", "", d.tema));
    li.append(el("p", "domingo-data", (d.data === primeiro ? "Próximo: " : "") + (d.data ? dataCurta(d.data) : "") + (d.ordem === 5 ? " · quando houver" : "")));
    if (d.data === primeiro) li.classList.add("e-proximo");
    return li;
  }));
}

iniciarNavegacao();
$("#ano").textContent = new Date().getFullYear();
try {
  const r = await fetch("data/content.json");
  if (!r.ok) throw new Error(`content.json: ${r.status}`);
  const c = await r.json();
  montarSemana(c); montarUnidades(c); montarTextos(c); atualizar(c);
  setInterval(() => atualizar(c), 20000);
  document.addEventListener("visibilitychange", () => document.hidden || atualizar(c));
} catch (erro) {
  console.error("Programação não carregada; ficam os horários fixos do HTML.", erro);
}
iniciarAnimacoes();
