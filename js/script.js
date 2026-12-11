document.addEventListener('DOMContentLoaded', () => {
  const menuToggle = document.querySelector('.menu-toggle');
  const mainNav = document.querySelector('.main-nav');
  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', () => {
      const opened = mainNav.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', String(opened));
    });
  }

  document.querySelectorAll('.nav-trigger').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const item = trigger.closest('.has-submenu');
      if (!item) return;
      const opening = !item.classList.contains('is-open');
      // Эксклюзив: сначала плавно закрываем остальные раскрытые подменю
      document.querySelectorAll('.has-submenu.is-open').forEach((other) => {
        if (other === item) return;
        other.classList.remove('is-open');
        const otherTrigger = other.querySelector('.nav-trigger');
        if (otherTrigger) otherTrigger.setAttribute('aria-expanded', 'false');
      });
      item.classList.toggle('is-open', opening);
      trigger.setAttribute('aria-expanded', String(opening));
    });
  });

  document.querySelectorAll('.faq-question').forEach((button) => {
    button.addEventListener('click', () => {
      const expanded = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', String(!expanded));
      const answer = document.getElementById(button.getAttribute('aria-controls'));
      if (!answer) return;

      if (!expanded) {
        // Раскрытие: снимаем hidden, фиксируем стартовое состояние,
        // затем анимируем max-height до точной высоты ответа
        answer.hidden = false;
        void answer.offsetHeight;
        answer.classList.add('is-open');
        answer.style.maxHeight = answer.scrollHeight + 'px';
      } else {
        // Сворачивание: анимация до 0, после завершения снова прячем
        answer.classList.remove('is-open');
        answer.style.maxHeight = '0px';
        const hide = () => {
          if (!answer.classList.contains('is-open')) answer.hidden = true;
        };
        answer.addEventListener('transitionend', (event) => {
          if (event.propertyName !== 'max-height') return;
          answer.removeEventListener('transitionend', event);
          hide();
        });
        // Страховка: при prefers-reduced-motion переходов нет и
        // transitionend не придёт — скрываем по таймеру
        setTimeout(hide, 500);
      }
    });
  });

  const toTop = document.querySelector('#to-top');
  if (toTop) {
    window.addEventListener('scroll', () => toTop.classList.toggle('is-visible', window.scrollY > 420), { passive: true });
    toTop.addEventListener('click', (event) => {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  const searchForm = document.querySelector('.search-form');
  if (searchForm) {
    searchForm.addEventListener('submit', (event) => {
      const input = searchForm.querySelector('input');
      if (!input.value.trim()) event.preventDefault();
    });
  }
});
