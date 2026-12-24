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
}
