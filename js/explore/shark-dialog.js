export function createSharkDialog({ sharks, profiles, zones, discoveries, pause, resume, getCount, onMap }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'explore-shark-dialog';
  document.body.append(dialog);
  let returnFocus = null;
  let revision = 0;
  const element = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  const button = (label, action) => {
    const node = element('button', label);
    node.type = 'button';
    node.onclick = action;
    return node;
  };
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    revision++;
    resume();
    if (document.querySelector('.explore-map-dialog[open]')) return;
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    else document.querySelector('#explore-game canvas')?.focus({ preventScroll: true });
  });
  function open(id) {
    const shark = sharks[id];
    if (!shark || dialog.open) return;
    const current = ++revision;
    const profile = profiles[id];
    const zone = zones.find(item => item.sharks.includes(id));
    const isNew = discoveries.encounter(id);
    returnFocus = document.activeElement;
    dialog.replaceChildren();
    dialog.setAttribute('aria-labelledby', 'explore-shark-title');
    const heading = element('header', null, 'explore-dialog-heading');
    const title = element('h2', 'ABOUT THE SHARK');
    title.id = 'explore-shark-title';
    const close = button('×', () => dialog.close());
    close.setAttribute('aria-label', 'Close shark details');
    heading.append(title, close);
    const content = element('div', null, 'explore-dialog-content');
    const info = element('section', null, 'explore-dialog-info');
    info.append(element('h3', shark.name), element('p', shark.nickname));
    if (zone) info.append(element('p', zone.name, 'explore-zone-tag'));
    const traits = element('div', null, 'explore-dialog-traits');
    shark.traits.forEach(trait => traits.append(element('span', trait)));
    info.append(traits);
    const portrait = element('aside', null, 'explore-dialog-portrait');
    const image = element('img');
    image.src = shark.image;
    image.alt = shark.name;
    portrait.append(image);
    const bow = element('img', null, 'explore-dialog-bow');
    bow.src = 'assets/explore/figma-export/233-2423/image-14.png';
    bow.alt = '';
    portrait.append(bow);
    content.append(info, portrait);
    const fields = element('section', null, 'explore-dialog-fields');
    const field = (label, value) => {
      if (!value) return;
      const box = element('div', null, 'explore-dialog-field');
      box.append(element('h4', label), element('p', value));
      fields.append(box);
    };
    field('FOUND IN', shark.found);
    field('HOW COMMON', 'Count unavailable');
    field('DID YOU KNOW?', profile?.quickFact);
    field('QUOTE', profile?.quote);
    field('STRENGTH', profile?.strength);
    field('WEAKNESS', profile?.weakness);
    const about = element('section', null, 'explore-dialog-about');
    about.append(element('h4', 'ABOUT THE SHARK'), element('p', shark.about));
    const footer = element('footer', null, 'explore-dialog-actions');
    const save = button(discoveries.saved.has(id) ? 'SAVED TO JOURNAL' : 'SAVE TO JOURNAL', () => {
      discoveries.save(id);
      save.textContent = 'SAVED TO JOURNAL';
      save.disabled = true;
    });
    save.disabled = discoveries.saved.has(id);
    if (isNew) footer.append(element('span', 'NEW FIND!', 'explore-new-find'));
    footer.append(save, button('SEE ON MAP', () => {
      dialog.close();
      if (zone) onMap(zone.id);
    }), button('CLOSE', () => dialog.close()));
    dialog.append(heading, content, fields, about, footer);
    pause();
    dialog.showModal();
    close.focus();
    Promise.resolve().then(() => getCount?.(id)).then(count => {
      if (revision !== current || !dialog.open || !Number.isFinite(count) || count < 0) return;
      const countField = fields.querySelectorAll('.explore-dialog-field')[1]?.querySelector('p');
      if (countField) countField.textContent = `${count.toLocaleString()} users have this shark`;
    }).catch(() => {});
  }
  return { open, destroy() { if (dialog.open) dialog.close(); dialog.remove(); } };
}
