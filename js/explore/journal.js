import { JOURNAL_STICKERS, createJournalDecorations } from './journal-stickers.js';

export function createJournal({ sharks, order, profiles = {}, discoveries, pause, resume, onOpenShark }) {
  let storage;
  try { storage = window.localStorage; } catch {}
  const decorations = createJournalDecorations(storage);
  let decorating = false;
  let selected = -1;
  const dialog = document.createElement('dialog');
  dialog.className = 'explore-journal';
  dialog.setAttribute('aria-labelledby', 'explore-journal-title');
  const confirm = document.createElement('dialog');
  confirm.className = 'explore-journal-confirm';
  confirm.setAttribute('aria-labelledby', 'explore-reset-title');
  document.body.append(dialog, confirm);
  let page = 'cover';
  let pendingShark = null;
  let returnFocus = null;
  let destroyed = false;
  let opening = false;
  let animationTimer;
  let featuredIndex = 0;
  const favoritesKey = 'sharkExplore:journalFavorites:v1';
  let favorites = new Set();
  try { favorites = new Set(JSON.parse(storage?.getItem(favoritesKey) || '[]')); } catch {}
  const saveFavorites = () => { try { storage?.setItem(favoritesKey, JSON.stringify([...favorites])); } catch {} };
  const node = (tag, text, className) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (className) el.className = className;
    return el;
  };
  const button = (label, action) => {
    const el = node('button', label);
    el.type = 'button';
    el.onclick = action;
    return el;
  };
  const changePage = destination => {
    if (opening || page === destination) return;
    opening = true;
    dialog.classList.add(destination === 'inside' ? 'is-opening' : 'is-closing');
    const finish = () => {
      page = destination;
      decorating = false;
      selected = -1;
      opening = false;
      dialog.classList.remove('is-opening', 'is-closing');
      render();
      dialog.querySelector('.explore-journal-book button, .explore-journal-tabs button')?.focus({ preventScroll: true });
    };
    animationTimer = setTimeout(finish, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 480);
  };
  const addTabs = surface => {
    const tabs = node('nav', null, 'explore-journal-tabs');
    tabs.setAttribute('aria-label', 'Journal tabs');
    tabs.append(
      button(page === 'cover' ? 'open' : 'cover', () => changePage(page === 'cover' ? 'inside' : 'cover')),
      button('decor', () => { decorating = !decorating; selected = -1; render(); }),
      button('close', () => dialog.close())
    );
    surface.append(tabs);
  };
  const addOrnaments = (surface, names) => {
    const strip = node('div', null, 'explore-journal-ornaments');
    strip.setAttribute('aria-hidden', 'true');
    names.forEach(name => {
      const sticker = JOURNAL_STICKERS.find(item => item.name === name);
      if (!sticker) return;
      const image = node('img');
      image.src = sticker.src;
      image.alt = '';
      strip.append(image);
    });
    surface.append(strip);
  };
  const addDecorations = (surface, pageName) => {
    const layer = node('div', null, 'explore-journal-decoration-layer');
    decorations.get(pageName).forEach((sticker, index) => {
      const image = node('img');
      image.src = JOURNAL_STICKERS[sticker.index].src;
      image.alt = '';
      image.style.left = sticker.x + '%';
      image.style.top = sticker.y + '%';
      if (decorating) {
        image.classList.toggle('is-selected', index === selected);
        image.tabIndex = 0;
        image.setAttribute('role', 'button');
        image.setAttribute('aria-label', 'Select ' + JOURNAL_STICKERS[sticker.index].name);
        image.onpointerdown = event => {
          event.preventDefault();
          selected = index;
          image.setPointerCapture(event.pointerId);
          const move = e => {
            const rect = layer.getBoundingClientRect();
            const x = Math.max(5, Math.min(95, (e.clientX - rect.left) / rect.width * 100));
            const y = Math.max(5, Math.min(95, (e.clientY - rect.top) / rect.height * 100));
            image.style.left = x + '%'; image.style.top = y + '%';
            decorations.move(pageName, index, x, y);
          };
          image.onpointermove = move;
          image.onpointerup = image.onpointercancel = () => {
            image.onpointermove = null;
            render();
          };
        };
        image.onkeydown = event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault(); selected = index;
            layer.querySelectorAll('img').forEach((el, i) => el.classList.toggle('is-selected', i === index));
            const remove = dialog.querySelector('[data-remove-sticker]');
            if (remove) remove.disabled = false;
          } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
            event.preventDefault(); selected = index;
            const x = Math.max(5, Math.min(95, parseFloat(image.style.left) + (event.key === 'ArrowLeft' ? -2 : event.key === 'ArrowRight' ? 2 : 0)));
            const y = Math.max(5, Math.min(95, parseFloat(image.style.top) + (event.key === 'ArrowUp' ? -2 : event.key === 'ArrowDown' ? 2 : 0)));
            decorations.move(pageName, index, x, y);
            image.style.left = x + '%'; image.style.top = y + '%';
            layer.querySelectorAll('img').forEach((el, i) => el.classList.toggle('is-selected', i === index));
            const remove = dialog.querySelector('[data-remove-sticker]');
            if (remove) remove.disabled = false;
          }
        };
      }
      layer.append(image);
    });
    surface.append(layer);
  };
  const addTools = pageName => {
    const tools = node('section', null, 'explore-journal-sticker-tools');
    if (!decorating) {
      tools.append(button('DECORATE', () => { decorating = true; selected = -1; render(); }));
      return tools;
    }
    tools.append(node('p', 'Choose a sticker, then drag it into place.'));
    const choices = node('div', null, 'explore-journal-sticker-grid');
    JOURNAL_STICKERS.forEach((sticker, index) => {
      const choice = button(sticker.name, () => {
        decorations.add(pageName, index);
        selected = decorations.get(pageName).length - 1;
        render();
      });
      choice.disabled = decorations.get(pageName).length >= 12;
      const image = node('img'); image.src = sticker.src; image.alt = '';
      choice.prepend(image); choices.append(choice);
    });
    tools.append(choices, button('REMOVE SELECTED', () => {
      if (selected >= 0) decorations.remove(pageName, selected);
      selected = -1; render();
    }), button('DONE', () => { decorating = false; selected = -1; render(); }));
    const remove = tools.querySelectorAll('button')[JOURNAL_STICKERS.length];
    remove.dataset.removeSticker = '';
    remove.disabled = selected < 0;
    return tools;
  };
  const renderSpread = (found, saved) => {
    const known = order.filter(id => found.has(id) || saved.has(id));
    featuredIndex = Math.min(featuredIndex, Math.max(0, known.length - 1));
    const id = known[featuredIndex];
    const shark = id ? sharks[id] : sharks.whale;
    const profile = profiles[id];
    const stage = node('section', null, 'explore-journal-scene');
    stage.setAttribute('aria-label', 'Open shark journal');
    // Positions follow the supplied spread reference at 777 × 504.
    const place = (el, x, y, w, h) => {
      Object.assign(el.style, { left: (x / 777 * 100) + '%', top: (y / 504 * 100) + '%',
        width: (w / 777 * 100) + '%', height: (h / 504 * 100) + '%' });
      stage.append(el);
      return el;
    };
    const box = (cls, x, y, w, h, text) => place(node('div', text, cls), x, y, w, h);
    box('journal-scene-book journal-scene-book-left', 13, 24, 363, 448);
    box('journal-scene-book journal-scene-book-right', 385, 24, 337, 448);
    box('journal-scene-paper journal-scene-paper-left', 64, 29, 312, 432);
    box('journal-scene-paper journal-scene-paper-right', 385, 31, 325, 430);
    box('journal-scene-dots', 74, 49, 137, 159);
    box('journal-scene-photo-frame', 137, 127, 145, 155);
    const portrait = node('img', null, 'journal-scene-shark');
    portrait.src = shark?.image || 'assets/shark-whale.png';
    portrait.alt = shark?.name || 'Undiscovered shark';
    if (!shark) portrait.classList.add('is-unknown');
    place(portrait, 157, 152, 105, 117);
    box('journal-scene-nickname', 192, 114, 104, 18, shark?.nickname?.toLowerCase() || 'undiscovered');
    box('journal-scene-name', 150, 287, 139, 22, shark?.name.toUpperCase() || 'SHARK JOURNAL');
    const paper = node('img', null, 'journal-scene-note-paper');
    paper.src = 'assets/explore/journal-layers/228-1483.png'; paper.alt = '';
    place(paper, 69, 323, 126, 109);
    box('journal-scene-about', 82, 349, 105, 75, shark?.about || 'Swim through the ocean to discover sharks.');
    box('journal-scene-fact', 208, 323, 118, 109,
      shark ? (id === 'whale' ? 'Despite their great size, whale sharks pose no danger to humans.' : shark.found) : 'Discover a shark to fill this page.');
    box('journal-scene-fact-title', 220, 332, 101, 15, shark?.name.toUpperCase() || 'FIELD NOTE');
    for (const [file,x,y,w,h] of [
      ['228-962.svg',270,245,35,35], ['228-972.svg',113,253,59,40],
      ['228-1496.svg',296,315,41,34], ['228-1500.svg',194,405,42,32],
      ['228-1531.svg',526,52,36,25], ['228-1533.svg',467,79,49,37],
      ['228-1539.svg',499,356,36,34]
    ]) {
      const art = node('img', null, 'journal-scene-art');
      art.src = 'assets/explore/journal-layers/' + file; art.alt = '';
      place(art,x,y,w,h);
    }
    const star = box('journal-scene-star', 122, 111, 40, 40);
    star.setAttribute('aria-hidden', 'true');
    const snapshot = box('journal-scene-snapshot', 525, 42, 151, 147);
    const snapImage = node('img');
    snapImage.src = shark?.image || 'assets/shark-whale.png'; snapImage.alt = '';
    const photo = node('div', null, 'journal-scene-snapshot-photo');
    photo.append(snapImage);
    snapshot.append(photo, node('small', 'time stamp: 00:00 · date: xx/xx/xxxx'));
    const clip = box('journal-scene-clip', 635, 12, 18, 64);
    clip.setAttribute('aria-hidden', 'true');
    box('journal-scene-caption', 428, 125, 74, 32, shark ? 'the cutest thing ever?' : 'keep exploring');
    box('journal-scene-seal', 504, 160, 49, 46, 'SEAL OF APPROVAL');
    box('journal-scene-fact-text', 579, 214, 99, 32,
      shark?.id === 'whale' ? 'they reach up to 60 feet !!' : shark?.nickname || '');
    box('journal-scene-weight', 429, 248, 119, 40,
      shark?.id === 'whale' ? 'they weigh around 20.6 tons !!' : shark?.found || '');
    const envelope = box('journal-scene-envelope', 434, 305, 171, 98);
    envelope.setAttribute('aria-hidden', 'true');
    const bow = node('span', null, 'journal-scene-envelope-bow');
    bow.append(node('i'));
    envelope.append(bow);
    box('journal-scene-lines', 615, 302, 75, 101, 'what i learnt :');
    const rings = box('journal-scene-rings', 348, 92, 62, 313);
    for (let i = 0; i < 14; i++) rings.append(node('i'));
    const tabs = node('nav', null, 'journal-scene-tabs');
    tabs.setAttribute('aria-label', 'Journal controls');
    const next = button('next', () => { if (known.length) featuredIndex = (featuredIndex + 1) % known.length; render(); });
    next.disabled = known.length < 2;
    const fav = button(favorites.has(id) ? 'fav ♥' : 'fav', () => {
      if (favorites.has(id)) favorites.delete(id); else favorites.add(id);
      saveFavorites(); render();
    });
    fav.disabled = !id;
    if (!id) {
      const notice = node('span', 'Reference preview. Discover a shark to fill your journal.', 'journal-scene-sr-only');
      notice.setAttribute('role', 'status'); stage.append(notice);
    }
    fav.setAttribute('aria-pressed', String(favorites.has(id)));
    tabs.append(next, fav, button('close', () => dialog.close()));
    place(tabs, 703, 65, 65, 115);
    const actions = node('div', null, 'journal-scene-actions');
    if (id) actions.append(button('SHARK DETAILS', () => { pendingShark = id; dialog.close(); }));
    actions.append(button('COVER', () => changePage('cover')), button('DECORATE', () => { decorating = !decorating; selected = -1; render(); }));
    const collection = node('details', null, 'explore-journal-collection');
    collection.append(node('summary', 'COLLECTION'));
    for (const sharkId of order) {
      const knownShark = found.has(sharkId) || saved.has(sharkId);
      const item = button(knownShark ? sharks[sharkId].name : 'Undiscovered', () => {
        featuredIndex = known.indexOf(sharkId); render();
      });
      item.disabled = !knownShark;
      collection.append(item);
    }
    collection.append(button('RESET JOURNAL', () => {
      const title = node('h2', 'Reset your journal?');
      title.id = 'explore-reset-title';
      const cancel = button('CANCEL', () => confirm.close());
      confirm.replaceChildren(title, node('p', 'This clears your encountered sharks and saved entries.'),
        cancel, button('RESET', () => { discoveries.reset(); decorations.reset(); favorites.clear(); saveFavorites(); confirm.close(); render(); }));
      confirm.showModal(); cancel.focus();
    }));
    actions.append(collection);
    const tools = node('details', null, 'journal-scene-tools');
    tools.append(node('summary', 'tools'), actions);
    tabs.append(tools);
    addDecorations(stage, 'inside');
    return stage;
  };
  const render = () => {
    dialog.replaceChildren();
    dialog.removeAttribute('aria-labelledby');
    dialog.setAttribute('aria-label', 'Discovery journal');
    const found = discoveries.encountered;
    const saved = discoveries.saved;
    const count = order.filter(id => found.has(id)).length;
    if (page === 'cover') {
      const cover = node('section', null, 'explore-journal-cover');
      const book = node('div', null, 'explore-journal-book');
      const front = button('', () => changePage('inside'));
      front.className = 'explore-journal-front';
      front.setAttribute('aria-label', 'Open shark journal');
      const coverArt = node('span', null, 'explore-journal-cover-art');
      coverArt.setAttribute('aria-hidden', 'true');
      const asset = (kind, number, className) => {
        const image = node('img', null, className);
        image.src = `assets/explore/figma-export/228-1581/${kind}-${number}.${kind === 'vector' ? 'svg' : 'png'}`;
        image.alt = '';
        return image;
      };
      coverArt.append(node('span', null, 'explore-book-spine'), node('span', null, 'explore-book-band'));
      coverArt.append(asset('vector', 3, 'explore-book-dots-left'), asset('vector', 3, 'explore-book-dots-right'),
        asset('vector', 4, 'explore-book-crest'), node('span', 'SHARK JOURNAL', 'explore-book-title'),
        asset('image', 2, 'explore-book-bow'), asset('image', 3, 'explore-book-flower'),
        asset('image', 5, 'explore-book-clover-top'), asset('image', 5, 'explore-book-clover-bottom'));
      for (let i = 0; i < 3; i++) coverArt.append(asset('image', 10, 'explore-book-berry explore-book-berry-' + i));
      front.append(coverArt);
      book.append(front);
      addDecorations(book, 'cover');
      addTabs(book);
      cover.append(book);
      if (decorating) cover.append(addTools('cover'));
      else {
        const decor = button('DECORATE', () => { decorating = true; selected = -1; render(); });
        decor.className = 'explore-journal-decor-action';
        cover.append(decor);
      }
      dialog.append(cover);
      cover.setAttribute('aria-label', 'Discovery journal cover');
      cover.querySelector('.explore-journal-front').setAttribute('aria-describedby', 'explore-journal-progress');
      const progress = node('span', `Found ${count} of ${order.length} sharks`, 'explore-journal-cover-progress');
      progress.id = 'explore-journal-progress';
      cover.append(progress);
      return;
    }
    dialog.append(renderSpread(found, saved));
    if (decorating) dialog.append(addTools('inside'));
    return;
  };
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  confirm.addEventListener('click', event => { if (event.target === confirm) confirm.close(); });
  dialog.addEventListener('close', () => {
    clearTimeout(animationTimer);
    opening = false;
    dialog.classList.remove('is-opening', 'is-closing');
    if (destroyed) return;
    if (pendingShark) {
      const id = pendingShark;
      pendingShark = null;
      onOpenShark(id);
      return;
    }
    resume();
    returnFocus?.focus({ preventScroll: true });
  });
  return {
    open() {
      if (dialog.open || destroyed) return;
      returnFocus = document.activeElement;
      page = 'cover';
      featuredIndex = 0;
      decorating = false;
      selected = -1;
      render();
      pause();
      dialog.showModal();
    },
    destroy() {
      destroyed = true;
      clearTimeout(animationTimer);
      if (confirm.open) confirm.close();
      if (dialog.open) dialog.close();
      confirm.remove();
      dialog.remove();
    }
  };
}
