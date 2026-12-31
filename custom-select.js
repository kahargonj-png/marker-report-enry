function enhanceSelect(select) {
  if (select.dataset.enhanced === "true") return;
  if (select.multiple) return;
  select.dataset.enhanced = "true";

  select.style.display = "none";

  const wrapper = document.createElement("div");
  wrapper.className = "cs-wrapper";

  const display = document.createElement("div");
  display.className = "cs-display";
  display.textContent = select.options[select.selectedIndex]?.textContent || "SELECT";

  const panel = document.createElement("div");
  panel.className = "cs-panel";

  const optionsWrap = document.createElement("div");
  optionsWrap.className = "cs-options";
  panel.appendChild(optionsWrap);

  function renderOptions() {
    optionsWrap.innerHTML = "";
    [...select.options].forEach(opt => {
      const item = document.createElement("div");
      item.className = "cs-option";
      item.textContent = opt.textContent;
      if (opt.value === select.value) item.classList.add("selected");
      item.addEventListener("click", (e) => {
        e.stopPropagation();
        select.value = opt.value;
        select.dispatchEvent(new Event("change", { bubbles: true }));
        display.textContent = opt.textContent;
        panel.classList.remove("open");
        display.classList.remove("open");
      });
      optionsWrap.appendChild(item);
    });
  }
  renderOptions();

  display.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = panel.classList.contains("open");
    document.querySelectorAll(".cs-panel.open").forEach(p => p.classList.remove("open"));
    document.querySelectorAll(".cs-display.open").forEach(d => d.classList.remove("open"));

    if (!isOpen) {
      panel.classList.add("open");
      display.classList.add("open");
      renderOptions();
    }
  });

  document.addEventListener("click", () => {
    panel.classList.remove("open");
    display.classList.remove("open");
  });

  select.addEventListener("change", () => {
    const opt = select.options[select.selectedIndex];
    display.textContent = opt?.textContent || "SELECT";
  });

  wrapper.appendChild(display);
  wrapper.appendChild(panel);
  select.parentNode.insertBefore(wrapper, select.nextSibling);
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("select").forEach(enhanceSelect);
});

window.refreshCustomSelect = function (selectId) {
  const select = document.getElementById(selectId);
  if (!select) return;

  const wrapper = select.nextElementSibling;
  if (!wrapper || !wrapper.classList.contains("cs-wrapper")) return;

  const display = wrapper.querySelector(".cs-display");
  const optionsWrap = wrapper.querySelector(".cs-options");

  const selOpt = select.options[select.selectedIndex];
  display.textContent = selOpt?.textContent || "SELECT";

  optionsWrap.innerHTML = "";
  [...select.options].forEach(opt => {
    const item = document.createElement("div");
    item.className = "cs-option";
    item.textContent = opt.textContent;
    if (opt.value === select.value) item.classList.add("selected");
    item.addEventListener("click", (e) => {
      e.stopPropagation();
      select.value = opt.value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      display.textContent = opt.textContent;
      wrapper.querySelector(".cs-panel").classList.remove("open");
      display.classList.remove("open");
    });
    optionsWrap.appendChild(item);
  });
};
