const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const demo = document.querySelector('#demo video');
document.querySelector('[data-film]').onclick = () => demo.play();

const observer = new IntersectionObserver(entries => {
  for (const {target, isIntersecting} of entries) {
    if (!isIntersecting) target.pause();
    else if (!reduced) target.play().catch(() => {});
  }
}, {threshold: 0.2});
document.querySelectorAll('section video').forEach(video => observer.observe(video));

function selectGroup(selector, change) {
  const buttons = [...document.querySelectorAll(selector + ' button')];
  buttons.forEach((button, index) => button.onclick = () => {
    buttons.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
    change(index);
  });
}
selectGroup('#comparisons .switch', index => {
  const colour = index ? 'green' : 'red';
  const video = document.querySelector('#comparisons video');
  video.poster = 'media/' + colour + '.jpg';
  video.src = 'media/' + colour + '.mp4';
  document.querySelector('#frames').textContent = index ? 139 : 193;
  if (!reduced) video.play().catch(() => {});
});
const canvas = document.querySelector('#results canvas');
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
  for (const level of [20,40,60,80,100]) polygon(Array(n).fill(level),'#524256',1);
  axes.forEach((label,i) => {
    ctx.beginPath();
    ctx.strokeStyle = "#524256";
    ctx.moveTo(width/2,height/2);
    ctx.lineTo(...point(i,1));
    ctx.stroke();
    const [x,y] = point(i,1.13);
    ctx.textAlign = Math.abs(x-width/2)<1 ? 'center' : x>width/2 ? 'left' : 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f0e4ee';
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
  ['WorldPACE', '#ff64ab', '50.1', [14.3, 31.3, 87.3, 49.1, 22.6, 9.0, 52.8, 49.5]]
];

// Table 1, ALL. The last row is the per-axis normalization reference.
const all = [
  ['Base', '#9fb9c5', '33.0', [5.3, 4.4, 34, 20.8, 10.8, 3.7, 23, 10.4]],
  ['PhysisForcing', '#eab27e', '32.4', [5.8, 7.4, 23.9, 20, 7.3, 2.9, 20.2, 13.2]],
  ['PAVXploreRL', '#c4b6e7', '26.9', [0.9, 4.1, 12, 20, 1.2, 0.4, 20, 0.7]],
  ['WorldPACE', '#ff64ab', '46.4', [11.6, 26.1, 77.5, 42.4, 18.5, 7.1, 46, 38.6]]
];
function showSplit(index) {
  showScores(index ? ood : all, '');
  document.querySelector('#gain').textContent = index
    ? 'WorldArena 2.0 · 75 out-of-distribution trajectories'
    : 'WorldArena 2.0 · 100 evaluation trajectories';
}
selectGroup('#results .switch', showSplit);
showSplit(0);
new ResizeObserver(drawRadar).observe(canvas);

// Schematic denoising paths. The control selects the five collection settings.
const weights = [0, -0.1, -0.2, -0.4, -0.8];
const slider = document.querySelector('#guidance');
const ctx = document.querySelector('#flow').getContext('2d');
ctx.scale(2, 2);
function drawFlow(time) {
  const strength = -weights[slider.value];
  ctx.clearRect(0, 0, 480, 225);
  ctx.font = '14px system-ui';
  ctx.fillStyle = '#e8dce9';
  ctx.fillText('Noise', 12, 23);
  ctx.fillText('Higher Q', 400, 23);
  ctx.fillText('Lower Q', 400, 217);
  for (let i = 0; i < 56; i++) {
    const guided = i % 2 === 0;
    const color = guided ? '#ff66b3' : '#ad99ff';
    const start = 110 + 65 * Math.sin(i * 41);
    const end = 53 + 14 * Math.cos(i * 47) + (guided ? strength * 157 : 0);
    function y(t) {
      const smooth = t*t*(3-2*t);
      return start + (end-start)*smooth + 24*Math.sin(Math.PI*t)*Math.sin(i*13+t*4);
    }
    ctx.strokeStyle = color + '38';
    ctx.beginPath();
    for (let j = 0; j <= 48; j++) ctx.lineTo(20+436*j/48, y(j/48));
    ctx.stroke();
    ctx.fillStyle = color;
    for (let k = 0; k < 3; k++) {
      const t = (time/3100 + i*0.618 + k/3) % 1;
      ctx.beginPath();
      ctx.arc(20+436*t, y(t), 1.7, 0, 2*Math.PI);
      ctx.fill();
    }
  }
}
const grid = document.querySelector('#forcing');
for (const strip of grid.querySelectorAll('.strip')) {
  for (let i = 0; i < 5; i++) strip.append(document.createElement('span'));
}
function drawHistory(step) {
  const frames = grid.querySelectorAll('.strip span');
  frames.forEach((tile,i) => {
    const slot = i%5;
    const frame = slot === 0 ? 0 : slot + step;
    tile.style.backgroundPosition = (frame/8*100) + '% center';
  });
}
let lastStep = -1;
let animationId;
let elapsed = 0;
let last = 0;
let running = !reduced;
let visible = false;
const pause = document.querySelector('#animate');
function render() {
  drawFlow(elapsed);
  const step = Math.floor(elapsed / 950) % 5;
  if (step !== lastStep) {
    drawHistory(step);
    lastStep = step;
  }
}
function tick(now) {
  if (!running || !visible) return;
  if (now-last >= 33) {
    elapsed += Math.min(now-last, 65);
    last = now;
    render();
  }
  animationId = requestAnimationFrame(tick);
}
function updatePlayback() {
  pause.textContent = running ? 'Pause animations' : 'Play animations';
  cancelAnimationFrame(animationId);
  if (running && visible) animationId = requestAnimationFrame(tick);
}
pause.onclick = () => { running = !running; updatePlayback(); };
const hammer = document.querySelector('#hammer video');
slider.oninput = () => {
  const index = Number(slider.value);
  slider.setAttribute('aria-valuetext', weights[index].toFixed(1));
  hammer.poster = 'media/hammer-' + index + '.jpg';
  hammer.src = 'media/hammer-' + index + '.mp4';
  document.querySelector('#outcome').textContent = [0, 2].includes(index) ? 'Success' : 'Failure';
  if (!reduced) hammer.play().catch(() => {});
  document.querySelector('#weight').textContent = weights[slider.value].toFixed(1).replace('-', '−');
  drawFlow(elapsed);
};
new IntersectionObserver(entries => {
  visible = entries[0].isIntersecting;
  updatePlayback();
}).observe(document.querySelector('#method'));
render();
