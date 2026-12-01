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

function mountDocument(template, status, image, original, content) {
  const viewer = template.content.cloneNode(true);
  const stage = viewer.querySelector('.document-stage');
  const tools = viewer.querySelector('.document-tools');
  const decrease = tools.querySelector('[data-zoom="out"]');
  const reset = tools.querySelector('[data-zoom="reset"]');
  const increase = tools.querySelector('[data-zoom="in"]');
  const announcement = tools.querySelector('[role="status"]');
  const fit = 100;
  const maximum = 200;
  const step = 25;
  let zoom = fit;

  stage.append(status, image);
  content.replaceChildren(viewer, original);

  const sizeImage = () => {
    const style = getComputedStyle(stage);
    const width = stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const height = stage.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    const bestFit = Math.max(1, Math.min(width, height * image.naturalWidth / image.naturalHeight));
    const previousWidth = image.offsetWidth;
    const previousHeight = image.offsetHeight;
    const x = previousWidth ? (stage.scrollLeft + stage.clientWidth / 2 - image.offsetLeft) / previousWidth : .5;
    const y = previousHeight && stage.scrollTop ? stage.scrollTop / previousHeight : 0;
    image.style.width = `${Math.floor(bestFit * zoom / fit)}px`;
    stage.scrollLeft = image.offsetLeft + x * image.offsetWidth - stage.clientWidth / 2;
    stage.scrollTop = y * image.offsetHeight;
  };
  const observer = new ResizeObserver(sizeImage);
  const updateButtons = () => {
    decrease.setAttribute('aria-disabled', String(zoom === fit));
    reset.setAttribute('aria-disabled', String(zoom === fit));
    increase.setAttribute('aria-disabled', String(zoom === maximum));
    reset.firstElementChild.textContent = `${zoom} %`;
  };
  tools.addEventListener('click', event => {
    const control = event.target.closest('[data-zoom]');
    if (!control || control.getAttribute('aria-disabled') === 'true') return;
    zoom = control === reset ? fit : zoom + (control === increase ? step : -step);
    sizeImage();
    if (zoom === fit) stage.scrollTo(0, 0);
    updateButtons();
    announcement.textContent = `Масштаб: ${zoom} %`;
  });
  return {
    ready() {
      tools.hidden = false;
      updateButtons();
      sizeImage();
      observer.observe(stage);
    },
    stop() { observer.disconnect(); },
  };
}

const dialog = document.querySelector('#media-dialog');
if (typeof dialog?.showModal === 'function') {
  const title = dialog.querySelector('#media-title');
  const content = dialog.querySelector('#media-content');
  const close = dialog.querySelector('.dialog-close');
  const documentTemplate = dialog.querySelector('#document-viewer');
  let opener;
  let media;
  let documentView;

  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-photo], a[data-video]');
    if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    opener = link;
    const video = link.hasAttribute('data-video');
    const isDocument = documentTemplate && link.hasAttribute('data-document');
    dialog.classList.toggle('is-document', Boolean(isDocument));
    title.textContent = video ? 'Видеоэкскурсия по стационару' : link.dataset.photo;

    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    status.textContent = video ? 'Загружается видео…' : 'Загружается изображение…';
    const original = document.createElement('a');
    original.className = 'text-link media-original';
    original.href = link.href;
    original.textContent = video ? 'Открыть видео отдельным файлом'
      : isDocument ? 'Открыть исходный скан' : 'Открыть изображение в полном размере';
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
      documentView?.ready();
    }, { once: true });
    current.addEventListener('error', () => {
      if (media !== current) return;
      current.hidden = true;
      status.hidden = false;
      status.textContent = video
        ? 'Не удалось воспроизвести видео в браузере. Попробуйте открыть исходный файл.'
        : 'Не удалось загрузить изображение. Попробуйте открыть оригинал.';
    }, { once: true });

    if (isDocument) documentView = mountDocument(documentTemplate, status, current, original, content);
    else content.replaceChildren(status, current, original);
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
    documentView?.stop();
    documentView = undefined;
    media = undefined;
    dialog.classList.remove('is-document');
    content.replaceChildren();
    opener?.focus({ preventScroll: true });
  });
}
