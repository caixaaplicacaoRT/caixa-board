"use strict";
(() => {
  // public/retro/filter.js
  function normalizeSearch(value) {
    return String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
  }
  function cardMatches(card, columnTitle, query) {
    const normalizedQuery = normalizeSearch(query);
    if (!normalizedQuery) return true;
    return normalizeSearch(card.text).includes(normalizedQuery) || normalizeSearch(columnTitle).includes(normalizedQuery);
  }

  // public/retro/app.js
  var COLS = [{ id: "bom", t: "O que ocorreu de bom?", e: "\u{1F389}", c: "p" }, { id: "melhorar", t: "O que pode ser melhorado?", e: "\u{1F527}", c: "g" }, { id: "acoes", t: "Pr\xF3ximos passos", e: "\u{1F680}", c: "o" }, { id: "agradec", t: "Agradecimentos", e: "\u{1F499}", c: "c" }];
  var COLORS = { y: "var(--y)", p: "var(--p)", g: "var(--g)", o: "var(--o)", c: "var(--c)", k: "var(--k)" };
  var REACT = ["\u{1F44D}", "\u2764\uFE0F", "\u{1F602}", "\u{1F680}", "\u{1F44F}", "\u{1F632}"];
  var S = { title: "", cards: [] };
  var loaded = false;
  var refreshing = false;
  var refreshAgain = false;
  var refreshTimer = null;
  var $ = (s) => document.querySelector(s);
  var board = $("#board");
  var editing = null;
  var pick = "y";
  var toastTimer = null;
  function notify(message, error = false) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.toggle("error", error);
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.hidden = true, 4500);
  }
  function replaceCard(updated) {
    const index = S.cards.findIndex((card) => card.id === updated.id);
    if (index >= 0) S.cards[index] = updated;
  }
  function render() {
    if (!loaded) return;
    board.innerHTML = "";
    const q = normalizeSearch($("#filter").value);
    COLS.forEach((col) => {
      const list = S.cards.filter((c) => c.col === col.id).sort((a, b) => b.votes - a.votes || a.createdAt.localeCompare(b.createdAt));
      const matches = (card) => cardMatches(card, col.t, q);
      const visibleCount = list.filter(matches).length;
      const el = document.createElement("section");
      el.className = "col";
      el.dataset.col = col.id;
      el.innerHTML = `<h3>${col.e} ${col.t} <button class="add" title="Adicionar card" aria-label="Adicionar card em ${col.t}">+</button><span class="count">${q ? `${visibleCount}/${list.length}` : list.length}</span></h3><div class="cards"></div>`;
      el.querySelector(".add").onclick = () => openModal(col);
      const wrap = el.querySelector(".cards");
      list.forEach((c) => {
        const d = document.createElement("article");
        d.className = "card" + (matches(c) ? "" : " hide");
        d.draggable = true;
        d.style.background = COLORS[c.color];
        d.title = "Arraste para mover ou d\xEA dois cliques para editar";
        const r = c.reacts || {};
        d.innerHTML = `<button class="del" title="Excluir" aria-label="Excluir card">\u2715</button><div class="txt"></div>
      <div class="bar"><button data-v aria-label="Votar neste card">+${c.votes}</button>${REACT.map((e) => `<button data-r="${e}" aria-label="Reagir com ${e}">${e}${r[e] ? " " + r[e] : ""}</button>`).join("")}</div>`;
        d.querySelector(".txt").textContent = c.text;
        d.querySelector("[data-v]").onclick = async (ev) => {
          const button = ev.currentTarget;
          button.disabled = true;
          try {
            const updated = await RetroCloud.incrementVote(c.id);
            replaceCard(updated);
            burst(ev, "\u2B50");
            if (updated.votes % 5 === 0) confetti();
            render();
          } catch (error) {
            console.error(error);
            button.disabled = false;
            notify("N\xE3o foi poss\xEDvel registrar o voto. Tente novamente.", true);
          }
        };
        d.querySelectorAll("[data-r]").forEach((b) => b.onclick = async (ev) => {
          const button = ev.currentTarget, emoji = b.dataset.r;
          button.disabled = true;
          try {
            const updated = await RetroCloud.incrementReaction(c.id, emoji);
            replaceCard(updated);
            burst(ev, emoji);
            render();
          } catch (error) {
            console.error(error);
            button.disabled = false;
            notify("N\xE3o foi poss\xEDvel registrar a rea\xE7\xE3o. Tente novamente.", true);
          }
        });
        d.querySelector(".del").onclick = async () => {
          if (!await window.RetroConfirm("Excluir este card do quadro compartilhado?", d.querySelector(".del"))) return;
          try {
            await RetroCloud.deleteCard(c.id);
            S.cards = S.cards.filter((x) => x.id !== c.id);
            render();
            notify("Card exclu\xEDdo.");
          } catch (error) {
            console.error(error);
            notify("N\xE3o foi poss\xEDvel excluir o card. Tente novamente.", true);
          }
        };
        d.ondblclick = () => openModal(col, c);
        d.ondragstart = (e) => {
          e.dataTransfer.setData("id", c.id);
          d.classList.add("dragging");
        };
        d.ondragend = () => d.classList.remove("dragging");
        wrap.appendChild(d);
      });
      if (q && !visibleCount) wrap.innerHTML = '<p class="no-results">Nenhum card encontrado.</p>';
      el.ondragover = (e) => {
        e.preventDefault();
        el.classList.add("over");
      };
      el.ondragleave = () => el.classList.remove("over");
      el.ondrop = async (e) => {
        el.classList.remove("over");
        const c = S.cards.find((x) => x.id === e.dataTransfer.getData("id"));
        if (!c || c.col === col.id) return;
        const previous = c.col;
        c.col = col.id;
        render();
        try {
          replaceCard(await RetroCloud.updateCard(c.id, { col: col.id }));
          render();
        } catch (error) {
          console.error(error);
          c.col = previous;
          render();
          notify("N\xE3o foi poss\xEDvel mover o card. Tente novamente.", true);
        }
      };
      board.appendChild(el);
    });
  }
  function renderLoadError() {
    board.innerHTML = '<div class="board-loading"><strong>N\xE3o foi poss\xEDvel carregar o quadro compartilhado.</strong><span>Verifique sua conex\xE3o com a internet.</span><button id="retryCloud" class="btn primary">Tentar novamente</button></div>';
    $("#retryCloud").onclick = () => {
      board.innerHTML = '<div class="board-loading">Carregando quadro compartilhado\u2026</div>';
      refresh();
    };
  }
  async function refresh(showErrors = true) {
    if (refreshing) {
      refreshAgain = true;
      return;
    }
    refreshing = true;
    try {
      const fresh = await RetroCloud.loadBoard();
      S = fresh;
      loaded = true;
      if (document.activeElement !== $("#boardTitle")) $("#boardTitle").value = S.title;
      render();
    } catch (error) {
      console.error(error);
      if (!loaded) renderLoadError();
      if (showErrors && loaded) notify("N\xE3o foi poss\xEDvel atualizar o quadro. Tentaremos novamente.", true);
    } finally {
      refreshing = false;
      if (refreshAgain) {
        refreshAgain = false;
        refresh(false);
      }
    }
  }
  function queueRefresh() {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => refresh(false), 150);
  }
  function openModal(col, card) {
    editing = { col, card };
    pick = card ? card.color : col.c;
    $("#modalTitle").textContent = card ? "Editar card" : col.e + " " + col.t;
    $("#text").value = card ? card.text : "";
    drawColors();
    $("#modal").hidden = false;
    $("#text").focus();
  }
  function drawColors() {
    $("#colors").innerHTML = "";
    Object.keys(COLORS).forEach((k) => {
      const b = document.createElement("button");
      b.type = "button";
      b.style.background = COLORS[k];
      b.setAttribute("aria-label", `Cor ${k}`);
      if (k === pick) b.className = "sel";
      b.onclick = () => {
        pick = k;
        drawColors();
      };
      $("#colors").appendChild(b);
    });
  }
  $("#cancel").onclick = () => $("#modal").hidden = true;
  $("#form").onsubmit = async (e) => {
    e.preventDefault();
    const text = $("#text").value.trim();
    if (!text || !editing) return;
    const submit = $("#formSubmit");
    submit.disabled = true;
    submit.textContent = "Salvando\u2026";
    try {
      if (editing.card) {
        replaceCard(await RetroCloud.updateCard(editing.card.id, { text, color: pick }));
      } else {
        S.cards.push(await RetroCloud.createCard({ col: editing.col.id, text, color: pick }));
        confetti(30);
      }
      $("#modal").hidden = true;
      render();
      notify(editing.card ? "Card atualizado para todos." : "Card criado para todos.");
    } catch (error) {
      console.error(error);
      notify("N\xE3o foi poss\xEDvel salvar o card. Tente novamente.", true);
    } finally {
      submit.disabled = false;
      submit.textContent = "Colar no quadro \u2728";
    }
  };
  $("#boardTitle").onchange = async (e) => {
    const title = e.target.value.trim();
    if (!title) {
      e.target.value = S.title;
      return;
    }
    try {
      await RetroCloud.updateTitle(title);
      S.title = title;
      notify("T\xEDtulo atualizado para todos.");
    } catch (error) {
      console.error(error);
      e.target.value = S.title;
      notify("N\xE3o foi poss\xEDvel atualizar o t\xEDtulo.", true);
    }
  };
  $("#filter").oninput = render;
  $("#resetBtn").onclick = async () => {
    if (!await window.RetroConfirm("Apagar todos os cards deste quadro compartilhado?", $("#resetBtn"))) return;
    try {
      await RetroCloud.clearCards();
      S.cards = [];
      render();
      notify("Todos os cards foram removidos.");
    } catch (error) {
      console.error(error);
      notify("N\xE3o foi poss\xEDvel limpar o quadro. Tente novamente.", true);
    }
  };
  var pendingPdf = null;
  $("#pdfBtn").onclick = async () => {
    const button = $("#pdfBtn");
    if (pendingPdf) {
      const pdf = pendingPdf;
      pendingPdf = null;
      RetroPdf.deliver(pdf);
      button.textContent = "\u{1F4C4} PDF da reuni\xE3o";
      notify("PDF da reuni\xE3o baixado.");
      return;
    }
    button.disabled = true;
    button.textContent = "Gerando PDF\u2026";
    try {
      await refresh(false);
      pendingPdf = await RetroPdf.generate(S);
      button.textContent = "\u2B07 Baixar PDF";
      notify("PDF pronto! Clique em \u201CBaixar PDF\u201D.");
    } catch (error) {
      console.error(error);
      button.textContent = "\u{1F4C4} PDF da reuni\xE3o";
      notify("N\xE3o foi poss\xEDvel gerar o PDF. Tente novamente.", true);
    } finally {
      button.disabled = false;
    }
  };
  function burst(ev, e) {
    const s = document.createElement("span");
    s.className = "float";
    s.textContent = e;
    s.style.left = ev.clientX + "px";
    s.style.top = ev.clientY - 20 + "px";
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 1e3);
  }
  function confetti(n = 60) {
    const cs = ["#005ca9", "#f39200", "#e6d4ff", "#c9f2d5", "#ffd3a3"];
    for (let i = 0; i < n; i++) {
      const b = document.createElement("i");
      b.className = "bit";
      b.style.left = Math.random() * 100 + "vw";
      b.style.background = cs[i % 5];
      b.style.animationDelay = Math.random() * 0.5 + "s";
      $("#confetti").appendChild(b);
      setTimeout(() => b.remove(), 2200);
    }
  }
  window.confetti = confetti;
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") $("#modal").hidden = true;
  });
  window.addEventListener("online", () => refresh(false));
  board.innerHTML = '<div class="board-loading">Carregando quadro compartilhado\u2026</div>';
  async function init() {
    await refresh();
    if (!window.RetroCloud) return;
    RetroCloud.subscribe(queueRefresh, () => {
    });
  }
  init();
})();
