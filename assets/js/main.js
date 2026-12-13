(() => {
  const RULE_FADE = 80;
  const rule = document.querySelector(".rule");

  document.getElementById("year").textContent = new Date().getFullYear();

  // GitHub Pages serves folders as /about/, links say /about
  const here = location.pathname.replace(/\/+$/, "") || "/";
  document.querySelectorAll(".tab").forEach((tab) => {
    if (tab.getAttribute("href") === here) tab.setAttribute("aria-current", "page");
  });

  const updateRule = () => {
    const progress = Math.min(1, Math.max(0, window.scrollY / RULE_FADE));
    rule.style.setProperty("--scrolled", progress);
  };

  window.addEventListener("scroll", updateRule, { passive: true });
  updateRule();
})();
