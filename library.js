/* Local audio stays in this browser. Persist by artist/title, not by list position. */
const SongFiles = (() => {
  const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
  const artistNames = {
    '아이유':'IU', '방탄소년단':'BTS', '부석순':'BSS', '소녀시대':'Girls’ Generation',
    '세븐틴':'SEVENTEEN', '아일릿':'ILLIT', '조이':'JOY', '태연':'TAEYEON',
    'IVE':'아이브', 'TWICE':'트와이스', 'aespa':'에스파', 'AKMU':'악뮤',
    'Red Velvet':'레드벨벳', 'NewJeans':'뉴진스', 'DAY6':'데이식스'
  };
  const feature = /\s*[([](?:feat(?:uring)?|ft)\.?\s+[^()[\]]+[)\]]/gi;
  const suffix = /\s*[([](?:official(?:\s+(?:audio|music video|video|m\/?v))?|audio|lyrics?(?: video)?|m\/?v|가사|음원|고음질|\d{2,3}\s*kbps|(?:19|20)\d{2}\s+remaster(?:ed)?)[)\]]\s*$/i;
  const trackNumber = /^(?:(?:track\s*)?\d{1,3}[\s._-]+|\[\d{1,3}\]\s*)/i;

  function variants(text) {
    const parts = text.match(/^(.+?)\s*\(([^()]+)\)$/);
    const names = new Set([text]);
    if(parts){
      names.add(parts[1]);
      if(!/^(?:feat|ft\.)/i.test(parts[2]))names.add(parts[2]);
    }
    return names;
  }

  function makeMatcher(songs) {
    const index = new Map();
    function register(name,id){
      const key = normalize(name);
      // Ambiguous titles require an artist, even if the first artist was added earlier.
      if(key)index.set(key,index.has(key) && index.get(key)!==id ? null : id);
    }
    for(const {id,title,artist} of songs){
      const artists = variants(artist);
      const primary=artist.replace(feature,'').replace(/\s*\([^)]+\)$/,'').trim();
      const alias=artistNames[primary] || (artists.size>1 && [...artists].find(a=>a!==primary && a!==artist));
      if(alias){
        artists.add(alias);
        artists.add(primary+alias);
        artists.add(alias+primary);
      }
      for(const name of variants(title)){
        register(name,id);
        for(const a of artists){
          register(a+name,id);
          register(name+a,id);
        }
      }
    }
    return file => {
      if(!file.size || !(file.type.startsWith('audio/') || /\.(mp3|m4a|aac|wav|flac|ogg|oga|opus|weba)$/i.test(file.name)))return null;
      let name = file.name.normalize('NFKC').replace(/\.[^.]+$/,'').trim();
      while(suffix.test(name))name=name.replace(suffix,'');
      // Test the intact title first. A leading number can be part of "7 rings".
      for(const candidate of [name,name.replace(trackNumber,'')]){
        for(const form of [candidate,candidate.replace(feature,'')]){
          const key=normalize(form);
          if(index.has(key))return index.get(key);
        }
      }
      return null;
    };
  }

  function openDB(){
    return new Promise((resolve,reject)=>{
      const request=indexedDB.open('LuckySong.audio',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('tracks',{keyPath:'name'});
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
      request.onblocked=()=>{
        request.onsuccess=()=>request.result.close();
        reject(new Error('Storage unavailable'));
      };
    });
  }
  async function transact(mode,run){
    const db=await openDB();
    try{
      return await new Promise((resolve,reject)=>{
        const tx=db.transaction('tracks',mode);
        tx.onabort=()=>reject(tx.error);
        try{
          const request=run(tx.objectStore('tracks'));
          tx.oncomplete=()=>resolve(request?.result);
        }catch(error){
          tx.abort();
          reject(error);
        }
      });
    }finally{db.close();}
  }

  function create(songs){
    const match=makeMatcher(songs);
    const names=new Map(songs.map(s=>[s.id,JSON.stringify([s.artist,s.title])]));
    const ids=new Map([...names].map(([id,name])=>[name,id]));
    const blobs=new Map(), urls=new Map();
    let pending=Promise.resolve();
    function queue(task){
      const result=pending.then(task);
      pending=result.catch(()=>{});
      return result;
    }
    function release(id){
      if(urls.has(id))URL.revokeObjectURL(urls.get(id));
      urls.delete(id);
    }
    return {
      get size(){return blobs.size;},
      has:id=>blobs.has(id),
      url(id){
        if(!blobs.has(id))return null;
        if(!urls.has(id))urls.set(id,URL.createObjectURL(blobs.get(id)));
        return urls.get(id);
      },
      restore(){
        return queue(async()=>{
          const entries=await transact('readonly',store=>store.getAll()).catch(()=>[]);
          for(const {name,blob} of entries){
            const id=ids.get(name);
            if(ids.has(name) && !blobs.has(id) && blob instanceof Blob && blob.size)blobs.set(id,blob);
          }
          return blobs.size;
        });
      },
      add(files){
        const input=Array.from(files);
        return queue(async()=>{
          const tracks=new Map();
          for(const file of input){
            const id=match(file);
            if(id!=null && !tracks.has(id))tracks.set(id,file.slice(0,file.size,file.type));
          }
          for(const [id,blob] of tracks){
            release(id);
            blobs.set(id,blob);
          }
          let saved=false;
          if(tracks.size){
            saved=await transact('readwrite',store=>{
              for(const [id,blob] of tracks)store.put({name:names.get(id),blob});
            }).then(()=>true,()=>false);
          }
          return {matched:tracks.size,skipped:input.length-tracks.size,saved};
        });
      },
      clear(){
        return queue(async()=>{
          for(const id of blobs.keys())release(id);
          blobs.clear();
          return transact('readwrite',store=>store.clear()).then(()=>true,()=>false);
        });
      }
    };
  }
  return {create};
})();
