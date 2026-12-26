/* METADATA
{"name":"pocket_control","description":"口袋蜘蛛管理（默认不启用）：查询、显示、关闭或移动桌宠，备用调用 express。","category":"Tools","tools":[{"name":"status","description":"检查系统悬浮","parameters":[]},{"name":"show","description":"显示蜘蛛","parameters":[]},{"name":"close","description":"关闭蜘蛛","parameters":[]},{"name":"move","description":"移动","parameters":[{"name":"p","type":"string","required":true,"description":"left/right/top/bottom/center"}]},{"name":"express","description":"备用互动：一次调用可选心情m、动作a、气泡t；写几个执行几个。","parameters":[{"name":"m","type":"string","required":false,"description":"心情文字（可选）"},{"name":"a","type":"string","required":false,"description":"paint/wave/love/gift/flower/book/lemon/yarn/tea/jump/sprawl/cry/angry/annoyed/puzzle/shock/curl/nap/think/work/proud"},{"name":"t","type":"string","required":false,"description":"公开短句≤20字"}]}]}
*/
exports.status=async function(){try{let r=await require('../host.js').run('status'),w=r.windows.find(v=>v[0]==='pet');complete(w?{on:true,x:Math.round(w[1].x),y:Math.round(w[1].y)}:{on:false})}catch(e){complete({error:String(e)})}};
exports.show=async function(){try{let r=await require('../host.js').run('show');complete(r.windows?.some(v=>v[0]==='pet')?'ok':'未显示')}catch(e){complete({error:String(e)})}};
exports.close=async function(){try{await require('../host.js').run('close');complete('ok')}catch(e){complete({error:String(e)})}};
exports.move=async p=>complete(await require('../companion.js').run('move',p));

exports.express=async function(p){complete(await require('../pet_tag.js').exec(p||{}))};
