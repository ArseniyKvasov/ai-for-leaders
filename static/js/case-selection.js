(() => {
  const CASE_KEY = "aifl:selected-case:v1";
  const FORM_KEY = "aifl:case-form:v1";
  const read = (key) => {
    try { return JSON.parse(localStorage.getItem(key) || "null"); }
    catch (_) { return null; }
  };
  const write = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch (_) {}
  };
  const remove = (key) => {
    try { localStorage.removeItem(key); }
    catch (_) {}
  };

  const toggle = document.querySelector("[data-case-toggle]");
  const popover = document.querySelector("[data-case-popover]");
  const indicator = document.querySelector("[data-case-indicator]");
  const caseTitle = document.querySelector("[data-case-title]");
  const caseDescription = document.querySelector("[data-case-description]");

  // Build a small Markdown subset with DOM nodes; generated content is never treated as HTML.
  function renderMarkdown(container, input) {
    container.replaceChildren();
    const lines = String(input || "").replace(/[—–]/g, "-").replace(/\r\n?/g, "\n").split("\n");
    const appendInline = (parent, value) => {
      const pattern = /(\*\*[^*\n]+\*\*|__[^_\n]+__|\*[^*\n]+\*|`[^`\n]+`)/g;
      let last = 0;
      for (const match of value.matchAll(pattern)) {
        parent.append(document.createTextNode(value.slice(last, match.index)));
        const token = match[0];
        const bold = token.startsWith("**") || token.startsWith("__");
        const node = document.createElement(bold ? "strong" : token.startsWith("`") ? "code" : "em");
        node.textContent = token.slice(bold ? 2 : 1, bold ? -2 : -1);
        parent.append(node);
        last = match.index + token.length;
      }
      parent.append(document.createTextNode(value.slice(last)));
    };
    let paragraph = null;
    let list = null;
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) { paragraph = null; list = null; continue; }
      const item = line.match(/^([-*+] |\d+\. )(.*)$/);
      if (item) {
        const tag = /^\d/.test(item[1]) ? "ol" : "ul";
        if (!list || list.tagName.toLowerCase() !== tag) {
          list = document.createElement(tag);
          container.append(list);
        }
        const li = document.createElement("li");
        appendInline(li, item[2]);
        list.append(li);
        paragraph = null;
      } else {
        list = null;
        const heading = line.match(/^#{1,6}\s+(.+)$/);
        if (heading) {
          const title = document.createElement("h3");
          appendInline(title, heading[1]);
          container.append(title);
          paragraph = null;
        } else {
          if (!paragraph) { paragraph = document.createElement("p"); container.append(paragraph); }
          else paragraph.append(document.createTextNode(" "));
          appendInline(paragraph, line);
        }
      }
    }
  }

  function currentCase() {
    const saved = read(CASE_KEY);
    if (saved?.kind === "own" && typeof saved.description === "string") {
      try {
        const oldDraft = JSON.parse(saved.description);
        if (typeof oldDraft.title === "string" && typeof oldDraft.description === "string") {
          return { ...saved, title: oldDraft.title, description: oldDraft.description };
        }
      } catch (_) {}
    }
    return saved;
  }
  function updateCaseHeader() {
    const saved = currentCase();
    if (indicator) indicator.classList.toggle("has-case", Boolean(saved && saved.title));
    if (caseTitle) caseTitle.textContent = saved?.title || "Кейс не выбран";
    if (caseDescription) caseDescription.textContent = (saved?.description || "Выберите готовый кейс или добавьте свой.").replace(/[—–]/g, "-").replace(/\*\*|__|`|^#{1,6}\s+/gm, "");
  }
  function saveCase(title, description, kind) {
    const saved = { title, description, kind, updatedAt: Date.now() };
    write(CASE_KEY, saved);
    updateCaseHeader();
    return saved;
  }

  if (toggle && popover) {
    updateCaseHeader();
    toggle.addEventListener("click", () => {
      const isOpen = !popover.classList.contains("is-hidden");
      popover.classList.toggle("is-hidden", isOpen);
      toggle.setAttribute("aria-expanded", String(!isOpen));
    });
    document.addEventListener("click", (event) => {
      if (!event.target.closest(".case-switcher")) {
        popover.classList.add("is-hidden");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        popover.classList.add("is-hidden");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  const form = document.querySelector("[data-case-form]");
  if (!form) return;

  const status = form.querySelector("[data-status]");
  const submitButton = form.querySelector("[data-submit]");
  const suggestions = document.querySelector("[data-suggestions]");
  const idea = document.querySelector("[data-idea]");
  const ideaTitle = document.querySelector("[data-idea-title]");
  const ideaCard = document.querySelector(".case-idea-card");
  const ideaActions = document.querySelector("[data-idea-actions]");
  const ideaEditor = document.querySelector("[data-idea-editor]");
  const selected = document.querySelector("[data-selected]");
  const selectedTitle = document.querySelector("[data-selected-title]");
  const selectedDescription = document.querySelector("[data-selected-description]");
  let generatedIdea = null;
  let readyExamples = [];
  const examplesNode = document.getElementById("ready-case-examples");
  if (examplesNode) {
    try { readyExamples = JSON.parse(examplesNode.textContent || "[]"); }
    catch (_) { readyExamples = []; }
  }

  const savedForm = read(FORM_KEY);
  if (savedForm) {
    Object.entries(savedForm).forEach(([name, value]) => {
      const input = form.elements.namedItem(name);
      if (input && typeof value === "string") input.value = value;
    });
  }
  form.addEventListener("input", saveForm);
  form.addEventListener("change", saveForm);
  function saveForm() {
    const data = new FormData(form);
    write(FORM_KEY, Object.fromEntries(["area", "task"].map((key) => [key, String(data.get(key) || "")] )));
  }

  function showSelected(saved) {
    if (!saved) return;
    selectedTitle.textContent = saved.title;
    renderMarkdown(selectedDescription, saved.description);
    selected.classList.remove("is-hidden");
    document.querySelectorAll("[data-ready-case]").forEach((card) => {
      const button = card.querySelector("[data-select-ready]");
      const active = saved.kind === "ready" && card.dataset.title === saved.title;
      card.classList.toggle("is-selected", active);
      button.textContent = active ? "Выбрано" : "Выбрать кейс";
    });
  }

  function choose(title, description, kind) {
    const saved = saveCase(title, description, kind);
    showSelected(saved);
    selected.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  document.querySelectorAll("[data-ready-case]").forEach((card) => {
    const moreButton = card.querySelector("[data-case-more]");
    const continuation = card.querySelector("[data-case-continuation]");
    moreButton.addEventListener("click", () => {
      const expanded = moreButton.getAttribute("aria-expanded") !== "true";
      moreButton.setAttribute("aria-expanded", String(expanded));
      moreButton.textContent = expanded ? "Свернуть" : "Подробнее";
      continuation.hidden = !expanded;
    });
    card.querySelector("[data-select-ready]").addEventListener("click", () => {
      choose(card.dataset.title, card.dataset.description, "ready");
    });
  });

  document.querySelector("[data-use-idea]").addEventListener("click", () => {
    if (generatedIdea) choose(generatedIdea.title, generatedIdea.description, "own");
  });

  function setEditing(editing) {
    ideaCard.classList.toggle("is-hidden", editing);
    ideaActions.classList.toggle("is-hidden", editing);
    ideaEditor.classList.toggle("is-hidden", !editing);
  }
  document.querySelector("[data-edit-idea]").addEventListener("click", () => {
    if (!generatedIdea) return;
    ideaEditor.elements.title.value = generatedIdea.title;
    ideaEditor.elements.description.value = generatedIdea.description;
    setEditing(true);
    ideaEditor.elements.title.focus();
  });
  document.querySelector("[data-cancel-edit]").addEventListener("click", () => setEditing(false));
  ideaEditor.addEventListener("submit", (event) => {
    event.preventDefault();
    const title = ideaEditor.elements.title.value.trim();
    const description = ideaEditor.elements.description.value.trim();
    if (!title || !description) return;
    generatedIdea = { title, description };
    ideaTitle.textContent = title;
    renderMarkdown(idea, description);
    setEditing(false);
  });

  let existingCase = currentCase();
  const availableReadyCase = [...document.querySelectorAll("[data-ready-case]")]
    .some((card) => card.dataset.title === existingCase?.title);
  if (existingCase?.kind === "ready" && !availableReadyCase) {
    remove(CASE_KEY);
    existingCase = null;
    updateCaseHeader();
  }
  showSelected(existingCase);
  if (existingCase?.kind === "own") {
    generatedIdea = { title: existingCase.title, description: existingCase.description };
    ideaTitle.textContent = generatedIdea.title;
    renderMarkdown(idea, generatedIdea.description);
    suggestions.classList.remove("is-hidden");
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const fields = new FormData(form);
    const task = String(fields.get("task") || "").trim();
    const area = String(fields.get("area") || "").trim();
    if (!area || !task) {
      status.textContent = "Укажите направление и рабочую задачу.";
      return;
    }

    submitButton.disabled = true;
    status.textContent = "";
    submitButton.classList.add("is-loading");
    submitButton.textContent = "Собираю кейс";
    try {
      const csrfToken = form.querySelector("[name=csrfmiddlewaretoken]")?.value || "";
      const response = await fetch(form.dataset.apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRFToken": csrfToken },
        body: JSON.stringify({ area, task, examples: readyExamples }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Не удалось собрать кейс.");

      setEditing(false);
      generatedIdea = { title: result.title, description: result.description };
      ideaTitle.textContent = generatedIdea.title;
      renderMarkdown(idea, generatedIdea.description);
      suggestions.classList.remove("is-hidden");

    } catch (error) {
      status.textContent = error.message || "Не удалось связаться с сервисом ИИ. Попробуйте ещё раз.";
    } finally {
      submitButton.disabled = false;
      submitButton.classList.remove("is-loading");
      submitButton.textContent = "Собрать кейс";
    }
  });
})();
