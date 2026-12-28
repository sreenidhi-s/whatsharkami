// Small source-art fish, animated independently of the scenery layers.
export function preloadAmbientFish(scene) {
  for(let i=0;i<11;i++) scene.load.image('reef-fish-'+i,'assets/explore/tiled/coral-reef/fish-'+i+'.png');
}

export function createAmbientFish(scene,zone,count=8) {
  const {x,y}=zone.worldPosition;
  const fish=Array.from({length:count},(_,i)=>{
    const homeX=x+85+(i+.5)*(zone.width-170)/count;
    const homeY=y+105+(i*67%Math.max(1,zone.height-255));
    return {homeX,homeY,phase:i*1.73,sprite:scene.add.image(homeX,homeY,'reef-fish-'+i%11).setDepth(-3)};
  });
  return {
    update(time=0) {
      for(const {homeX,homeY,phase,sprite} of fish) {
        const t=time*.00055+phase;
        sprite.setPosition(Math.round(homeX+Math.sin(t)*24),Math.round(homeY+Math.sin(t*1.5)*4));
        sprite.setFlipX(Math.cos(t)<0);
      }
    },
    destroy(){fish.forEach(f=>f.sprite.destroy());}
  };
}
