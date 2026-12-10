const menu = document.querySelector(".mobile-menu");
menu?.addEventListener("click", e => { if(e.target.closest("a")) menu.open = false; });
document.addEventListener("click", e => { if(menu?.open && !menu.contains(e.target)) menu.open = false; });
document.addEventListener("keydown", e => {
  if(e.key === "Escape" && menu?.open){menu.open = false; menu.querySelector("summary")?.focus();}
});
