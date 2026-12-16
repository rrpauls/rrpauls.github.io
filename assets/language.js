(() => {
  const supported = ['en', 'ru', 'lv'];
  const pageLang = supported.includes(document.documentElement.lang) ? document.documentElement.lang : 'en';
  let language = pageLang;
  let dictionaries = {};
  const originals = new WeakMap();
  const attributeOriginals = new WeakMap();
  const normalize = s => s.trim().replace(/\s+/g, ' ');
  const pageFor = code => {
    const path = location.pathname.endsWith('/') ? location.pathname + 'index.html' : location.pathname;
    const base = path.replace(/\.(ru|lv)(?=\.html$)/, '');
    return base.replace(/\.html$/, code === 'en' ? '.html' : `.${code}.html`) + location.search + location.hash;
  };
  const sourceFor = value => {
    const normalized = normalize(value);
    for (const dictionary of Object.values(dictionaries)) {
      for (const [source, translated] of Object.entries(dictionary)) if (normalize(translated) === normalized) return source;
    }
    return normalized;
  };
  const group = document.createElement('div');
  group.className = 'language-switch';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Language / Язык / Valoda');
  supported.forEach(code => {
    const button = document.createElement('button');
    button.type = 'button'; button.textContent = code.toUpperCase();
    button.setAttribute('aria-label', {en:'English', ru:'Русский', lv:'Latviešu'}[code]);
    button.setAttribute('aria-pressed', String(code === language));
    button.addEventListener('click', () => {
      if (code === pageLang) return;
      try { localStorage.setItem('portfolio-language', code); } catch (_) {}
      location.href = pageFor(code);
    });
    group.append(button);
  });
  document.querySelector('header').append(group);
  function translate() {
    if (language === 'en') {
      document.documentElement.lang = 'en';
      [...group.children].forEach((button, i) => button.setAttribute('aria-pressed', String(supported[i] === 'en')));
      return;
    }
    const dict = dictionaries[language] || {};
    const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(parent.tagName) || parent.closest('.language-switch')) continue;
      const current = normalize(node.nodeValue);
      if (!current) continue;
      let original = originals.get(node);
      if (!original || (current !== original && !Object.values(dictionaries).some(d => d[original] === current))) {
        original = sourceFor(current); originals.set(node, original);
      }
      const target = dict[original] || original;
      if (current !== target) node.nodeValue = node.nodeValue.replace(/\S[\s\S]*\S|\S/, target);
    }
    document.querySelectorAll('[placeholder],[aria-label],[data-result],meta[name="description"],meta[property="og:title"],meta[property="og:description"]').forEach(el => {
      if (el.closest('.language-switch')) return;
      const values = attributeOriginals.get(el) || {};
      ['placeholder','aria-label','data-result','content'].forEach(attr => {
        if (!el.hasAttribute(attr)) return;
        if (!(attr in values)) values[attr] = el.getAttribute(attr);
        el.setAttribute(attr, dict[normalize(values[attr])] || values[attr]);
      });
      attributeOriginals.set(el, values);
    });
    document.documentElement.lang = language;
    [...group.children].forEach((button, i) => button.setAttribute('aria-pressed', String(supported[i] === language)));
  }
  fetch('assets/portfolio-translations.json').then(r => { if (!r.ok) throw Error('translations unavailable'); return r.json(); }).then(data => { dictionaries = data; translate(); }).catch(() => { translate(); });
  new MutationObserver(records => { if (records.some(r => r.type === 'childList')) translate(); }).observe(document.body, {subtree:true, childList:true});
})();
