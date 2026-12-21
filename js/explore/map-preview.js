export function createMapPreview({ zones, pause, resume, progress, discoveries, onTravel }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'explore-map-dialog';
  dialog.setAttribute('aria-label', 'Ocean region map');
  document.body.append(dialog);
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  let returnFocus;
  dialog.addEventListener('close', () => { resume(); returnFocus?.focus({ preventScroll: true }); });
  return {
    get isOpen() { return dialog.open; },
    open(id) {
      const title = document.createElement('h2');
      title.textContent = 'OCEAN MAP';
      const description = document.createElement('p');
      description.textContent = 'Visit regions by swimming to unlock fast travel.';
      const map = document.createElement('div');
      map.className = 'explore-map-grid';
      for (const zone of zones) {
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'explore-map-region';
        const visited = progress.visited.has(zone.id);
        const found = zone.sharks.filter(id => discoveries.encountered.has(id)).length;
        tile.textContent = `${zone.name} · ${found}/${zone.sharks.length} found · ${visited ? 'Visited' : 'Locked'}`;
        tile.disabled = !visited;
        tile.onclick = () => {
          const current = progress.location?.id;
          if (zone.id === current) return;
          const wipe = document.createElement('div');
          wipe.className = 'explore-travel-wipe';
          wipe.setAttribute('role', 'status');
          wipe.textContent = 'TRAVELLING…';
          document.body.append(wipe);
          dialog.close();
          onTravel(zone.id);
          setTimeout(() => wipe.remove(), 650);
        };
        const positions = {
          'eastern-pacific':[1,2],caribbean:[2,2],'open-blue':[3,2],
          'coral-reef':[4,2],'kelp-forest':[5,2],arctic:[3,1],'deep-sea':[3,3]
        };
        const [column,row] = positions[zone.id] || [1,1];
        tile.style.gridColumn=String(column);
        tile.style.gridRow=String(row);
        if (zone.id === id) {
          tile.classList.add('is-highlighted');
          tile.setAttribute('aria-label', `${zone.name}, highlighted, ${found} of ${zone.sharks.length} found, ${visited ? 'visited' : 'locked'}`);
        }
        map.append(tile);
      }
      const close = document.createElement('button');
      close.type = 'button';
      close.textContent = 'CLOSE';
      close.onclick = () => dialog.close();
      dialog.replaceChildren(title, description, map, close);
      returnFocus = document.activeElement;
      pause();
      dialog.showModal();
      close.focus();
    },
    destroy() { if (dialog.open) dialog.close(); dialog.remove(); }
  };
}
