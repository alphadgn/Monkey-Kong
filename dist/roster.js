// The index contains only player-supplied art and the original built-in portrait.
export const ORIGINAL=2931;
export function numberOf(text){
  const m=/^#?([0-9]{1,4})$/.exec(String(text).trim());
  return m?Number(m[1]):null;
}
export function fileNumber(name){
  if(name.startsWith('__MACOSX/')||name.includes('/__MACOSX/'))return null;
  const m=/^(?:(?:bored[ _-]*ape(?:[ _-]*yacht[ _-]*club)?|bayc)[ _-]*)?#?(\d{1,4})\.(?:png|jpe?g|webp)$/i.exec(name.split('/').pop());
  return m?Number(m[1]):null;
}
export function drawNumber(ids,last,random=Math.random){
  const available=ids.length>1?ids.filter(id=>id!==last):ids;
  return available[Math.floor(random()*available.length)]??null;
}
const maxFile=12*1024*1024;
async function bytes(file,at,n){
  if(!Number.isSafeInteger(at)||at<0||n<0||at+n>file.size)throw Error('Incomplete ZIP file');
  return new DataView(await file.slice(at,at+n).arrayBuffer());
}
const u16=(d,p)=>d.getUint16(p,true),u32=(d,p)=>d.getUint32(p,true);
function u64(d,p){
  const n=Number(d.getBigUint64(p,true));if(!Number.isSafeInteger(n))throw Error('Invalid ZIP offset');
  return n;
}
// Read just the directory, then stream each permitted member. Never extract file paths.
export async function zipEntries(file){
  const n=Math.min(file.size,65557),tail=await bytes(file,file.size-n,n);
  let p=n-22;while(p>=0&&u32(tail,p)!==0x06054b50)p--;
  if(p<0)throw Error('Choose a ZIP of numbered images.');
  let count=u16(tail,p+10),length=u32(tail,p+12),offset=u32(tail,p+16);
  if(offset===0xffffffff||count===65535||length===0xffffffff){
    const end=await bytes(file,file.size-n+p-20,20);
    const head=await bytes(file,u64(end,8),56);
    if(u32(end,0)!==0x07064b50||u32(head,0)!==0x06064b50)throw Error('Invalid ZIP64 directory');
    count=u64(head,32);length=u64(head,40);offset=u64(head,48);
  }
  if(count>50000||length>32*1024*1024)throw Error('Split the archive into smaller ZIP files.');
  const dir=await bytes(file,offset,length),decoder=new TextDecoder(),entries=[];
  for(let i=0,k=0;i<count;i++){
    if(u32(dir,k)!==0x02014b50)throw Error('Invalid ZIP directory');
    const flags=u16(dir,k+8),method=u16(dir,k+10),nameLen=u16(dir,k+28),extra=u16(dir,k+30);
    let size=u32(dir,k+20),raw=u32(dir,k+24),start=u32(dir,k+42);
    const name=decoder.decode(new Uint8Array(dir.buffer,k+46,nameLen)),id=fileNumber(name);
    const ext=k+46+nameLen;
    k=ext+extra+u16(dir,k+32);
    if(id===null||id===ORIGINAL||flags&1||![0,8].includes(method))continue;
    for(let q=ext;q+4<=ext+extra;q+=4+u16(dir,q+2)){
      if(u16(dir,q)!==1)continue;
      let a=q+4;
      if(raw===0xffffffff){raw=u64(dir,a);a+=8}
      if(size===0xffffffff){size=u64(dir,a);a+=8}
      if(start===0xffffffff)start=u64(dir,a);
      break;
    }
    if(!size||!raw||size>maxFile||raw>maxFile)continue;
    entries.push({id,async read(){
      const h=await bytes(file,start,30);
      const from=start+30+u16(h,26)+u16(h,28);
      if(u32(h,0)!==0x04034b50||from+size>file.size)throw Error('Invalid ZIP image');
      const block=file.slice(from,from+size);
      if(method===0)return block;
      const reader=block.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
      let length=0;const parts=[];
      while(true){
        const {done,value}=await reader.read();if(done)break;
        length+=value.length;if(length>raw){await reader.cancel();throw Error('Oversized image')}
        parts.push(value);
      }
      if(length!==raw)throw Error('Incomplete image');
      return new Blob(parts);
    }});
  }
  return entries;
}
export async function entriesFor(files,fallback){
  const all=new Map();
  for(const f of files){
    if(/\.zip$/i.test(f.name)){
      for(const entry of await zipEntries(f))all.set(entry.id,entry);
    }else{
      const id=fileNumber(f.name)??(files.length===1?fallback:null);
      if(id!==null&&id!==ORIGINAL&&f.size<=maxFile&&/\.(png|jpe?g|webp)$/i.test(f.name))
        all.set(id,{id,read:async()=>f});
    }
  }
  return [...all.values()];
}
export async function asImage(blob){
  const src=URL.createObjectURL(blob);
  try{
    const image=new Image();image.src=src;await image.decode();
    if(!image.naturalWidth)throw Error('Empty image');
    return image;
  }finally{URL.revokeObjectURL(src)}
}
async function portrait(blob){
  const first=await bytes(blob,0,12);
  const png=u32(first,0)===0x474e5089,jpeg=u16(first,0)===0xd8ff,webp=u32(first,0)===0x46464952&&u32(first,8)===0x50424557;
  if(!png&&!jpeg&&!webp)throw Error('Unsupported image');
  const image=await asImage(blob);
  const side=Math.min(image.naturalWidth,image.naturalHeight);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=420;
  canvas.getContext('2d').drawImage(image,(image.naturalWidth-side)/2,(image.naturalHeight-side)/2,side,side,0,0,420,420);
  image.src='';
  return new Promise((yes,no)=>canvas.toBlob(b=>b?yes(b):no(Error('Conversion failed')),'image/webp',.93));
}
function access(db,action){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('apes','readwrite');
    const request=action(tx.objectStore('apes'));
    tx.oncomplete=()=>resolve(request.result);
    tx.onabort=()=>reject(tx.error);
  });
}
export class Roster {
  constructor(original){
    this.original=original;this.keys=new Set([ORIGINAL]);this.temp=new Map();
    this.loaded=this.restore().catch(()=>{this.db=null});
  }
  async restore(){
    const db=await new Promise((yes,no)=>{
      const req=indexedDB.open('monkey-kong-art',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('apes');
      req.onsuccess=()=>yes(req.result);
      req.onerror=req.onblocked=()=>no(Error('Storage unavailable'));
    });
    const keys=await access(db,s=>s.getAllKeys());
    this.db=db;
    for(const id of keys)this.keys.add(id);
  }
  async get(id){
    if(id===ORIGINAL)return this.original;
    if(!this.keys.has(id))return null;
    const blob=this.temp.get(id)??await access(this.db,s=>s.get(id));
    return asImage(blob);
  }
  async add(files,fallback,progress){
    await this.loaded;
    const entries=await entriesFor(files,fallback);
    let done=0,count=0,last=null;
    for(const entry of entries){
      if(!progress(done++,entries.length))break;
      try{
        const id=entry.id,blob=await portrait(await entry.read());
        if(this.db)await access(this.db,s=>s.put(blob,id));
        else this.temp.set(id,blob);
        last=id;count++;this.keys.add(id);
      }catch(e){if(e.name==='QuotaExceededError')throw Error('Device storage is full. '+count+' saved.')}
    }
    return {count,last,skipped:done-count};
  }
}
