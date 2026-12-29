/* One source of truth for the gallery, study plates, and the depth model.
   Landmarks have a different scale on each axis. Radius is in image widths. */
(() => {
 const marks=window.fleuraMarks||{},clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const byId={};
 const info=id=>flora3D.items.find(f=>f.id===id);
 const paths=id=>id==='sample-0'||marks[id]?.file?'assets/renders/'+id+'.webp':
   /^sample-/.test(id)?'assets/bouquets/'+(+id.slice(7)+1)+'.webp':'assets/portraits/'+id+'.webp';
 function align(w,m){
   const points=window.renderMarks?.[w.id],review=window.bloomReview?.[w.id];
   if(review)w.lesson=review.note;
   if(!points)return;
   const blooms=m.blooms.map(([id,x,y,r,label,art],i)=>{
     label=review?.corrections?.[i]||label;
     if(label?.includes('翻瓣郁金香'))id='open-tulip';
     if(label?.includes('蜡花'))id='gypsophila';
     const variant=w.id==='anna-6'&&label?.includes('多头玫瑰')?
       ['spray-blush','garden-blush','spray-blush','pink-cup','garden-blush'][i%5]:art;
     return [id,...points[i],label,variant];
   });
   m.wrap=m.wrap.map(([label],i)=>[label,...points[blooms.length+i]]);
   // The bow and cut stems form a complete object under the flower heads.
   // Append after registering the original paper regions, preserving their indices.
   if(['anna-3','anna-5','anna-36'].includes(w.id)){
     const [x,y]=({'anna-3':[621,707],'anna-5':[496,723],'anna-36':[502,778]})[w.id];
     m.wrap.push(['手绑蝴蝶结与花脚',x,y,115]);
   }
   m.blooms=blooms;
   m.mask='assets/render-masks/'+w.id+'.png';
 }
 function binding(w,m) {
   const kind=vessels3D.items.find(v=>v.id===w.data.vase);
   if(kind?.kind!=='包装')return [[kind?.name||'花器',500,(m.zone[2]+1000)/2,190]];
   const [l,,mid,,r]=m.zone;
   return [['左后衬纸',91,l-110,102],['右后衬纸',909,r-110,102],['左面纸',275,mid+15,128],['右面纸',725,mid+15,128],
     ['蝴蝶结',500,mid+108,133],['左飘带',360,mid+240,83],['右飘带',640,mid+240,83],['束脚',500,mid+250,70]].map(([name,x,y,r])=>[name,x,clamp(y,50,945),r]);
 }
 function build(w,m){
   const d=w.data,v=vessels3D.items.find(v=>v.id===d.vase);
   if(!v||!m.blooms?.length)throw Error('Invalid plate '+w.id);
   align(w,m);
   const xs=m.blooms.map(b=>b[1]),ys=m.blooms.map(b=>b[2]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
   const span=Math.max(x1-x0,330),height=Math.max(y1-y0,245);
   const isWrap=v.kind==='包装',bottom=isWrap?397:818-v.mouthY-50;
   m.wrap ||= binding(w,m);
   m.url=paths(w.id);m.original=!!m.file;
   w.original=m.original;
   if(w.id==='study-8'){
     w.data.title='冰蓝夜曲';
     w.observed='浅蓝马蹄莲和兰花围住蓝玫瑰，蓝白长花穗向左右探出，黑纸在花面下合拢。浅蓝缎带和米白流苏垂在握把旁。';
     w.lesson='用一左一右两枝飞燕草定宽。蓝玫瑰靠中，留一朵浅色马蹄莲垂在前面。最后合上黑纸，让蓝白花面亮起来。';
   }
   if(w.id==='study-2'){
     w.observed='象牙白纸折成宽阔外圈，里面是独立的心形花面。薄荷色半透明纱包到花面中央，用缎带系好。解开后，纱和缎带留在心形外缘。';
     w.lesson='先用白洋牡丹和非洲菊做左右花峰，在中间留出凹口。让银叶斜向心尖，薄荷玫瑰靠右，粉色细花靠左。最后包纱、系结。';
   }
   d.plate=w.id;
   const models=m.blooms.map(([id,x,y,r,label,art],i)=>{
     const f=info(id),u=(x-(x0+x1)/2)/span,t=(y-y0)/height;
     const z=Math.round(255*(t-.48)-100*u*u+32*Math.sin(i*4));
     return {id,uid:w.id+'-p'+i,label,sprite:art||specimens.sprite({id,label:label||f.name},i),seed:17+i*491,x:450+Math.round(u*500),y:Math.round(128+(bottom-128)*t),z,
       slot:u*1.6,size:clamp(530*r/span/f.r,.47,1.6),yaw:Math.round(u*89),tilt:Math.round(27-t*38),roll:Math.round(11*Math.cos(3*i)),flip:false,
       opening:0,crystals:w.id==='brilliant'&&id==='double-lily'?2:0};
   });
   // Let an authored arrangement refine the inferred depth and petal colour.
   if(m.pose)models.forEach(m.pose);
   if(w.id==='sample-0')models.forEach((s,i)=>crimsonMap.register(s,i,info(s.id)));
   m.models=models;
   // Use the model inferred from the photograph when no depth study exists.
   // Preserve separately authored backs and the six-step construction studies.
   if(w.original||w.id==='sample-0'||!d.stems?.length)d.stems=models;
   byId[w.id]=w;
 }
 function prepare(list){

   for(let i=1;i<=36;i++){
     const id='anna-'+i,m=marks[id];if(!m)continue;
     m.file=id;
     const {style,tone,size,shape,title,vase,lesson,observed}=m;
     list.push({id,example:true,author:'AnnaKarenina 花束与文学',source:'https://v.douyin.com/W5mOn7YhNXU/',
       style,tone,size,shape,lesson,observed,data:{title,vase,paper:tone==='浅色'?'linen':tone==='深色'?'sage':'apricot',version:2,ribbon:'#ece0d2',elevation:9,angle:0}});
   }
   for(const w of list){const m=marks[w.id];if(m)build(w,m)}
 }
 function photo(w){
   if(!w)return '';
   if(w.thumb==='assets/renders/silver-moon.webp'||w.thumb==='assets/renders/scarlet-thread.webp')return w.thumb;
   if(w.example)return paths(w.id);
   if(w.thumb?.startsWith('assets/editions/'))return marks[w.data.plate]?.url||'';
   if(w.data?.finishId||w.data?.changes||w.data?.photo&&w.data?.angle===0&&w.data?.elevation<=18)return w.thumb;
   return marks[w.data?.plate]?.url||'';
 }
 function parts(id,m=marks[id]){
   return [...m.blooms.map(([id,x,y,r,label,art],i)=>({id,x,y,r,label:label||info(id).name,i,sprite:art||m.models?.[i]?.sprite||specimens.sprite({id,label:label||info(id).name},i)})),
     ...m.wrap.map(([label,x,y,r],j)=>({label,x,y,r,i:j+m.blooms.length,wrap:true}))];
 }
 const names=w=>(marks[w.data.plate]?.wrap||[]).map(p=>p[0]);
 // Keep the alternate view addressable for old saved edits, but list one work per arrangement.
 const canonical=id=>id==='anna-2'?'anna-1':id;
 const listed=w=>canonical(w.id)===w.id;
 window.editions={canonical,listed,prepare,photo,parts,byId,names,marks};
})();
