const root = 'assets/explore/figma-export/233-2423';
export const JOURNAL_STICKERS = [
  ['Bow', 14], ['Flower', 2], ['Strawberry', 12], ['Ladybug', 13],
  ['Butterfly', 11], ['Shell', 1], ['Turtle', 15], ['Button', 17], ['Ribbon', 16]
].map(([name, number]) => ({ name, src: `${root}/image-${number}.png` }));

export function createJournalDecorations(storage) {
  const key = 'sharkExplore:journalDecorations:v1';
  let pages = { cover: [], inside: [] };
  try {
    const saved = JSON.parse(storage?.getItem(key) || 'null');
    if (saved) for (const page of Object.keys(pages)) {
      if (Array.isArray(saved[page])) pages[page] = saved[page].filter(s =>
        Number.isInteger(s.index) && JOURNAL_STICKERS[s.index] && Number.isFinite(s.x) && Number.isFinite(s.y)
      ).slice(0, 12);
    }
  } catch {}
  const persist = () => { try { storage?.setItem(key, JSON.stringify(pages)); } catch {} };
  return {
    get(page) { return pages[page].map(s => ({ ...s })); },
    add(page, index) { if (JOURNAL_STICKERS[index] && pages[page].length < 12) { pages[page].push({ index, x: 50, y: 50 }); persist(); } },
    move(page, i, x, y) { if (pages[page][i]) { Object.assign(pages[page][i], { x, y }); persist(); } },
    remove(page, i) { pages[page].splice(i, 1); persist(); },
    reset() { pages = { cover: [], inside: [] }; persist(); }
  };
}
