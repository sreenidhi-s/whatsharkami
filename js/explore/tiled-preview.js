import { loadTiledScene } from './tiled-canvas.js';
const canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d');
const keys = new Set();
let scene, zoom = 1, cx = 1152, cy = 648;
// The authored infinite map extends well beyond its nominal 30 × 20 tiles.
// Include the side scenery when fitting the complete composition.
function artworkBounds() {
  let left=0, top=0, right=2304, bottom=1296;
  for (const layer of scene?.map.layers || []) for (const o of layer.objects || []) {
    const a=o.rotation*Math.PI/180, c=Math.cos(a), s=Math.sin(a);
    for (const [dx,dy] of [[0,0],[o.width,0],[0,-o.height],[o.width,-o.height]]) {
      const x=o.x+dx*c-dy*s+layer.x, y=o.y+dx*s+dy*c+layer.y;
      left=Math.min(left,x); right=Math.max(right,x);
      top=Math.min(top,y); bottom=Math.max(bottom,y);
    }
  }
  return {left,top,right,bottom};
}
function resize() {
  canvas.width = Math.round(canvas.clientWidth);
  canvas.height = Math.round(canvas.clientHeight);
}
function fit() {
  const {left,top,right,bottom}=artworkBounds();
  cx=(left+right)/2; cy=(top+bottom)/2;
  zoom=Math.min(canvas.width/(right-left),canvas.height/(bottom-top));
}
window.addEventListener('resize', () => { resize(); fit(); });
window.addEventListener('keydown', e => {
  if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD','Equal','Minus'].includes(e.code)) {
    e.preventDefault(); keys.add(e.code);
  }
});
window.addEventListener('keyup', e => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());
document.querySelector('#fit').onclick = fit;
document.querySelector('#detail').onclick = () => { zoom = 1; };
resize(); fit();
try { scene = await loadTiledScene('assets/explore/tiled/coral-reef/map.json'); fit(); }
catch (error) { document.querySelector('header span').textContent = error.message; }
function render() {
  const speed = 5 / zoom;
  cx += speed * (Number(keys.has('ArrowRight') || keys.has('KeyD')) - Number(keys.has('ArrowLeft') || keys.has('KeyA')));
  cy += speed * (Number(keys.has('ArrowDown') || keys.has('KeyS')) - Number(keys.has('ArrowUp') || keys.has('KeyW')));
  if (keys.has('Equal')) zoom = Math.min(4, zoom * 1.015);
  if (keys.has('Minus')) zoom = Math.max(.1, zoom / 1.015);
  ctx.setTransform(1,0,0,1,0,0); ctx.fillStyle = '#123653'; ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.translate(canvas.width / 2, canvas.height / 2); ctx.scale(zoom,zoom); ctx.translate(-cx,-cy);
  scene?.draw(ctx, { x:cx, y:cy });
  requestAnimationFrame(render);
}
requestAnimationFrame(render);
