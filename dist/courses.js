// Coordinates are in half-size cover pixels. Each pair of slopes shares a drop edge.
export const heightAt=(f,x)=>f.y+(x-f.a)*(f.z-f.y)/(f.b-f.a);
const lagoon=[[18,510,642,609],[18,467,512,543],[62,510,445,414],[18,467,317,350],[74,510,247,223]];
const sets=[
  // name, palette (bottom up), gold and cyan ladder centers, shelter, custom beam endpoints, breaks
  ['The Lagoon','ffbf15 22f797 00caff ff32e4 ff3cd3',[419,105,413,115],[270,178,328,243],[1,370],lagoon],
  ['Neon Pier','08dcff 9180ff ff467a ffb827 52ffa7',[403,113,405,131],[308,222,338,245],[2,140],
    [[18,510,646,614],[18,454,506,544],[74,510,446,418],[18,456,325,352],[80,510,247,223]]],
  ['Banana Run','ff48b9 ffd32b 6dff6a 238bff ad6eff',[442,91,437,105],[252,170,282,367],[0,140],
    [[18,510,642,614],[18,477,513,548],[49,510,444,422],[18,480,319,348],[65,510,247,223]]],
  ['High Tide','a77aff 31ffe2 ff9834 fc4b70 54ceff',[429,100,418,105],[304,234,326,246],[3,370],
    [[18,510,651,603],[18,466,502,545],[60,510,450,410],[18,470,313,361],[74,510,248,218]]],
  ['The Boardwalk','aaff41 26baff f065ff 01e3be ffaa23',[390,127,400,141],[275,194,318,248],[2,137],
    [[24,491,642,615],[24,429,515,541],[89,492,442,413],[24,439,322,351],[96,493,246,223]],[[0,151,205]]],
  ['Barrel Alley','ff6546 fb4fc8 ffcc12 7c82ff 29f6ff',[411,109,409,123],[307,217,288,370],[1,364],
    [[18,510,644,609],[18,460,515,539],[68,510,448,415],[18,459,317,349],[79,510,246,222]]],
  ['Skull Island','72ffad f17afe 66caff ffa729 ff635e',[427,107,410,123],[311,165,347,207],[0,396],
    [[18,510,647,612],[18,461,510,542],[70,510,448,418],[18,458,316,347],[79,510,247,223]],[[1,226,284],[2,214,271]]],
  ['The Switchback','ff88c5 80efff dbff48 9994ff ffbb38',[109,421,110,411],[241,322,211,294],[3,174],
    [[18,510,610,644],[68,510,545,513],[18,462,415,447],[65,510,351,319],[18,454,224,249]]],
  ['Midnight Marina','5ffbff 7576ff e45eff ffd649 66ffd5',[420,106,425,110],[300,185,361,230],[2,140],
    [[18,510,641,618],[18,461,511,543],[65,510,445,418],[18,460,322,347],[72,510,246,224]],[[0,137,228,48],[3,257,338,40]]],
  ['The Gauntlet','ff426b ffa339 fbf864 7fff65 28edff',[416,123,408,102],[269,205,335,251],[3,368],
    [[18,510,648,606],[18,456,509,546],[73,510,442,414],[18,461,318,354],[66,510,248,222]]],
  ['Clubhouse Heights','a187ff ff548c 4ffcd4 fdce36 ff94ff',[372,141,387,130],[258,197,316,237],[1,336],
    [[32,474,641,611],[32,410,511,543],[107,472,446,413],[32,425,322,352],[94,474,245,222]],[[2,222,277]]],
  ['The Final Ascent','ffda36 00ffd4 ff6955 c784ff ffed7a',[428,121,428,108],[334,183,365,228],[0,140],
    [[18,510,649,605],[18,469,507,548],[66,510,446,408],[18,471,314,354],[71,510,247,218]],[[1,216,305,42],[2,235,293],[3,261,331]]]
];
export const courseCount=sets.length;
export const courseName=level=>sets[(level-1)%courseCount][0];
export function bridge(f,t){
  const g=f.gap;
  if(!g?.width)return null;
  const travel=g.b-g.a-g.width;
  const a=g.a+travel*(.5-.5*Math.cos(t*2.2+f.a*.07));
  return {a,b:a+g.width};
}
export function supported(f,x,t){
  if(x<f.a||x>f.b)return false;
  if(!f.gap||x<=f.gap.a||x>=f.gap.b)return true;
  const cart=bridge(f,t);
  return !!cart&&x>=cart.a&&x<=cart.b;
}
export function course(level){
  const variant=(level-1)%courseCount;
  const [name,colors,outer,inside,shelter,rows,gaps=[]]=sets[variant];
  const palette=colors.split(' ');
  const floors=rows.map(([a,b,y,z],i)=>({a,b,y,z,color:'#'+palette[i]}));
  for(const [i,a,b,width] of gaps)floors[i].gap={a,b,width};
  const make=(x,i,kind)=>{
    const bottom=heightAt(floors[i],x);
    const top=kind==='refuge'?bottom-47:heightAt(floors[i+1],x);
    return {x,i,top,bottom,kind};
  };
  const ladders=outer.map((x,i)=>make(x,i,'outer'));
  inside.forEach((x,i)=>ladders.push(make(x,i,'inside')));
  ladders.push(make(shelter[1],shelter[0],'refuge'));
  const finish={kind:'finish',i:4,x:166,top:205,bottom:heightAt(floors[4],166)};
  const bananas=[];
  for(let i=0;i<4;i++){
    const exits=ladders.filter(l=>l.i===i);
    const places=[202,255,308,i%2?164:350,151,365,227,282,117,395,211,246,329,133,175,276,335,86,420,60];
    const chosen=[];
    const count=variant===2?5:3;
    for(const x of places){
      const f=floors[i];
      if(x<f.a+12||x>f.b-12||!supported(f,x,0)&&!f.gap?.width)continue;
      if(exits.every(l=>Math.abs(x-l.x)>=29)&&chosen.every(u=>Math.abs(x-u)>=40)){
        chosen.push(x);bananas.push({x,y:heightAt(f,x)-23,i});
        if(chosen.length===count)break;
      }
    }
  }
  const speed=115+104*(1-Math.exp(-(level-1)/6));
  const interval=4.25-2.5*(1-Math.exp(-(level-1)/6));
  return {floors,ladders,finish,bananas,speed,interval,variant,name,
    reverse:variant===7,heavy:[5,9,11].includes(variant),double:[9,11].includes(variant)};
}
