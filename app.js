const form = document.querySelector('form');
const rows = Array.from(form.querySelectorAll('tr')).slice(1);
const chart = form.querySelector('svg');
const original = Array.from(chart.children);
const curves = original.filter(el => ['polyline','circle'].includes(el.localName));
const summary = chart.previousElementSibling;

function update() {
  const compare = form.elements.compare.checked;
  const tableRows = form.querySelectorAll('tr');
  for (const row of tableRows) {
    for (const column of [4,5,6]) row.cells[column].hidden = !compare;
  }
  rows.forEach((row,i) => {form.elements['d'+i].disabled = !compare;});
  const valid = form.checkValidity();
  let failures = 0;
  const paths = [[],[],[]];
  rows.forEach((row,i) => {
    const expected = i*25;
    const up = form.elements['u'+i].valueAsNumber;
    const down = form.elements['d'+i].valueAsNumber;
    const delta = value => Number((value-expected).toFixed(10));
    const signed = value => value > 0 ? '+'+value : String(value);
    const outside = Math.abs(delta(up)) > form.elements.tol.valueAsNumber ||
      (compare && Math.abs(delta(down)) > form.elements.tol.valueAsNumber);
    if (outside) failures++;
    row.cells[3].textContent = valid ? signed(delta(up)) : '—';
    row.cells[5].textContent = valid ? signed(delta(down)) : '—';
    row.cells[6].textContent = valid ? Number(Math.abs(up-down).toFixed(10)) : '—';
    row.cells[7].textContent = valid ? (outside ? 'خارج السماحية' : 'ضمن السماحية') : '—';
    row.cells[7].className = valid && outside ? 'bad' : 'ok';
    [expected,up,down].forEach((value,j)=>paths[j].push([54+100*i,220-2*value]));
  });
  paths.forEach((points,j)=>{
    const line = curves[j*6];
    const show = valid && (j!==2 || compare);
    line.style.display = show ? '' : 'none';
    if(show) line.setAttribute('points',points.map(p=>p.join(',')).join(' '));
    points.forEach(([x,y],i)=>{
      const dot = curves[j*6+i+1];
      dot.style.display = show ? '' : 'none';
      if(show){dot.setAttribute('cx',x);dot.setAttribute('cy',y);}
    });
  });
  form.querySelector('.legend').lastElementChild.hidden = !compare;
  summary.textContent = valid ? failures+' من 5 نقاط خارج السماحية' : 'أدخل القراءات والسماحية بين 0 و100';
}
form.addEventListener('input',update);
form.addEventListener('submit',event=>{
  event.preventDefault();
  update();
  if(event.submitter?.name !== 'download') return;
  const copy = document.documentElement.cloneNode(true);
  copy.querySelectorAll('input[type=number]').forEach(input=>input.replaceWith(form.elements[input.name].value));
  copy.querySelectorAll('button,script,input[type=checkbox]').forEach(el=>el.remove());
  const anchor=document.createElement('a');
  anchor.href=URL.createObjectURL(new Blob(['<!doctype html>'+copy.outerHTML],{type:'text/html;charset=utf-8'}));
  anchor.download='valve-report.html';anchor.click();
  setTimeout(()=>URL.revokeObjectURL(anchor.href),1000);
});
summary.setAttribute('aria-live','polite');
update();
