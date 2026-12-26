const pic=require('./portrait.js'),cache='/virtual/android/sdcard/Android/data/app.operit/cache/';
function refs(cfg){const obj=cfg?.portraits;if(!obj||typeof obj!=='object'||Array.isArray(obj)||!Object.values(obj).every(pic.valid))throw Error('无法核对形象引用');return Object.values(obj)}
exports.sweep=async draft=>{
 const F=Tools.Files,root=ToolPkg.getConfigDir('com.sparrow.pocket'),dir=root+'/portraits/',saved=async()=>{const path=root+'/preferences.json',check=await F.exists(path);if(check?.exists===false)return [];if(check?.exists!==true)throw Error('偏好状态未知');return refs(JSON.parse((await F.read(path)).content))},busy=async()=>(await ToolPkg.ui.floatingWindows.list()).some(w=>w.id==='bar');
 const keep=new Set([...refs(draft),...await saved()]);const backup=root+'/preferences.json.bak';if((await F.exists(backup)).exists)for(let n of refs(JSON.parse((await F.read(backup)).content)))keep.add(n);let count=0,bytes=0,failed=0,skip=false;
 async function list(path){if(!(await F.exists(path)).exists)return [];return (await F.list(path)).entries.filter(e=>e.isDirectory===false&&typeof e.name==='string'&&!/[\r\n/\\]/.test(e.name))}
 async function drop(path,e){try{await F.deleteFile(path+e.name,false);if((await F.exists(path+e.name)).exists)failed++;else{count++;bytes+=Number(e.size)||0}}catch{failed++}}
 for(let e of await list(dir)){if(!pic.valid(e.name)||keep.has(e.name)||Number(e.name.split('_')[1])>=Date.now()-86400000)continue;if((await saved()).includes(e.name)||refs(draft).includes(e.name))continue;await drop(dir,e)}
 try{if(await busy())skip=true;else for(let e of await list(cache)){if(!/^sp95_\d{13}_\d{1,8}\.png$/.test(e.name)||Number(e.name.split('_')[1])>=Date.now()-86400000)continue;if(await busy()){skip=true;break}await drop(cache,e)}}catch{skip=true}
 return (count?`清理 ${count} 个文件 · ${bytes<1048576?(bytes/1024).toFixed(1)+' KiB':(bytes/1048576).toFixed(2)+' MiB'}`:failed?'未删除文件':'暂无可清理的废弃缓存')+(failed?` · 失败 ${failed} 个`:'')+(skip?' · 截图已跳过':'')
};
