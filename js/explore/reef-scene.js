// The same native-pixel tile layers used by the authored coastal scenes.
export function preloadReef(scene) {
  for (const layer of ['water','distant','terrain','foreground'])
    for(let x=0;x<3;x++) for(let y=0;y<2;y++)
      scene.load.image(`reef-${layer}-${x}-${y}`,`assets/explore/coral-reef/${layer}/${x}-${y}.png`);
  scene.load.json('reef-meta','assets/explore/coral-reef/manifest.json');
}

export function createReefRenderer(scene,zone) {
  const meta=scene.cache.json.get('reef-meta'),tiles=new Map();
  const ox=zone.worldPosition.x,oy=zone.worldPosition.y;
  const floorAt=x=>{
    const f=Math.max(0,Math.min(meta.floor.length-1,x/meta.floorStep)),i=Math.floor(f);
    return meta.floor[i]*(1-f+i)+meta.floor[Math.min(i+1,meta.floor.length-1)]*(f-i);
  };
  const update=(worldX,worldY,time=0)=>{
    const lx=worldX-ox,ly=worldY-oy,wanted=new Set();
    for(let x=0;x<3;x++) for(let y=0;y<2;y++){
      if(Math.abs((x+.5)*480-lx)>960 || Math.abs((y+.5)*270-ly)>540)continue;
      const key=x+'-'+y;wanted.add(key);
      if(!tiles.has(key))tiles.set(key,['distant','terrain','foreground'].map((layer,i)=>
        scene.add.image(ox+x*480,oy+y*270,`reef-${layer}-${key}`).setOrigin(0).setDepth([-20,-5,8][i])));
    }
    for(const [key,objects] of tiles)if(!wanted.has(key)){objects.forEach(o=>o.destroy());tiles.delete(key);}
  };
  return {update,floorAt,destroy(){for(const objects of tiles.values())objects.forEach(o=>o.destroy());tiles.clear();}};
}
