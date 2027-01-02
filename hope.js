"use strict";
/* Lecture de Hope (devoirs, évals, révisions, emploi du temps).
   Les règles viennent du site Hope lui-même, pour que les deux montrent la même chose.
   Tout est déchiffré ici, sur la tablette : rien n'est renvoyé nulle part. */
const Hope = (() => {
let D = null, CODE = null;
const REG_VIDE = {t:0, decoupes:{}, perso:[], caches:{}, genres:{}};
let REG = REG_VIDE;
const store = {
  get(k, d){ try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k){ try { localStorage.removeItem(k); } catch {} }
};

const auj = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const deIso = s => { const [y,m,d] = s.split("-").map(Number); return new Date(y, m-1, d); };
const joursAvant = s => Math.round((deIso(s) - auj()) / 864e5);
const dateLongue = s => deIso(s).toLocaleDateString("fr-FR", {weekday:"long", day:"numeric", month:"long"});
function quand(s){
  const n = joursAvant(s);
  if (n === 0) return "aujourd'hui"; if (n === 1) return "demain"; if (n === 2) return "après-demain";
  return dateLongue(s);
}
function depuis(t){
  const min = Math.round((Date.now() - new Date(t)) / 6e4);
  if (min < 2) return "à l'instant"; if (min < 60) return `il y a ${min} min`;
  const h = Math.round(min / 60); if (h < 24) return `il y a ${h} h`;
  return `le ${new Date(t).toLocaleDateString("fr-FR", {day:"numeric", month:"long"})}`;
}

const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function dechiffrer(boite, code){
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(code), "PBKDF2", false, ["deriveKey"]);
  const cle = await crypto.subtle.deriveKey({name:"PBKDF2", salt:b64(boite.sel), iterations:boite.iter, hash:"SHA-256"},
    base, {name:"AES-GCM", length:256}, false, ["decrypt"]);
  const clair = await crypto.subtle.decrypt({name:"AES-GCM", iv:b64(boite.iv)}, cle, b64(boite.ct));
  return JSON.parse(new TextDecoder().decode(clair));
}

function devoirsTous(){
  const t = iso(auj());
  const out = (D.devoirs || []).filter(d => !(("dv-" + d.id) in REG.caches)).map(d => {
    const r = REG.decoupes[String(d.id)];
    return r && r.n !== "auto" ? {...d, seances: r.n, minutes_seance: r.m} : {...d};
  });
  for (const p of REG.perso) if (p.date >= t)
    out.push({id: p.id, matiere: p.matiere || "Perso", date: p.date, texte: p.texte || "", perso: true,
      seances: p.n === undefined ? "auto" : p.n, minutes_seance: p.m || 25});
  return out;
}

/* Hope décide tout seul (même règle que analyse.py) : [nombre de séances, minutes], 0 séance = chaque jour */
function seancesAuto(matiere, texte){
  const m = (matiere || "").toLowerCase(), t = (texte || "").toLowerCase();
  if (/design|cr[ée]a\b|cr[ée]ation|arts? appliqu|atelier/.test(m) &&
      /planche|[ée]val|projet|maquette|carnet|recherches?|rendu|croquis|affiche|dossier|book|esquisse|production|r[ée]alisation|logo|typo|mise en page|illustration/.test(t))
    return [0, 30];
  if (/projet|dossier|expos[ée]|planche|r[ée]daction|dissertation|maquette|\bbook\b/.test(t)) return [3, 30];
  return null;
}
function nombreSeances(d){  // ce qui s'applique vraiment : ton choix, sinon celui de Hope
  if (d.seances !== undefined && d.seances !== null && d.seances !== "auto") return {n: +d.seances, m: d.minutes_seance, auto: false};
  const a = seancesAuto(d.matiere, d.texte);
  if (a) return {n: a[0], m: d.perso ? (d.minutes_seance || a[1]) : a[1], auto: true};
  return {n: 1, m: d.minutes_seance, auto: false};
}

/* même règle que Hope sur GitHub (plan.py) */
function joursPour(n, debut, dernier){
  const plus = (d, k) => { const x = new Date(d); x.setDate(x.getDate() + k); return x; };
  if (n === 1) return [dernier];
  let fd = plus(dernier, -(2 * n - 2)); if (fd < debut) fd = new Date(debut);
  const L = Math.round((dernier - fd) / 864e5) + 1;
  return [...Array(n)].map((_, k) => plus(fd, Math.round(k * (L - 1) / (n - 1))));
}
function planifierDevoirs(){
  const t = auj(), maint = new Date();
  const premier = new Date(t); if (maint.getHours() >= 21) premier.setDate(premier.getDate() + 1);
  const charge = {};
  for (const e of D.evals || []) for (const b of e.plan || []) charge[b.date] = (charge[b.date] || 0) + b.minutes;
  const blocs = [];
  for (const dv of devoirsTous().sort((a, b) => a.date.localeCompare(b.date))) {
    if (dv.eval || dv.fait_ed) continue;
    const rendu = deIso(dv.date), dernier = new Date(rendu); dernier.setDate(dernier.getDate() - 1);
    if (dernier < t) continue;
    const ns = nombreSeances(dv), n = ns.n, m = +(ns.m || dv.minutes_estimees || 25);
    const debut = premier <= dernier ? premier : t;
    const resume0 = (dv.texte || "").split("\n")[0].trim();
    const resume = resume0.length > 110 ? resume0.slice(0, 110) + "…" : (resume0 || "Faire le devoir");
    if (n === 0) {  // chaque jour jusqu'au rendu
      for (let d = new Date(debut); d <= dernier; d.setDate(d.getDate() + 1)) {
        const j = iso(d), id = `dv-${dv.id}-${j}`;
        const serveur = (D.blocs_devoirs || []).find(b => b.id === id);
        charge[j] = (charge[j] || 0) + m;
        blocs.push({id, dv: String(dv.id), type: "devoir", date: j, minutes: m, matiere: dv.matiere, pour: dv.date,
          tache: resume + " (un peu chaque jour)", chaque_jour: true, heure: serveur ? serveur.heure : ""});
      }
      continue;
    }
    let cibles;
    if (n === 1) { const c = new Date(rendu); c.setDate(c.getDate() - 2); cibles = [c < debut ? debut : c > dernier ? dernier : c]; }
    else cibles = joursPour(n, debut, dernier);
    const tous = []; for (let d = new Date(debut); d <= dernier; d.setDate(d.getDate() + 1)) tous.push(iso(d));
    const pris = [];
    cibles.forEach((c, k) => {
      const ci = iso(c);
      const ordre = tous.slice().sort((a, b) => {
        const da = Math.abs(Math.round((deIso(a) - c) / 864e5)), db = Math.abs(Math.round((deIso(b) - c) / 864e5));
        return da - db || (a > ci) - (b > ci);
      });
      const libres = ordre.filter(d => !pris.includes(d)); const liste = libres.length ? libres : ordre;
      const choix = liste.find(d => (charge[d] || 0) + m <= 100) || liste[0];
      pris.push(choix); charge[choix] = (charge[choix] || 0) + m;
      const id = "dv-" + dv.id + (n > 1 ? "-" + (k + 1) : "");
      const serveur = (D.blocs_devoirs || []).find(b => b.id === id && b.date === choix);
      blocs.push({id, dv: String(dv.id), type: "devoir", date: choix, minutes: m, matiere: dv.matiere, pour: dv.date,
        tache: resume + (n > 1 ? ` (séance ${k + 1}/${n})` : ""), heure: serveur ? serveur.heure : ""});
    });
  }
  return blocs;
}

function edtLocal(){
  // la copie d'ici compte si le compte est connecté, ou si elle contient tes modifs (même déconnectée) ; sinon on prend celle de Hope
  try { if (!["sb-jwrgbjflioysmttcgudf-auth-token", "hope-edt-attente", "hope-edt-historique"].some(k => localStorage.getItem(k))) return null; const st = JSON.parse(localStorage.getItem("emploi-du-temps-v1")); return st && st.weeks && st.weeks.paire ? st : null; }
  catch { return null; }
}
const lundiDe = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
function typeSemaine(st, jIso){
  const act = st.week || "paire";
  const ecart = Math.round((lundiDe(deIso(jIso)) - lundiDe(auj())) / (7 * 864e5));
  if ((act === "paire" || act === "impaire") && Math.abs(ecart) % 2 === 1) return act === "paire" ? "impaire" : "paire";
  return st.weeks[act] ? act : "paire";
}
const VACANCES_DEFAUT = [
  {nom: "Vacances de Noël", debut: "2026-12-17", fin: "2027-01-04"},
  {nom: "Vacances d'hiver", debut: "2027-02-13", fin: "2027-03-01"},
  {nom: "Vacances de printemps", debut: "2027-04-10", fin: "2027-04-26"},
  {nom: "Pont de l'Ascension", debut: "2027-05-05", fin: "2027-05-10"},
  {nom: "Grandes vacances", debut: "2027-07-03", fin: "2027-09-02"}];
function vacancesDu(st, jIso){   // « debut » = premier jour sans cours, « fin » = jour de la rentrée
  const liste = Array.isArray(st && st.vacances) ? st.vacances : VACANCES_DEFAUT;
  return liste.find(v => v && v.debut <= jIso && jIso < v.fin) || null;
}
function creneauxLocaux(st, jIso){
  const di = (deIso(jIso).getDay() + 6) % 7;
  const cle = iso(lundiDe(auj())) + "|" + di;
  const meme = iso(lundiDe(deIso(jIso))) === iso(lundiDe(auj()));
  let items, statut = "normal";
  if (meme && (st.videOn || {})[cle] && (st.jourVides || {})[cle]) { items = st.jourVides[cle]; statut = "vide"; }
  else if (meme && (st.manques || {})[cle]) { items = ((st.weeks.manque || [])[di] || []).concat((st.manqueAjouts || {})[cle] || []); statut = "manque"; }
  else if (vacancesDu(st, jIso) && st.weeks.vac && (!st.week || st.week === "paire" || st.week === "impaire")) {   // comme typeDuJour() dans l'onglet de Hope : si « Jour vide » ou « cours manqué » est choisi en haut, c'est lui qui compte
     items = st.weeks.vac[di] || []; statut = "vacances"; }
  else items = (st.weeks[typeSemaine(st, jIso)] || [])[di] || [];
  if (meme && (statut === "normal" || statut === "vacances")) {   // changements « seulement cette semaine »
    const modifs = st.modifs || {};
    items = items.map(it => { const m = modifs[cle + "|" + it.id]; return m ? (m.cache ? null : {...it, ...m}) : it; }).filter(Boolean);
  }
  const out = items.filter(it => Number.isFinite(+it.s) && Number.isFinite(+it.d))
    .map(it => ({debut: +it.s, fin: +it.s + +it.d, type: it.k || "a", nom: it.l || "", detail: it.det || "", statut}))
    .sort((a, b) => a.debut - b.debut);
  out.statut = statut;   // pour savoir qu'un jour vide est « pris » même s'il ne contient rien
  return out;
}
function edtJour(jIso){
  const st = edtLocal();
  return st ? creneauxLocaux(st, jIso) : (D.edt_jours || {})[jIso] || null;
}
const hhmm = m => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const repos = () => store.get("carnet-repos", null) === iso(auj());
function placerLocalement(blocs){
  if (!edtLocal() && !D.edt_jours) return blocs; // pas d'emploi du temps du tout : on garde les heures de GitHub
  const t = auj(), tIso = iso(t), maint = new Date(), minute = maint.getHours() * 60 + maint.getMinutes();
  const libre = {}, fen = {};
  for (let k = 0; k < 28; k++) {
    const d = new Date(t); d.setDate(t.getDate() + k); const j = iso(d);
    fen[j] = (edtJour(j) || []).filter(c => c.type === "v" && c.fin > c.debut).map(c => [c.debut, Math.min(c.fin, 1440)]);
    libre[j] = fen[j].map(([a, b]) => [a, b]);
  }
  if (repos()) { fen[tIso] = []; libre[tIso] = []; }   // « Pas de devoirs aujourd'hui », touché sur l'accueil
  libre[tIso] = libre[tIso].map(([a, b]) => [Math.max(a, minute), b]).filter(([a, b]) => b - a >= 10);
  const cleTri = b => (b.deplace ? "0" : "1") + b.pour + b.date + (b.type === "devoir" ? 1 : 0) + (b.ecart ? 1 : 0);
  const tri = blocs.slice().sort((x, y) => cleTri(x).localeCompare(cleTri(y)));
  const deborde = {}, finGroupe = {}, joursDv = {};
  for (const b of tri) {
    if (b.date < tIso) continue;
    const prevu = deIso(b.date), dernier = deIso(b.pour); dernier.setDate(dernier.getDate() - 1);
    const ordre = [];
    for (let d = new Date(prevu); d >= t; d.setDate(d.getDate() - 1)) ordre.push(iso(d));
    for (let d = new Date(prevu); d.setDate(d.getDate() + 1), d <= dernier;) ordre.push(iso(d));
    if (b.deplace && fen[b.date] && !fen[b.date].length) b.deplace = false;   // plus de créneau « Devoirs » ce jour-là : ça passe avant
    if (b.deplace) { ordre.length = 0; ordre.push(b.date); }   // jour choisi par toi dans Hope : on n'y touche pas
    else if (b.chaque_jour) {
      ordre.length = 0; ordre.push(b.date);
      if (!(fen[b.date] || []).length && b.date in fen) { b.saute = true; continue; }
    }
    if (b.dv) {  // devoir en plusieurs fois : éviter un jour où une autre séance du même devoir est déjà
      const deja = joursDv[b.dv] ||= new Set();
      ordre.sort((x, y) => deja.has(x) - deja.has(y));
    }
    let place = false;
    for (const j of ordre) {
      const g = j + "|" + b.matiere + "|" + b.pour;
      const mini = b.ecart && finGroupe[g] !== undefined ? finGroupe[g] + b.ecart : -1e9;
      for (const f of libre[j] || []) {
        const dep = Math.max(f[0], mini);
        if (f[1] - dep >= b.minutes) {
          Object.assign(b, {date: j, heure: hhmm(dep), en_plus: false}); f[0] = dep + b.minutes + 5;
          finGroupe[g] = dep + b.minutes; place = true; if (b.dv) (joursDv[b.dv] ||= new Set()).add(j); break;
        }
      }
      if (place) break;
    }
    if (place) continue;
    let j = b.date < tIso ? tIso : b.date;
    if (j >= b.pour) { b.saute = true; continue; }  // plus de jour avant l'éval / le rendu : rien le jour J
    if (!(fen[j] || []).length) j = ordre.find(x => (fen[x] || []).length) || j;
    // aucun créneau « Devoirs » ce jour-là (ni ailleurs avant le rendu) : on ne le force pas dans ta journée, il attend dans « À caser »
    if (fen[j] && !fen[j].length) { Object.assign(b, {date: j, heure: "", aCaser: true}); continue; }
    if (deborde[j] === undefined) deborde[j] = Math.max(18 * 60, ...(fen[j] || []).map(f => f[1]));
    Object.assign(b, {date: j, heure: hhmm(deborde[j]), en_plus: true}); deborde[j] += b.minutes + 5;
  }
  return blocs;
}

const evalsVisibles = () => (D.evals || []).filter(e => !(("ev-" + e.cle) in REG.caches));
/* tâches qui reviennent chaque semaine (ex. organiser tes fiches le dimanche) : même règle que plan.py */
function tachesDeLaSemaine(){
  const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"], out = [];
  for (const t of D.taches_de_la_semaine || []) {
    const js = JOURS.indexOf(String(t.jour || "").toLowerCase()); if (js < 0) continue;
    for (let k = 0; k < 28; k++) {
      const d = auj(); d.setDate(d.getDate() + k); if (d.getDay() !== js) continue;
      const j = iso(d), lendemain = new Date(d); lendemain.setDate(lendemain.getDate() + 1);
      const id = `rt-${t.id || "tache"}-${j}`, serveur = (D.blocs_devoirs || []).find(b => b.id === id);
      out.push({id, type: "devoir", date: j, minutes: +t.minutes || 30, matiere: t.matiere || "Organisation",
        pour: iso(lendemain), tache: t.tache || "Tâche de la semaine", chaque_jour: true, routine: true, heure: serveur ? serveur.heure : ""});
    }
  }
  return out;
}
function tousLesBlocs(){
  const out = [];
  for (const e of evalsVisibles()) for (const b of e.plan || [])
    if (b.date < e.date && !(b.id in REG.caches))   // jamais de révision le jour J
      out.push({...b, type: b.type || "travail", matiere: e.matiere, pour: e.date, dateEval: e.date});
  for (const b of planifierDevoirs()) if (!(b.id in REG.caches)) out.push(b);
  for (const b of tachesDeLaSemaine()) if (!(b.id in REG.caches)) out.push(b);
  const tIso = iso(auj());
  for (const b of out) {   // « Faire autre chose à la place » / « Avancer » dans Hope : le jour que TU as choisi
    const j = (REG.deplaces || {})[b.id];
    if (j && j >= tIso && j < b.pour) { b.date = j; b.deplace = true; }
  }
  placerLocalement(out);
  return out.filter(b => !b.saute).sort((a, b) => (a.date + (a.heure||"")).localeCompare(b.date + (b.heure||"")));
}
const estFait = id => !!fait[id];
let fait = store.get("hope-fait", {});
const regOk = r => (r && typeof r === "object") ? {...REG_VIDE, ...r, decoupes:r.decoupes||{}, perso:Array.isArray(r.perso)?r.perso:[], caches:r.caches||{}} : REG_VIDE;
async function ouvrir(code, garder){
  let rep = null;
  try { rep = await fetch("../Hope/data.enc.json", {cache:"no-store"}); } catch {}
  if (!rep || !rep.ok) return "reseau";
  let boite; try { boite = await rep.json(); } catch { return "reseau"; }
  try { D = await dechiffrer(boite, code); } catch { return "code"; }
  CODE = code; if (garder) store.set("hope-code", code);
  const a = regOk(store.get("hope-reglages", null)), b = regOk(D.reglages); REG = b.t > a.t ? b : a;
  fait = store.get("hope-fait", {});
  return "ok";
}
return {
  ouvrir, auj, iso, deIso, joursAvant, dateLongue, quand, depuis, hhmm,
  ok: () => !!D, maj: () => D && D.maj, codeGarde: () => store.get("hope-code", null),
  actualiser: () => CODE ? ouvrir(CODE, false) : Promise.resolve("code"),
  oublier(){ store.del("hope-code"); D = null; CODE = null; },
  blocs: () => D ? tousLesBlocs() : [],
  evals: () => D ? evalsVisibles().filter(e => joursAvant(e.date) >= 0).sort((a, b) => a.date.localeCompare(b.date)) : [],
  devoirs: () => D ? devoirsTous().filter(d => !d.eval && !d.fait_ed && joursAvant(d.date) >= 0).sort((a, b) => a.date.localeCompare(b.date)) : [],
  edtJour: j => D || edtLocal() ? edtJour(j) : null,
  repos, reposer: oui => oui ? store.set("carnet-repos", iso(auj())) : store.del("carnet-repos"),
  edtCoupe: () => { try { return !localStorage.getItem("sb-jwrgbjflioysmttcgudf-auth-token") && !!edtLocal(); } catch { return false; } },   // déconnectée, mais avec son emploi du temps ici
  edtCompte: () => { try { return !!localStorage.getItem("sb-jwrgbjflioysmttcgudf-auth-token"); } catch { return false; } },
  vacances: j => vacancesDu(edtLocal() || {}, j),
  /* Jour sans cours : vacances, jour vide, cours manqué, ou aucun cours ce jour-là. (Même règle que aCours() dans Differents.) */
  sansCours(j){
    const st = edtLocal(), di = (deIso(j).getDay() + 6) % 7;
    if (vacancesDu(st || {}, j)) return true;
    if (!st || !st.weeks || !st.weeks.paire) return di > 4;
    const k = iso(lundiDe(deIso(j))) + "|" + di;
    if ((st.videOn || {})[k] || (st.manques || {})[k]) return true;
    const ecart = Math.round((lundiDe(deIso(j)) - lundiDe(auj())) / (7 * 864e5));
    let s = st.week === "impaire" ? "impaire" : "paire"; if (Math.abs(ecart) % 2 === 1) s = s === "paire" ? "impaire" : "paire";
    return !((st.weeks[s] || [])[di] || []).some(c => c && c.k === "c");
  },
  cocherRelire(){ fait = store.get("hope-fait", {}); REG = regOk(store.get("hope-reglages", null)).t > REG.t ? regOk(store.get("hope-reglages", null)) : REG; },
  estFait, cocher(id, oui){ fait = store.get("hope-fait", {}); if (oui) fait[id] = 1; else delete fait[id]; store.set("hope-fait", fait); },
  commence(){   // coupe les relances du téléphone, comme le bouton « j'ai commencé » de Hope
    const k = "hope-ok-" + iso(auj()); if (!D || !D.ntfy || store.get(k, false)) return;
    store.set(k, true); fetch(`https://ntfy.sh/${encodeURIComponent(D.ntfy)}-ok`, {method:"POST", body:"ok"}).catch(() => {});
  }
};
})();
