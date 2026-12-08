(() => {
  const STORAGE_KEY = "aifl:course-progress:v1";
  const read = () => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); }
    catch (_) { return {}; }
  };
  const write = (value) => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(value)); }
    catch (_) {}
  };

  let progress = read();
  function render() {
    document.querySelectorAll("[data-progress-toggle]").forEach((button) => {
      const complete = Boolean(progress[button.dataset.progressKey]);
      button.classList.toggle("is-complete", complete);
      button.setAttribute("aria-pressed", String(complete));
      button.textContent = complete ? "Пройдено" : "Отметить как пройдено";
    });
    document.querySelectorAll("[data-progress-indicator]").forEach((indicator) => {
      indicator.classList.toggle("is-complete", Boolean(progress[indicator.dataset.progressIndicator]));
    });
  }

  document.querySelectorAll("[data-progress-toggle]").forEach((button) => {
    button.addEventListener("click", () => {
      const key = button.dataset.progressKey;
      if (progress[key]) delete progress[key];
      else progress[key] = true;
      write(progress);
      render();
    });
  });

  document.querySelectorAll("[data-progress-complete-key]").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const key = link.dataset.progressCompleteKey;
      if (!key) return;

      progress = read();
      if (progress[key]) return;
      progress[key] = true;
      write(progress);
      render();
    });
  });

  render();
})();
