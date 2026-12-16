(() => {
  'use strict';

  const lang = ['en', 'ru', 'lv'].includes(document.documentElement.lang)
    ? document.documentElement.lang
    : 'en';

  // 1. Redirect legacy ESRA case links and preserve ?case=... across language-switcher links.
  const cases = document.querySelectorAll('[data-case]');
  if (cases.length) {
    const params = new URLSearchParams(location.search);
    const q = params.get('case');
    if (q === 'esra' || q === 'esra-agents') {
      const esraTargets = {
        en: 'https://rrpauls.github.io/esra-website/',
        ru: 'https://rrpauls.github.io/esra-website/index.ru.html',
        lv: 'https://rrpauls.github.io/esra-website/index.lv.html'
      };
      location.replace(esraTargets[lang] || esraTargets.en);
      return;
    }

    const valid = ['chat-cms', 'productshot'];
    const id = valid.includes(q) ? q : 'chat-cms';

    cases.forEach(el => {
      el.hidden = el.dataset.case !== id;
    });

    const activeNav = document.querySelector(`[data-nav="${id}"]`);
    if (activeNav) activeNav.setAttribute('aria-current', 'page');

    const titles = {
      en: {
        'chat-cms': 'Chat CMS — Case study — Roberts Pauls',
        productshot: 'ProductShot AI — Case study — Roberts Pauls'
      },
      ru: {
        'chat-cms': 'Chat CMS — Кейс — Roberts Pauls',
        productshot: 'ProductShot AI — Кейс — Roberts Pauls'
      },
      lv: {
        'chat-cms': 'Chat CMS — Projekta apraksts — Roberts Pauls',
        productshot: 'ProductShot AI — Projekta apraksts — Roberts Pauls'
      }
    };
    if (titles[lang] && titles[lang][id]) {
      document.title = titles[lang][id];
    }

    if (params.get('case')) {
      document.querySelectorAll('.language-switcher a').forEach(link => {
        const target = new URL(link.getAttribute('href'), location.href);
        target.searchParams.set('case', id);
        if (location.hash) target.hash = location.hash;
        link.setAttribute('href', target.pathname.split('/').pop() + target.search + target.hash);
      });
    }
  }

  // 3. Localized email brief composer (#brief).
  const form = document.querySelector('#brief');
  if (form) {
    const fields = document.querySelector('#brief-fields');
    if (fields) fields.disabled = false;

    const mailCopy = {
      en: { subject: 'Project brief', name: 'Name', email: 'Email', project: 'Project' },
      ru: { subject: 'Описание проекта', name: 'Имя', email: 'Эл. почта', project: 'Проект' },
      lv: { subject: 'Projekta apraksts', name: 'Vārds', email: 'E-pasts', project: 'Projekts' }
    }[lang];

    form.addEventListener('submit', e => {
      e.preventDefault();
      const d = new FormData(form);
      const body = `${mailCopy.name}: ${d.get('name')}\n${mailCopy.email}: ${d.get('email')}\n\n${mailCopy.project}:\n${d.get('problem')}`;
      location.href = `mailto:robertspauls@gmail.com?subject=${encodeURIComponent(mailCopy.subject)}&body=${encodeURIComponent(body)}`;
    });
  }

  // 4. Lightweight Copy Email button with accessible aria-live feedback.
  const copyBtn = document.querySelector('.copy-email');
  if (copyBtn) {
    const statusEl = copyBtn.nextElementSibling;
    const labels = {
      en: { copied: 'Copied to clipboard', failed: 'Copy unavailable — use email link' },
      ru: { copied: 'Адрес скопирован', failed: 'Не удалось скопировать — используйте ссылку' },
      lv: { copied: 'Adrese nokopēta', failed: 'Kopēšana neizdevās — izmantojiet saiti' }
    }[lang];
    let timer = null;
    let lastMsg = '';

    copyBtn.addEventListener('click', async () => {
      const address = copyBtn.dataset.email || 'robertspauls@gmail.com';
      let ok = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(address);
          ok = true;
        }
      } catch {
        ok = false;
      }
      if (!ok) {
        try {
          const ta = document.createElement('textarea');
          ta.value = address;
          ta.setAttribute('readonly', '');
          ta.style.cssText = 'position:fixed;top:0;opacity:0';
          document.body.append(ta);
          ta.select();
          ok = document.execCommand('copy');
          ta.remove();
        } catch {
          ok = false;
        }
      }
      if (!statusEl) return;
      clearTimeout(timer);
      let msg = ok ? labels.copied : labels.failed;
      if (msg === lastMsg) msg += '\u00A0';
      lastMsg = msg;
      statusEl.textContent = '';
      requestAnimationFrame(() => { statusEl.textContent = msg; });
      timer = setTimeout(() => { statusEl.textContent = ''; }, 3000);
    });
  }
})();
