// Runs on every page: legacy URL redirect and the home page tool search.

// Old URLs looked like /index.php?p=digit-span-test or /?p=digit-span-test.
const legacy = new URLSearchParams(location.search).get('p');
if (legacy && /^\/?[\w-]+$/.test(legacy)) {
  const slug = legacy.replace(/^\//, '');
  location.replace(slug === 'home' ? '/' : `/${slug}`);
}

const search = document.getElementById('tool-search');
if (search) {
  const cards = [...document.querySelectorAll('#all-tools .tool-card')];
  const groups = [...document.querySelectorAll('[data-group]')];
  const featured = document.querySelector('[data-hide-on-search]');
  const noResults = document.getElementById('no-results');

  const apply = () => {
    const terms = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    for (const card of cards) card.hidden = !terms.every((t) => card.dataset.search.includes(t));
    for (const g of groups) g.hidden = !g.querySelector('.tool-card:not([hidden])');
    featured.hidden = terms.length > 0;
    noResults.hidden = cards.some((c) => !c.hidden);
  };
  search.addEventListener('input', apply);
  search.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const first = cards.find((c) => !c.hidden);
      if (first) location.href = first.querySelector('a').href;
    } else if (e.key === 'Escape') {
      search.value = '';
      apply();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== search && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
      e.preventDefault();
      search.focus();
    }
  });
  if (search.value) apply();
}
