// A local, printable inventory of the stems used on the canvas.
window.stemRecipe=(()=>{
  'use strict';
  function group(stems,nameOf){
    const groups=new Map();
    for(const stem of stems){
      const name=nameOf(stem)||stem.label||stem.id;
      const dye=/^#[0-9a-f]{6}$/i.test(stem.dye)?stem.dye.toUpperCase():'';
      const key=JSON.stringify([name,dye]);
      if(!groups.has(key))groups.set(key,{name,dye,qty:0});
      groups.get(key).qty++;
    }
    return [...groups.values()].sort((a,b)=>b.qty-a.qty);
  }

  // Lay out the sheet at print resolution, independent of the dialog's
  // scroll position and screen width. Wrap long names before sizing the page.
  function sheet(image,{title,heading,total,vessel,rows}){
    const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
    const style=getComputedStyle(document.documentElement);
    const serif=style.getPropertyValue('--serif'),sans=style.getPropertyValue('--sans');
    const wine='#803a37',ink='#392622',muted='#745d54';
    function wrap(text,font,width){
      c.font=font;
      const lines=[];
      let line='';
      for(const word of text.split(/(\s+)/)){
        if(c.measureText(line+word).width>width&&line.trim()){
          lines.push(line.trim());line='';
        }
        for(const ch of word){
          if(line&&c.measureText(line+ch).width>width){
            lines.push(line.trim());line='';
          }
          if(line||ch.trim())line+=ch;
        }
      }
      if(line.trim())lines.push(line.trim());
      return lines;
    }
    const titleFont='500 72px '+serif, body='400 33px '+sans, small='500 27px '+sans;
    const titles=wrap(title,titleFont,1240),vessels=wrap(vessel,body,1220);
    const columns=rows.length>10?2:1;
    const columnWidth=columns===1?1240:586;
    const heights=Array(Math.ceil(rows.length/columns)).fill(0);
    const items=rows.map(({name,dye,qty},i)=>{
      const lines=wrap(name,body,columnWidth-100-(dye?190:0));
      const row=Math.floor(i/columns);
      heights[row]=Math.max(heights[row],42*lines.length+40);
      return {lines,dye,qty};
    });
    const top=164+titles.length*88, listTop=top+1000+vessels.length*46;
    const height=listTop+heights.reduce((sum,h)=>sum+h,0)+110;
    // Keep very tall sheets within mobile canvas limits.
    const scale=Math.min(1,8000/height);
    canvas.width=Math.ceil(1440*scale);canvas.height=Math.ceil(height*scale);
    c.scale(scale,scale);
    c.fillStyle='#faf7ef';c.fillRect(0,0,1440,height);
    function write(text,x,y,font,color=ink,align='left'){
      c.font=font;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
      c.fillText(text,x,y);
    }
    function rule(x,y,w){c.fillStyle='#d7cdc0';c.fillRect(x,y,w,2)}
    write('fleura.',100,88,'italic 500 68px '+serif,wine);
    write(heading.toUpperCase(),1340,88,small,muted,'right');
    rule(100,144,1240);
    titles.forEach((line,i)=>write(line,720,top-(titles.length-i)*88+52,titleFont,ink,'center'));
    const ratio=Math.min(1240/image.naturalWidth,850/image.naturalHeight);
    const w=image.naturalWidth*ratio,h=image.naturalHeight*ratio;
    c.drawImage(image,720-w/2,top+460-h/2,w,h);
    vessels.forEach((line,i)=>write(line,720,top+930+i*46,body,muted,'center'));
    write(total,100,listTop-34,small,wine);
    let y=listTop;
    heights.forEach((h,i)=>{
      for(let j=0;j<columns;j++){
        const item=items[i*columns+j];
        if(!item)break;
        const x=100+654*j,end=x+columnWidth,mid=y+h/2;
        rule(x,y,columnWidth);
        item.lines.forEach((line,n)=>write(line,x,mid+(n-(item.lines.length-1)/2)*42,body));
        if(item.dye){
          c.beginPath();c.arc(end-246,mid,14,0,Math.PI*2);
          c.fillStyle=item.dye;c.fill();c.strokeStyle='#5a403a40';c.stroke();
          write(item.dye,end-218,mid,small,muted);
        }
        write(String(item.qty),end,mid,'500 36px '+sans,ink,'right');
      }
      y+=h;
    });
    rule(100,y,1240);
    return canvas;
  }

  function open({data,src,title,stemName,vesselName}){
    document.getElementById('stem-recipe')?.close();
    const t=(en,zh)=>fleuraLocale.english?en:zh;
    const stems=data.stems||[],n=stems.length;
    const rows=group(stems,stemName);
    const heading=t('Stem list','花材清单');
    const total=t(n+(n===1?' stem':' stems'),n+' 枝');
    const vessel=vesselName?t('Vessel or wrap · ','花器与包装 · ')+vesselName+(data.vaseDye?' · '+data.vaseDye.toUpperCase():''):'';
    title=title||t('Untitled arrangement','未命名花作');
    const text=[title,total,vessel,...rows.map(({qty,name,dye})=>qty+' × '+name+(dye?'  '+dye:''))].filter(Boolean).join('\n');
    const dialog=document.createElement('dialog');
    dialog.id='stem-recipe';
    dialog.dataset.noI18n='';
    dialog.setAttribute('aria-labelledby','recipe-heading');
    dialog.innerHTML=`
      <header>
        <span class="recipe-logo">fleura<span>.</span></span>
        <h2 id="recipe-heading">${heading}</h2>
        <button id="recipe-close" aria-label="${t('Close','关闭')}" autofocus><svg><use href="#close"/></svg></button>
      </header>
      <div class="recipe-body">
        <img class="recipe-picture" draggable="false" alt="">
        <div class="recipe-details">
          <h3></h3><p class="recipe-vessel"></p>
          <p class="recipe-summary"><span>${t('Materials','花材')}</span><span>${total}</span></p>
          <ul></ul>
        </div>
      </div>
      <p class="recipe-status" role="status"></p>
      <textarea readonly hidden aria-label="${heading}"></textarea>
      <footer>
        <button id="recipe-copy">${t('Copy list','复制清单')}</button>
        <button id="recipe-download"><svg><use href="#download"/></svg>${t('Save as PNG','保存为 PNG')}</button>
      </footer>`;
    const $=selector=>dialog.querySelector(selector);
    $('h3').textContent=title;
    $('.recipe-vessel').textContent=vessel;
    const list=$('ul'), image=$('img'), copy=$('#recipe-copy'), save=$('#recipe-download');
    const status=$('.recipe-status'), manual=$('textarea');
    for(const {name,dye,qty} of rows){
      const row=document.createElement('li');
      row.className='recipe-row';
      const label=document.createElement('span');
      label.textContent=name;row.append(label);
      if(dye){
        const color=document.createElement('span');
        color.className='recipe-dye';color.style.setProperty('--dye',dye);
        color.textContent=dye;row.append(color);
      }
      const count=document.createElement('strong');
      count.textContent=String(qty);row.append(count);
      list.append(row);
    }
    if(!n){
      list.textContent=t('Add a stem to start your list.','先插一枝花，就能生成清单。');
      copy.disabled=save.disabled=true;
    }
    function missing(){
      image.hidden=true;save.disabled=true;
      status.textContent=t('Preview unavailable. You can still copy the list.','图片暂时无法显示，仍可复制清单。');
    }
    image.onerror=missing;
    if(src)image.src=src;
    else if(n)missing();
    else image.hidden=true;
    copy.onclick=async()=>{
      try{
        await navigator.clipboard.writeText(text);
        manual.hidden=true;
        status.textContent=t('List copied.','清单已复制。');
      }catch{
        manual.value=text;manual.hidden=false;
        status.textContent=t('Select and copy the list below.','请选择下方清单并复制。');
        manual.focus();manual.select();
      }
    };
    save.onclick=async()=>{
      save.disabled=true;
      try{
        await Promise.all([image.decode(),document.fonts.ready]);
        const page=sheet(image,{title,heading,total,vessel,rows});
        const blob=await new Promise(resolve=>page.toBlob(resolve,'image/png'));
        page.width=page.height=0;
        if(!blob)throw new Error('PNG unavailable');
        if(!dialog.open)return;
        const link=document.createElement('a');
        link.href=URL.createObjectURL(blob);
        link.download='Fleura-stems-'+new Date().toISOString().slice(0,10)+'.png';
        link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),60000);
      }catch{
        status.textContent=t('The image could not be saved. You can copy the list instead.','图片未能保存，可以直接复制清单。');
      }finally{save.disabled=image.hidden}
    };
    $('#recipe-close').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    document.body.append(dialog);
    dialog.showModal();
  }
  return {open};
})();
