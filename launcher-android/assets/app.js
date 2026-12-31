'use strict';
const SITE = 'https://smhsmp.github.io/';
const CLASSEMENT = 'https://raw.githubusercontent.com/smhsmp/donnees/main/classement.json';
const $ = id => document.getElementById(id);
const all = s => [...document.querySelectorAll(s)];
const el = (nom, texte, classe) => { const e = document.createElement(nom); if (texte !== undefined) e.textContent = texte; if (classe) e.className = classe; return e; };
const tel = window.Android; // absent quand la page est testée dans un navigateur
const ouvrir = url => (tel && tel.ouvrir(url)) || $('info').replaceChildren('Impossible d’ouvrir ce lien.');
const dire = t => { $('info').textContent = t; clearTimeout(dire.t); dire.t = setTimeout(() => $('info').textContent = '', 6000); };

let ouverture = null, adresse = '', port = '19132', clientId = '', lienMs = '';

const page = nom => {
  all('nav button').forEach(b => b.classList.toggle('actif', b.dataset.p === nom));
  all('section').forEach(s => s.classList.toggle('actif', s.id === nom));
  $('puce').hidden = nom === 'classement';
};
window.retour = () => { if ($('accueil').classList.contains('actif')) return false; page('accueil'); return true; };
all('nav button').forEach(b => b.onclick = () => page(b.dataset.p));
all('[data-lien]').forEach(b => b.onclick = () => ouvrir(b.dataset.lien));
$('puce').onclick = () => page('compte');

/* Accueil : l'adresse reste secrète jusqu'à l'ouverture */
const pret = () => !!adresse && ouverture !== null && Date.now() >= ouverture;
const tic = () => {
  const reste = ouverture === null ? 0 : Math.max(0, Math.ceil((ouverture - Date.now()) / 1000));
  $('temps').hidden = !reste;
  $('j').textContent = Math.floor(reste / 86400);
  $('h').textContent = Math.floor(reste / 3600) % 24;
  $('m').textContent = Math.floor(reste / 60) % 60;
  $('s').textContent = reste % 60;
  $('ajouter').disabled = $('copier').disabled = !pret();
  all('.adr').forEach(e => e.textContent = pret() ? adresse : 'masquée');
  all('.port').forEach(e => e.textContent = pret() ? port : 'masqué');
};
const ajouter = () => ouvrir('minecraft://?addExternalServer=' + encodeURIComponent('SMH SMP') + '|' + adresse.split(':')[0] + ':' + port);
$('jouer').onclick = () => {
  if (pret()) return ajouter();
  dire(tel && tel.minecraft() ? 'Ouverture de Minecraft…' : 'Minecraft n’est pas installé sur ce téléphone.');
};
$('ajouter').onclick = ajouter;
$('copier').onclick = () => { if (tel) tel.copier(adresse); dire('Adresse copiée.'); };

/* Compte Microsoft */
const compte = etat => ['deconnecte', 'attente', 'connecte'].forEach(i => $(i).hidden = i !== etat);
const profil = () => {
  const g = localStorage.getItem('gamertag');
  $('pucen').textContent = g || 'Se connecter';
  $('pucet').textContent = g ? g[0].toUpperCase() : '?';
  $('pseudo').textContent = g || '';
  compte(g ? 'connecte' : 'deconnecte');
  $('ms').disabled = !clientId;
  if (!clientId) $('expli').textContent = 'La connexion Microsoft arrive bientôt.';
  else $('expli').textContent = 'Connecte-toi pour afficher ton gamertag. Ton mot de passe se tape chez Microsoft, jamais dans cette appli.';
};
$('ms').onclick = () => { $('erreur').textContent = ''; $('code').textContent = '…'; lienMs = ''; compte('attente'); if (tel) tel.connecter(clientId); };
$('aller').onclick = () => { if (!lienMs) return; tel.copier($('code').textContent); ouvrir(lienMs); };
$('annuler').onclick = () => { if (tel) tel.annuler(); profil(); };
$('sortir').onclick = () => { localStorage.removeItem('gamertag'); profil(); };
window.microsoft = m => {
  if (m.etape === 'code') { $('code').textContent = m.code; lienMs = m.lien; }
  if (m.etape === 'connecte') { localStorage.setItem('gamertag', m.gamertag); profil(); }
  if (m.etape === 'erreur') { profil(); $('erreur').textContent = m.message; }
};

/* Données du site */
const lire = (src, nom) => (src.match(new RegExp(nom + "\\s*=\\s*(?:new Date\\()?'([^']*)'")) || [])[1] || '';
const charger = url => fetch(url, {cache: 'no-cache'}).then(r => { if (!r.ok) throw new Error(r.status); return r; });

charger(SITE + 'script.js').then(r => r.text()).then(src => {
  const d = Date.parse(lire(src, 'OPEN'));
  if (!isNaN(d)) ouverture = d;
  const a = lire(src, 'ADRESSE'), p = lire(src, 'PORT_BEDROCK'), c = lire(src, 'MS_CLIENT_ID');
  if (/^[A-Za-z0-9.-]+(:\d{1,5})?$/.test(a)) adresse = a;
  if (/^\d{1,5}$/.test(p)) port = p;
  if (/^[0-9a-f-]{36}$/i.test(c)) clientId = c;
  tic();
  if ($('attente').hidden) profil();
}).catch(() => dire('Pas de connexion internet.'));

charger(SITE + 'videos.json').then(r => r.json()).then(liste => {
  $('videos').replaceChildren(...liste.slice(0, 4).map(v => {
    const b = el('button', undefined, 'video'), img = el('img');
    img.src = SITE + 'videos/' + encodeURIComponent(v.id) + '.webp';
    img.alt = '';
    b.append(img, el('span', v.titre));
    b.onclick = () => ouvrir('https://www.youtube.com/watch?v=' + encodeURIComponent(v.id));
    return b;
  }));
}).catch(() => $('videos').replaceChildren(el('p', 'Vidéos indisponibles pour le moment.')));

charger(CLASSEMENT).then(r => r.json()).then(d => {
  const montrer = t => {
    all('#onglets button').forEach(b => b.classList.toggle('actif', b.dataset.id === t.id));
    const top = [...d.joueurs].sort((a, b) => (b.v[t.id] || 0) - (a.v[t.id] || 0)).slice(0, 20);
    $('rangs').replaceChildren(...top.map((j, i) => {
      const li = el('li'), tete = el('span', undefined, 'tete');
      if (/^[0-9a-f]{20,}$/.test(j.skin)) { const img = el('img'); img.src = 'https://textures.minecraft.net/texture/' + j.skin; img.alt = ''; tete.append(img); }
      li.append(el('b', i + 1), tete, el('span', j.nom.replace(/^\./, '')), el('strong', Math.round(j.v[t.id] || 0).toLocaleString('fr-FR') + (t.unite ? ' ' + t.unite : '')));
      return li;
    }));
    if (!top.length) $('rangs').replaceChildren(el('li', 'Personne pour le moment.'));
  };
  $('onglets').replaceChildren(...d.tableaux.map(t => { const b = el('button', t.titre); b.dataset.id = t.id; b.onclick = () => montrer(t); return b; }));
  montrer(d.tableaux[0]);
}).catch(() => $('rangs').replaceChildren(el('li', 'Classement indisponible pour le moment.')));

profil();
tic();
setInterval(tic, 1000);
