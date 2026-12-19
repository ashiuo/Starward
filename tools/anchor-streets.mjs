// Street and facade details are drawn over the tile layers in the preview.
export function drawStreetDetails(ctx) {
  ctx.save();
  ctx.fillStyle='#728489';
  for(const x of [23*16,47*16]){
    ctx.fillRect(x-2,0,2,800);ctx.fillRect(x+64,0,2,800);
    ctx.fillStyle='#b7a77c';
    for(let y=0;y<800;y+=24)ctx.fillRect(x+31,y,2,12);
    ctx.fillStyle='#728489';
  }
  for(const y of [16*16,33*16]){
    ctx.fillRect(0,y-2,1152,2);ctx.fillRect(0,y+64,1152,2);
    ctx.fillStyle='#b7a77c';
    for(let x=0;x<1152;x+=24)ctx.fillRect(x,y+31,12,2);
    ctx.fillStyle='#728489';
  }
  ctx.fillStyle='#aab8b5';
  for(const x of [23*16,47*16])for(const y of [16*16,33*16]){
    for(let n=0;n<6;n++){
      ctx.fillRect(x+4+n*10,y-12,6,9);
      ctx.fillRect(x+4+n*10,y+67,6,9);
      ctx.fillRect(x-12,y+4+n*10,9,6);
      ctx.fillRect(x+67,y+4+n*10,9,6);
    }
  }
  function label(text,x,y,angle=0){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.font='bold 8px monospace';
    ctx.textAlign='center';ctx.textBaseline='middle';
    const width=ctx.measureText(text).width+10;
    ctx.fillStyle='#28363d';ctx.fillRect(-width/2,-6,width,12);
    ctx.fillStyle='#bdc8c3';ctx.fillText(text,0,0);ctx.restore();
  }
  label('Market Street',560,16*16+32);
  label('Foundry Road',560,33*16+32);
  label('Port Avenue',23*16+32,115,-Math.PI/2);
  label('Dock Avenue',47*16+32,650,-Math.PI/2);
  ctx.restore();
}

export function drawFacadeDetails(ctx,places,layout) {
  ctx.save();
  for(const p of places){
    if(!p.properties.some(v=>v.name==='floors'&&v.value>0))continue;
    const {windows,sign,signY}=layout(p);
    for(const w of windows){
      ctx.fillStyle='#27383f';ctx.fillRect(w.x-1,w.y-1,7,6);
      ctx.fillStyle='#607d85';ctx.fillRect(w.x,w.y,5,4);
      ctx.fillStyle='#829b9b';ctx.fillRect(w.x,w.y,2,1);
    }
    if(sign){
      ctx.fillStyle='#24343a';ctx.fillRect(p.x+2,signY-1,p.width-4,8);
      ctx.fillStyle='#d6aa62';ctx.font='bold 6px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(sign.toUpperCase(),p.x+p.width/2,signY+3,p.width-8);
    }
  }
  ctx.restore();
}
