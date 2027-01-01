// Le serveur envoie ses scores sur GitHub environ une fois par minute : c'est son signe de vie.
// L'adresse du serveur n'apparaît nulle part ici.
const SCORES = 'https://raw.githubusercontent.com/smhsmp/donnees/main/classement.json';
const ENVOIS = 'https://api.github.com/repos/smhsmp/donnees/commits?path=classement.json&per_page=100';
const COMPTES = 'https://smh-smp-site.smhdev.workers.dev/';
// Doit suivre la date du compte à rebours dans script.js
const OUVERTURE = new Date('2027-01-30T20:00:00+01:00');
const LIMITE = 6 * 6e4; // au-delà de 6 min sans signal, le serveur est considéré hors ligne

const $ = id => document.getElementById(id);
const json = async url => {
  try {
    const r = await fetch(url, {cache: 'no-store', signal: AbortSignal.timeout(10000)});
    return r.ok ? await r.json() : null;
  } catch { return null; }
};
const ligne = (id, etat, texte) => {
  $(id).querySelector('.point').className = 'point ' + etat;
  $(id).querySelector('span:last-child').textContent = texte;
};
const ilya = t => {
  const n = Math.round((Date.now() - t) / 6e4);
  if (n < 1) return 'à l’instant';
  if (n < 60) return `il y a ${n} min`;
  return 'le ' + new Date(t).toLocaleString('fr-FR', {day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'});
};

let historique = null;
const barres = () => {
  const now = Date.now(), cases = [];
  // Une case = 3 minutes : verte si au moins un signal est arrivé dedans
  for (let i = 29; i >= 0; i--) {
    const fin = now - i * 18e4, debut = fin - 18e4;
    let etat = '';
    // Au-delà de ce que GitHub nous a donné, on ne sait pas : la case reste grise
    if (historique && (historique.length < 100 || fin > historique[historique.length - 1])) {
      etat = historique.some(t => t > debut && t <= fin) ? 'ok' : i === 0 && historique[0] > now - LIMITE ? 'ok' : 'ko';
    }
    cases.push(etat);
  }
  $('barres').replaceChildren(...cases.map(c => Object.assign(document.createElement('i'), {className: c})));
  const connu = cases.filter(Boolean), pct = connu.length ? Math.round(100 * connu.filter(c => c === 'ok').length / connu.length) : null;
  $('pct').textContent = pct === null ? 'Historique indisponible' : `En ligne ${pct} % du temps`;
  $('barres').setAttribute('aria-label', $('pct').textContent);
};

let enCours = false;
const verifier = async () => {
  if (enCours) return;
  enCours = true;
  $('rafraichir').disabled = true;
  const [d, envois, comptes] = await Promise.all([json(SCORES + '?t=' + Math.floor(Date.now() / 6e4)), json(ENVOIS), json(COMPTES)]);
  if (Array.isArray(envois)) historique = envois.map(e => Date.parse(e.commit.committer.date)).filter(Number.isFinite).sort((a, b) => b - a);

  const dernier = Math.max(Number(d?.maj) || 0, historique?.[0] || 0);
  const joueurs = Number(d?.enLigne) || 0;
  let etat, titre, detail;
  if (!dernier) {
    [etat, titre, detail] = ['bof', 'Impossible de vérifier', 'Je n’arrive pas à lire les infos. Réessaie dans un instant.'];
  } else if (Date.now() - dernier < LIMITE) {
    [etat, titre, detail] = ['ok', 'Le serveur est en ligne', d ? `${joueurs} joueur${joueurs > 1 ? 's' : ''} connecté${joueurs > 1 ? 's' : ''}.` : 'Nombre de joueurs indisponible.'];
  } else if (!Array.isArray(envois) && d) {
    // Sans l'historique, la copie des scores peut avoir du retard : on reste prudent
    [etat, titre, detail] = ['bof', 'Pas sûr', `Dernier signal reçu ${ilya(dernier)}.`];
  } else {
    [etat, titre, detail] = ['ko', 'Le serveur est hors ligne', `Dernier signal reçu ${ilya(dernier)}.`];
  }
  // Avant l'ouverture : on annonce la phase de test, même quand le serveur tourne
  const test = Date.now() < OUVERTURE;
  if (test && (etat === 'ok' || etat === 'ko')) {
    titre = 'En phase de test';
    detail = 'Le serveur n’est pas encore ouvert. ' + (etat === 'ok' ? detail : 'Il est éteint pour le moment.');
  }
  $('resume').className = 'card ' + (test && etat !== 'ko' ? 'bof' : etat);
  $('demarrer').hidden = etat !== 'ko';
  $('titre').textContent = titre;
  $('detail').textContent = detail;
  ligne('s-jeu', test && etat === 'ok' ? 'bof' : etat, {ok: test ? 'En test' : 'En ligne', ko: test ? 'Éteint' : 'Hors ligne', bof: 'Inconnu'}[etat]);
  ligne('s-scores', !dernier ? 'bof' : etat === 'ok' ? 'ok' : 'bof', !dernier ? 'Inconnu' : `Mis à jour ${ilya(dernier)}`);
  ligne('s-comptes', comptes?.pret ? 'ok' : 'ko', comptes?.pret ? 'En ligne' : 'Indisponible');
  barres();
  $('heure').textContent = 'Vérifié à ' + new Date().toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'});
  $('rafraichir').disabled = false;
  enCours = false;
};
$('rafraichir').addEventListener('click', verifier);
verifier();
// GitHub limite le nombre de lectures : une vérification toutes les 2 minutes suffit
setInterval(() => document.hidden || verifier(), 120000);
