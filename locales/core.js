// The composition data uses stable Chinese labels for lookups and saved work.
// Translate only the presentation, including new nodes in the live editor.
(() => {
  'use strict';
  const storageKey='fleura.language';
  const words=new Map(), chinese=new Map(), rules=[];
  const attributes=['aria-label','aria-description','aria-valuetext','title','alt','placeholder'];
  const sources=new WeakMap();
  const exclude='[data-no-i18n],script,style,noscript,[contenteditable=true]';
  let english=true;
  try {english=localStorage.getItem(storageKey)!=='zh'} catch {}
  const register=(map,entries)=>Object.entries(entries).forEach(([key,value])=>map.set(key,value));

  function translate(raw){
    if(typeof raw!=='string'||!raw)return raw;
    const key=raw.trim();
    if(!key)return raw;
    const value=english?renderEnglish(key):chinese.get(key);
    return value!=null&&value!==key ? raw.replace(key,()=>value) : raw;
  }
  function renderEnglish(text){
    if(words.has(text))return words.get(text);
    if(!/\p{Script=Han}/u.test(text))return text;
    for(const [pattern,replacer] of rules){
      const match=pattern.exec(text);
      if(!match)continue;
      const result=replacer(...match);
      if(result!=null)return result;
    }
    return text;
  }
  // Store originals per node, not by visible text. Different names can have
  // the same translation, and a live control may change without a page load.
  function bind(node,attr=''){
    const value=attr?node.getAttribute(attr):node.data;
    const saved=sources.get(node), prev=saved?.[attr];
    if(value==null||!value.trim()){if(saved)delete saved[attr];return}
    const original=value===prev?.display?prev.original:value;
    const display=translate(original);
    if(display===original&&!prev)return;
    const record=saved||Object.create(null);
    record[attr]={original,display};
    if(!saved)sources.set(node,record);
    if(value!==display){
      if(attr)node.setAttribute(attr,display);
      else node.data=display;
    }
  }
  function languageButton(button){
    const label=english?'中文':'EN';
    if(button.textContent!==label)button.textContent=label;
    button.lang=english?'zh-CN':'en';
    button.setAttribute('aria-label',english?'切换到中文':'Switch to English');
    button.title=english?'中文':'English';
  }
  function walk(node){
    if(node.nodeType===Node.TEXT_NODE){bind(node);return}
    if(node.nodeType!==Node.ELEMENT_NODE)return;
    if(node.hasAttribute('data-language')){languageButton(node);return}
    if(node.matches(exclude))return;
    for(const attr of attributes)if(node.hasAttribute(attr))bind(node,attr);
    if(node.tagName!=='TEXTAREA')for(const child of node.childNodes)walk(child);
  }
  const observer=new MutationObserver(changes=>{
    for(const change of changes){
      const node=change.target;
      if(!node.isConnected)continue;
      const el=node.nodeType===Node.TEXT_NODE?node.parentElement:node;
      if(!el||el.closest(exclude)||(change.type!=='attributes'&&el.closest('textarea')))continue;
      if(change.type==='childList'){
        for(const child of change.addedNodes)if(child.isConnected)walk(child);
      } else bind(node,change.attributeName||'');
    }
  });
  function refresh(){
    observer.disconnect();
    document.documentElement.lang=english?'en':'zh-CN';
    walk(document.querySelector('title'));
    walk(document.body);
    observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributes});
  }
  function toggle(){
    english=!english;
    try{localStorage.setItem(storageKey,english?'en':'zh')}catch{}
    refresh();
    window.dispatchEvent(new Event('fleura-language'));
  }
  window.fleuraLocale={
    add:entries=>register(words,entries), zh:entries=>register(chinese,entries),
    rule:(pattern,replacer)=>rules.push([pattern,replacer]),
    t:translate, en:renderEnglish, get english(){return english}, refresh
  };
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-language]'))toggle();
  });
  document.documentElement.lang=english?'en':'zh-CN';
})();
