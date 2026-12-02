import { requestMenuEntry } from '../assets/menu-access.mjs?v=20261202-platform';

const nav = document.querySelector('#site-nav');
document.querySelector('.menu-toggle').addEventListener('click', event => {
  const open = nav.classList.toggle('open');
  event.currentTarget.setAttribute('aria-expanded', String(open));
});
const currentSection = location.pathname.includes('/analysis/') ? '#analysis'
  : location.pathname.includes('/archive/') ? '#archive' : '#goals';
nav.querySelector(`a[href$="${currentSection}"]`)?.setAttribute('aria-current', 'page');

requestMenuEntry(
  nav.querySelector('[aria-current]')?.textContent.replace(/^\d+\s*/, '') || '이 자료',
  () => { document.documentElement.dataset.menuEntry = 'granted'; },
  () => { location.replace(new URL('../#home', import.meta.url)); }
);
