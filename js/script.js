document.addEventListener('DOMContentLoaded', () => {
  const menuToggle = document.querySelector('.menu-toggle');
  const mainNav = document.querySelector('.main-nav');
  const navTriggers = [...document.querySelectorAll('.nav-trigger')];

  const closeSubmenus = (except = null) => {
    document.querySelectorAll('.has-submenu.is-open').forEach((item) => {
      if (item === except) return;
      item.classList.remove('is-open');
      const trigger = item.querySelector('.nav-trigger');
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
    });
  };

  const closeMobileMenu = () => {
    if (!menuToggle || !mainNav) return;
    mainNav.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    closeSubmenus();
  };

  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', () => {
      const isOpen = mainNav.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
      if (!isOpen) closeSubmenus();
    });
  }

  navTriggers.forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const item = trigger.closest('.has-submenu');
      if (!item) return;
      const willOpen = !item.classList.contains('is-open');
      closeSubmenus(item);
      item.classList.toggle('is-open', willOpen);
      trigger.setAttribute('aria-expanded', String(willOpen));
    });
  });

  document.addEventListener('click', (event) => {
    if (!event.target.closest('.site-header')) {
      closeSubmenus();
      if (window.matchMedia('(max-width: 768px)').matches) closeMobileMenu();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const opened = document.querySelector('.has-submenu.is-open .nav-trigger');
    if (opened) {
      closeSubmenus();
      opened.focus();
    }
    if (mainNav?.classList.contains('is-open')) {
      closeMobileMenu();
      menuToggle?.focus();
    }
  });

  if (mainNav) {
    mainNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        if (window.matchMedia('(max-width: 768px)').matches) closeMobileMenu();
      });
    });
  }

  // Accordion support retained for future WordPress FAQ integration.
  document.querySelectorAll('.faq-question').forEach((button) => {
    button.addEventListener('click', () => {
      const expanded = button.getAttribute('aria-expanded') === 'true';
      const answer = document.getElementById(button.getAttribute('aria-controls'));
      if (!answer) return;
      button.setAttribute('aria-expanded', String(!expanded));
      if (!expanded) {
        answer.hidden = false;
        answer.style.maxHeight = '0px';
        void answer.offsetHeight;
        answer.classList.add('is-open');
        answer.style.maxHeight = `${answer.scrollHeight}px`;
      } else {
        answer.classList.remove('is-open');
        answer.style.maxHeight = '0px';
        const finish = (event) => {
          if (event.propertyName !== 'max-height') return;
          answer.hidden = true;
          answer.removeEventListener('transitionend', finish);
        };
        answer.addEventListener('transitionend', finish);
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          answer.hidden = true;
        }
      }
    });
  });

  // Scroll-to-top button.
  const toTop = document.querySelector('#to-top');
  if (toTop) {
    const updateToTop = () => toTop.classList.toggle('is-visible', window.scrollY > 420);
    window.addEventListener('scroll', updateToTop, { passive: true });
    updateToTop();
    toTop.addEventListener('click', () => {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  // Header and dedicated search page forms.
  document.querySelectorAll('.search-form, .search-page-form').forEach((form) => {
    form.addEventListener('submit', (event) => {
      const input = form.querySelector('input[name="q"]');
      if (!input || input.value.trim().length < 2) {
        event.preventDefault();
        input?.focus();
        input?.setCustomValidity('Введите не менее двух символов.');
        input?.reportValidity();
      } else {
        input.setCustomValidity('');
      }
    });
  });

  // Client-side search over the static, generated page index.
  const resultsContainer = document.getElementById('search-results');
  const summary = document.getElementById('search-summary');
  const searchInput = document.getElementById('search-query');
  if (resultsContainer && summary && searchInput) {
    const params = new URLSearchParams(window.location.search);
    const initialQuery = (params.get('q') || '').slice(0, 100).trim();
    searchInput.value = initialQuery;

    const normalize = (value) => String(value || '')
      .normalize('NFC')
      .toLocaleLowerCase('ru-RU')
      .replace(/ё/g, 'е')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();

    const tokensOf = (value) => [...new Set(normalize(value).split(/\s+/).filter((token) => token.length >= 2))];

    const scoreItem = (item, query, tokens) => {
      const title = normalize(item.title);
      const headings = normalize((item.headings || []).join(' '));
      const body = normalize(item.text || '');
      const all = `${title} ${headings} ${body}`;
      if (!all) return 0;
      let score = 0;
      if (title.includes(query)) score += 30;
      if (headings.includes(query)) score += 18;
      if (body.includes(query)) score += 12;
      tokens.forEach((token) => {
        if (title.includes(token)) score += 10;
        else if (headings.includes(token)) score += 6;
        else if (body.includes(token)) score += 2;
      });
      if (tokens.length > 1 && tokens.every((token) => all.includes(token))) score += 8;
      return score;
    };

    const appendHighlighted = (container, text, tokens) => {
      const source = String(text || '');
      if (!tokens.length) {
        container.textContent = source;
        return;
      }
      const escaped = tokens.slice().sort((a, b) => b.length - a.length).map((token) => token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      if (!escaped.length) {
        container.textContent = source;
        return;
      }
      const regex = new RegExp(`(${escaped.join('|')})`, 'giu');
      let cursor = 0;
      for (const match of source.matchAll(regex)) {
        const index = match.index ?? 0;
        if (index > cursor) container.append(document.createTextNode(source.slice(cursor, index)));
        const mark = document.createElement('mark');
        mark.textContent = match[0];
        container.append(mark);
        cursor = index + match[0].length;
      }
      if (cursor < source.length) container.append(document.createTextNode(source.slice(cursor)));
      if (!container.childNodes.length) container.textContent = source;
    };

    const makeSnippet = (text, query, tokens) => {
      const source = String(text || '').replace(/\s+/g, ' ').trim();
      if (!source) return '';
      const normalizedSource = normalize(source);
      const normalizedQuery = normalize(query);
      let position = normalizedSource.indexOf(normalizedQuery);
      if (position < 0) {
        const positions = tokens.map((token) => normalizedSource.indexOf(token)).filter((n) => n >= 0);
        position = positions.length ? Math.min(...positions) : 0;
      }
      const start = Math.max(0, position - 85);
      const end = Math.min(source.length, position + 190);
      return `${start > 0 ? '…' : ''}${source.slice(start, end)}${end < source.length ? '…' : ''}`;
    };

    const renderSearch = (query) => {
      resultsContainer.replaceChildren();
      const tokens = tokensOf(query);
      if (tokens.length === 0) {
        summary.textContent = 'Введите не менее двух символов, чтобы начать поиск.';
        return;
      }
      const index = Array.isArray(window.COLLEGE_SEARCH_INDEX) ? window.COLLEGE_SEARCH_INDEX : [];
      const ranked = index.map((item) => ({ item, score: scoreItem(item, normalize(query), tokens) }))
        .filter((entry) => entry.score > 0)
        .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title, 'ru'));

      if (!ranked.length) {
        summary.textContent = `По запросу «${query}» ничего не найдено. Попробуйте другое слово или более короткую фразу.`;
        return;
      }
      summary.textContent = `Найдено результатов: ${ranked.length}. Сначала показаны наиболее релевантные страницы.`;
      ranked.forEach(({ item }) => {
        const article = document.createElement('article');
        article.className = 'search-result';
        const heading = document.createElement('h2');
        const link = document.createElement('a');
        link.href = item.url;
        link.textContent = item.title;
        heading.append(link);
        const category = document.createElement('p');
        category.className = 'search-category';
        category.textContent = item.category || 'Раздел сайта';
        const snippet = document.createElement('p');
        snippet.className = 'search-snippet';
        appendHighlighted(snippet, makeSnippet(item.text || item.excerpt || '', query, tokens), tokens);
        article.append(heading, category, snippet);
        resultsContainer.append(article);
      });
    };

    if (initialQuery) renderSearch(initialQuery);
  }
});
