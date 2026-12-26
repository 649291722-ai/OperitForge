const THEMES={
 night:{name:'暗夜紫',bg:'#CC1F1B2E',fg:'#FFE2A1'},
 sea:{name:'雾海蓝',bg:'#CC1F2D3A',fg:'#E3F3FF'},
 pine:{name:'松石青',bg:'#CC143C36',fg:'#DFFFF4'},
 rose:{name:'暮玫红',bg:'#CC3A1E2B',fg:'#FFE3EA'},
 tea:{name:'暖茶棕',bg:'#CC35261D',fg:'#FFE9CE'},
 paper:{name:'月白纸',bg:'#CCF2ECE3',fg:'#3F342A'}
};
const ORDER=['night','sea','pine','rose','tea','paper'];
exports.THEMES=THEMES;exports.ORDER=ORDER;exports.defaultKey='night';exports.get=function(k){return THEMES[k]||THEMES.night}
