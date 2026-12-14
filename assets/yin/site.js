const root = document.documentElement;
const select = selector => document.querySelector(selector);
const summaries = select('.summaries');
const stage = select('.theater');
const library = select('#publications');
const reader = select('.paper-scroll');
const homeTitle = document.title;

root.classList.add('js');

summaries.onclick = () => {
  const on = select('#works').classList.toggle('expanded');
  summaries.setAttribute('aria-checked', on);
};

// Fragment URLs keep old paper links valid, and let Back and Forward switch scenes.
function showPage(moveFocus) {
  const papers = location.hash === '#publications';
  root.classList.toggle('reading', papers);
  stage.inert = papers;
  library.inert = !papers;
  document.title = papers ? select('#papers').textContent + ' — Zhitao Yin' : homeTitle;
  document.dispatchEvent(new Event('scenechange'));
  if (moveFocus) {
    const target = papers ? reader : select('.to-papers');
    target.focus({preventScroll:true});
  }
}
showPage(false);
window.addEventListener('hashchange', () => showPage(true));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !library.inert) location.hash = 'top';
});
requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('ready')));
