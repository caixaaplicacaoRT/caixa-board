"use strict";
(() => {
  // public/retro/theme-config.js
  var THEMES = [
    { id: "blue", label: "\u{1F499} Azul Caixa", group: "Padr\xE3o" },
    { id: "carnival", label: "\u{1F3AD} Carnaval", group: "Datas comemorativas" },
    { id: "easter", label: "\u{1F423} P\xE1scoa", group: "Datas comemorativas" },
    { id: "junina", label: "\u{1F38F} Festa Junina", group: "Datas comemorativas" },
    { id: "independence", label: "\u{1F1E7}\u{1F1F7} Independ\xEAncia", group: "Datas comemorativas" },
    { id: "halloween", label: "\u{1F383} Halloween", group: "Datas comemorativas" },
    { id: "christmas", label: "\u{1F384} Natal", group: "Datas comemorativas" },
    { id: "newyear", label: "\u{1F386} Ano Novo", group: "Datas comemorativas" }
  ];
  function resolveTheme(choice) {
    return THEMES.find((theme) => theme.id === choice)?.id ?? "blue";
  }

  // public/retro/themes.js
  var selector = document.querySelector("#themeSelect");
  var status = document.querySelector("#themeStatus");
  var key = "caixa-review-board-theme";
  if (selector instanceof HTMLSelectElement) {
    let apply = function(choice) {
      const id = resolveTheme(choice);
      document.body.dataset.theme = id;
      selector.value = id;
      if (status) status.textContent = `Fundo: ${THEMES.find((theme) => theme.id === id)?.label}`;
    };
    apply2 = apply;
    let currentGroup;
    for (const theme of THEMES) {
      if (currentGroup?.label !== theme.group) {
        currentGroup = document.createElement("optgroup");
        currentGroup.label = theme.group;
        selector.appendChild(currentGroup);
      }
      const option = document.createElement("option");
      option.value = theme.id;
      option.textContent = theme.label;
      currentGroup.appendChild(option);
    }
    apply("blue");
    selector.addEventListener("change", () => {
      apply(selector.value);
      try {
        localStorage.setItem(key, selector.value);
      } catch {
      }
    });
  }
  var apply2;
})();
