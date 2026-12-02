// The source drives a passive current input. Each entry is one complete series loop.
const ValveLoop = (() => {
  const key = (a,b) => [a,b].sort().join(':');
  const pairs = [['source','plus'],['minus','ret']];
  const routes = [{pairs, sign:0}];
  for (const [input,output,sign] of [['ma','com',1],['com','ma',-1]]) {
    routes.push({pairs:[['source',input],[output,'plus'],pairs[1]],sign});
    routes.push({pairs:[pairs[0],['minus',input],[output,'ret']],sign});
  }
  const electrical = new Set(['source','ret','plus','minus','ma','com']);
  function inspect(links) {
    const wires = [...links].filter(pair=>pair.split(':').every(port=>electrical.has(port)));
    const complete = routes.find(route=>route.pairs.every(([a,b])=>links.has(key(a,b))));
    const terminals = ['ma','com'].filter(port=>wires.some(pair=>pair.split(':').includes(port)));
    // A single loose meter lead may be attached to an otherwise working loop.
    const extra = terminals.length===1 ? wires.filter(pair=>!pair.split(':').includes(terminals[0])) : wires;
    const compatible = routes.some(route=>wires.every(pair=>route.pairs.some(([a,b])=>key(a,b)===pair))) ||
      (terminals.length===1 && wires.length===extra.length+1 &&
       extra.every(pair=>pairs.some(([a,b])=>key(a,b)===pair)) &&
       wires.every(pair=>routes.some(route=>route.pairs.some(([a,b])=>key(a,b)===pair))));
    return {valid:compatible, closed:compatible&&!!complete,
      meterSign:compatible&&complete?complete.sign:0, meterConnected:terminals.length===2};
  }
  return {routes,inspect};
})();
if(typeof module!=='undefined')module.exports=ValveLoop;
