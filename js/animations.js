// O conteúdo só é escondido para animar se o JavaScript chegou até aqui e o movimento é permitido.
export function iniciarAnimacoes() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  document.documentElement.classList.add("anima");
  const olho = new IntersectionObserver((itens) => {
    for (const i of itens) if (i.isIntersecting) { i.target.classList.add("visto"); olho.unobserve(i.target); }
  }, { threshold: 0.15 });
  document.querySelectorAll("[data-entra]").forEach((el) => olho.observe(el));
}
