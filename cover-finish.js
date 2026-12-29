// The local image editor and the offline renderer use the same four studio lights.
window.coverFinish = (() => {
  const lights = {cinder:'暖侧光',nocturne:'冷月光',solstice:'晨间逆光',cherie:'柔光'};
  fleuraLocale.add({
    '封面光影':'Cover lighting','暖侧光':'Amber','冷月光':'Moonlight','晨间逆光':'Morning','柔光':'Softbox'
  });
  const id=k=>document.getElementById('finish-'+k);
  const create=()=>`<fieldset id="finish-lights">
    <legend>封面光影</legend>
    <div>${Object.entries(lights).map(([key,name])=>`<button data-light="${key}" aria-pressed="${key==='cinder'}"><img src="assets/renders/${key}.webp" alt="" loading="lazy">${name}</button>`).join('')}</div>
  </fieldset>`;
  function install(){
    const buttons=id('lights').querySelectorAll('button');
    function set(value){
      for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.light===value));
    }
    for(const b of buttons)b.onclick=()=>{
      set(b.dataset.light);
      try{localStorage.setItem('fleura.v1.light',b.dataset.light)}catch{}
      id('lights').dispatchEvent(new Event('change'));
    };
    return {
      select(work){
        let choice=work.data.finishLight;
        if(!choice)try{choice=localStorage.getItem('fleura.v1.light')}catch{}
        set(Object.hasOwn(lights,choice)?choice:'cinder');
      },
      get key(){return id('lights').querySelector('[aria-pressed=true]').dataset.light}
    };
  }
  return {create,install};
})();
