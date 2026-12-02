'use strict';
const $ = id => document.getElementById(id);
const svg = $('scene');
const ports = {
  air:[154,153,'AIR'], sup:[297,117,'SUP'], out:[407,117,'OUT'],
  top:[600,68,'TOP'], bottom:[600,153,'LOW'],
  source:[74,434,'+'], ret:[150,434,'−'], ma:[251,434,'mA'], com:[330,434,'COM'],
  plus:[310,192,'I+'], minus:[388,192,'I−'], hp:[451,434,'+'], hn:[532,434,'−']
};
const airPorts = ['air','sup','out','top','bottom'];
const key = (a,b) => [a,b].sort().join(':');
const links = new Set();
const linked = (a,b) => links.has(key(a,b));
const clamp = (v,min,max) => Math.max(min,Math.min(max,v));
let selected=null, applied=4, position=0, psi=0, corrected=false, routine=null, last=performance.now(), samples=[];
const openAir=()=>$('mode').value==='open';
const chamber=()=>openAir()?'bottom':'top';
const loop=()=>ValveLoop.inspect(links);
const circuit=()=>loop().closed;
const airPath=()=>linked('air','sup') && linked('out',chamber());
const hart=()=>linked('hp','plus') && linked('hn','minus') && circuit();
const expected=()=>openAir()?(applied-4)*6.25:(20-applied)*6.25;
const tell=text=>{$('notice').textContent=text;const issue=/خاطئ|طرف هواء|راجع التوصيلات/.test(text);$('notice').classList.toggle('warning',issue);$('status').classList.toggle('warning',issue);};
const num=v=>v.toFixed(1);
function model(){
  const fault=$('fault').value;
  const demand=(applied-4)*6.25;
  const stroke=clamp(fault==='drift'&&!corrected ? 7+.86*demand : demand,0,100);
  let target=circuit()&&airPath()?Math.min(Number($('reg').value),3+12*stroke/100):0;
  if(fault==='leak')target*=.67;
  return target;
}
function travel(p){
  const driven=clamp((p-3)*100/12,0,100);
  const opening=openAir()?driven:100-driven;
  return $('fault').value==='jam'?Math.min(opening,62):opening;
}
const text=(x,y,t,size=14,color='#bfd2d0')=>'<text x="'+x+'" y="'+y+'" style="fill:'+color+'" font-size="'+size+'">'+t+'</text>';
const center=(x,y,value,size=14,color='#e3ecee')=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" style="fill:'+color+'" font-size="'+size+'">'+value+'</text>';
function device(x,w,kind,title,id){
 const cx=x+w/2, y=260;
 const colors={source:'#699ba7',meter:'#ffc645',hart:'#508fca'};
 const shell=colors[kind];
 const screenY=kind==='hart'?282:279;
 const screenH=kind==='hart'?48:36;
 const upper='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="196" rx="17" fill="'+shell+'" stroke="#111b20" stroke-width="4"/><rect x="'+(x+7)+'" y="268" width="'+(w-14)+'" height="181" rx="12" fill="#202b32" stroke="#65727a"/>';
 const screen='<rect x="'+(x+16)+'" y="'+screenY+'" width="'+(w-32)+'" height="'+screenH+'" rx="3" fill="'+(kind==='hart'?'#c3dbe2':'#c1d5ae')+'"/><text id="'+id+'" x="'+cx+'" y="'+(screenY+23)+'" text-anchor="middle" style="fill:#152824" font-size="16" font-weight="bold"></text>';
 let keys='';
 if(kind==='meter'){
 keys='<circle cx="'+cx+'" cy="361" r="29" fill="#111a1d" stroke="#77838b" stroke-width="2"/>';
 for(let k=0;k<9;k++)keys+='<path d="M'+cx+' 327v4" stroke="#eab957" stroke-width="2" transform="rotate('+(k*25-100)+' '+cx+' 361)"/>';
 keys+='<rect x="'+(cx-7)+'" y="339" width="14" height="42" rx="6" fill="#899398" transform="rotate(-35 '+cx+' 361)"/>';
 }else{
 const rows=kind==='hart'?3:2,cols=kind==='hart'?4:3;
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)keys+='<rect x="'+(cx-(cols*22-4)/2+c*22)+'" y="'+(338+r*16)+'" width="18" height="11" rx="3" fill="'+(r===0?'#76968f':'#4c606a')+'"/>';
 if(kind==='source')keys+=center(cx,389,'4 — 20 mA',12);
 }
 return center(cx,222,{source:'مصدر التيار',meter:'الملتيميتر',hart:'جهاز هارت'}[kind],15)+center(cx,246,title,14)+upper+screen+keys;
}
svg.innerHTML='<defs><pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#44545b"/></pattern><linearGradient id="metal"><stop stop-color="#495963"/><stop offset=".28" stop-color="#d4dddb"/><stop offset=".52" stop-color="#829698"/><stop offset="1" stop-color="#3d5057"/></linearGradient><linearGradient id="case" x2="0" y2="1"><stop stop-color="#43535b"/><stop offset="1" stop-color="#263239"/></linearGradient></defs><rect width="800" height="470" fill="url(#grid)"/>'+
 center(104,24,'AIR REGULATOR',15)+'<g><rect x="79" y="41" width="50" height="35" rx="5" fill="#262e35" stroke="#7b8a90"/><path d="M85 44v26m8-26v26m8-26v26m8-26v26m8-26v26" stroke="#526169" stroke-width="3"/><rect x="52" y="79" width="105" height="65" rx="11" fill="url(#metal)"/><rect x="86" y="142" width="28" height="49" rx="8" fill="#617780" stroke="#bac7cf"/><path d="M143 121h11v32" fill="none" stroke="#bfa875" stroke-width="9"/><circle cx="77" cy="97" r="28" fill="#d5d6c9" stroke="#374950" stroke-width="5"/><path d="M57 100a20 20 0 0 1 40 0" fill="none" stroke="#627576" stroke-width="2"/><path id="needle" d="M77 97l-14 -11" stroke="#9a3626" stroke-width="3"/><circle cx="77" cy="97" r="3" fill="#32434b"/>'+center(77,112,'psi',10,'#30434b')+'</g>'+
 center(353,46,'SMART POSITIONER',15)+'<rect x="267" y="61" width="174" height="155" rx="13" fill="url(#case)" stroke="#849596"/><rect x="278" y="72" width="152" height="132" rx="8" fill="#28383f" stroke="#56686d"/><rect x="302" y="135" width="107" height="21" rx="3" fill="#121e23"/>'+center(356,150,'FV–101 / I-P',12)+
 center(674,24,'GLOBE VALVE',15)+
 '<path d="M586 105Q597 38 672 38Q746 38 758 105Z" fill="url(#metal)" stroke="#aec0c0"/><path d="M586 109Q592 165 672 168Q749 165 758 109Z" fill="#576c72" stroke="#9bb2b1"/><path d="M584 106h176" stroke="#d3a458" stroke-width="6"/><path d="M618 158l16 106h76l17-106" fill="none" stroke="url(#metal)" stroke-width="10"/><path d="M600 68h23M600 153h25" stroke="#b4c4c5" stroke-width="5"/><path d="M576 329h43q52-42 105 0h45v43h-45q-52 41-105 0h-43z" fill="url(#metal)" stroke="#bac8c8"/><path d="M574 322v58m199-58v58" stroke="#9badaf" stroke-width="12"/><rect x="640" y="279" width="64" height="38" rx="4" fill="url(#metal)"/><path d="M635 359h72" stroke="#27383b" stroke-width="5"/><g id="shaft"><path d="M672 103v241" stroke="#f2cd86" stroke-width="5"/><path d="M672 341l-12 16h24z" fill="#e7aa55"/><path d="M655 232h34" stroke="#83eed3" stroke-width="6"/></g><path id="spring" fill="none" stroke="#e0ece9" stroke-width="3"/>'+text(606,416,'GLOBE  /  FV–101',16)+
 device(36,150,'source','LOOP SOURCE','srcLCD')+device(218,145,'meter','MULTIMETER','meterLCD')+device(419,146,'hart','HART COMM.','hartLCD')+'<g id="hoses" pointer-events="none"></g><g id="jacks"></g>';
function paintPorts(){
  $('hoses').innerHTML=Array.from(links,pair=>{
    const [a,b]=pair.split(':'),[x,y]=ports[a],[u,v]=ports[b];
    const bend=Math.min(446,Math.max(y,v)+34+Math.abs(x-u)*.12);
    const color=airPorts.includes(a)?'#54b6ef':(a==='hn'||a==='minus'||a==='ret'?'#b5bdcd':'#ec905a');
    return '<path d="M'+x+' '+y+' C'+x+' '+bend+' '+u+' '+bend+' '+u+' '+v+'" fill="none" stroke="'+color+'" stroke-width="4"/>';
  }).join('');
  for(const [id,[x,y,label]] of Object.entries(ports)){
    let g=$('port-'+id);
    if(!g){
      g=document.createElementNS(svg.namespaceURI,'g');g.id='port-'+id;
      g.setAttribute('role','button');g.setAttribute('tabindex','0');g.setAttribute('aria-label',id+' '+label);
      g.innerHTML='<circle cx="'+x+'" cy="'+y+'" r="15" fill="transparent"/><circle class="socket" cx="'+x+'" cy="'+y+'" r="7" stroke-width="4"/>'+center(x,y-17,label,16);
      $('jacks').append(g);g.onclick=()=>connect(id);
      g.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();connect(id);}};
    }
    const socket=g.querySelector('.socket');
    socket.setAttribute('stroke',id===selected?'#fff':airPorts.includes(id)?'#67c6fa':['com','hn','ret','minus'].includes(id)?'#c0cddb':'#ff756d');
    socket.setAttribute('fill',Array.from(links).some(p=>p.split(':').includes(id))?'#7ce7bc':'#10181c');
  }
}
function stop(message){routine=null;$('stop').hidden=true;if(message)tell(message);}
function connect(id){
  if(routine)stop('توقفت الدورة لتغيير التوصيلات.');
  if(!selected){selected=id;tell('اختر الطرف الثاني لتوصيل '+ports[id][2]);}
  else{
    const a=selected;selected=null;
    if(a!==id){
      if(linked(a,id)){links.delete(key(a,id));tell('فُصلت الوصلة.');}
      else if(airPorts.includes(a)!==airPorts.includes(id)){tell('هذا طرف هواء والآخر كهربائي. اختر طرفين من نفس النوع.');}
      else if(!allowedPairs().some(([u,v])=>key(u,v)===key(a,id))){
        const options=allowedPairs().filter(pair=>pair.includes(a)).map(pair=>ports[pair.find(v=>v!==a)][2]);
        tell('توصيل خاطئ بين '+ports[a][2]+' و '+ports[id][2]+'. '+(options.length?'الطرف المناسب لـ '+ports[a][2]+' هو '+options.join(' أو '):'هذه الحجرة غير مستخدمة في التكوين الحالي.')+' لم تُركّب الوصلة.');
      }else if(!ValveLoop.inspect(new Set([...links,key(a,id)])).valid){
        tell('توصيل خاطئ: هذه الوصلة تنشئ مسارًا موازيًا أو تتجاوز جهازًا. افتح خط الموجب أو الرجوع أولًا ثم أدخل الملتيميتر على التوالي.');
      }else {links.add(key(a,id));tell('توصيل صحيح · '+ports[a][2]+' ↔ '+ports[id][2]);}
    }
  }
  paintPorts();guide();
 if($('notice').classList.contains('warning'))$('status').textContent='تنبيه · توصيل غير صحيح';
}
function allowedPairs(){return [...ValveLoop.routes.flatMap(route=>route.pairs),['hp','plus'],['hn','minus'],['air','sup'],['out',chamber()]];
}
function safeCircuit(){
 return loop().valid && Array.from(links).every(p=>allowedPairs().some(([a,b])=>key(a,b)===p));
}
function guide(){
 const path=openAir()?'الحجرة السفلية LOW؛ الهواء يرفع الساق ويفتح الصمام، والنابض يغلقه عند فقد الهواء.':'الحجرة العلوية TOP؛ الهواء يدفع الساق لأسفل ويغلق الصمام، والنابض يفتحه عند فقد الهواء.';
 $('guide').innerHTML='<p>① المنظّم AIR إلى SUP، ثم OUT إلى '+path+'</p><p>② للتشغيل المباشر: موجب المصدر إلى I+، ثم I− إلى سالب المصدر. لقياس التيار، افصل إحدى هاتين الوصلتين وأدخل الملتيميتر مكانها.</p><p>على خط الموجب: موجب المصدر إلى mA، ثم COM إلى I+. على خط الرجوع: I− إلى mA، ثم COM إلى سالب المصدر. أبقِ الوصلة الأخرى مكتملة. عكس طرفي الملتيميتر يعطي قراءة سالبة.</p><p>③ للفحص الرقمي، أوصل HART على التوازي: + إلى I+ و − إلى I−.</p>';
 $('status').textContent=!safeCircuit()?'توصيلة غير صحيحة':!circuit()?'حلقة التيار مفتوحة':!airPath()?'مسار الهواء مفتوح':'المنضدة متصلة';
}
function ready(){if(!safeCircuit()||!circuit()||!airPath()){tell('راجع التوصيلات حسب الدليل. '+$('status').textContent);return false;}return true;}
function setCommand(v){$('cmd').value=v;$('cmdVal').textContent=num(v)+' mA';}
function apply(){if(routine)stop();if(!ready())return;applied=Number($('cmd').value);tell('نُفّذ الأمر '+num(applied)+' mA. راقب حركة الساق وقراءة الفتح.');}
function sample(label){
 const error=position-expected(), tolerance=$('tol').valueAsNumber;
 if(!Number.isFinite(tolerance)||tolerance<0||tolerance>100){tell('أدخل سماحية من 0 إلى 100.');return false;}
 const entry=[label,num(applied),num(expected()),num(position),num(error),Math.abs(error)<=tolerance+.00001?'مقبول':'خارج السماحية'];
 samples.push(entry);const tr=$('rows').insertRow(0);entry.forEach(v=>tr.insertCell().textContent=v);return true;
}
function start(kind){
 if(routine||!ready())return;
 if(kind==='cal'&&!hart()){tell('المعايرة الرقمية تتطلب توصيل جهاز HART بالتوازي مع محدّد الموضع.');return;}
 if(!Number.isFinite($('tol').valueAsNumber)||!$('tol').checkValidity()){tell('تحقق من السماحية.');return;}
 routine={kind,steps:kind==='cal'?[4,20,4]:[4,8,12,16,20,20,16,12,8,4],idx:0,time:0,ends:[]};
 applied=routine.steps[0];setCommand(applied);$('stop').hidden=false;tell(kind==='cal'?'جارٍ تعلّم طرفي المشوار…':'جارٍ اختبار الرفع والنزول…');
}
function advance(dt){
 const r=routine;if(!r)return;
 r.time+=dt;if(r.time<2.4)return;
 if(r.kind==='test'){if(!sample(r.idx<5?'رفع':'نزول')){stop();return;}}
 else r.ends.push(position);
 if(++r.idx===r.steps.length){
   if(r.kind==='test'){stop('اكتمل اختبار عشر قراءات. راجع سجل الرفع والنزول.');return;}
   const range=Math.abs(r.ends[1]-r.ends[0]);
   if(range<78||Number($('reg').value)<15||['jam','leak'].includes($('fault').value)){stop('فشلت معايرة المشوار: تحقّق من ضغط الهواء والتسرّب وحرية حركة الساق.');return;}
   corrected=true;stop('اكتملت معايرة الصفر والمدى. شغّل اختبار الرفع والنزول للتحقق.');return;
 }
 r.time=0;applied=r.steps[r.idx];setCommand(applied);
 tell((r.kind==='cal'?'معايرة المشوار':'اختبار المشوار')+' · '+(r.idx+1)+' / '+r.steps.length+' · '+applied+' mA');
}
function tick(now){
 let elapsed=Math.min(2, Math.max(0,(now-last)/1000));last=now;
 while(elapsed>0.000001){
  const dt=Math.min(.05,elapsed);
  elapsed-=dt;
 const target=safeCircuit()?model():0;
 psi+=(target-psi)*(1-Math.exp(-dt*6));position+=(travel(psi)-position)*(1-Math.exp(-dt*6));
 if(Math.abs(psi-target)<.01)psi=target;
 if(Math.abs(position-travel(psi))<.02)position=travel(psi);
  advance(dt);
 }
 $('shaft').setAttribute('transform','translate(0 '+(-position*.29)+')');
 const y=openAir()?48:114, height=openAir()?44-position*.18:24+position*.18;
 let spring='M650 '+y;for(let i=1;i<=10;i++)spring+=' L'+(i%2?690:650)+' '+(y+height*i/10);
 $('spring').setAttribute('d',spring);
 $('needle').setAttribute('transform','rotate('+($('reg').value*7-30)+' 77 97)');
 const measurement=loop();
 const meter=measurement.meterConnected ? num(applied*measurement.meterSign)+' mA' : '—';
 $('srcLCD').textContent=num(applied)+' mA';$('meterLCD').textContent=meter;
 $('hartLCD').textContent=hart()&&safeCircuit()?num(position)+'% PV':'OFFLINE';
 $('amp').textContent=measurement.meterConnected?meter:'غير موصول';$('pressure').textContent=num(psi)+' psi';$('travel').textContent=num(position)+' %';
 requestAnimationFrame(tick);
}
$('apply').onclick=apply;$('test').onclick=()=>start('test');$('cal').onclick=()=>start('cal');$('stop').onclick=()=>stop('أُوقفت الدورة عند الأمر الحالي.');
$('record').onclick=()=>{if(!routine&&ready()&&sample('يدوي'))tell('سُجّلت القراءة الحالية.');};
$('export').onclick=()=>{if(!samples.length){tell('سجّل قراءة أولًا.');return;}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeffالمسار,mA,المتوقع,المقاس,الفرق,الحكم\n'+samples.map(row=>row.join(',')).join('\n')],{type:'text/csv;charset=utf-8'}));a.download='FV-101.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
$('wire').onclick=()=>{stop();links.clear();[['air','sup'],['out',chamber()],['source','ma'],['com','plus'],['minus','ret'],['hp','plus'],['hn','minus']].forEach(([a,b])=>links.add(key(a,b)));selected=null;paintPorts();guide();tell('اكتمل التوصيل النموذجي. اضبط التيار ثم اضغط Enter.');};
$('clear').onclick=()=>{stop();links.clear();selected=null;paintPorts();guide();tell('فُصلت الوصلات. راقب رجوع الساق بالنابض.');};
$('mode').onchange=()=>{stop();links.delete(key('out','top'));links.delete(key('out','bottom'));corrected=false;selected=null;paintPorts();guide();tell('تغيّر المشغّل. أوصل OUT بحجرة الهواء المطلوبة.');};
$('fault').onchange=()=>{stop();corrected=false;tell('تغيّرت حالة الجهاز. نفّذ اختبار مشوار للحصول على القراءات.');};
$('reg').oninput=()=>{$('regVal').textContent=$('reg').value+' psi';if(routine)stop('توقفت الدورة لتغيير ضغط التغذية.');};
$('cmd').oninput=()=>{if(routine)stop();setCommand(Number($('cmd').value));};
for(const v of [4,8,12,16,20]){const b=document.createElement('button');b.textContent=v;b.onclick=()=>{stop();setCommand(v);tell('الأمر جاهز. اضغط Enter لتنفيذه.');b.blur();};$('preset').append(b);}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){selected=null;paintPorts();if(routine)stop('أُوقفت الدورة.');return;}
 if(e.key==='Enter'&&!['SELECT','BUTTON','SUMMARY'].includes(e.target.tagName)){e.preventDefault();apply();}});
setCommand(12);$('reg').oninput();paintPorts();guide();requestAnimationFrame(tick);
