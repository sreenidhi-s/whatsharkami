// Canvas renderer for normalized Tiled image/object layers. Coordinates use
// Tiled's orthogonal pixel space, including bottom-left tile-object anchors.
export async function loadTiledScene(url) {
  const base = new URL('.', new URL(url, location.href));
  const response = await fetch(url);
  if (!response.ok) throw new Error('Map unavailable: ' + url);
  const map = await response.json();
  const images = new Map();
  const names = new Set(map.layers.flatMap(layer =>
    layer.type === 'image' ? [layer.image] : (layer.objects || []).map(o => o.image)));
  await Promise.all([...names].map(name => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => { images.set(name, img); resolve(); };
    img.onerror = () => reject(new Error('Missing map image: ' + name));
    img.src = new URL(name, base).href;
  })));
  return createTiledPainter(map, images);
}

export function createTiledPainter(map, images) {
  const tinted = new Map();
  function texture(name, tint) {
    const img = images.get(name);
    if (!tint || tint.toLowerCase() === '#ffffff') return img;
    const key = name + tint;
    if (!tinted.has(key)) {
      const canvas = document.createElement('canvas');
      canvas.width = img.width; canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = tint; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(img, 0, 0);
      tinted.set(key, canvas);
    }
    return tinted.get(key);
  }
  const blends = { normal:'source-over', add:'lighter', multiply:'multiply', screen:'screen',
    overlay:'overlay', darken:'darken', lighten:'lighten', difference:'difference' };
  function draw(ctx, camera = { x:0, y:0 }) {
    ctx.imageSmoothingEnabled = false;
    for (const layer of map.layers) {
      if (!layer.visible || layer.type === 'empty') continue;
      ctx.save();
      ctx.globalAlpha = layer.opacity;
      ctx.globalCompositeOperation = blends[layer.blend] || 'source-over';
      // A factor of 1 keeps authored objects fixed in world space.
      ctx.translate(layer.x + camera.x * (1 - layer.parallaxx),
        layer.y + camera.y * (1 - layer.parallaxy));
      if (layer.type === 'image') {
        const img = texture(layer.image, layer.tint);
        ctx.drawImage(img, 0, 0);
      } else {
        const objects = layer.draworder === 'topdown'
          ? [...layer.objects].sort((a,b) => a.y - b.y) : layer.objects;
        for (const o of objects) {
          if (!o.visible) continue;
          const img = texture(o.image, layer.tint);
          ctx.save();
          ctx.translate(o.x, o.y);
          ctx.rotate(o.rotation * Math.PI / 180);
          // Flip around the centre of the tile's rectangle.
          ctx.translate(o.width / 2, -o.height / 2);
          if (o.flipD) ctx.transform(0, 1, 1, 0, 0, 0);
          ctx.scale(o.flipH ? -1 : 1, o.flipV ? -1 : 1);
          ctx.drawImage(img, -o.width / 2, -o.height / 2, o.width, o.height);
          ctx.restore();
        }
      }
      ctx.restore();
    }
  }
  return { map, draw };
}
