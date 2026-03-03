const STORAGE_KEY = "felszereles_checklist_v1";

function ensureCheckboxIds() {
  const checkboxes = document.querySelectorAll("input[type='checkbox']");
  checkboxes.forEach((cb, idx) => {
    if (cb.id) return;

    const namePart = cb.getAttribute("name") || "cb";
    const valuePart = cb.getAttribute("value") || `i${idx}`;

    cb.id = (namePart + "__" + valuePart)
      .toLowerCase()
      .replace(/\s+/g, "_")
      .replace(/[^a-z0-9_-]/g, "_");
  });
}

function getCurrentState() {
  const state = {};
  document.querySelectorAll("input[type='checkbox']")
    .forEach(cb => state[cb.id] = cb.checked);
  return state;
}

function applyStateToCheckboxes(state) {
  document.querySelectorAll("input[type='checkbox']")
    .forEach(cb => {
      if (Object.prototype.hasOwnProperty.call(state, cb.id)) {
        cb.checked = Boolean(state[cb.id]);
      }
    });
}

function resetAllCheckboxes() {
  document.querySelectorAll("input[type='checkbox']")
    .forEach(cb => {
      cb.checked = false;
    });
}

function updateOutput() {
  const output = document.getElementById("storageOutput");
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    output.value = "{}";
    return;
  }
  try {
    output.value = JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    output.value = raw;
  }
}

function saveState() {
  const state = getCurrentState();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  updateOutput();
}

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === null || raw.trim() === "") {
    resetAllCheckboxes();
    localStorage.setItem(STORAGE_KEY, "{}");
    return;
  }

  let state;
  try {
    state = JSON.parse(raw);
  } catch {
    return;
  }

  applyStateToCheckboxes(state);
}

function copyToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text);
  } else {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.left = "-9999px";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    document.execCommand("copy");
    document.body.removeChild(textArea);
    return Promise.resolve();
  }
}

document.addEventListener("DOMContentLoaded", () => {
  ensureCheckboxIds();
  loadState();
  updateOutput();

  document.querySelectorAll("input[type='checkbox']")
    .forEach(cb => cb.addEventListener("change", saveState));

  const copyBtn = document.getElementById("copyBtn");
  const status = document.getElementById("copyStatus");
  const output = document.getElementById("storageOutput");

  const clearStatusLater = () => {
    setTimeout(() => {
      if (status.textContent === "✔ Frissítve!") {
        status.textContent = "";
      }
    }, 1200);
  };

  const syncFromOutput = () => {
    const text = output.value.trim();

    if (text.length === 0) {
      resetAllCheckboxes();
      localStorage.setItem(STORAGE_KEY, "{}");
      updateOutput();
      status.textContent = "✔ Frissítve!";
      status.style.color = "green";
      clearStatusLater();
      return;
    }

    const rawState = JSON.parse(text);

    if (!rawState || typeof rawState !== "object" || Array.isArray(rawState)) {
      throw new Error("invalid_json_object");
    }

    applyStateToCheckboxes(rawState);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(getCurrentState()));
    updateOutput();
    status.textContent = "✔ Frissítve!";
    status.style.color = "green";
    clearStatusLater();
  };

  output.addEventListener("input", () => {
    try {
      syncFromOutput();
    } catch {
    status.textContent = "✖ Hibás JSON.";
    status.style.color = "red";
    }
  });

  copyBtn.addEventListener("click", async () => {
    const text = output.value;

    try {
      await copyToClipboard(text);
      status.textContent = "✔ Kimásolva!";
      setTimeout(() => status.textContent = "", 7000);
    } catch {
      status.textContent = "✖ Hiba történt.";
      status.style.color = "red";
    }
  });
});
