{
// Date d'ouverture : change-la ici (+01:00 = heure de Paris en hiver)
const OPEN = new Date('2027-02-01T20:00:00+01:00');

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
  const id = location.hash.slice(1);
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

// ---------- Classement ----------
// Fichier envoyé par le plugin SMHClassement du serveur
const SCORES = 'https://raw.githubusercontent.com/smhsmp/donnees/main/classement.json';
const COUL = {argent: '#ffe14d', niveau: '#55e6e6', kills: '#ff6b6b', morts: '#ff7af2', temps: '#6df06a'};
let boards = [['argent', 'Argent', '$'], ['niveau', 'Niveau', ''], ['kills', 'Kills', ''], ['morts', 'Morts', ''], ['temps', 'Temps de jeu', 'h']].map(([id, titre, unite]) => ({id, titre, unite, joueurs: []}));
let board = 'argent', filled = false, wanted = '';
const FACES = [['#4b2f22', '#e8b48c', '#2f6fd0'], ['#ff6fa0', '#f3cba6', '#14967f'], ['#2a2a30', '#c98f6b', '#5a3a1e'], ['#d9b24c', '#f0c8a0', '#2f8fd0'], ['#7a3fd1', '#e8b48c', '#3b2a5c']];
const head = name => {
  const box = el('span', '', 'tete');
  const [h, k, e] = FACES[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % FACES.length];
  box.innerHTML = `<svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><path fill="${k}" d="M0 0h8v8H0z"/><path fill="${h}" d="M0 0h8v2H0zM0 2h1v1H0zM7 2h1v1H7z"/><path fill="#fff" d="M1 4h1v1H1zM6 4h1v1H6z"/><path fill="${e}" d="M2 4h1v1H2zM5 4h1v1H5z"/><path fill="#8a4b3a" d="M3 6h2v1H3z"/></svg>`;
  // Les comptes Bedrock (pseudo avec un point) n'ont pas de tête Java
  if (/^\w{3,16}$/.test(name)) {
    const i = new Image();
    i.alt = '';
    i.onload = () => box.replaceChildren(i);
    i.src = `https://mc-heads.net/avatar/${name}/64`;
  }
  return box;
};
const money = (v, u) => (v >= 1e9 ? nf(Math.round(v / 1e7) / 100) + ' Md' : v >= 1e6 ? nf(Math.round(v / 1e4) / 100) + ' M' : nf(Math.round(v * 10) / 10)) + (u ? ' ' + u : '');
const line = (j, i, u) => {
  const li = el('li', '', j ? (wanted && j.nom.toLowerCase() === wanted ? 'moi' : '') : 'vide');
  li.append(el('span', `${i + 1}.`), j ? head(j.nom) : el('span'), el('span', j ? j.nom : '–', 'n'), el('span', j ? money(j.valeur, u) : '', 'val'));
  return li;
};
const list = (rows, from, u) => { const o = el('ol', '', 'rang'); o.append(...rows.map((j, i) => line(j, i + from, u))); return o; };
const draw = () => {
  const t = boards.find(b => b.id === board) || boards[0], js = t.joueurs, box = $('cbois');
  $('ctabs').replaceChildren(...boards.map(b => {
    const x = el('button', b.titre);
    x.style.setProperty('--c', COUL[b.id] || '#ffc53a');
    x.setAttribute('aria-pressed', b === t);
    x.addEventListener('click', () => { board = b.id; draw(); all('#ctabs button')[boards.indexOf(b)].focus(); });
    return x;
  }));
  box.style.setProperty('--c', COUL[t.id] || '#ffc53a');
  box.replaceChildren(el('h2', t.titre));
  if (js.length >= 3) {
    const p = el('ol', '', 'pod');
    js.slice(0, 3).forEach((j, i) => { const li = el('li'); li.append(head(j.nom), el('b', j.nom), el('span', money(j.valeur, t.unite), 'val'), el('i', i + 1)); p.append(li); });
    box.append(p);
    if (js.length > 3) box.append(list(js.slice(3, 10), 3, t.unite));
  } else box.append(list(Array.from({length: 10}, (_, i) => js[i]), 0, t.unite));
  const m = boards[0], c = $('chome');
  c.style.setProperty('--c', COUL[m.id] || '#ffc53a');
  c.replaceChildren(el('h3', m.titre), list(Array.from({length: 5}, (_, i) => m.joueurs[i]), 0, m.unite));
};
const profile = () => {
  const out = $('cprof');
  out.replaceChildren();
  if (!wanted) return;
  const found = boards.map(b => { const i = b.joueurs.findIndex(j => j.nom.toLowerCase() === wanted || j.nom.toLowerCase() === '.' + wanted); return i < 0 ? null : {b, i, j: b.joueurs[i]}; }).filter(Boolean);
  if (!found.length) { out.append(el('p', filled ? 'Ce joueur n’est dans aucun tableau pour l’instant. Vérifie son pseudo.' : 'Les tableaux sont encore vides, reviens après l’ouverture.', 'etat')); return; }
  const card = el('article', '', 'card prof'), txt = el('div'), dl = el('dl');
  found.forEach(({b, i, j}) => { const d = el('div'); d.append(el('dt', `${b.titre}, ${i ? i + 1 + 'e' : '1er'}`), el('dd', money(j.valeur, b.unite))); dl.append(d); });
  txt.append(el('h2', found[0].j.nom), dl);
  card.append(head(found[0].j.nom), txt);
  out.append(card);
};
$('cform').addEventListener('submit', e => { e.preventDefault(); wanted = $('cq').value.trim().toLowerCase(); profile(); draw(); });
const clean = d => (Array.isArray(d?.tableaux) ? d.tableaux : []).filter(t => t && t.id && Array.isArray(t.joueurs)).map(t => ({
  id: String(t.id), titre: String(t.titre || t.id), unite: String(t.unite || ''),
  joueurs: t.joueurs.filter(j => j && typeof j.nom === 'string' && Number.isFinite(j.valeur))
}));
const load = async () => {
  try {
    const r = await fetch(SCORES + '?t=' + Math.floor(Date.now() / 6e4));
    if (!r.ok) throw 0;
    const d = await r.json(), got = clean(d);
    if (!got.length) throw 0;
    boards = got;
    filled = got.some(b => b.joueurs.length);
    const age = Math.max(0, Math.round((Date.now() - d.maj) / 6e4)), fresh = age < 90;
    $('cetat').textContent = filled ? '' : 'Les premiers noms arrivent dès que les joueurs se connectent.';
    $('cmaj').textContent = `Mis à jour ${age < 1 ? 'à l’instant' : age < 60 ? `il y a ${age} min` : `le ${new Date(d.maj).toLocaleString('fr-FR', {dateStyle: 'long', timeStyle: 'short'})}`}. Les scores changent toutes les quelques minutes.`;
    $('lserv').hidden = !(fresh && d.enLigne > 0);
    $('njou').textContent = nf(d.enLigne || 0);
  } catch {
    if (!filled) $('cetat').textContent = Date.now() < OPEN ? 'Les tableaux se rempliront à l’ouverture du serveur, le 1er février.' : 'Le classement n’est pas disponible pour le moment, réessaie bientôt.';
  }
  draw();
  if (wanted) profile();
};
draw();
load();
setInterval(() => document.hidden || load(), 180000);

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

// ---------- Recherche ----------
const norm = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’]/g, "'").toLowerCase();
const index = views.filter(v => v.id !== 'accueil').flatMap(v => {
  const page = v.querySelector('h1').textContent;
  return [{id: v.id, page, text: v.querySelector('.head p').textContent, top: 1}, ...[...v.querySelectorAll('.rows article, .paper li, .path li li, details, .news, .crew article, .card li, figcaption')].map(e => ({id: v.id, page, text: (e.querySelector('summary, h2')?.textContent ? e.querySelector('summary, h2').textContent + ' : ' : '') + (e.querySelector('p:not(.date):not(.role)') || e).textContent, e}))];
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
}
