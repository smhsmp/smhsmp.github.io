{
// Date d'ouverture : change-la ici (+01:00 = heure de Paris en hiver)
const OPEN = new Date('2027-01-30T20:00:00+01:00');

// Adresse du serveur : à remplir SEULEMENT le jour de l'ouverture.
// Tout ce qui est écrit ici est visible par n'importe qui, même avant la fin du décompte.
const ADRESSE = '';
const PORT_BEDROCK = '';

const $ = id => document.getElementById(id);
const all = q => [...document.querySelectorAll(q)];
const pad = n => String(n).padStart(2, '0');

const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// L'adresse ne s'affiche qu'une fois le serveur ouvert
const reveal = () => {
  const ok = !!ADRESSE;
  $('time2').hidden = true;
  $('ltitre').textContent = ok ? 'L’adresse est dévoilée !' : 'Le serveur est ouvert !';
  $('ltexte').textContent = ok ? 'Copie-la et rejoins-nous.' : 'L’adresse arrive ici dans un instant. Regarde aussi sur le Discord.';
  if (!ok) return;
  all('.adr').forEach(e => { e.textContent = ADRESSE; });
  all('.port').forEach(e => { e.textContent = PORT_BEDROCK; });
  all('.copie').forEach(b => { b.disabled = false; b.textContent = 'Copier l’adresse'; });
};

// Compte à rebours
const put = (id, v) => {
  const e = $(id);
  if (e.textContent === String(v)) return;
  e.textContent = v;
  if (!calm) e.animate([{transform: 'translateY(-10px)', opacity: .3}, {transform: 'none', opacity: 1}], {duration: 260, easing: 'ease-out'});
};
let timer;
const tick = () => {
  const left = Math.ceil((OPEN - Date.now()) / 1000);
  if (left <= 0) {
    $('titre').textContent = 'Le serveur est ouvert !';
    $('time').hidden = $('agenda').hidden = true;
    $('jmenu').textContent = 'Le serveur est ouvert';
    $('fuseau').textContent = 'Ouvert à tous, sur Java et Bedrock.';
    document.body.classList.add('open');
    reveal();
    clearInterval(timer);
    return;
  }
  const days = Math.floor(left / 86400);
  put('j', days);
  put('j2', days);
  put('h', pad(Math.floor(left / 3600) % 24));
  put('h2', pad(Math.floor(left / 3600) % 24));
  put('m', pad(Math.floor(left / 60) % 60));
  put('m2', pad(Math.floor(left / 60) % 60));
  put('s', pad(left % 60));
  put('s2', pad(left % 60));
  $('jmenu').textContent = days ? `Ouverture dans ${days} jour${days > 1 ? 's' : ''}` : 'Ouverture aujourd’hui';
};
timer = setInterval(tick, 1000);
tick();

// Menu
const menu = open => {
  $('menu').hidden = !open;
  $('burger').setAttribute('aria-expanded', open);
  document.body.style.overflow = open ? 'hidden' : '';
};
$('burger').addEventListener('click', () => menu($('menu').hidden));
addEventListener('keydown', e => e.key === 'Escape' && menu(false));

// Pages : une par ancre (#regles, #staff...)
const views = all('.view');
const show = first => {
  const id = location.hash.slice(1).split('/')[0];
  const v = views.find(x => x.id === id) || views[0];
  views.forEach(x => x.hidden = x !== v);
  all('a[href^="#"]').forEach(a => a.getAttribute('href') === '#' + v.id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  menu(false);
  scrollTo(0, 0);
  if (first !== true) v.querySelector('h1').focus({preventScroll: true});
};
addEventListener('hashchange', show);
show(true);
document.addEventListener('click', e => { if (e.target.closest('a[aria-current]')) { menu(false); scrollTo(0, 0); } });

// Décor : pétales qui tombent des cerisiers, ciel qui suit la souris
if (!calm) {
  const TREES = [3, 26, 29, 71, 74, 95];
  $('petales').innerHTML = Array.from({length: 24}, (_, i) => {
    const r = Math.random;
    return `<i style="left:${TREES[i % 6] + r() * 5 - 3}%;top:${66 + r() * 10}%;animation-duration:${6 + r() * 6}s;animation-delay:-${r() * 12}s"></i>`;
  }).join('');
  document.querySelector('.hero').addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const x = e.clientX / innerWidth - .5;
    $('fond').style.translate = `${x * -14}px`;
    $('ciel').style.translate = `${x * -40}px`;
  });
  const io = new IntersectionObserver(list => list.forEach(x => { if (x.isIntersecting) { x.target.classList.add('vu'); io.unobserve(x.target); } }), {threshold: .4});
  all('.feat .ico, .go .ico, .rows .ico, .disc > .dl').forEach(x => io.observe(x));
}

// Copier l'adresse
all('.copie').forEach(b => {
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(ADRESSE); b.textContent = 'Adresse copiée !'; }
    catch { b.textContent = ADRESSE; }
    setTimeout(() => b.textContent = 'Copier l’adresse', 2500);
  });
});

// Galerie
const gal = $('gal');
const slide = d => gal.scrollBy({left: d * gal.clientWidth * .8, behavior: 'smooth'});
$('prev').addEventListener('click', () => slide(-1));
$('next').addEventListener('click', () => slide(1));
gal.addEventListener('keydown', e => { const d = {ArrowLeft: -1, ArrowRight: 1}[e.key]; if (d) { e.preventDefault(); slide(d); } });

// Outils
const KEY = 'smh-outils';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
let nether = !!saved.nether;
['px', 'pz', 'nb'].forEach(i => { if (saved[i] != null) $(i).value = saved[i]; });
const nf = n => n.toLocaleString('fr-FR');
const calc = () => {
  const x = $('px').valueAsNumber, z = $('pz').valueAsNumber, n = $('nb').valueAsNumber;
  $('over').setAttribute('aria-pressed', !nether);
  $('neth').setAttribute('aria-pressed', nether);
  const c = v => nether ? v * 8 : Math.floor(v / 8);
  $('pres').textContent = isNaN(x) || isNaN(z) ? 'Entre X et Z' : `${nether ? 'Overworld' : 'Nether'} : X ${nf(c(x))}, Z ${nf(c(z))}`;
  if (!(n >= 0)) $('sres').textContent = 'Entre un nombre de blocs';
  else {
    const k = Math.floor(n / 64), r = n % 64, d = Math.ceil(n / 64 / 54);
    $('sres').textContent = `${nf(k)} stack${k > 1 ? 's' : ''}${r ? ` et ${r}` : ''}, soit ${nf(d)} double${d > 1 ? 's' : ''} coffre${d > 1 ? 's' : ''}`;
  }
  try { localStorage.setItem(KEY, JSON.stringify({nether, px: $('px').value, pz: $('pz').value, nb: $('nb').value})); } catch {}
};
['px', 'pz', 'nb'].forEach(i => $(i).addEventListener('input', calc));
$('over').addEventListener('click', () => { nether = false; calc(); });
$('neth').addEventListener('click', () => { nether = true; calc(); });
calc();

const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null && text !== '') e.textContent = text; if (cls) e.className = cls; return e; };

// Quiz : chaque réponse vaut un point pour le profil du même rang
const PROFILES = [
  ['Bâtisseur', 'Tu vois un château là où les autres voient un tas de cailloux. Trouve un beau terrain et fais-toi livrer en pierre par les mineurs.'],
  ['Guerrier', 'Tu vis pour le duel. Soigne ton armure, ton bouclier et ta réputation, et garde un œil sur les règles PvP.'],
  ['Marchand', 'Tout s’achète, surtout à toi. Repère ce qui manque aux autres et deviens le plus riche du serveur.'],
  ['Explorateur', 'Ta base, c’est l’horizon. Emporte un lit, de quoi manger, et reviens avec ce que personne n’a trouvé.']
];
const ASK = [
  ['Première chose que tu fais en arrivant ?', ['Je cherche l’endroit parfait pour ma base', 'Je me fabrique une épée', 'Je ramasse tout ce qui se vend', 'Je pars tout droit et je regarde ce qu’il y a']],
  ['Tu trouves dix diamants.', ['Une pioche, pour mieux construire', 'Un plastron et une épée', 'Je les vends au meilleur prix', 'Je note la grotte et je continue']],
  ['Un inconnu approche de chez toi.', ['Je lui fais visiter', 'Je sors le bouclier, on ne sait jamais', 'Je lui propose une affaire', 'Il ne trouvera personne, je suis déjà loin']],
  ['Ton plus grand rêve sur le serveur ?', ['Une cité dont tout le monde parle', 'Être craint au combat', 'Être le plus riche', 'Avoir vu chaque recoin de la carte']]
];
let answers = [];
const quiz = () => {
  const box = $('qz'), i = answers.length;
  box.replaceChildren();
  if (i < ASK.length) {
    const p = el('progress'); p.max = ASK.length; p.value = i; p.setAttribute('aria-label', 'Avancement');
    box.append(p, el('h2', ASK[i][0]));
    ASK[i][1].forEach((t, k) => { const b = el('button', t, 'btn or'); b.addEventListener('click', () => { answers.push(k); quiz(); }); box.append(b); });
    return;
  }
  const score = [0, 0, 0, 0];
  answers.forEach(a => score[a]++);
  const [name, text] = PROFILES[score.indexOf(Math.max(...score))];
  const row = el('div', '', 'acts'), again = el('button', 'Refaire le quiz', 'btn alt'), go = el('a', 'Rejoindre le serveur', 'btn');
  go.href = '#rejoindre';
  again.addEventListener('click', () => { answers = []; quiz(); });
  row.append(go, again);
  box.append(el('h2', `Tu es ${name.toLowerCase()} !`), el('p', text), row);
};
quiz();

// ---------- En direct : Discord ----------
fetch('https://discord.com/api/v10/invites/JTqfZQ7jvd?with_counts=true').then(r => r.json()).then(d => {
  if (!d.approximate_member_count) return;
  $('dmem').textContent = nf(d.approximate_member_count);
  $('don').textContent = nf(d.approximate_presence_count);
}).catch(() => all('.live a[target]').forEach(a => a.hidden = true));

// ---------- Classement et profils ----------
// Fichier envoyé par le plugin SMHClassement du serveur
const SCORES = 'https://raw.githubusercontent.com/smhsmp/donnees/main/classement.json';
const COUL = {argent: '#ffe14d', membres: '#7ab8ff', niveau: '#55e6e6', kills: '#ff6b6b', morts: '#ff7af2', temps: '#6df06a', eclats: '#6fdcff', mobs: '#8fe07a', casses: '#ffb066', poses: '#ff9a7a'};
const PER = [['v', 'Depuis le début'], ['s', 'Cette semaine'], ['m', 'Ce mois']];
let boards = [['argent', 'Argent', '$'], ['niveau', 'Niveau', ''], ['kills', 'Kills', ''], ['morts', 'Morts', ''], ['temps', 'Temps de jeu', 'h'], ['eclats', 'Éclats gagnés', ''], ['mobs', 'Mobs tués', ''], ['casses', 'Blocs cassés', ''], ['poses', 'Blocs posés', '']].map(([id, titre, unite]) => ({id, titre, unite}));
let players = [], teams = [], board = 'argent', per = 'v', me = '', qui = 'j';
// Une équipe = la somme de ses membres
const EQ = ['argent', 'membres', 'kills', 'niveau', 'temps'];
const group = () => { const g = {}; players.filter(p => p.equipe).forEach(p => { const e = g[p.equipe] ||= {nom: p.equipe, eq: true, qui: [], v: {membres: 0}, s: {membres: 0}, m: {membres: 0}}; e.qui.push(p.nom); e.v.membres++; ['v', 's', 'm'].forEach(k => EQ.forEach(i => { if (i !== 'membres' && p[k][i] != null) e[k][i] = (e[k][i] || 0) + p[k][i]; })); }); teams = Object.values(g); };
try { me = localStorage.getItem('smh-profil') || ''; } catch {}
const ico = k => { const t = $('ico').content, i = t.querySelector(`[data-k="${CSS.escape(k)}"]`) || t.querySelector('[data-k=autre]'), s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 64 64'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = i.innerHTML; return s; };
const FACES = [['#4b2f22', '#e8b48c', '#2f6fd0'], ['#ff6fa0', '#f3cba6', '#14967f'], ['#2a2a30', '#c98f6b', '#5a3a1e'], ['#d9b24c', '#f0c8a0', '#2f8fd0'], ['#7a3fd1', '#e8b48c', '#3b2a5c']];
const skins = {};
const skin = h => skins[h] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => i.naturalWidth === 64 && i.naturalHeight === 64 ? ok(i.src) : no(); i.onerror = no; i.src = 'https://textures.minecraft.net/texture/' + h; });
const head = p => {
  const box = el('span', '', 'tete');
  if (p.eq) {
    const c = FACES[[...p.nom].reduce((a, c) => a + c.charCodeAt(0), 0) % FACES.length][2];
    box.innerHTML = `<svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><path fill="#5a3a1e" d="M1 0h6v1H1z"/><path fill="${c}" d="M1 1h6v6H6v1H5V7H3v1H2V7H1z"/><path fill="#fff" d="M3 2h2v1h1v1H5v1H3V4H2V3h1z"/></svg>`;
    return box;
  }
  const [h, k, e] = FACES[[...p.nom].reduce((a, c) => a + c.charCodeAt(0), 0) % FACES.length];
  box.innerHTML = `<svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><path fill="${k}" d="M0 0h8v8H0z"/><path fill="${h}" d="M0 0h8v2H0zM0 2h1v1H0zM7 2h1v1H7z"/><path fill="#fff" d="M1 4h1v1H1zM6 4h1v1H6z"/><path fill="${e}" d="M2 4h1v1H2zM5 4h1v1H5z"/><path fill="#8a4b3a" d="M3 6h2v1H3z"/></svg>`;
  if (p.skin) skin(p.skin).then(u => { box.innerHTML = `<svg viewBox="0 0 8 8" aria-hidden="true"><image href="${u}" x="-8" y="-8" width="64" height="64" style="image-rendering:pixelated"/><svg viewBox="0 0 8 8"><image href="${u}" x="-40" y="-8" width="64" height="64" style="image-rendering:pixelated"/></svg></svg>`; }).catch(() => {});
  return box;
};
// Corps entier : on découpe la face avant de chaque morceau du skin [x, y, largeur, hauteur, u, v]
const PARTS = [[4, 0, 8, 8, 8, 8], [4, 8, 8, 12, 20, 20], [0, 8, 4, 12, 44, 20], [12, 8, 4, 12, 36, 52], [4, 20, 4, 12, 4, 20], [8, 20, 4, 12, 20, 52], [4, 0, 8, 8, 40, 8], [4, 8, 8, 12, 20, 36], [0, 8, 4, 12, 44, 36], [12, 8, 4, 12, 52, 52], [4, 20, 4, 12, 4, 36], [8, 20, 4, 12, 4, 52]];
const body = p => {
  const h = head(p);
  if (p.skin) skin(p.skin).then(u => {
    const c = el('div', '', 'corps');
    PARTS.forEach(([x, y, w, t, a, b]) => { const i = el('i'), m = n => `calc(${n}*var(--u))`; i.style.cssText = `left:${m(x)};top:${m(y)};width:${m(w)};height:${m(t)};background-image:url(${u});background-position:${m(-a)} ${m(-b)}`; c.append(i); });
    h.replaceWith(c);
  }).catch(() => {});
  return h;
};
const amount = (v, u) => (v >= 1e9 ? nf(Math.round(v / 1e7) / 100) + ' Md' : v >= 1e6 ? nf(Math.round(v / 1e4) / 100) + ' M' : nf(Math.round(v * 10) / 10)) + (u ? ' ' + u : '');
const gain = (v, u) => (v > 0 ? '+' : v < 0 ? '-' : '') + amount(Math.abs(v), u);
const ranked = (id, k, l = players) => l.filter(p => p[k][id] > 0).sort((a, b) => b[k][id] - a[k][id] || a.nom.localeCompare(b.nom));
const place = n => n === 1 ? '1er' : nf(n) + 'e';
const link = p => { if (p.eq) return el('span', p.nom); const a = el('a', p.nom); a.href = '#joueur/' + encodeURIComponent(p.nom); return a; };
const line = (p, i, b, k) => {
  const li = el('li', '', p ? (me && p.nom === me ? 'moi' : '') : 'vide'), n = el('span', p ? '' : '–', 'n');
  if (p) n.append(link(p));
  li.append(el('span', `${i + 1}.`), p ? head(p) : el('span'), n, el('span', p ? (k === 'v' ? amount : gain)(p[k][b.id], b.unite) : '', 'val'));
  return li;
};
const list = (rows, from, b, k) => { const o = el('ol', '', 'rang'); o.append(...rows.map((p, i) => line(p, i + from, b, k))); return o; };
const fill = (rows, n) => Array.from({length: n}, (_, i) => rows[i]);
const tabs = (box, items, now, pick) => box.replaceChildren(...items.map(([id, t]) => {
  const x = el('button', t);
  if (COUL[id]) x.style.setProperty('--c', COUL[id]);
  x.setAttribute('aria-pressed', id === now);
  x.addEventListener('click', () => { pick(id); draw(); [...box.children][items.findIndex(i => i[0] === id)].focus(); });
  return x;
}));
const draw = () => {
  const eq = qui === 'e', bs = eq ? EQ.map(i => i === 'membres' ? {id: i, titre: 'Membres', unite: ''} : boards.find(x => x.id === i)).filter(Boolean) : boards;
  const b = bs.find(x => x.id === board) || bs[0], box = $('cbois');
  if (b.id === 'membres') per = 'v';
  const rows = ranked(b.id, per, eq ? teams : players);
  tabs($('cqui'), [['j', 'Joueurs'], ['e', 'Équipes']], qui, id => { qui = id; });
  tabs($('ctabs'), bs.map(x => [x.id, x.titre]), b.id, id => { board = id; });
  tabs($('cper'), b.id === 'membres' ? PER.slice(0, 1) : PER, per, id => { per = id; });
  box.style.setProperty('--c', COUL[b.id] || '#ffc53a');
  box.replaceChildren(el('h2', eq ? {argent: 'Équipes les plus riches', membres: 'Équipes avec le plus de membres', kills: 'Équipes avec le plus de kills', niveau: 'Équipes avec le plus de niveaux', temps: 'Équipes les plus actives'}[b.id] : b.titre));
  // Podium pour les trois premiers, même quand il reste des places vides, puis la liste à partir du 4e
  const o = el('ol', '', 'pod');
  fill(rows, 3).forEach((p, i) => {
    const li = el('li', '', p ? '' : 'libre'), n = el('b');
    if (p) n.append(link(p)); else n.textContent = 'Place libre';
    const h = p ? head(p) : el('span', '?', 'tete');
    if (!i) { const k = el('span', '', 'cour'); k.innerHTML = '<svg viewBox="0 0 13 8" shape-rendering="crispEdges" aria-hidden="true"><path fill="#ffd35a" d="M0 0h1v2h1v1h1v1h1v-1h1v-1h1V0h1v2h1v1h1v1h1V3h1V2h1V0h1v8H0z"/><path fill="#e08c1f" d="M0 6h13v2H0z"/><path fill="#e0364f" d="M2 6h1v1H2zM10 6h1v1h-1z"/><path fill="#4fe0d4" d="M6 6h1v1H6z"/></svg>'; li.append(k); }
    li.append(h, n, el('span', p ? (per === 'v' ? amount : gain)(p[per][b.id], b.unite) : '', 'val'), el('i', i ? `${i + 1}e` : '1er'));
    o.append(li);
  });
  box.append(o, list(fill(rows.slice(3), Math.max(7, Math.min(22, rows.length - 3))), 3, b, per));
  const m = boards[0], c = $('chome');
  c.style.setProperty('--c', COUL[m.id] || '#ffc53a');
  c.replaceChildren(el('h3', m.titre), list(fill(ranked(m.id, 'v'), 5), 0, m, 'v'));
};
const low = t => t.toLowerCase();
const find = q => players.find(p => low(p.nom) === low(q)) || players.find(p => low(p.nom) === '.' + low(q));
const box = (icon, title, right, big, extra) => { const a = el('article', '', 'rg'), h = el('header'); h.append(ico(icon), el('span', title)); if (right) h.append(el('b', right)); a.append(h, el('p', big, 'gros'), ...extra); return a; };
const profile = () => {
  const out = $('profil'), raw = location.hash.startsWith('#joueur/') ? location.hash.slice(8) : '';
  let q = raw;
  try { q = decodeURIComponent(raw); } catch {}
  $('moi').replaceChildren();
  if (me) { const b = el('button', `Mon profil (${me})`); b.addEventListener('click', () => { location.hash = '#joueur/' + encodeURIComponent(me); }); $('moi').append(b); }
  out.replaceChildren();
  if (!q) return;
  const p = find(q);
  if (!p) { out.append(el('p', players.length ? `Aucun joueur ne s’appelle « ${q} ». Vérifie le pseudo, il doit s’être déjà connecté au serveur.` : 'Les profils ne sont pas encore disponibles. Reviens après l’ouverture.', 'etat')); return; }
  const card = el('article', '', 'card fiche'), t = el('div'), dl = el('dl', '', 'chiffres'), since = p.arrive ? 'Arrivé le ' + new Date(p.arrive + 'T12:00').toLocaleDateString('fr-FR', {dateStyle: 'long'}) : 'Joueur de SMH SMP';
  boards.forEach(b => { if (p.v[b.id] == null) return; const d = el('div'); d.append(el('dt', b.titre), el('dd', amount(p.v[b.id], b.unite))); dl.append(d); });
  t.append(el('h2', p.nom), el('p', (p.equipe ? `Équipe ${p.equipe}. ` : '') + since, 'sous'), dl);
  if (me !== p.nom) { const b = el('button', 'C’est moi', 'btn or slim'); b.addEventListener('click', () => { me = p.nom; try { localStorage.setItem('smh-profil', me); } catch {} profile(); draw(); }); t.append(b); }
  card.append(body(p), t);
  const g = el('div', '', 'rgs');
  boards.forEach(b => {
    if (p.v[b.id] == null) return;
    const i = ranked(b.id, 'v').indexOf(p), s = el('small');
    [['Semaine', 's'], ['Mois', 'm']].forEach(([n, k]) => { const x = el('span', n + ' '); x.append(el('b', gain(p[k][b.id] || 0, b.unite))); s.append(x); });
    g.append(box(b.id, b.titre, i < 0 ? 'Non classé' : place(i + 1), amount(p.v[b.id], b.unite), [s]));
  });
  out.append(card, el('h2', 'Ses classements', 'sec'), g);
  if (p.metiers.length) {
    const h = el('h2', 'Ses métiers', 'sec'), j = el('div', '', 'rgs');
    h.append(el('span', 'Niveau total ' + nf(p.metiers.reduce((a, m) => a + m.niveau, 0))));
    p.metiers.forEach(m => {
      const x = [];
      if (m.requis > 0 && m.xp >= 0) { const b = el('progress'), s = el('small'); b.max = m.requis; b.value = m.xp; b.setAttribute('aria-label', 'Progression'); s.textContent = `${nf(Math.max(0, Math.ceil(m.requis - m.xp)))} XP avant le niveau ${nf(m.niveau + 1)}`; x.push(b, s); }
      j.append(box('metier', m.nom, '', 'Niveau ' + nf(m.niveau), x));
    });
    out.append(h, j);
  }
};
all('.cform').forEach(f => f.addEventListener('submit', e => { e.preventDefault(); const v = f.querySelector('input').value.trim(); if (!v) return; const p = find(v), h = '#joueur/' + encodeURIComponent(p ? p.nom : v); if (location.hash === h) profile(); else location.hash = h; }));
addEventListener('hashchange', profile);
const nums = o => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => Number.isFinite(v)));
// Le bouton lit la toute dernière version chez GitHub ; la lecture automatique passe par une copie rapide
const DIRECT = 'https://api.github.com/repos/smhsmp/donnees/contents/classement.json';
let seen = 0, shown = 0;
const age = () => {
  if (!shown) return;
  const n = Math.max(0, Math.round((Date.now() - shown) / 6e4));
  all('.maj').forEach(e => { e.textContent = `Scores du serveur : ${n < 1 ? 'à l’instant' : n < 60 ? `il y a ${n} min` : `le ${new Date(shown).toLocaleString('fr-FR', {dateStyle: 'long', timeStyle: 'short'})}`}`; });
};
setInterval(age, 30000);
// Bandeau de statut : « phase de test » jusqu'à l'ouverture
const etat = d => {
  const allume = Date.now() - d.maj < 6e5, test = Date.now() < OPEN, n = Number(d.enLigne) || 0;
  $('etatbar').querySelector('.rond').className = 'rond ' + (test ? 'test' : allume ? 'ok' : 'ko');
  $('etat-titre').textContent = test ? 'En phase de test' : allume ? 'Serveur en ligne' : 'Serveur hors ligne';
  $('etat-joueurs').textContent = (test ? 'Pas encore ouvert · ' : '') + (allume ? `${n} joueur${n > 1 ? 's' : ''} connecté${n > 1 ? 's' : ''}` : 'serveur éteint pour le moment');
};
const load = async direct => {
  let note = '', ok = false;
  try {
    let r = direct === true ? await fetch(DIRECT, {headers: {Accept: 'application/vnd.github.raw+json'}, cache: 'no-store'}).catch(() => null) : null;
    if (!r || !r.ok) r = await fetch(SCORES + '?t=' + Math.floor(Date.now() / 6e4));
    if (!r.ok) throw 0;
    const d = await r.json();
    if (!Array.isArray(d.tableaux) || !d.tableaux.length || !Array.isArray(d.joueurs)) throw 0;
    // Une copie plus ancienne que ce qui est affiché ne remplace rien
    if (d.maj < seen) return 'same';
    const same = d.maj === seen;
    seen = d.maj;
    boards = d.tableaux.map(t => ({id: String(t.id), titre: String(t.titre || t.id), unite: String(t.unite || '')}));
    players = d.joueurs.filter(p => p && typeof p.nom === 'string').map(p => ({
      nom: p.nom, equipe: typeof p.equipe === 'string' ? p.equipe : '', skin: /^[0-9a-f]{20,80}$/.test(p.skin) ? p.skin : '', arrive: /^\d{4}-\d\d-\d\d$/.test(p.arrive) ? p.arrive : '', v: nums(p.v), s: nums(p.s), m: nums(p.m),
      metiers: (Array.isArray(p.metiers) ? p.metiers : []).filter(m => m && typeof m.nom === 'string' && Number.isFinite(m.niveau))
    }));
    group();
    if (!players.length) note = 'Les premiers noms arrivent dès que les joueurs se connectent.';
    shown = d.maj;
    ok = same ? 'same' : 'new';
    $('lserv').hidden = !(Date.now() - d.maj < 12e5 && d.enLigne > 0);
    $('njou').textContent = nf(d.enLigne || 0);
    etat(d);
    $('pseudos').replaceChildren(...players.slice(0, 500).map(p => { const o = el('option'); o.value = p.nom; return o; }));
  } catch {
    if (!players.length) note = Date.now() < OPEN ? 'Les tableaux et les profils se rempliront à l’ouverture du serveur, le samedi 30 janvier.' : 'Les scores ne sont pas disponibles pour le moment, réessaie bientôt.';
  }
  all('.view .etat:not(#profil .etat)').forEach(e => { e.textContent = note; });
  age();
  draw();
  profile();
  return ok;
};
draw();
load();
setInterval(() => document.hidden || load(), 120000);
all('.rafb').forEach(b => b.addEventListener('click', async () => {
  const bs = all('.rafb'), txt = t => bs.forEach(x => { x.querySelector('span').textContent = t; });
  bs.forEach(x => { x.disabled = true; x.classList.add('tourne'); });
  txt('Je regarde...');
  const [r] = await Promise.all([load(true), new Promise(k => setTimeout(k, 600))]);
  bs.forEach(x => x.classList.remove('tourne'));
  txt(r === 'new' ? 'C’est à jour !' : r === 'same' ? 'Déjà à jour' : 'Pas de scores');
  setTimeout(() => { bs.forEach(x => { x.disabled = false; }); txt('Rafraîchir'); }, 4000);
}));

// ---------- Vidéos ----------
const video = v => {
  const a = el('article', '', 'vid'), b = el('button'), i = new Image();
  i.src = `videos/${v.id}.webp`; i.alt = ''; i.loading = 'lazy';
  b.setAttribute('aria-label', 'Lire la vidéo : ' + v.titre);
  b.append(i);
  b.addEventListener('click', () => {
    const f = el('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.id)}?autoplay=1&rel=0&playsinline=1`;
    f.title = v.titre; f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
    b.replaceWith(f);
  });
  a.append(b, el('h3', v.titre), el('p', new Date(v.date + 'T12:00').toLocaleDateString('fr-FR', {dateStyle: 'long'})));
  return a;
};
fetch('videos.json').then(r => r.json()).then(l => {
  l = l.filter(v => /^[\w-]{11}$/.test(v.id));
  $('nvid').textContent = l.length;
  $('vids').replaceChildren(...l.map(video));
  if (l[0]) { $('vhome').replaceChildren(video(l[0])); $('ychaine').href = 'https://www.youtube.com/shorts/' + l[0].id; }
}).catch(() => { $('nvid').parentNode.parentNode.hidden = true; });

// ---------- Commandes ----------
$('cmq').addEventListener('input', () => {
  const w = norm($('cmq').value).split(/\s+/).filter(Boolean);
  let n = 0;
  all('.grp').forEach(g => {
    const t = norm(g.querySelector('h2').textContent);
    let k = 0;
    g.querySelectorAll('article').forEach(a => { const ok = w.every(x => (t + ' ' + norm(a.textContent)).includes(x)); a.hidden = !ok; k += ok; });
    g.hidden = !k;
    n += k;
  });
  $('cmv').hidden = n > 0;
});

// ---------- Recherche ----------
var norm = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’]/g, "'").toLowerCase();
const index = views.filter(v => v.id !== 'accueil').flatMap(v => {
  const page = v.querySelector('h1').textContent;
  return [{id: v.id, page, text: v.querySelector('.head p').textContent, top: 1}, ...[...v.querySelectorAll('.rows article, .paper li, .path li li, details, .news, .crew article, .card li, .cmds article, #serveur .rg, figcaption')].map(e => ({id: v.id, page, text: (e.querySelector('summary, h2')?.textContent ? e.querySelector('summary, h2').textContent + ' : ' : '') + (e.querySelector('p:not(.date):not(.role)') || e).textContent, e}))];
});
index.forEach(x => x.n = norm(x.page + ' ' + x.text));
const search = () => {
  const words = norm($('rq').value).split(/\s+/).filter(w => w.length > 1).map(w => w.length > 3 ? w.replace(/s$/, '') : w), out = $('rr');
  if (!words.length) { out.replaceChildren(el('p', 'Tape un mot : une règle, une question, un lieu...')); return; }
  const hits = index.filter(x => words.every(w => x.n.includes(w))).sort((a, b) => (b.top || 0) - (a.top || 0)).slice(0, 8);
  out.replaceChildren(...(hits.length ? hits.map(x => {
    const a = el('a'); a.href = '#' + x.id;
    a.append(el('b', x.page), el('small', x.text.length > 150 ? x.text.slice(0, 147) + '...' : x.text));
    a.addEventListener('click', () => { $('rech').close(); setTimeout(() => { if (x.e) { if (x.e.tagName === 'DETAILS') x.e.open = true; x.e.scrollIntoView({block: 'center'}); } }, 60); });
    return a;
  }) : [el('p', 'Rien trouvé. Demande sur le Discord, quelqu’un saura.')]));
};
$('chercher').addEventListener('click', () => { menu(false); $('rech').showModal(); $('rq').select(); search(); });
$('rx').addEventListener('click', () => $('rech').close());
$('rech').addEventListener('click', e => { if (e.target === $('rech')) $('rech').close(); });
$('rq').addEventListener('input', search);

// ---------- Compte Discord et demandes ----------
const W = 'https://smh-smp-site.smhdev.workers.dev';
const TYPES = [['bug', 'Bug ou perte d’objets'], ['joueur', 'Signaler un joueur'], ['sanction', 'Contester une sanction'], ['question', 'Poser une question'], ['idee', 'Proposer une idée'], ['autre', 'Autre']];
const ETAT = {recue: 'Reçue', encours: 'En cours', reglee: 'Réglée'};
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k) || ''; if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch {} return ''; };
let user = null, token = store('smh-session'), ready = !token;
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const api = async (path, opt = {}) => {
  const r = await fetch(W + path, {...opt, headers: {...(token ? {authorization: 'Bearer ' + token} : {}), ...(typeof opt.body === 'string' ? {'content-type': 'application/json'} : {})}}).catch(() => { throw new Error('Pas de connexion, réessaie dans un instant.'); });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401) { user = null; token = ''; store('smh-session', ''); face(); }
  if (!r.ok) throw new Error(d.erreur || 'Petit souci, réessaie dans un instant.');
  return d;
};
const btn = (t, cls, fn) => { const b = el('button', t, 'btn ' + cls); b.type = 'button'; b.addEventListener('click', fn); return b; };
const to = (t, h, cls) => { const a = el('a', t, cls); a.href = h; return a; };
const day = t => new Date(t).toLocaleString('fr-FR', {day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'});
const login = async b => {
  b.disabled = true;
  try {
    const {pret} = await (await fetch(W + '/')).json();
    if (!pret) { b.textContent = 'Ça arrive très bientôt !'; return; }
    const s = hex(crypto.getRandomValues(new Uint8Array(32)));
    store('smh-secret', s);
    location.href = W + '/connexion?defi=' + hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  } catch { b.disabled = false; b.textContent = 'Réessaie dans un instant'; }
};
const ask = why => {
  const c = el('div', '', 'card cnx'), b = btn('Se connecter avec Discord', 'dbtn', () => login(b));
  c.append(el('h2', 'Connecte-toi avec Discord'), el('p', why), b, el('p', 'Le site voit seulement ton pseudo, ton identifiant et ton avatar Discord. Jamais ton mot de passe, ni tes messages.', 'note'));
  return c;
};
const portrait = () => {
  const p = user.pseudo && find(user.pseudo);
  if (p) return head(p);
  const s = el('span', '', 'tete');
  if (user.avatar) { const i = new Image(); i.alt = ''; i.src = `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=128`; s.append(i); return s; }
  return head({nom: user.pseudo || user.nom});
};
const guest = $('moib').innerHTML;
const closeMe = () => { $('moim').hidden = true; $('moib').setAttribute('aria-expanded', 'false'); };
const face = () => {
  const b = $('moib');
  b.innerHTML = guest;
  b.classList.toggle('in', !!user);
  if (user) { b.replaceChildren(portrait()); if (user.neuf) b.append(el('b', user.neuf)); }
  const m = $('moim');
  m.replaceChildren();
  if (!user) return;
  const h = el('div', '', 'qui'), t = el('div');
  t.append(el('b', user.pseudo || user.nom), el('small', 'Discord : ' + user.nom));
  if (user.soutien) t.append(el('span', 'Soutien', 'gr'));
  h.append(portrait(), t);
  const d = to('Mes demandes', '#demandes');
  if (user.neuf) d.append(el('i', user.neuf));
  const out = el('button', 'Se déconnecter');
  out.type = 'button';
  out.addEventListener('click', async () => { closeMe(); await api('/deconnexion', {method: 'POST'}).catch(() => {}); user = null; token = ''; store('smh-session', ''); face(); pages(); });
  m.append(h, ...(user.pseudo ? [to('Mon profil', '#joueur/' + encodeURIComponent(user.pseudo))] : []), d, to('Mon compte', '#compte'), out);
};
$('moib').addEventListener('click', () => { if (!user) { closeMe(); location.hash = '#compte'; return; } const o = $('moim').hidden; $('moim').hidden = !o; $('moib').setAttribute('aria-expanded', o); });
document.addEventListener('click', e => { if (!e.target.closest('#moib, #moim') || e.target.closest('#moim a')) closeMe(); });
addEventListener('keydown', e => e.key === 'Escape' && closeMe());
const err = (box, m) => { const p = el('p', m, 'etat rouge'); p.setAttribute('role', 'alert'); box.querySelector('.rouge')?.remove(); box.append(p); };

const account = () => {
  const o = $('cpt');
  if (!ready) { o.replaceChildren(el('p', 'Un instant...', 'etat')); return; }
  if (!user) { o.replaceChildren(ask('Tu suis tes demandes, tu relies ton compte Minecraft et tu débloques le grade Soutien.')); return; }
  const a = el('article', '', 'card'), b = el('article', '', 'card'), w = el('div', '', 'duo');
  if (user.lie) {
    a.append(el('h2', 'Minecraft est relié'), el('p', `Tu joues avec ${user.pseudo}.`), to('Voir mon profil', '#joueur/' + encodeURIComponent(user.pseudo), 'btn'), btn('Délier', 'alt', async () => { try { await api('/delier', {method: 'POST'}); await refresh(); } catch (e) { err(a, e.message); } }));
  } else {
    const c = el('p', '', 'code'), g = btn('Avoir mon code', '', async () => { g.disabled = true; try { const d = await api('/code', {method: 'POST'}); c.textContent = '/discord ' + d.code; s.textContent = 'Tape cette commande dans le jeu. Le code marche pendant 10 minutes.'; g.textContent = 'Un autre code'; watch(); } catch (e) { err(a, e.message); } g.disabled = false; }), s = el('p', 'Prends un code ici, puis tape-le une seule fois dans le jeu.');
    a.append(el('h2', 'Relie ton compte Minecraft'), s, c, g);
  }
  b.append(el('h2', 'Grade Soutien'));
  const k = el('p', 'discord.gg/JTqfZQ7jvd', 'code');
  if (user.soutien) b.append(el('p', `Merci, ton grade est actif ! ${user.lie ? (user.recu ? 'Tu as déjà reçu ton argent du jour.' : `Connecte-toi au serveur pour recevoir tes ${nf(user.prime)} $ du jour.`) : 'Relie Minecraft pour recevoir aussi ton argent chaque jour.'}`));
  else b.append(el('p', `Mets ce lien dans ton statut personnalisé Discord. Tu gagnes un rôle, un grade en jeu et ${nf(user.prime)} $ par jour.`), k, btn('Copier', 'or', async e => { try { await navigator.clipboard.writeText(k.textContent); e.target.textContent = 'Copié !'; } catch {} }), el('p', 'Il faut être en ligne sur Discord pour que le statut soit vu. Compte une ou deux minutes.', 'note'));
  w.append(a, b);
  o.replaceChildren(w);
};
let w8;
const watch = () => { clearInterval(w8); let n = 0; w8 = setInterval(async () => { if (++n > 60 || !user) return clearInterval(w8); try { const d = await api('/moi'); if (d.lie) { clearInterval(w8); user = d; me = d.pseudo; store('smh-profil', me); face(); pages(); draw(); } } catch {} }, 5000); };
const refresh = async () => { user = await api('/moi'); if (user.pseudo) { me = user.pseudo; store('smh-profil', me); } face(); pages(); };

const form = (types, send, label) => {
  const f = el('form', '', 'card ecrire'), t = el('textarea'), n = el('small', '0 sur 3000'), i = el('input'), l = el('p', '', 'note'), go = el('button', label, 'btn');
  if (types) {
    const fs = el('fieldset');
    fs.append(el('legend', 'De quoi as-tu besoin ?'));
    TYPES.forEach(([v, x]) => { const lb = el('label', '', 'choix'), r = el('input'); r.type = 'radio'; r.name = 'type'; r.value = v; r.required = true; lb.append(r, el('span', x)); fs.append(lb); });
    f.append(fs);
  }
  const lt = el('label', types ? 'Ce qui s’est passé' : 'Ta réponse'), li = el('label', 'Ajouter des images (3 au maximum, 5 Mo chacune)');
  t.name = 'texte'; t.required = true; t.minLength = 5; t.maxLength = 3000; t.rows = types ? 7 : 4;
  t.addEventListener('input', () => { n.textContent = `${t.value.length} sur 3000`; });
  i.type = 'file'; i.name = 'images'; i.accept = 'image/png,image/jpeg,image/gif,image/webp'; i.multiple = true;
  lt.append(t); li.append(i);
  l.textContent = 'Seul le staff verra ta demande. N’envoie jamais de mot de passe.';
  f.append(lt, n, li, l, go);
  f.addEventListener('submit', async e => {
    e.preventDefault();
    if (i.files.length > 3 || [...i.files].some(x => x.size > 5e6)) return err(f, '3 images au maximum, 5 Mo chacune.');
    go.disabled = true; go.textContent = 'J’envoie...';
    try { await send(new FormData(f)); } catch (x) { err(f, x.message); go.disabled = false; go.textContent = label; }
  });
  return f;
};
const requests = async () => {
  const o = $('dem'), sub = location.hash.split('/')[1] || '';
  if (!location.hash.startsWith('#demandes')) return;
  if (!ready) { o.replaceChildren(el('p', 'Un instant...', 'etat')); return; }
  if (!user) { o.replaceChildren(ask('Pour écrire au staff et suivre ses réponses, il faut savoir qui tu es.')); return; }
  const here = location.hash, back = to('Toutes mes demandes', '#demandes', 'retour');
  try {
    if (sub === 'nouvelle') { o.replaceChildren(back, form(true, async d => { const r = await api('/demandes', {method: 'POST', body: d}); location.hash = '#demandes/' + r.id; }, 'Envoyer ma demande')); return; }
    if (/^\d+$/.test(sub)) {
      const d = await api('/demandes/' + sub);
      if (location.hash !== here) return;
      const view = d => {
        const c = el('article', '', 'card conv'), h = el('div', '', 'ent');
        h.append(el('h2', `${TYPES.find(t => t[0] === d.type)?.[1] || 'Demande'}, n° ${d.id}`), el('span', ETAT[d.etat], 'st ' + d.etat));
        c.append(h, ...d.messages.map(m => { const x = el('div', '', 'msg ' + m.auteur); x.append(el('b', m.auteur === 'staff' ? m.nom + ', du staff' : 'Toi'), el('p', m.texte), el('small', day(m.cree) + (m.images ? `, ${m.images} image${m.images > 1 ? 's' : ''}` : ''))); return x; }));
        o.replaceChildren(back, c, d.etat === 'reglee' ? el('p', 'Cette demande est réglée. Tu peux en ouvrir une nouvelle.', 'etat') : form(false, async f => view(await api('/demandes/' + d.id, {method: 'POST', body: f})), 'Répondre'));
      };
      view(d);
      if (user.neuf) refreshCount();
      return;
    }
    const l = await api('/demandes');
    if (location.hash !== here) return;
    const g = el('div', '', 'dlist');
    l.forEach(d => { const a = to('', '#demandes/' + d.id, 'rg'), h = el('header'); h.append(ico('autre'), el('span', TYPES.find(t => t[0] === d.type)?.[1] || 'Demande'), el('b', d.neuf ? 'Nouvelle réponse' : '')); h.querySelector('svg').remove(); a.append(h, el('p', d.debut), el('span', ETAT[d.etat], 'st ' + d.etat), el('small', day(d.maj))); g.append(a); });
    o.replaceChildren(to('Nouvelle demande', '#demandes/nouvelle', 'btn or'), l.length ? g : el('p', 'Tu n’as encore rien demandé.', 'etat'));
  } catch (e) { o.replaceChildren(...(user ? [back] : []), el('p', e.message, 'etat')); }
};
const refreshCount = async () => { try { user = await api('/moi'); face(); } catch {} };
const pages = () => { if (location.hash.startsWith('#compte')) account(); requests(); };
addEventListener('hashchange', pages);
(async () => {
  const m = /^#compte\/([0-9a-f]{64}|erreur)$/.exec(location.hash);
  if (m) {
    history.replaceState(null, '', '#compte');
    ready = false; pages();
    try {
      if (m[1] === 'erreur') throw new Error('La connexion a été annulée ou a échoué. Réessaie.');
      const secret = store('smh-secret');
      store('smh-secret', '');
      token = (await api('/session', {method: 'POST', body: JSON.stringify({code: m[1], secret})})).session;
      store('smh-session', token);
    } catch (e) { token = ''; ready = true; pages(); err($('cpt'), e.message); return; }
  }
  if (token) await refresh().catch(() => {});
  ready = true; face(); pages();
})();
}
