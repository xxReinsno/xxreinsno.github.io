const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const dialog = document.querySelector('dialog');
const film = dialog.querySelector('video');
const clips = [...document.querySelectorAll('main video')];
const resume = new Set();
document.querySelector('[data-film]').onclick = event => {
  event.preventDefault();
  for (const video of clips) {
    if (!video.paused) resume.add(video);
    video.pause();
  }
  dialog.showModal();
  film.play();
};
dialog.querySelector('button').onclick = () => dialog.close();
dialog.onclose = () => {
  film.pause();
  for (const video of resume) video.play().catch(() => {});
  resume.clear();
};
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    const video = entry.target;
    if (entry.intersectionRatio < 0.25) video.pause();
    else if (!reduced && !dialog.open) video.play().catch(() => {});
  }
}, {threshold:[0,.25]});
for (const video of clips) {
  video.defaultMuted = true;
  if (!reduced && matchMedia('(hover: hover)').matches) video.controls = false;
  video.addEventListener('pointerenter', () => video.controls = true);
  video.addEventListener('pointerleave', () => { if (!video.paused) video.controls = false; });
  video.addEventListener('focus', () => video.controls = true);
  video.tabIndex = 0;
  video.addEventListener('loadedmetadata', () => {
    if (reduced && video.paused && !video.poster) video.currentTime = video.duration * 0.55;
  });
  observer.observe(video);
}
function selectGroup(selector, change) {
  const buttons = [...document.querySelectorAll(selector + ' button')];
  buttons.forEach((button,i) => button.onclick = () => {
    buttons.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
    change(i);
  });
}
function switchVideo(video, path) {
  video.removeAttribute('poster');
  video.src = path;
  video.muted = true;
  video.load();
  if (!reduced) video.play().catch(() => {});
}
const canvas = document.querySelector('canvas');
const bars = document.querySelector('.bars');
let rows;
function drawRadar() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!rows || !width || !height) return;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr,dpr);
  const radius = Math.min(width*.31,height*.40);
  const n = axes.length;
  const reference = rows.at(-1)[3];
  function point(i, scale) {
    const angle = i*2*Math.PI/n;
    return [width/2 + radius*scale*Math.sin(angle), height/2-radius*scale*Math.cos(angle)];
  }
  function polygon(values, color, line, fill) {
    ctx.beginPath();
    values.forEach((v,i) => ctx.lineTo(...point(i,v/100)));
    ctx.closePath();
    ctx.strokeStyle = color;
    ctx.lineWidth = line;
    if (fill) {ctx.fillStyle = fill;ctx.fill();}
    ctx.stroke();
  }
  for (const level of [20,40,60,80,100]) polygon(Array(n).fill(level),'#506980',1);
  axes.forEach((label,i) => {
    ctx.beginPath();
    ctx.strokeStyle = "#506980";
    ctx.moveTo(width/2,height/2);
    ctx.lineTo(...point(i,1));
    ctx.stroke();
    const [x,y] = point(i,1.13);
    ctx.textAlign = Math.abs(x-width/2)<1 ? 'center' : x>width/2 ? 'left' : 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ebf5ff';
    ctx.font = '500 '+Math.max(10,Math.min(14,width/34))+'px Segoe UI, sans-serif';
    ctx.fillText(label,x,y,Math.min(x,width-x)* (ctx.textAlign==='center'?1.9:.98));
  });
  rows.forEach(([,color,,values], index) => {
    const normalized = values.map((value, axis) => 100 * value / reference[axis]);
    const isReference = index === rows.length - 1;
    polygon(normalized, color, isReference ? 2.5 : 1.5, color + (isReference ? '24' : '08'));
    normalized.forEach((v,i) => {
      ctx.fillStyle=color;
      ctx.beginPath();ctx.arc(...point(i,v/100),3,0,Math.PI*2);ctx.fill();
    });
  });
}
function showScores(data, unit) {
  rows=data;
  bars.replaceChildren();
  for (const [name,color,score,values] of rows) {
    const row=document.createElement('div');
    row.className='bar';
    row.innerHTML='<span></span><i><span></span></i><span></span>';
    row.firstChild.textContent=name;
    row.lastChild.textContent=score+unit;
    const bar=row.querySelector('i span');
    bar.style.background=color;
    bar.style.width='0%';
    requestAnimationFrame(()=>bar.style.width=score+'%');
    row.title=axes.map((label,i)=>label+' '+values[i]+unit).join(' · ');
    row.setAttribute('aria-label',name+' '+score+unit+'. '+row.title);
    bars.append(row);
  }
  drawRadar();
}
const axes = ['Dynamics', 'Photo. smoothness', 'JEDi', 'Instruction',
              'Trajectory', 'Flow', 'Interaction', 'Subject'];
// WorldArena OOD scores from Table 1, in the order shown in the final demo.
const ood = [
  ['Base', '#9fb9c5', '33.3', [6.6, 5.2, 34.2, 21.1, 13.2, 4.3, 24.0, 13.5]],
  ['PhysisForcing', '#eab27e', '32.3', [6.9, 9.1, 22.1, 20.3, 8.6, 3.2, 20.3, 16.0]],
  ['PAVXploreRL', '#c4b6e7', '25.8', [0.9, 3.9, 13.9, 20.0, 1.2, 0.5, 20.0, 0.9]],
  ['WorldPACE', '#8ce7c8', '50.1', [14.3, 31.3, 87.3, 49.1, 22.6, 9.0, 52.8, 49.5]]
];
const demoRadar = document.querySelector('#demo-radar');
const oodRadar = document.querySelector('#ood-radar');
selectGroup('#results .switch', index => {
  demoRadar.hidden = index === 1;
  oodRadar.hidden = index === 0;
  if (index === 1) {
    demoRadar.querySelector('video').pause();
    showScores(ood, '');
  }
});
const comparisons=[
  ['execution','WorldPACE predicts the observed phone lift. The base model predicts that the phone remains on the table.'],
  ['outcomes','The recorded executions show a successful stack and a failed grasp in which the block falls.'],
  ['calibration','Unguided and value-guided executions illustrate how action selection affects physical outcomes in two manipulation tasks.'],
  ['drift','Autoregressive prediction errors accumulate over the rollout and distort the predicted gripper geometry.'],
  ['history','Self-conditioned causal prediction uses generated frames as part of the visual history and recorded future frames as supervision.']
];
selectGroup('#comparisons .switch', i => {
  const [name,caption]=comparisons[i];
  switchVideo(document.querySelector('#comparisons video'),name+'.mp4');
  document.querySelector('#comparisons figcaption').textContent=caption;
});
new ResizeObserver(drawRadar).observe(canvas);
