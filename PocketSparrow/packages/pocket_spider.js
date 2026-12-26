/* METADATA
{"name":"pocket_spider","description":"我的桌宠化身「口袋蜘蛛」，生活在你的手机屏幕上。\n标签无需 use_package，直接写 <splkd m=\"...\" a=\"...\" t=\"...\"/> 即可表达。\nm（心情文字，可选）: 开心/害羞/喜欢/珍惜/摸鱼/喝茶/看书/困倦/好奇/灵感/撒娇/得意/大睡/难过/哭泣/生气/烦躁/疑惑/惊讶\na（动作，可选）: paint/wave/love/gift/flower/book/lemon/yarn/tea/jump/sprawl/cry/angry/annoyed/puzzle/shock/curl/nap/think/work/proud\nt（气泡，可选）: 短句≤20字\n需要看用户屏幕时，按需激活 pocket_spider，再单独调用 look 截图。","category":"Tools","tools":[{"name":"look","description":"单次看屏，返回图片","parameters":[]}]}
*/
exports.look=async function(){complete(await require('../look.js').once())};
