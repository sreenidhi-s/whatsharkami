import { createAmbientFish } from './ambient-fish.js';

// Native-resolution layers prepared from the supplied Tiled maps.
const REGIONS = {
  'kelp-forest': [['surface',-30],['floor',-15],['distant',-20],['landmark',-17],['foreground',-6]],
  'deep-sea': [['surface',-30],['floor',-22],['particles',-18],['distant',-20],['foreground',-6]],
  arctic: [['surface',-30],['distant',-20]]
};

export function preloadRegionalScenes(scene) {
  for (const [id,layers] of Object.entries(REGIONS)) for (const [name] of layers)
    scene.load.image(id+'-native-'+name, 'assets/explore/regions/'+id+'/'+name+'-world.png');
}

export function createRegionalScene(scene,zone) {
  const {x,y}=zone.worldPosition;
  const images=REGIONS[zone.id].map(([name,depth])=>
    scene.add.image(x,y,zone.id+'-native-'+name).setOrigin(0).setDepth(depth));
  const fish=createAmbientFish(scene,zone,zone.id==='arctic'?3:6);
  return {
    update(wx,wy,time=0) { fish.update(time); },
    // These layers are scenery; preserve the existing open-water movement bounds.
    floorAt:()=>zone.height-scene.settings.floorDepth,
    destroy(){images.forEach(image=>image.destroy());fish.destroy();}
  };
}
