// Menu e escolha de unidade usam <dialog>: foco, Esc e retorno do foco vêm do navegador.
export function iniciarNavegacao() {
  const menu = document.querySelector("#menu");
  const unidades = document.querySelector("#unidades-dialogo");
  const fechar = (d) => d.open && d.close();

  document.addEventListener("click", (ev) => {
    const alvo = ev.target.closest("[data-abre], [data-fecha], #menu a");
    if (ev.target instanceof HTMLDialogElement) return fechar(ev.target); // clique fora do conteúdo
    if (!alvo) return;
    if (alvo.dataset.abre === "menu") menu.showModal();
    else if (alvo.dataset.abre === "unidades") { fechar(menu); unidades.showModal(); }
    else fechar(alvo.closest("dialog"));
  });
  matchMedia("(min-width: 64em)").addEventListener("change", (m) => m.matches && fechar(menu));
}
