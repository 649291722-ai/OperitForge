const cap=(n,max)=>Math.max(0,Math.min(max,n));
exports.area=({screenResolution:r,screenDensity:d})=>{let m=/^(\d+)\s*[×xX*]\s*(\d+)$/.exec(String(r).trim());if(d>20)d/=160;if(!m||!(d>=.5&&d<=8))return null;let w=Math.floor(m[1]/d),h=Math.floor(m[2]/d);if(w<260||h<240)return null;return {w,h,x:w-102,y:h-138,top:24,mode:w>h?'land':'port'}};
exports.norm=(a,p)=>({x:cap(p.x/a.x,1),y:cap((p.y-a.top)/(a.y-a.top),1)});
exports.place=(a,p)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)?{x:Math.round(a.x*cap(p.x,1)),y:Math.round(a.top+(a.y-a.top)*cap(p.y,1))}:null;
exports.project=(a,x,y)=>exports.place(a,{x:x/282,y:(y-24)/696});
const file=()=>ToolPkg.getConfigDir('com.sparrow.pocket')+'/rest123.json';
async function read(){let f=file();if(!(await Tools.Files.exists(f)).exists)return {};let v=JSON.parse((await Tools.Files.read(f)).content);return {port:v.port,land:v.land}}
exports.restore=async a=>{let v=await read();return exports.place(a,v[a.mode]||v.port||v.land)};
exports.rest=async(s,a,now)=>{if(s.drag||s.walk||s.intro||s.flushing||now<s.nativeUntil||!Number.isFinite(s.x+s.y)){s.sample=null;return}let key=[a.w,a.h,s.x,s.y].join();if(s.sample!==key){s.sample=key;s.since=now}if(s.saved===key||s.writing||now<s.retry)return;s.writing=true;try{let v=await read();v[a.mode]=exports.norm(a,s);await Tools.Files.write(file(),JSON.stringify(v),false);s.saved=key}finally{s.retry=now+900;s.writing=false}};
exports.base={w:384,h:858,x:282,y:720,top:24,mode:'port'};
exports.measure=async()=>{try{return exports.area(await Tools.System.getDeviceInfo())}catch{return null}};
exports.refresh=async s=>{if(s.reading||s.dead||s.drag||s.intro)return;s.reading=true;try{let d=await Tools.System.getDeviceInfo();require('./eco.js').update(s,d);let a=exports.area(d);if(a)s.measured=true;if(!a||a.w===s.area.w&&a.h===s.area.h||s.dead||s.drag)return;let v=exports.place(a,exports.norm(s.area,s));if(a.mode!==s.area.mode){try{let prev=await read();v=exports.place(a,prev[a.mode])||v}catch{}}if(s.drag||s.dead)return;s.area=a;s.walk=s.manual=false;s.path=[];s.deck=null;s.pending=null;s.sample=null;s.saved=null;return v}finally{s.reading=false}};
