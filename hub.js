"use strict";

const modulos = [...document.querySelectorAll(".modulo")];
const curso = document.querySelector(".curso");
const busca = document.querySelector(".busca");
const titulo = modulo => modulo.querySelector("h3").textContent.trim();
const descricao = modulo => modulo.querySelector("p").textContent;

// Sem JavaScript, cada cartão continua levando à seção do produto no GitHub.
function vincular(link, modulo) {
  link.href = modulo.href;
  link.setAttribute("aria-haspopup", "dialog");
  link.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (busca.open) busca.close();
    history.pushState({ curso: modulo.hash }, "", modulo.hash);
    exibirCurso();
  });
}

function exibirCurso() {
  const modulo = modulos.find(item => item.hash === location.hash);
  if (!modulo) {
    if (curso.open) curso.close();
    return;
  }

  const { produto, versao, video = versao } = modulo.dataset;
  const nome = "ecoscard-rcl-" + produto;
  const base = modulo.href.split("#")[0] + "/releases/download/";
  const arquivo = (tipo, tag, ext) => base + nome + "-treinamento-" + tag + "/" + nome + "-" + tipo + "-" + tag + "." + ext;

  curso.querySelector(".arte").replaceWith(modulo.querySelector(".arte").cloneNode(true));
  curso.querySelector("#nome-curso").textContent = titulo(modulo);
  curso.querySelector("#descricao-curso").textContent = descricao(modulo);
  curso.querySelector(".pdf").href = arquivo("manual", versao, "pdf");
  curso.querySelector(".pdf small").textContent = "PDF · " + modulo.querySelector(".paginas").textContent;
  curso.querySelector(".mp4").href = arquivo("treinamento", video, "mp4");
  curso.querySelector(".mp4 small").textContent = "MP4 · " + modulo.querySelector(".tempo").textContent;
  curso.querySelector(".srt").href = arquivo("treinamento", video, "srt");
  curso.querySelector(".catalogo").href = modulo.href;

  curso.dataset.hash = modulo.hash;
  if (!curso.open) curso.showModal();
  curso.scrollTop = 0;
}

function iniciarAulas() {
  modulos.forEach(modulo => vincular(modulo, modulo));
  window.addEventListener("hashchange", exibirCurso);
  // O evento close pode chegar depois de Voltar e Avançar. Só a ação do
  // usuário deve mudar o histórico, nunca o fechamento feito por exibirCurso.
  function fecharCurso(event) {
    event.preventDefault();
    curso.close();
    if (location.hash !== curso.dataset.hash) return;
    if (history.state?.curso === location.hash) {
      history.back();
    } else {
      // Entrada por URL compartilhada, sem página anterior do hub.
      history.replaceState(null, "", location.pathname + location.search + "#treinamentos");
      document.querySelector("#treinamentos").scrollIntoView();
    }
  }
  curso.addEventListener("cancel", fecharCurso);
  curso.addEventListener("submit", fecharCurso);
  for (const janela of [curso, busca]) {
    janela.addEventListener("click", event => {
      if (event.target !== janela) return;
      const { left, top, right, bottom } = janela.getBoundingClientRect();
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
        janela.querySelector("form").requestSubmit();
      }
    });
  }
  exibirCurso();
}

function iniciarBusca() {
  const botao = document.querySelector(".pesquisar");
  const campo = busca.querySelector("input");
  const lista = busca.querySelector(".resultados");
  const normalizar = valor => valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const itens = [...modulos, ...document.querySelectorAll(".lista-download a, .perguntar")].map(origem => {
    const link = document.createElement("a");
    const modulo = origem.matches(".modulo");
    const assistente = origem.matches(".perguntar");
    const icone = assistente ? document.querySelector(".nav .icone") : origem.querySelector(".produto, .icone");
    const nome = assistente ? "IA.Ecoscard · Área da equipe" : titulo(origem);
    const categoria = modulo ? "treinamento aula manual pdf vídeo legendas" : assistente ? "IA.Ecoscard" : "downloads";
    link.append(icone.cloneNode(true), nome);
    if (modulo) vincular(link, origem);
    else link.href = origem.href;
    lista.append(link);
    return { link, texto: normalizar([categoria, nome, origem.textContent].join(" ")) };
  });
  function filtrar() {
    const termos = normalizar(campo.value.trim()).split(/\s+/);
    let total = 0;
    for (const { link, texto } of itens) {
      link.hidden = !termos.every(termo => texto.includes(termo));
      if (!link.hidden) total++;
    }
    busca.querySelector("[role=status]").textContent = total
      ? total + (total === 1 ? " resultado" : " resultados")
      : "Nenhum resultado. Tente outro produto ou assunto.";
  }
  campo.addEventListener("input", filtrar);
  campo.addEventListener("keydown", event => {
    if (event.key !== "Enter" || event.isComposing) return;
    event.preventDefault();
    lista.querySelector("a:not([hidden])")?.click();
  });
  botao.addEventListener("click", () => {
    campo.value = "";
    filtrar();
    busca.showModal();
    busca.scrollTop = 0;
  });
  botao.hidden = false;
}

function iniciarDestaques() {
  const hero = document.querySelector(".hero");
  const palco = hero.querySelector(".hero-stage");
  const controle = hero.querySelector(".hero-toggle");
  const modelo = document.querySelector("#destaque");
  const movimento = matchMedia("(prefers-reduced-motion: reduce)");
  let atual = 0;
  let reproduzindo = false;
  let timer;
  let toque;

  // Os destaques e os cartões compartilham os mesmos dados e arquivos.
  for (const modulo of modulos) {
    const slide = modelo.content.firstElementChild.cloneNode(true);
    const arte = modulo.querySelector(".arte").cloneNode(true);
    arte.classList.add("hero-art");
    slide.prepend(arte);
    slide.id = "banner-" + modulo.dataset.produto;
    slide.classList.add(modulo.dataset.produto);
    slide.querySelector("h2").textContent = titulo(modulo);
    slide.querySelector("p").textContent = descricao(modulo);
    vincular(slide.querySelector("a"), modulo);
    slide.hidden = true;
    palco.append(slide);
  }

  const slides = [...palco.children];
  const pontos = slides.map((slide, i) => {
    const ponto = document.createElement("button");
    ponto.type = "button";
    ponto.className = "hero-dot";
    ponto.setAttribute("aria-label", "Mostrar " + (i ? titulo(modulos[i - 1]) : "a capa"));
    ponto.setAttribute("aria-controls", slide.id);
    ponto.addEventListener("click", () => selecionar(i));
    controle.before(ponto);
    return ponto;
  });

  function agendar() {
    clearTimeout(timer);
    if (reproduzindo && !document.hidden && !document.querySelector("dialog[open]") && !palco.matches(":hover, :focus-within")) {
      timer = setTimeout(() => mostrar(atual + 1), 8500);
    }
  }

  function reproduzir(ativo) {
    reproduzindo = ativo;
    controle.classList.toggle("playing", ativo);
    controle.setAttribute("aria-label", ativo ? "Pausar apresentação" : "Reproduzir apresentação");
    palco.setAttribute("aria-live", ativo ? "off" : "polite");
    agendar();
  }

  function mostrar(indice) {
    const moverFoco = palco.contains(document.activeElement);
    atual = (indice + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.hidden = i !== atual;
      pontos[i].setAttribute("aria-current", String(i === atual));
    });
    if (moverFoco) slides[atual].querySelector("a").focus({ preventScroll: true });
    agendar();
  }

  function selecionar(indice) {
    reproduzir(false);
    mostrar(indice);
  }

  controle.addEventListener("click", () => reproduzir(!reproduzindo));
  hero.querySelector(".hero-prev").addEventListener("click", () => selecionar(atual - 1));
  hero.querySelector(".hero-next").addEventListener("click", () => selecionar(atual + 1));
  hero.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      selecionar(atual + (event.key === "ArrowRight" ? 1 : -1));
      if (pontos.includes(event.target)) pontos[atual].focus({ preventScroll: true });
    }
  });
  palco.addEventListener("pointerdown", event => {
    if (event.pointerType === "touch") toque = event.isPrimary ? event : null;
  });
  palco.addEventListener("pointercancel", () => { toque = null; });
  palco.addEventListener("pointerup", event => {
    if (!toque || toque.pointerId !== event.pointerId) return;
    const dx = event.clientX - toque.clientX;
    const dy = event.clientY - toque.clientY;
    toque = null;
    if (Math.abs(dx) > Math.max(42, Math.abs(dy) * 1.4)) selecionar(atual + (dx < 0 ? 1 : -1));
  });
  palco.addEventListener("pointerenter", agendar);
  palco.addEventListener("pointerleave", agendar);
  document.addEventListener("visibilitychange", agendar);
  document.addEventListener("focusin", event => {
    if (event.target !== controle && reproduzindo) reproduzir(false);
  });
  movimento.addEventListener("change", () => reproduzir(false));
  hero.setAttribute("aria-roledescription", "carrossel");
  hero.querySelector(".hero-controls").hidden = false;
  mostrar(0);
}

if (typeof curso.showModal === "function") {
  iniciarAulas();
  iniciarBusca();
  iniciarDestaques();
}
