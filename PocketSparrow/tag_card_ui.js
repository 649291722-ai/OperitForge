function Screen(ctx){
 const [text]=ctx.useState('_text','');
 const [bg]=ctx.useState('_bg','#CC1F1B2E');
 const [fg]=ctx.useState('_fg','#FFE2A1');
 const [m]=ctx.useState('_m','');
 const [a]=ctx.useState('_a','');
 const [t]=ctx.useState('_t','');
 const click=()=>{try{require('./pet_tag.js').enqueueReplay({m,a,t}).catch(()=>{})}catch{}};
 return ctx.UI.Card({containerColor:bg,shape:{cornerRadius:10},elevation:0,modifier:ctx.Modifier.widthIn(60,300).clickable(click)},[
  ctx.UI.Row({padding:{horizontal:10,vertical:6}}, [
   ctx.UI.Text({text,fontSize:11,color:fg,softWrap:true,maxLines:2,overflow:'ellipsis'})
  ])
 ]);
}
exports.default=Screen;
