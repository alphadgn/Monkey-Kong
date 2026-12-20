// Draw the supplied WebP as a sprite on the finished static scene, once per course.
// Keep the black enamel inside the mark. The outer mask trims the black page
// around its roof and wheels on surfaces where the artwork should show through.
const silhouette = 'M242 295 L270 245 647 44 Q673 29 701 46 L1079 240 Q1115 309 1038 308 '+
  'Q1111 348 1061 478 Q1036 650 939 654 Q893 688 912 807 Q927 918 835 988 '+
  'C902 1159 621 1225 617 1037 L479 1037 C467 1224 186 1160 261 987 '+
  'Q148 873 164 737 Q173 702 264 601 Q197 543 282 441 L330 305 Z';
function stamp(g,crest,x,y,size){
  g.save();g.translate(x,y);
  const scale=size/1080;
  g.scale(scale,scale);g.translate(-626,-594);
  g.clip(new Path2D(silhouette));
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  g.drawImage(crest,0,0);
  // Keep the fine metallic lines legible when the cabinet scales down on phones.
  g.globalCompositeOperation='screen';
  g.globalAlpha=.74;
  g.drawImage(crest,0,0);
  g.restore();
}
function circle(g,x,y,r,fill){
  g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=fill;g.fill();
}
function metal(g,top,bottom){
  const gold=g.createLinearGradient(0,top,0,bottom);
  for(const [p,c] of [[0,'#ffffd2'],[.24,'#ffc74c'],[.48,'#a85711'],[.7,'#ffdf69'],[1,'#b56918']])gold.addColorStop(p,c);
  return gold;
}
export function paintEmblems(g,crest){
  g.save();
  // Fixed pixel positions in the 1056 x 1408 illustration, independent of DPR.
  g.setTransform(1,0,0,1,0,0);
  // Keep the moon's original rim and halo visible around the crest.
  const glow=g.createRadialGradient(152,283,0,152,283,58);
  glow.addColorStop(0,'#69ebff');glow.addColorStop(.76,'#8efbff');glow.addColorStop(1,'#8bfaff00');
  circle(g,152,283,58,glow);
  stamp(g,crest,152,283,99);
  // The flag follows the two folds between the mast and the trailing edge.
  const cloth=g.createLinearGradient(820,208,893,220);
  cloth.addColorStop(0,'#912264');cloth.addColorStop(.35,'#4b0e46');
  cloth.addColorStop(.72,'#75134e');cloth.addColorStop(1,'#ac165b');
  g.fillStyle=cloth;
  g.fill(new Path2D('M823 193 C844 192 864 205 891 202 L885 224 L892 246 C867 249 847 239 822 241 Z'));
  stamp(g,crest,856,221,48);
  // The clubhouse crest clears the animated two-line sign below it.
  g.fillStyle='#280f16';
  g.fill(new Path2D('M514 183 L538 169 L562 182 L555 204 L520 207 Z'));
  stamp(g,crest,538,185,41);
  // Necklace medallion, suspended from the original gold chain.
  circle(g,705,406,28,'#0d091a');circle(g,705,405,26.5,metal(g,378,432));
  circle(g,705,405,23.6,'#040104');
  stamp(g,crest,705,405,43);
  // Brass lock plate on the lower-right treasure chest.
  g.save();g.translate(960,1344);g.transform(1,-.13,0,1,0,0);
  const plate=new Path2D('M-40 -29 L-29 -39 H29 L40 -28 V27 L29 39 H-29 L-40 28 Z');
  g.strokeStyle='#310c23';g.lineWidth=6;g.stroke(plate);
  g.fillStyle='#0b0612';g.fill(plate);
  g.strokeStyle=metal(g,-39,39);g.lineWidth=2.4;g.stroke(plate);
  for(const x of [-32,32])for(const y of [-25,25])circle(g,x,y,2,'#ffda65');
  stamp(g,crest,0,0,70);
  g.restore();
  g.restore();
}
