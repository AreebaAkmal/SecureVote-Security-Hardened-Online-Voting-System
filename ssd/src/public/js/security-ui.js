document.addEventListener("DOMContentLoaded", () => {
  document.addEventListener("contextmenu", (event) => {
    event.preventDefault();
  });

  document.addEventListener("keydown", (event) => {
    const key = (event.key || "").toLowerCase();
    const ctrlShiftInspect = event.ctrlKey && event.shiftKey && (key === "i" || key === "j" || key === "c");
    const ctrlU = event.ctrlKey && key === "u";
    const f12 = key === "f12";
    if (ctrlShiftInspect || ctrlU || f12) {
      event.preventDefault();
    }
  });

  const toggles = document.querySelectorAll("[data-password-toggle]");
  toggles.forEach((toggle) => {
    toggle.addEventListener("change", () => {
      const form = toggle.closest("form");
      if (!form) return;
      const fields = form.querySelectorAll("[data-password-field]");
      fields.forEach((field) => {
        field.type = toggle.checked ? "text" : "password";
      });
    });
  });
});
