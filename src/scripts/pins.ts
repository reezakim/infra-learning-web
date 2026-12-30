/** Gold contact pins that open one panel each. The markup comes from src/lib/markdown.ts. */
document.querySelectorAll<HTMLElement>('[data-pins]').forEach((set) => {
  const tabs = [...set.querySelectorAll<HTMLButtonElement>('[role=tab]')];
  const panels = [...set.querySelectorAll<HTMLElement>('[role=tabpanel]')];
  const open = (n: number) => {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === n));
      tab.tabIndex = i === n ? 0 : -1;
    });
    panels.forEach((panel, i) => panel.classList.toggle('on', i === n));
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => open(i));
    tab.addEventListener('keydown', (event) => {
      const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!move) return;
      event.preventDefault();
      const n = (i + move + tabs.length) % tabs.length;
      open(n);
      tabs[n].focus();
    });
  });
});
