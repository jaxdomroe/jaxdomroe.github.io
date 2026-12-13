(() => {
  document.getElementById("year").textContent = new Date().getFullYear();

  // GitHub Pages serves folders as /about/, links say /about
  const here = location.pathname.replace(/\/+$/, "") || "/";
  document.querySelectorAll(".tab").forEach((tab) => {
    if (tab.getAttribute("href") === here) tab.setAttribute("aria-current", "page");
  });
})();
