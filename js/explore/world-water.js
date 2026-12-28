// One continuous water field, sampled in world coordinates across all biomes.
export function preloadWorldWater(scene) {
  for(let x=0;x<21;x++) for(let y=0;y<7;y++)
    scene.load.image(`ocean-${x}-${y}`,`assets/explore/world-water/${x}-${y}.png`);
}
export function createWorldWater(scene) {
  const tiles=new Map();
  const update=(wx,wy)=>{
    const wanted=new Set(),cx=Math.floor((wx+1440)/480),cy=Math.floor(wy/270);
    for(let x=Math.max(0,cx-2);x<=Math.min(20,cx+2);x++)
      for(let y=Math.max(0,cy-2);y<=Math.min(6,cy+2);y++){
        const key=x+'-'+y;wanted.add(key);
        if(!tiles.has(key))tiles.set(key,scene.add.image(-1440+x*480,y*270,'ocean-'+key).setOrigin(0).setDepth(-40));
      }
    for(const [key,img] of tiles)if(!wanted.has(key)){img.destroy();tiles.delete(key);}
  };
  return {update,destroy(){for(const img of tiles.values())img.destroy();tiles.clear();}};
}
