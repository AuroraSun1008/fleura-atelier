// Trial requests go only to the Fleura service. Never retry a chargeable POST.
window.fleuraAI = Object.freeze({
  trial:true,
  fetch(path, options={}) {
    const api='https://fleura-atelier-api.onrender.com';
    if(!['/api/ready','/api/finish-style','/api/inspire','/api/wrap'].includes(path))throw Error('invalid');
    return fetch(api+path,{...options, mode:'cors', credentials:'omit', redirect:'error', referrerPolicy:'no-referrer', cache:'no-store'});
  }
});
