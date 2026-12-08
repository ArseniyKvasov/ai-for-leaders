(() => {
  const CASE_KEY = "aifl:selected-case:v1";
  const titleNode = document.querySelector("[data-project-case-title]");
  const descriptionNode = document.querySelector("[data-project-case-description]");
  if (!titleNode || !descriptionNode) return;

  function readSelectedCase() {
    try {
      const selected = JSON.parse(localStorage.getItem(CASE_KEY) || "null");
      if (!selected || typeof selected !== "object") return null;

      // Older versions stored an own case as JSON inside description.
      if (selected.kind === "own" && typeof selected.description === "string") {
        try {
          const draft = JSON.parse(selected.description);
          if (typeof draft.title === "string" && typeof draft.description === "string") {
            return draft;
          }
        } catch (_) {}
      }

      if (typeof selected.title === "string" && typeof selected.description === "string") {
        return selected;
      }
    } catch (_) {}
    return null;
  }

  function renderSelectedCase() {
    const selected = readSelectedCase();
    if (!selected) return;
    titleNode.textContent = selected.title;
    descriptionNode.textContent = selected.description;
  }

  renderSelectedCase();
  window.addEventListener("storage", (event) => {
    if (event.key === CASE_KEY) renderSelectedCase();
  });
})();
