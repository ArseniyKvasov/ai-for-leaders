(() => {
  let currentStamp = null;
  const poll = async () => {
    try {
      const response = await fetch(`/__dev-reload__?t=${Date.now()}`, {
        cache: "no-store",
        headers: { "X-Requested-With": "XMLHttpRequest" },
      });
      if (!response.ok) return;
      const { stamp } = await response.json();
      if (currentStamp === null) currentStamp = stamp;
      else if (stamp !== currentStamp) window.location.reload();
    } catch (_) {
      // Keep polling while the development server restarts after a Python edit.
    }
  };
  poll();
  window.setInterval(poll, 1200);
})();
