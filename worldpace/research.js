const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const demo = document.querySelector('#demo video');
const filmCover = document.querySelector('.film-cover');
function playFilm() {
  filmCover.hidden = true;
  demo.play().catch(() => { demo.controls = true; });
}
filmCover.onclick = () => playFilm();
document.querySelector('[data-film]').onclick = () => playFilm();
demo.onended = () => { filmCover.hidden = false; };
document.querySelector('#copy').onclick = async event => {
  const button = event.currentTarget;
  const code = document.querySelector('#citation code');
  try {
    await navigator.clipboard.writeText(code.textContent);
    button.textContent = 'Copied';
  } catch {
    window.getSelection().selectAllChildren(code);
    button.textContent = 'Text selected';
  }
  setTimeout(() => { button.textContent = 'Copy BibTeX'; }, 2200);
};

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
const bowls = document.querySelector('#bowls');
const bottle = document.querySelector('#bottle');
selectGroup('#comparisons .switch', index => {
  bowls.hidden = index !== 0;
  bottle.hidden = index !== 1;
  if (bottle.hidden) bottle.querySelector('video').pause();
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
    const color = guided ? '#ff6176' : '#ad99ff';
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
// A schematic of the two feature streams and the spatial / temporal objectives.
const diagram = document.querySelector('#alignment').getContext('2d');
diagram.scale(2, 2);
const strips = ['generated', 'history'].map(name => {
  const img = new Image();
  img.src = 'media/' + name + '-strip.jpg';
  img.onload = () => drawAlignment(elapsed);
  return img;
});
function label(text, x, y, color = '#eadfff') {
  diagram.fillStyle = color;
  diagram.font = '600 15px Segoe UI, sans-serif';
  diagram.textAlign = 'center';
  diagram.fillText(text, x, y);
}
function pulse(x1, y1, x2, y2, phase, color) {
  diagram.strokeStyle = color + '80';
  diagram.lineWidth = 1.5;
  diagram.beginPath();
  diagram.moveTo(x1, y1);
  diagram.lineTo(x2, y2);
  diagram.stroke();
  diagram.fillStyle = color;
  diagram.beginPath();
  diagram.arc(x1+(x2-x1)*phase, y1+(y2-y1)*phase, 3.3, 0, Math.PI*2);
  diagram.fill();
}
function drawAlignment(time) {
  diagram.clearRect(0,0,570,320);
  const cycle = time / 3400;
  const phase = cycle % 1;
  const first = Math.floor(time / 1550) % 6;
  const violet = '#bf9aff';
  const teal = '#87ddcf';
  for (let row = 0; row < 2; row++) {
    const y = 76 + row * 155;
    const color = row ? teal : violet;
    label(row ? 'Recorded observations' : 'Generated context', 97, y-43, color);
    for (let i=0; i<3; i++) {
      const image = i === 0 ? strips[1] : strips[row];
      const frame = i === 0 ? 0 : first + i;
      if (image.naturalWidth) diagram.drawImage(image, frame*192, 0, 192, 144, 5+63*i, y-24, 60, 45);
    }
    pulse(193,y,233,y,phase,color);
    diagram.fillStyle = row ? '#143536' : '#35254f';
    diagram.strokeStyle = color;
    diagram.beginPath();
    diagram.roundRect(234,y-30,105,60,9);
    diagram.fill();
    diagram.stroke();
    label(row ? 'DINO' : 'Video DiT',286,y-2,color);
    label(row ? 'Frozen' : 'Causal',286,y+17);
    pulse(341,y,382,y,phase,color);
    for (let k=0; k<2; k++) {
      const left = 385 + 102*k;
      label(k ? 't + 1' : 't',left+34,y-40);
      for (let i=0; i<6; i++) {
        for (let j=0; j<5; j++) {
          const signal = Math.sin(i*2+j*3+cycle*4+k*2+row*.4);
          diagram.globalAlpha = .3+.65*(signal+1)/2;
          diagram.fillStyle = color;
          diagram.fillRect(left+i*12, y-29+j*12, 10, 10);
        }
      }
      diagram.globalAlpha = 1;
    }
    pulse(459,y,483,y,phase,'#e9c9ff');
  }
  pulse(420,109,420,197,phase,violet);
  pulse(522,109,522,197,phase,violet);
  pulse(100,205,100,103,phase,teal);
  label('GT anchor', 149, 160, teal);
  diagram.fillStyle = '#0a1315';
  diagram.fillRect(370,140,199,26);
  label('Spatial alignment',471,158,violet);
  label('Temporal alignment  ΔF',470,296,violet);
  diagram.strokeStyle=violet;
  diagram.strokeRect(385+102*Math.floor(phase*2),46,70,60);
  diagram.strokeRect(385+102*Math.floor(phase*2),201,70,60);
}
let animationId;
let elapsed = 0;
let last = 0;
let running = !reduced;
let visible = false;
const pause = document.querySelector('#animate');
function render() {
  drawFlow(elapsed);
  drawAlignment(elapsed);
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
  const outcome = document.querySelector('#outcome');
  const success = index === 0 || index === 2;
  outcome.textContent = success ? 'Success' : 'Failure';
  outcome.dataset.success = String(success);
  if (!reduced) hammer.play().catch(() => {});
  document.querySelector('#weight').textContent = weights[slider.value].toFixed(1).replace('-', '−');
  drawFlow(elapsed);
};
new IntersectionObserver(entries => {
  visible = entries[0].isIntersecting;
  updatePlayback();
}).observe(document.querySelector('#method'));
render();
