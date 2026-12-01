const menu = document.querySelector('.menu-button');
const nav = document.querySelector('#site-nav');
if (menu && nav) {
  const mobile = matchMedia('(max-width: 890px)');
  const isOpen = () => menu.getAttribute('aria-expanded') === 'true';
  const setOpen = open => {
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  };
  menu.closest('.site-head').classList.add('menu-ready');
  menu.addEventListener('click', () => setOpen(!isOpen()));
  nav.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || !mobile.matches || !isOpen()) return;
    setOpen(false);
    if (link.getAttribute('href').startsWith('#')) {
      const heading = document.querySelector(`${link.hash} h2`);
      heading?.setAttribute('tabindex', '-1');
      requestAnimationFrame(() => heading?.focus({ preventScroll: true }));
    }
  });
  document.addEventListener('click', event => {
    if (isOpen() && !menu.contains(event.target) && !nav.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !mobile.matches || !isOpen()) return;
    setOpen(false);
    menu.focus();
  });
  mobile.addEventListener('change', () => setOpen(false));
}

const form = document.querySelector('#price-form');
if (form) {
  const { situation, setting } = form.elements;
  const result = form.querySelector('output');
  const number = new Intl.NumberFormat('ru-RU');
  form.querySelector('button[type=submit]').disabled = false;
  form.addEventListener('change', () => {
    result.value = '';
    result.hidden = true;
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const price = Number(situation.selectedOptions[0].dataset[setting.value]);
    result.hidden = false;
    result.value = price > 0
      ? `Ориентир по прайсу: от ${number.format(price)} ₽. Точную стоимость уточните у специалиста.`
      : 'Для этого формата уточните стоимость по телефону.';
  });
}

const dialog = document.querySelector('#media-dialog');
if (typeof dialog?.showModal === 'function') {
  const title = dialog.querySelector('#media-title');
  const content = dialog.querySelector('#media-content');
  const close = dialog.querySelector('.dialog-close');
  let opener;
  let media;

  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-photo], a[data-video]');
    if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    opener = link;
    const video = link.hasAttribute('data-video');
    title.textContent = video ? 'Видеоэкскурсия по стационару' : link.dataset.photo;

    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    status.textContent = video ? 'Загружается видео…' : 'Загружается изображение…';
    const original = document.createElement('a');
    original.className = 'text-link media-original';
    original.href = link.href;
    original.textContent = video ? 'Открыть видео отдельным файлом' : 'Открыть изображение в полном размере';
    original.target = '_blank';
    original.rel = 'noopener';

    media = document.createElement(video ? 'video' : 'img');
    media.hidden = !video;
    const thumbnail = link.querySelector('img');
    if (video) {
      media.controls = true;
      media.playsInline = true;
      media.preload = 'metadata';
      media.poster = thumbnail.src;
      media.width = Number(thumbnail.getAttribute('width'));
      media.height = Number(thumbnail.getAttribute('height'));
      media.setAttribute('aria-label', title.textContent);
    } else {
      media.alt = title.textContent;
      media.decoding = 'async';
      media.width = thumbnail.width || 1;
      media.height = thumbnail.height || 1;
    }
    const current = media;
    current.addEventListener(video ? 'loadedmetadata' : 'load', () => {
      if (media !== current) return;
      if (!video) {
        current.width = current.naturalWidth;
        current.height = current.naturalHeight;
      } else {
        current.width = current.videoWidth;
        current.height = current.videoHeight;
      }
      status.hidden = true;
      current.hidden = false;
    }, { once: true });
    current.addEventListener('error', () => {
      if (media !== current) return;
      current.hidden = true;
      status.hidden = false;
      status.textContent = video
        ? 'Не удалось воспроизвести видео в браузере. Попробуйте открыть видео отдельным файлом.'
        : 'Не удалось загрузить изображение. Попробуйте открыть оригинал.';
    }, { once: true });

    content.replaceChildren(status, current, original);
    dialog.showModal();
    close.focus();
    current.src = video && link.dataset.video ? link.dataset.video : link.href;
    if (video) current.play().catch(() => {});
  });

  close.addEventListener('click', () => dialog.close());
  let backdropPressed = false;
  dialog.addEventListener('pointerdown', event => { backdropPressed = event.target === dialog; });
  dialog.addEventListener('click', event => {
    if (backdropPressed && event.target === dialog) dialog.close();
    backdropPressed = false;
  });
  dialog.addEventListener('close', () => {
    if (media instanceof HTMLVideoElement) {
      media.pause();
      media.removeAttribute('src');
      media.load();
    }
    media = undefined;
    content.replaceChildren();
    opener?.focus({ preventScroll: true });
  });
}
