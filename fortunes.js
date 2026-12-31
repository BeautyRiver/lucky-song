/* One catalog for the browser, the standalone build and the track checklist. */
const Fortunes = (() => {
  const themes = {
    money:['금전운','#ffdc56'], love:['연애운','#ff92b7'], health:['건강운','#8ef58d'],
    happiness:['행복운','#ffb675'], jackpot:['대박운','#ffed85'], connection:['새 인연','#86dfff'],
    exam:['합격운','#ffb2a0'], career:['직장운','#accfff'], travel:['여행운','#89faff'],
    fame:['인기운','#ffa5ea'], success:['성공운','#ffe05a'], reunion:['재회운','#ffacd0'],
    rainbow:['무지개운','#b2ffe9'], triple:['잭팟운','#ffe56e'], wild:['예측 불가운','#c9bcff']
  };
  const rare=['rainbow','triple','wild'];
  const special=key=>rare.includes(key);
  const rarity=.01;
  // Every available hidden category gets its own slot in a single roll.
  // If the user has only linked rare songs, the available categories share 100%.
  function pools(songs){
    const groups={normal:[]};
    for(const song of songs){
      const group=special(song.key)?song.key:'normal';
      (groups[group]??=[]).push(song.id);
    }
    const available=rare.filter(key=>groups[key]?.length);
    const chance=groups.normal.length ? rarity : (available.length?1/available.length:0);
    return {groups,available,chance};
  }
  function choose(pool,roll){
    const {groups,available, chance}=pool;
    const index=Math.floor(roll/chance);
    if(available[index])return available[index];
    return groups.normal.length?'normal':available.at(-1);
  }
  // Separate shuffle bags keep rare odds stable, even when the ordinary bag empties.
  function take(pool,bags,previous,random=Math.random){
    const group=choose(pool,random());
    const ids=pool.groups[group];
    if(!ids?.length)throw new Error('No eligible songs');
    const signature=ids.join(',');
    if(bags[group]?.signature!==signature)bags[group]={signature,queue:[],last:null};
    const bag=bags[group];
    if(!bag.queue.length){
      const queue=ids.slice();
      for(let i=queue.length-1;i>0;i--){
        const j=Math.floor(random()*(i+1));
        [queue[i],queue[j]]=[queue[j],queue[i]];
      }
      const last=queue.length-1;
      if(last>0&&queue[last]===(bag.last||previous)){
        const j=Math.floor(random()*last);
        [queue[j],queue[last]]=[queue[last],queue[j]];
      }
      bag.queue=queue;
    }
    return bag.last=bag.queue.pop();
  }
  return {themes,rare,special,pools,choose,take};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Fortunes;