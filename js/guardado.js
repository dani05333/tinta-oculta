// Guardado automático en el propio PC (IndexedDB), por cuadros de 128x128.
const Guardado=(()=>{
  const db=new Promise((ok,mal)=>{const r=indexedDB.open('tinta-oculta',1);
    r.onupgradeneeded=()=>{r.result.createObjectStore('cuadros');r.result.createObjectStore('obras')};
    r.onsuccess=()=>ok(r.result);r.onerror=()=>mal(r.error)});
  const rango=k=>IDBKeyRange.bound([k,0],[k,99999]);
  const fin=t=>new Promise((ok,mal)=>{t.oncomplete=()=>ok();t.onerror=t.onabort=()=>mal(t.error)});
  const pide=r=>new Promise((ok,mal)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>mal(r.error)});
  return {
    async guardar(k,cuadros,obra){const t=(await db).transaction(['cuadros','obras'],'readwrite');
      for(const [i,v] of cuadros)t.objectStore('cuadros').put(v,[k,i]);
      if(obra)t.objectStore('obras').put(obra,k);return fin(t)},
    async cuadros(k){const s=(await db).transaction('cuadros').objectStore('cuadros');
      const [a,b]=await Promise.all([pide(s.getAllKeys(rango(k))),pide(s.getAll(rango(k)))]);return a.map((x,i)=>[x[1],b[i]])},
    async obras(){const s=(await db).transaction('obras').objectStore('obras');
      const [a,b]=await Promise.all([pide(s.getAllKeys()),pide(s.getAll())]);return new Map(a.map((x,i)=>[x,b[i]]))},
    async reemplazar(k,cuadros,obra){const t=(await db).transaction(['cuadros','obras'],'readwrite'),s=t.objectStore('cuadros');
      s.delete(rango(k));for(const [i,v] of cuadros)s.put(v,[k,i]);t.objectStore('obras').put(obra,k);return fin(t)},
    async borrar(k){const t=(await db).transaction(['cuadros','obras'],'readwrite');t.objectStore('cuadros').delete(rango(k));t.objectStore('obras').delete(k);return fin(t)}
  };
})();
