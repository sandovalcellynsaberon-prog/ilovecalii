const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const song = $('song'), video = $('video');

/* sky particles */
function particle(parent, cls, text, css) {
  const e = document.createElement('i');
  e.className = cls; e.textContent = text; e.style.cssText = css;
  parent.append(e); return e;
}
for (let i = 0; i < 28; i++)
  particle(document.body, 'p', ['♥', '✦', '•', '✧'][i % 4],
    `left:${rand(0,97)}%;top:${rand(20,100)}%;font-size:${rand(8,20)}px;animation-duration:${rand(9,20)}s;animation-delay:-${rand(0,15)}s`);
for (let i = 0; i < 3; i++) {
  particle($('sky'), 'cloud', '', `top:${12+i*28}%;animation-delay:-${i*17}s`);
  particle($('sky'), 'shoot', '', `left:${i*30}%;top:${8+i*15}%;animation-delay:${i*2.3}s`);
}
function burst(x, y, n = 14) {
  for (let i = 0; i < n; i++) {
    const s = particle(document.body, 'p', i % 2 ? '💙' : '✨', `left:${x}px;top:${y}px;z-index:20;animation:none`);
    s.animate([{opacity:1}, {transform:`translate(${rand(-90,90)}px,${rand(-90,90)}px)`, opacity:0}], 900).onfinish = () => s.remove();
  }
}

/* envelope */
let opened = false;
function openEnvelope() {
  if (opened) return; opened = true;
  $('env').classList.add('shake');
  setTimeout(() => {
    $('env').className = 'open'; $('tap').hidden = $('intro').hidden = true;
    burst(innerWidth / 2, innerHeight / 3, 24);
  }, 600);
  setTimeout(() => {
    $('ask').hidden = false; $('arena').style.visibility = 'hidden';
    const msg = 'Happy New Year, my love. I have a Surprise for you, do you want to see?';
    let i = 0;
    const t = setInterval(() => {
      $('typed').textContent = msg.slice(0, ++i);
      if (i === msg.length) { clearInterval(t); $('arena').style.visibility = ''; $('ask').scrollIntoView({block:'end', behavior:'smooth'}); }
    }, 45);
  }, 1800);
}
$('env').onclick = openEnvelope;
$('env').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') openEnvelope(); };

/* YES runs away twice. NO intentionally has no handler. */
let clicks = 0;
$('yes').onclick = () => {
  const b = $('yes'), r = b.getBoundingClientRect();
  burst(r.x + r.width / 2, r.y);
  clicks++;
  if (clicks < 3) {
    b.style.left = clicks === 1 ? 'calc(100% - 115px)' : '5px';
    b.style.top = clicks === 1 ? '5px' : '135px';
    $('tease').textContent = clicks === 1 ? 'Hihi, catch me, love!' : 'One more time, baby! Almost there!';
    return;
  }
  if (clicks > 3) return;
  /* prime audio inside the tap so it may start on scroll */
  song.muted = true;
  song.play().then(() => { song.pause(); song.currentTime = 0; song.muted = false; }).catch(() => song.muted = false);
  burst(innerWidth / 2, innerHeight / 2, 40);
  $('opening').animate([{opacity:1}, {opacity:0}], {duration:1400, fill:'forwards'}).onfinish = () => {
    $('opening').hidden = true; $('main').hidden = false; $('music').hidden = false;
    document.body.classList.remove('locked'); scrollTo(0, 0);
    $('main').animate([{opacity:0}, {opacity:1}], 1200);
  };
};

/* music */
let started = false, fader;
function fade(to) {
  clearInterval(fader);
  fader = setInterval(() => {
    const d = to - song.volume;
    if (Math.abs(d) < .03) { song.volume = to; clearInterval(fader); }
    else song.volume += Math.sign(d) * .025;
  }, 100);
}
const level = () => !video.paused && !video.muted ? .08 : .45;
function playSong() {
  song.volume = 0;
  song.play().then(() => fade(level())).catch(() => started = false);
}
$('music').onclick = () => { started = true; song.paused ? playSong() : song.pause(); };
song.onplay = () => $('music').textContent = '♫ Pause';
song.onpause = () => $('music').textContent = '♫ Play';
['play', 'pause', 'ended', 'volumechange'].forEach(ev => video.addEventListener(ev, () => fade(level())));

addEventListener('scroll', () => {
  if (!started && !$('main').hidden && scrollY > 80) { started = true; playSong(); }
  const r = $('letter').getBoundingClientRect();
  $('bar').style.width = Math.min(1, Math.max(0, (innerHeight - r.top) / r.height)) * 100 + '%';
}, {passive:true});

const io = new IntersectionObserver(list => list.forEach(x => {
  if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); }
}), {threshold:.1});
document.querySelectorAll('.reveal,.sign').forEach(e => io.observe(e));

/* proposal */
$('surprise').onclick = () => { $('proposal').hidden = false; document.body.classList.add('locked'); };
$('accept').onclick = () => {
  burst(innerWidth / 2, innerHeight / 2, 60);
  $('proposal').hidden = true; $('love').hidden = false;
};

/* wedding game: plan it, catch the blessings, get the certificate */
const rounds = [
  ['Where do we say "I do"?', ['⛪ Church', '🏖️ Beach', '🌷 Garden']],
  ['What is our motif?', ['🩵 Sky blue', '💜 Lavender', '🤍 All white']],
  ['Where is our honeymoon?', ['🏝️ Palawan', '🗼 Japan', '🏔️ Baguio']]
];
let picks = [], timer;
function button(text, fn) {
  const b = document.createElement('button');
  b.className = 'btn'; b.textContent = text; b.onclick = fn;
  $('play').append(b);
}
function choose(n) {
  $('play').textContent = '';
  if (n === rounds.length) return catchGame();
  $('prompt').textContent = rounds[n][0];
  rounds[n][1].forEach(o => button(o, () => { picks[n] = o; choose(n + 1); }));
}
function catchGame() {
  let score = 0;
  const field = document.createElement('div');
  field.className = 'field'; $('play').append(field);
  const show = () => $('prompt').textContent = `Tap the rings and flowers for our big day: ${score}/10`;
  show();
  timer = setInterval(() => {
    const b = document.createElement('button');
    b.className = 'item'; b.textContent = ['💍', '💐', '🕊️', '🎂'][Math.floor(rand(0, 4))];
    b.style.left = rand(0, 80) + '%';
    b.onanimationend = () => b.remove();
    b.onpointerdown = e => {
      burst(e.clientX, e.clientY, 6); b.remove(); score++; show();
      if (score === 10) { clearInterval(timer); finish(); }
    };
    field.append(b);
  }, 700);
}
function finish() {
  $('play').textContent = '';
  $('prompt').textContent = `Just married (in our game, for now)! Mr. & Mrs. 💍 Our wedding: ${picks.join(', ')}. See you at the real one, my love.`;
  burst(innerWidth / 2, innerHeight / 2, 50);
  button('Plan it again', () => choose(0));
}
$('toGame').onclick = () => { $('love').hidden = true; $('game').hidden = false; choose(0); };
