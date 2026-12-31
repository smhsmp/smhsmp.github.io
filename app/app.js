// L'adresse et la date d'ouverture viennent de ../script.js : un seul endroit à modifier.
const $ = id => document.getElementById(id);
const lire = (src, nom) => (src.match(new RegExp(nom + "\\s*=\\s*(?:new Date\\()?'([^']*)'")) || [])[1] || '';

const demarrer = (ouverture, adresse, port) => {
  const jouer = $('jouer'), copier = $('copier');
  const tic = () => {
    const reste = Math.max(0, Math.ceil((ouverture - Date.now()) / 1000));
    $('attente').hidden = !reste;
    $('j').textContent = Math.floor(reste / 86400);
    $('h').textContent = Math.floor(reste / 3600) % 24;
    $('m').textContent = Math.floor(reste / 60) % 60;
    $('s').textContent = reste % 60;
    const pret = !reste && !!adresse;
    jouer.disabled = !pret;
    copier.hidden = !pret;
    jouer.textContent = pret ? 'Jouer (Bedrock)' : reste ? 'Bientôt disponible' : 'Adresse bientôt ici';
  };
  jouer.onclick = () => {
    location.href = 'minecraft://?addExternalServer=' + encodeURIComponent('SMH SMP') + '|' + adresse + ':' + (port || '19132');
    $('info').textContent = 'Si Minecraft ne s’ouvre pas : Jouer, Serveurs, Ajouter un serveur, puis colle l’adresse.';
  };
  copier.onclick = () => navigator.clipboard.writeText(adresse)
    .then(() => $('info').textContent = 'Adresse copiée. Port : ' + (port || '19132'))
    .catch(() => $('info').textContent = adresse + ' (port ' + (port || '19132') + ')');
  tic();
  setInterval(tic, 1000);
};

fetch('../script.js', {cache: 'no-cache'}).then(r => r.text()).then(src => {
  const date = new Date(lire(src, 'OPEN'));
  if (isNaN(date)) throw new Error('date');
  demarrer(date, lire(src, 'ADRESSE'), lire(src, 'PORT_BEDROCK'));
}).catch(() => $('info').textContent = 'Connexion impossible, réessaie plus tard.');

fetch('../videos.json', {cache: 'no-cache'}).then(r => r.json()).then(liste => {
  liste.slice(0, 3).forEach(v => {
    const a = document.createElement('a'), img = new Image(), t = document.createElement('span');
    a.href = 'https://www.youtube.com/watch?v=' + encodeURIComponent(v.id);
    a.target = '_blank';
    a.rel = 'noopener';
    img.src = '../videos/' + encodeURIComponent(v.id) + '.webp';
    img.alt = '';
    t.textContent = v.titre;
    a.append(img, t);
    $('videos').append(a);
  });
  $('actus').hidden = !liste.length;
}).catch(() => {});

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
