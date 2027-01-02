"use strict";
(() => {
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const CLE = "mon-carnet-v1";
const LIENS = {hope:"../Hope/", aube:"../mon-aube/", journal:"journal/", procreate:"shortcuts://run-shortcut?name=Procreate"};
const SP = "M12 0c1 7.500 4.500 11 12 12-7.500 1-11 4.500-12 12-1-7.500-4.500-11-12-12 7.500-1 11-4.500 12-12Z";
const etoile = (c, t = 62, x = "") => `<svg aria-hidden="true" width="${t}" height="${t}" viewBox="0 0 24 24" style="flex:none;${x}"><path d="${SP}" fill="${c}"/></svg>`;
const C = {rose:"#e6a0a9", rose2:"#f4cfd1", miel:"#e8bb7c", miel2:"#f4ddb0", eau:"#93c3bc", eau2:"#c2dfd9"};

/* ---------- ce que le carnet retient (uniquement sur cette tablette) ---------- */
const VIDE = {v:1, jour:{}, humeurs:{}, budget:0, depenses:[], cote:null, envie:null, oublis:[], idees:[], voir:[], envies:[], contact:null, tacheNo:0, etoiles:0, session:null, routine:null, rquand:{}, pose:true, son:true,
  taches:["Lancer une machine", "Aérer ma chambre", "Vider mon sac", "Remplir ma gourde", "Ranger 5 objets", "Vider ma poubelle"]};
let S = lire();
function propre(o){
  const r = structuredClone(VIDE);
  if (o && typeof o === "object") for (const k in VIDE) if (k in o && (VIDE[k] === null || (Array.isArray(VIDE[k]) ? Array.isArray(o[k]) : typeof o[k] === typeof VIDE[k]))) r[k] = o[k];
  return r;
}
function lire(){ try { return propre(JSON.parse(localStorage.getItem(CLE))); } catch { return propre(null); } }
function garder(){ try { localStorage.setItem(CLE, JSON.stringify(S)); } catch { toast("Oups, la tablette n'a pas pu enregistrer"); } }
const today = () => Hope.iso(Hope.auj());
function jour(){   // tout repart à zéro chaque matin
  if (S.jour.date !== today()) S.jour = {date: today(), ml: 0, repas: {}, soin: {}, zones: {}};
  return S.jour;
}
const min = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const hh = m => { m = m % 1440; return Math.floor(m / 60) + "h" + (m % 60 ? String(m % 60).padStart(2, "0") : ""); };
const enMin = h => { const [a, b] = String(h || "0:0").split(":").map(Number); return a * 60 + b; };
const euro = n => (Math.round(n * 100) / 100).toLocaleString("fr-FR", {minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2}) + " €";
const nombre = s => { const n = parseFloat(String(s).replace(/\s/g, "").replace(",", ".")); return Number.isFinite(n) && n >= 0 && n < 1e6 ? Math.round(n * 100) / 100 : NaN; };
const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const lundi = () => { const d = Hope.auj(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; };
const maj1 = s => s.charAt(0).toUpperCase() + s.slice(1);

const litres = ml => ml < 1000 ? ml + " ml" : (ml / 1000).toLocaleString("fr-FR") + " L";

/* ---------- vue (non enregistrée) ---------- */
const V = {page: "accueil", autre: 0, j: 0, montant: 5, cat: "Manger", ia: 0, iaT: 0, sos: 0, sens: 0, pop: {}, brouillon: "", detail: ""};
let toastT;
function toast(t){ const e = $("#toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove("on"), 2600); }
const icone = (n, gros) => { const im = {hope:"hope.png", edt:"edt.png", aube:"aube.png"}[n];
  return `<span class="ic ${gros ? "gros" : ""} ">${im ? `<img src="${im}" alt="">` : ICONES[n]}</span>`; };
const tete = (n, titre, sous) => `<header class="tete">${icone(n, 1)}<div style="min-width:0"><h1>${titre}</h1><div>${sous}</div></div></header>`;
const pi = (txt, on, act, coul) => `<button class="pi ${on ? "on" : ""}" aria-pressed="${!!on}" data-a="${act}" ${coul ? `style="--p:${coul}"` : ""}>${esc(txt)}${on ? " ✓" : ""}</button>`;
const branche = () => `<div class="boite miel col" style="gap:16px"><h2>Brancher Hope</h2><div>Tape ton code Hope une seule fois. Il reste sur cette tablette.</div>
  <form data-f="hope" class="col" style="gap:12px"><input class="champ" name="code" type="password" autocomplete="current-password" aria-label="Ton code Hope" placeholder="Ton code Hope" required><button class="b n">Brancher</button><div role="alert" id="err-hope"></div></form></div>`;

/* ---------- Hope : tâches et premiers gestes ---------- */
function gesteDe(b){
  const t = (b.matiere + " " + b.tache).toLowerCase();
  if (/fiche.*(range|trie|organis|chemise)|organisation/.test(t)) return "pose tes fiches sur la table";
  if (/design|cr[ée]a\b|croquis|planche|arts? appliqu/.test(t)) return "sors ton carnet et tes crayons";
  if (/r[ée]daction|dissertation|expos[ée]|dossier/.test(t)) return "ouvre une page et écris juste le titre";
  if (b.type !== "devoir") return "sors ta fiche et lis juste le titre";
  if (/math|physique|chimie|exercice|exo/.test(t)) return "recopie juste le numéro de l'exercice";
  if (/lire|lecture|chapitre/.test(t)) return "ouvre le livre et lis trois lignes";
  return "ouvre ton cahier à la bonne page";
}
const memo = {t: 0, v: []};
function blocs(){ if (Date.now() - memo.t > 1500) { memo.v = Hope.blocs(); memo.t = Date.now(); } return memo.v; }
const blocsDu = j => blocs().filter(b => b.date === j && !b.aCaser);
function etatEdt(){   // pour comprendre ce que la tablette a vraiment reçu
  const v = (Hope.edtJour(today()) || []).filter(c => c.type === "v");
  return `Emploi du temps ${Hope.edtCompte() ? "connecté" : "pas connecté"}. Créneau Devoirs reçu pour aujourd'hui : ${v.length ? v.map(c => `${c.nom}, ${hh(c.debut)} à ${hh(c.fin)}`).join(" ; ") : "aucun"}.`;
}
function choses(){   // « Juste une chose » : d'abord Hope, puis la maison, puis une envie
  const out = blocsDu(today()).filter(b => !Hope.estFait(b.id)).map(b => ({titre: b.matiere, detail: b.tache, geste: gesteDe(b), bloc: b.id, min: Math.min(b.minutes || 15, 15), hope: true}));
  if (S.taches.length) out.push({titre: S.taches[S.tacheNo % S.taches.length], detail: "", geste: "lève-toi et mets une musique", tache: true, min: 5});
  if (!out.some(x => x.hope) && S.envies.length) { const e = S.envies[Hope.auj().getDate() % S.envies.length]; out.push({titre: e.t, detail: "Juste pour toi", geste: "sors ce qu'il te faut", min: 15}); }
  return out;
}
function maJournee(){
  const m = min(), j = today(), e = Hope.edtJour(j) || [], hb = blocsDu(j).filter(b => !Hope.estFait(b.id)), out = [];
  for (const c of e) {
    if (c.type === "d" || c.fin <= m || (c.type === "v" && Hope.repos())) continue;   // comme la page Emploi du temps : tout sauf dormir
    const dedans = c.type === "v" ? hb.filter(b => enMin(b.heure) >= c.debut && enMin(b.heure) < c.fin) : [];
    if (dedans.length) continue;
    out.push({d: c.debut, f: c.fin, nom: c.nom || "Créneau", cle: "c" + c.debut + (c.nom || "")});
  }
  for (const b of hb) out.push({d: enMin(b.heure), f: enMin(b.heure) + b.minutes, nom: b.matiere, bloc: b.id, cle: "b" + b.id});
  for (const r of routinesDu()) { const c = creneauDe(r), d = heureDe(r), f = c ? c.fin : finDe(r);
    for (let i = out.length; i--;) if (c && out[i].cle === "c" + c.debut + (c.nom || "")) out.splice(i, 1);
    if (finDe(r) <= m || Routines.faite(r.id, new Date()) || jour().rt?.[r.id]?.non) continue;
    out.push({d, f, nom: r.nom, rt: 1, cle: "r" + r.id}); }
  return out.sort((a, b) => a.d - b.d).slice(0, 3);
}

/* ---------- routines (partagées avec Differents) ---------- */
const quandDe = r => r.rappel?.quand || S.rquand[r.id] || Routines.devine(r.nom);
const planR = l => l.map(r => Routines.planifier(r, quandDe(r), Hope.sansCours, Hope.iso));
/* Si l'emploi du temps du jour a un créneau pour cette routine, c'est lui qui donne l'heure ; sinon, l'heure réglée dans la routine.
   Un créneau ne sert qu'à UNE routine : « Routine du matin » n'est jamais pris par la routine de préparation. */
const genreR = n => /pr[ée]par/i.test(n) ? "prep" : /matin/i.test(n) ? "matin" : /soir/i.test(n) ? "soir" : "";
const moment = (g, h) => g === "matin" ? 0 : g === "soir" ? 2 : h < 720 ? 0 : h < 1020 ? 1 : 2;
const creneauR = n => /routine/i.test(n) || /^(me |se )?pr[ée]par(er|ation)$/i.test(n.trim());
function creneauxR(){
  const cs = (Hope.edtJour(today()) || []).filter(c => c.type !== "d" && creneauR(c.nom)), pris = new Map();
  const l = routinesJour().sort((a, b) => !genreR(a.nom) - !genreR(b.nom));   // les routines au nom clair choisissent d'abord
  for (const exact of [true, false]) for (const r of l) { if (pris.has(r.id)) continue;
    const h = Routines.mn(r.rappel.heure), g = genreR(r.nom);
    const c = cs.filter(c => { const k = genreR(c.nom); return ![...pris.values()].includes(c) && (exact ? g && g === k : !(g && k) && g !== "prep" && k !== "prep" && moment(g, h) === moment(k, c.debut)); })
      .sort((a, b) => Math.abs(a.debut - h) - Math.abs(b.debut - h))[0];
    if (c) pris.set(r.id, c); }
  return pris;
}
const creneauDe = r => creneauxR().get(r.id) || null;
const heureDe = r => creneauDe(r)?.debut ?? Routines.mn(r.rappel.heure);
const finDe = r => { const c = creneauDe(r); return c ? Math.max(c.fin, c.debut + 120) : Math.max(r.rappel.fin ? Routines.mn(r.rappel.fin) : 0, Routines.mn(r.rappel.heure) + 30); };
const routinesJour = () => Routines.liste().filter(r => Routines.prevue(r, quandDe(r), new Date(), Hope.sansCours, Hope.iso));
const routinesDu = () => routinesJour().sort((a, b) => heureDe(a) - heureDe(b));
function routineDue(){ const m = min(), t = jour().rt || {};
  const cs = creneauxR();   // ce qui est dans ton emploi du temps passe avant le reste, et la préparation vient après la routine du matin
  return routinesDu().sort((a, b) => (genreR(a.nom) === "prep") - (genreR(b.nom) === "prep") || !cs.has(a.id) - !cs.has(b.id)).find(r => m >= heureDe(r) && m <= finDe(r) && !t[r.id]?.non && !(t[r.id]?.plus > Date.now()) && !Routines.faite(r.id, new Date())) || null; }
let majR = 0;
async function routinesFraiches(){ if (!Routines.connecte()) return; majR = Date.now();
  try { await Routines.maj(planR); if (V.page !== "routines" || !V.rt) { if (!saisie()) rendre(); } } catch (e) { if (e.message === "session") edtFrais(true); } }
const QUAND = {cours: "Cours", vac: "Sans cours", tout: "Toujours"}, JRS = ["L", "M", "M", "J", "V", "S", "D"];
const duree = ms => { const t = Math.max(0, Math.round(ms / 1000)); return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"); };

/* ---------- pages ---------- */
const P = {};
P.accueil = () => {
  const d = new Date(), J = jour(), vac = Hope.vacances(today()), liste = maJournee(), ch = choses(), c = ch[V.autre % (ch.length || 1)], coul = [C.rose, C.miel, C.eau];
  const env = S.envies.length ? S.envies[d.getDate() % S.envies.length].t : null;
  const suite = liste.length ? liste.map((x, i) => `<div style="display:flex;align-items:center;gap:20px;height:114px">${etoile(coul[i])}<div style="flex:1;min-width:0;border-bottom:2px solid #bd8c6933;padding-bottom:16px"><div class="doux" style="font-size:19px">${x.d <= min() ? "Maintenant" : "À " + hh(x.d)}</div><div class="grand l2" style="font-size:28px">${esc(x.nom)}</div></div></div>`).join("")
    : Hope.ok() || Hope.edtJour(today()) ? `<div class="grand" style="padding:30px 0">Plus rien de prévu.<br>Profite !</div>`
    : `<div class="boite miel col" style="gap:14px;margin-top:10px"><div class="grand">Branche Hope pour voir ta journée</div><button class="b n" data-a="page:hope">Brancher Hope</button></div>`;
  return [`<div style="display:flex;align-items:center;justify-content:space-between;height:112px;flex:none"><div id="heure" style="font:900 100px/1 Elsie,Georgia,serif;letter-spacing:-2px">${heure()}</div><div style="text-align:right"><div class="t" style="font-size:34px">${maj1(d.toLocaleDateString("fr-FR", {weekday: "long"}))}</div><b style="font-size:20px">${d.toLocaleDateString("fr-FR", {day: "numeric", month: "long"})}</b>${vac ? `<div class="doux">${esc(vac.nom)}</div>` : ""}</div></div>
    <section class="plein" style="min-height:0"><div style="display:flex;justify-content:space-between;align-items:center"><h2 style="font-size:40px">Ma journée</h2><button class="lien" data-a="reglages">Réglages</button></div><div style="margin-top:12px">${suite}</div>${Hope.edtCoupe() ? `<button class="lien" style="margin-top:8px" data-a="connecter">Emploi du temps déconnecté : reconnecter</button>` : ""}${Hope.repos() ? `<button class="lien" style="margin-top:8px" data-a="repos">Remettre mes devoirs d'aujourd'hui</button>` : blocsDu(today()).some(b => !Hope.estFait(b.id)) ? `<button class="lien" style="margin-top:8px" data-a="repos">Pas de devoirs aujourd'hui</button>` : ""}</section>
    <div class="rang" style="height:112px;flex:none"><button class="boite x" style="text-align:left;padding:14px 18px;border-radius:30px" data-a="envies"><div>Une envie</div><div class="l2" style="font-size:20px;font-weight:700">${env ? esc(env) : "Ajouter les tiennes"}</div></button>
    </div>`,
  `<section class="boite rose col" style="height:362px;flex:none;justify-content:space-between;border-radius:40px">${etoile("#fdf9f1", 32, "position:absolute;right:30px;top:24px")}<b style="font-size:20px">Juste une chose</b>
    ${c ? `<div><h2 class="l2" style="font-size:40px;padding-bottom:4px">${esc(c.titre)}</h2>${c.detail ? `<div class="l2" style="margin-top:8px;font-size:19px">${esc(c.detail)}</div>` : ""}</div><div style="font-size:19px">Premier geste :<br><b>${esc(c.geste)}</b></div>
    <div class="rang"><button class="b n" style="flex:1;height:60px" data-a="partir">C'est parti, ${c.min} min</button>${ch.length > 1 ? `<button class="b" data-a="autre">Autre</button>` : ""}</div>` : `<h2 style="font-size:40px">Rien à faire.<br>Respire !</h2><div></div>`}</section>
   <section class="boite col plein" style="justify-content:space-between"><div style="display:flex;justify-content:space-between;align-items:baseline"><h2 style="font-size:29px">Prendre soin de moi</h2><b style="white-space:nowrap">${litres(J.ml || 0)}</b></div>
    <div style="display:flex;justify-content:space-around" role="group" aria-label="Mes gourdes d'eau, 500 ml chacune">${[0, 1, 2].map(i => { const k = Math.max(0, Math.min(2, (J.ml || 0) / 250 - i * 2)), h = k * 17; return `<button aria-label="Gourde ${i + 1}, ${["vide", "à moitié bue", "finie"][k]}" data-a="gourde:${i}" style="padding:0 14px;display:flex;align-items:center;gap:8px"><svg aria-hidden="true" width="36" height="58" viewBox="0 0 36 58"><defs><clipPath id="go${i}"><path d="M10 14H26C30 18 31 21 31 26V48Q31 55 24 55H12Q5 55 5 48V26C5 21 6 18 10 14Z"/></clipPath></defs><path d="M10 14H26C30 18 31 21 31 26V48Q31 55 24 55H12Q5 55 5 48V26C5 21 6 18 10 14Z" fill="#fff"/><rect clip-path="url(#go${i})" x="0" y="${55 - h}" width="36" height="${h}" fill="${C.eau}"/><path d="M10 14H26C30 18 31 21 31 26V48Q31 55 24 55H12Q5 55 5 48V26C5 21 6 18 10 14Z" fill="none" stroke="#2f4b4d" stroke-width="3.500" stroke-linejoin="round"/><rect x="11" y="3" width="14" height="9" rx="3.500" fill="${C.miel}" stroke="#2f4b4d" stroke-width="3"/></svg><b>${["", "½", "✓"][k]}</b></button>`; }).join("")}</div>
    <div>J'ai mangé</div><div class="rang">${["Matin", "Midi", "Goûter", "Soir"].map(x => pi(x, J.repas[x], "repas:" + x, C.rose)).join("")}</div>
    <div>Et aussi</div><div class="rang">${["Bouger", "Dehors", "Souffler"].map(x => pi(x, J.soin[x], "soin:" + x, C.eau)).join("")}</div></section>`];
};

const TYPES = {c:"#f0b9bf", v:"#efcf96", r:"#e9c7ab", f:"#b7dbd4", a:"#cfe5df", o:"#eadfcb", s:"#cfe5df", t:"#efe4d2", d:"#d8dedb"};
P.edt = () => {
  const js = [...Array(7)].map((_, i) => { const d = Hope.auj(); d.setDate(d.getDate() + i); return Hope.iso(d); });
  if (!Hope.edtJour(js[0])) return [tete("edt", "Mes journées", "Elles arrivent avec Hope") + branche(), `<section class="boite col plein" style="justify-content:center;gap:20px"><h2 style="font-size:40px">Rien à recopier</h2><div style="font-size:21px">Une fois Hope branché, ton emploi du temps se remplit tout seul, avec tes devoirs au bon endroit.</div></section>`];
  const j = js[V.j], e = (Hope.edtJour(j) || []).filter(c => c.type !== "d"), bl = blocsDu(j), m = min();
  const lignes = [];
  for (const c of e) {
    const ded = c.type === "v" ? bl.filter(b => enMin(b.heure) >= c.debut && enMin(b.heure) < c.fin) : [];
    lignes.push({d: c.debut, f: c.fin, nom: c.nom || "Créneau", det: ded.length ? ded.map(b => `${b.matiere} ${b.minutes} min`).join(", ") : c.detail, c: TYPES[c.type] || TYPES.o});
  }
  for (const b of bl) if (!e.some(c => c.type === "v" && enMin(b.heure) >= c.debut && enMin(b.heure) < c.fin)) lignes.push({d: enMin(b.heure), f: enMin(b.heure) + b.minutes, nom: b.matiere, det: b.minutes + " min, en plus", c: TYPES.v});
  lignes.sort((a, b) => a.d - b.d);
  const dj = Hope.deIso(j), nomJ = d => d.toLocaleDateString("fr-FR", {weekday: "long"}), D0 = 360, DL = 1080;
  return [tete("edt", V.j === 0 ? "Aujourd'hui" : maj1(nomJ(dj)), dj.toLocaleDateString("fr-FR", {weekday: V.j ? undefined : "long", day: "numeric", month: "long"})) +
    `<div class="col plein defile" id="lj" style="gap:10px;padding:4px 6px 8px 0">${lignes.length ? lignes.map(x => `<button class="creneau ${V.j === 0 && x.d <= m && m < x.f ? "ici" : ""}" data-a="cadre:edt"><span>${hh(x.d)}</span><div style="--c:${x.c}"><b class="l1">${esc(x.nom)}</b>${x.det ? `<span class="l2">${esc(x.det)}</span>` : ""}</div></button>`).join("") : `<div class="grand" style="margin:auto">Rien de prévu ce jour-là</div>`}</div>`,
  `<section class="boite col plein" style="justify-content:space-between;border-radius:40px"><div><h2 style="font-size:38px">Mes 7 jours</h2><div style="margin-top:6px">Touche un jour pour le voir en grand</div></div>
    <div class="col" style="gap:10px">${js.map((k, i) => { const d = Hope.deIso(k); return `<button class="jour ${i === V.j ? "on" : ""}" aria-pressed="${i === V.j}" data-a="jour:${i}"><b style="width:66px;text-align:left;font-size:19px">${maj1(nomJ(d).slice(0, 3))} ${d.getDate()}</b><span aria-hidden="true" style="position:relative;flex:1;height:30px">${(Hope.edtJour(k) || []).filter(c => c.type !== "d").map(c => { const g = Math.max(0, c.debut - D0), w = Math.min(DL, c.fin - D0) - g; return w > 0 ? `<i style="left:${g / DL * 100}%;width:calc(${w / DL * 100}% - 2px);background:${TYPES[c.type] || TYPES.o}"></i>` : ""; }).join("")}</span></button>`; }).join("")}</div>
    <div style="display:flex;flex-wrap:wrap;gap:4px 16px">${[["Cours", "c"], ["Devoirs", "v"], ["Repas", "r"], ["Libre", "f"], ["Activité", "a"]].map(x => `<span style="display:flex;align-items:center;gap:7px"><span style="width:18px;height:18px;border-radius:6px;background:${TYPES[x[1]]}"></span>${x[0]}</span>`).join("")}</div>
    ${Hope.edtCompte() ? "" : `<button class="b" data-a="connecter">Connecter mon compte</button>`}<button class="b n" data-a="cadre:edt">Modifier dans Hope</button></section>`];
};

const ligneBloc = b => `<div class="ligne ${Hope.estFait(b.id) ? "fait" : ""}"><button class="coche ${Hope.estFait(b.id) ? "on" : ""}" aria-pressed="${Hope.estFait(b.id)}" aria-label="${esc(b.matiere)} fait" data-a="coche:${esc(b.id)}">${Hope.estFait(b.id) ? "✓" : ""}</button><div style="flex:1;min-width:0"><b class="l1 m" style="display:block;font-size:20px">${esc(b.matiere)}</b><div class="l2">${esc(b.tache)}</div><div class="doux">${esc(b.heure ? hh(enMin(b.heure)) + ", " : "")}${b.minutes} min</div></div>${Hope.estFait(b.id) ? "" : `<button class="b" style="min-height:48px;padding:0 16px;font-size:17px" data-a="go:${esc(b.id)}">Go</button>`}</div>`;
P.hope = () => {
  if (!Hope.ok()) return [tete("hope", "Hope", "Tes devoirs, sans y penser") + branche(), `<section class="boite eau col plein arche">${etoile(C.miel2, 180)}<h2 style="font-size:44px;padding:0 20px">Une seule fois, et c'est fini</h2><div style="font-size:21px;padding:0 20px">Après, tes devoirs, tes évals et ta journée arrivent ici tout seuls.</div></section>`];
  const t = today(), auj = blocsDu(t), apres = blocs().filter(b => b.date > t && !b.aCaser && !Hope.estFait(b.id)).slice(0, 6), caser = blocs().filter(b => b.aCaser && !Hope.estFait(b.id)).slice(0, 8), ev = Hope.evals(), dv = Hope.devoirs();
  const dans = s => { const n = Hope.joursAvant(s); return n === 0 ? ["auj.", ""] : [n, n > 1 ? "jours" : "jour"]; };
  return [tete("hope", "Hope", Hope.maj() ? "Mis à jour " + esc(Hope.depuis(Hope.maj())) : "") + `<div class="col plein defile" style="gap:12px;padding:4px 6px 10px 4px"><h2>Aujourd'hui</h2>${auj.length ? auj.map(ligneBloc).join("") : `<div class="grand" style="padding:8px 0 16px">Rien aujourd'hui, profite !</div>`}${caser.length ? `<h2 style="margin-top:10px">À caser</h2><div>Pas de créneau « Devoirs » avant le rendu. Ajoutes-en un quand tu veux.</div>${caser.map(b => `<div class="ligne"><div style="flex:1;min-width:0"><b class="l1" style="display:block;font-size:20px">${esc(b.matiere)}</b><div class="l1">${esc(b.tache)}</div><div class="doux">Pour ${esc(Hope.quand(b.pour))}, ${b.minutes} min</div></div></div>`).join("")}` : ""}${apres.length ? `<h2 style="margin-top:10px">Ensuite</h2>${apres.map(b => `<div class="ligne"><div style="flex:1;min-width:0"><b class="l1" style="display:block;font-size:20px">${esc(b.matiere)}</b><div class="l1">${esc(b.tache)}</div><div class="doux">${esc(maj1(Hope.quand(b.date)))}, ${b.minutes} min</div></div></div>`).join("")}` : ""}</div>`,
  `<section class="boite rose2 col" style="flex:1;gap:12px"><h2>Mes évals</h2><div class="col defile plein" style="gap:10px;padding:2px 4px 8px 2px">${ev.length ? ev.map(e => { const n = dans(e.date); return `<div class="ligne"><div style="width:58px;flex:none;text-align:center;line-height:1"><div class="t" style="font-size:${n[1] ? 34 : 22}px">${n[0]}</div>${n[1]}</div><div style="flex:1;min-width:0"><b class="l1" style="display:block;font-size:20px">${esc(e.matiere)}</b><div class="l1">${esc(maj1(Hope.dateLongue(e.date)))}</div></div></div>`; }).join("") : `<div class="grand">Aucune éval en vue</div>`}</div></section>
   <section class="boite miel col" style="flex:1;gap:12px"><h2>À rendre</h2><div class="col defile plein" style="gap:10px;padding:2px 4px 8px 2px">${dv.length ? dv.map(d => `<div class="ligne"><div style="flex:1;min-width:0"><b class="l1" style="display:block;font-size:20px">${esc(d.matiere)}</b><div class="l2">${esc((d.texte || "").split("\n")[0] || "À faire")}</div><div class="doux">Pour ${esc(Hope.quand(d.date))}</div></div></div>`).join("") : `<div class="grand">Rien à rendre</div>`}</div></section>
   <button class="b" style="flex:none" data-a="cadre:hope">Ouvrir Hope en entier</button>`];
};

P.routines = () => {
  const l = Routines.liste(), e = V.rt, auj = routinesDu();
  if (!Routines.connecte()) return [tete("routines", "Mes routines", "Les mêmes que dans Differents"), `<section class="boite miel col plein arche">${etoile("#fdf9f1", 150)}<h2 style="padding:0 20px">Une seule connexion</h2><div style="font-size:21px;padding:0 20px">Connecte l'emploi du temps de Hope avec le même compte que Differents. Tes routines arriveront ici toutes seules.</div><button class="b n" data-a="connecter">Me connecter</button></section>`];
  const vac = Hope.sansCours(today());
  return [tete("routines", "Mes routines", vac ? "Jour sans cours" : "Jour de cours") + `<div class="col defile plein" style="gap:14px;padding:4px 6px 12px 4px">${l.length ? l.map((r, i) => { const f = Routines.faite(r.id, new Date()), a = auj.some(x => x.id === r.id); return `<button class="boite" style="--c:${[C.miel2, C.rose2, C.eau2][i % 3]};border-radius:30px;padding:16px 18px;display:flex;align-items:center;gap:16px;text-align:left;flex:none;${e?.id === r.id ? "outline:3px solid var(--caramel);outline-offset:-3px" : ""}" data-a="rvoir:${esc(r.id)}"><span style="font-size:36px;width:44px;text-align:center">${esc(r.etapes[0]?.emoji || "✨")}</span><span style="flex:1;min-width:0"><b class="l1" style="display:block;font-size:22px">${esc(r.nom)}</b><span>${r.rappel?.heure ? hh(a ? heureDe(r) : Routines.mn(r.rappel.heure)) : "Sans heure"} · ${QUAND[quandDe(r)]}</span></span><b>${f ? "Faite ✓" : a ? "Aujourd'hui" : ""}</b></button>`; }).join("") : `<div class="grand" style="padding:20px 6px">Pas encore de routine.<br>Crée la première !</div>`}</div><button class="b n" style="flex:none" data-a="rnouv">Nouvelle routine</button>`,
  e ? `<form data-f="routine" class="boite col plein" style="gap:12px;border-radius:40px"><div class="rang"><input class="champ" name="nom" data-rt="nom" aria-label="Nom de la routine" placeholder="Routine du matin vacances" value="${esc(e.nom)}" maxlength="60" autocomplete="off"><input class="champ" style="width:150px;flex:none" type="time" data-rt="heure" aria-label="Heure" value="${esc(e.heure)}"></div>
    <div class="rang" role="group" aria-label="Quand">${Object.entries(QUAND).map(([k, t]) => pi(t, e.quand === k, "rquand:" + k, C.rose2).replace("<button", '<button type="button"')).join("")}</div>
    <div class="rang" style="gap:6px" role="group" aria-label="Jours">${JRS.map((t, i) => `<button type="button" class="pi ${e.jours.includes(i) ? "on" : ""}" style="--p:${C.eau};padding:0" aria-pressed="${e.jours.includes(i)}" aria-label="${["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"][i]}" data-a="rjour:${i}">${t}</button>`).join("")}</div>
    <label for="retapes"><b>Mes étapes, une par ligne</b></label><textarea id="retapes" data-rt="etapes" class="champ defile" style="flex:1;min-height:0;height:auto;border-radius:26px;padding:16px 20px;resize:none;line-height:1.55" placeholder="Boire de l'eau&#10;M'habiller&#10;Me brosser les dents">${esc(e.etapes)}</textarea>
    <div class="rang"><button class="b n" style="flex:1">Enregistrer</button>${e.id ? `<button type="button" class="b" data-a="rlancer:${esc(e.id)}">Lancer</button>` : ""}</div><div style="display:flex;justify-content:space-between"><button type="button" class="lien" data-a="rferme">Fermer</button>${e.id ? `<button type="button" class="lien" data-a="rsuppr">${e.sur ? "Touche encore pour supprimer partout" : "Supprimer"}</button>` : ""}</div></form>`
  : `<section class="boite eau col plein arche">${etoile(C.miel2, 170)}<h2 style="font-size:40px;padding:0 20px">Elles se lancent<br>à leur heure</h2><div style="font-size:21px;padding:0 30px">Pendant les vacances, celles des cours se reposent. Et la veille de la rentrée au soir, elles reviennent.</div></section>`];
};
P.routine = () => {
  const s = S.routine;
  if (!s) { const r = Routines.liste().find(x => x.id === V.invite); if (!r) { V.page = "accueil"; return P.accueil(); }
    return [`<div class="col plein" style="justify-content:center;gap:22px"><div style="font-size:24px">C'est l'heure !</div><h1 style="white-space:normal;font-size:62px;overflow-wrap:anywhere">${esc(r.nom)}</h1><div style="font-size:22px">${r.etapes.length} petite${r.etapes.length > 1 ? "s" : ""} étape${r.etapes.length > 1 ? "s" : ""}, une à la fois</div></div>`,
    `<section class="boite miel col plein arche"><div>Pour commencer, juste ça :</div><div style="font-size:110px;line-height:1">${esc(r.etapes[0].emoji)}</div><h2 style="font-size:40px;padding:0 24px">${esc(r.etapes[0].nom)}</h2><div class="col" style="gap:12px;width:100%;padding:0 34px"><button class="b n" style="height:72px;font-size:24px" data-a="rlancer:${esc(r.id)}">C'est parti</button><div class="rang"><button class="b x" style="padding:0 10px;font-size:17px" data-a="rplus:${esc(r.id)}">Dans 30 min</button><button class="b x" style="padding:0 10px;font-size:17px" data-a="rnon:${esc(r.id)}">Pas aujourd'hui</button></div></div></section>`]; }
  const fini = s.i >= s.etapes.length, e = s.etapes[s.i];
  return [`<div><h1 class="l2" style="font-size:44px;padding-bottom:4px">${esc(s.nom)}</h1></div><div class="col defile plein" style="gap:10px;padding:4px 6px 8px 4px">${s.etapes.map((x, i) => `<div class="ligne" style="min-height:62px;${i === s.i ? "outline:3px solid var(--caramel);outline-offset:-3px" : i > s.i ? "opacity:.65" : ""}"><span style="font-size:26px;width:34px;text-align:center">${esc(x.emoji)}</span><b style="flex:1;font-size:20px">${esc(x.nom)}</b><span>${s.res[i] ? (s.res[i].statut === "faite" ? "✓ " + duree(s.res[i].ms) : "passée") : ""}</span></div>`).join("")}</div>${fini ? "" : `<button class="lien" style="align-self:flex-start" data-a="rstop">Arrêter la routine</button>`}`,
  fini ? `<section class="boite eau col plein arche">${etoile(C.miel2, 170)}<h2 style="font-size:50px">Routine terminée !</h2><div style="font-size:21px;padding:0 24px">Une étoile de plus. Tu as pris soin de toi.</div><div class="col" style="gap:12px;width:280px">${s.soir ? `<button class="b n" style="height:64px" data-a="rnuit">Bonne nuit</button>` : ""}<button class="b" data-a="rfin">Retour au carnet</button></div></section>`
  : `<section class="boite miel col plein arche" style="gap:22px"><div style="font-size:20px">Étape ${s.i + 1} sur ${s.etapes.length}</div><div style="font-size:120px;line-height:1">${esc(e.emoji)}</div><h2 style="font-size:42px;padding:0 24px;overflow-wrap:anywhere">${esc(e.nom)}</h2><div id="rchrono" style="font-size:26px;font-weight:700"></div><div class="col" style="gap:12px;width:300px"><button class="b n" style="height:76px;font-size:25px" data-a="retape:faite">C'est fait !</button><button class="b" data-a="retape:passée">Passer</button></div></section>`];
};

P.quotidien = () => {
  const J = jour(), t = today(), ta = S.taches[S.tacheNo % (S.taches.length || 1)], ob = S.oublis.filter(o => o.date >= t).sort((a, b) => a.date.localeCompare(b.date)), Z = ["Lit", "Bureau", "Sol", "Linge"], nz = Z.filter(z => J.zones[z]).length, K = [C.rose, C.miel, C.eau];
  return [tete("quotidien", "Mon quotidien", "Un petit truc à la fois") + `<section class="boite miel col plein" style="justify-content:space-between;border-radius:40px">${etoile("#fdf9f1", 32, "position:absolute;right:26px;top:22px")}<b>Une petite tâche</b>${ta ? `<h2 class="l2" style="font-size:40px;padding-bottom:4px;flex:none">${esc(ta)}</h2><div class="rang"><button class="b n" style="flex:1;height:60px" data-a="tacheok">C'est fait !</button><button class="b" data-a="tache">Une autre</button></div>` : `<h2>Ta liste est vide</h2><div></div>`}<button class="lien" style="align-self:flex-start" data-a="taches">Changer ma liste</button></section>
    <section class="boite col" style="gap:14px;flex:none"><h2 style="font-size:29px">Comment je me sens</h2><div class="rang">${["Très bien", "Ça va", "Bof", "Mal"].map(x => pi(x, J.humeur === x, "humeur:" + x, C.rose2)).join("")}</div></section>
    <section class="boite col" style="gap:14px;flex:none"><h2 style="font-size:29px">Ma nuit</h2><div class="rang">${["Reposante", "Moyenne", "Courte"].map(x => pi(x, J.nuit === x, "nuit:" + x, C.miel2)).join("")}</div></section>`,
  `<section class="boite col" style="height:368px;flex:none;gap:12px"><div style="display:flex;justify-content:space-between;align-items:center"><h2>À ne pas oublier</h2><button class="b" style="min-height:46px;padding:0 18px" data-a="oubli">Ajouter</button></div><div class="col defile plein" style="gap:12px;padding:2px 4px 6px 2px">${ob.length ? ob.map((o, i) => { const d = Hope.deIso(o.date); return `<div style="display:flex;align-items:center;gap:16px;flex:none"><div style="width:68px;height:68px;border-radius:22px;background:var(--verre),${K[i % 3]};box-shadow:var(--petit);display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.05">${d.toLocaleDateString("fr-FR", {weekday: "short"})}<span class="t" style="font-size:27px">${d.getDate()}</span></div><b class="l2" style="flex:1;font-size:20px">${esc(o.t)}</b><button class="coche" aria-label="C'est fait : ${esc(o.t)}" data-a="oubliok:${o.id}"></button></div>`; }).join("") : `<div class="grand" style="margin:auto 0">Rien pour l'instant, tête légère !</div>`}</div></section>
   <section class="boite eau col plein" style="gap:16px"><div><h2>Ma chambre</h2><div>${nz ? nz + " sur 4, bravo !" : "Une zone, ça suffit"}</div></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;flex:1">${Z.map(z => pi(z, J.zones[z], "zone:" + z, C.eau2)).join("")}</div></section>`];
};

const CATS = [["Manger", C.rose], ["Sorties", C.eau2], ["Dessin", C.miel], ["Cadeaux", C.rose2], ["Trajets", C.eau], ["Autre", "#e9d9bf"]];
P.sous = () => {
  const l = Hope.iso(lundi()), sem = S.depenses.filter(d => d.d >= l), tot = sem.reduce((a, d) => a + d.m, 0), reste = S.budget - tot, jr = 7 - ((new Date().getDay() + 6) % 7);
  const niv = S.budget ? Math.max(0, Math.min(1, reste / S.budget)) : 0, par = CATS.map(c => [c[0], sem.filter(d => d.c === c[0]).reduce((a, d) => a + d.m, 0), c[1]]).filter(c => c[1]).sort((a, b) => b[1] - a[1]), mx = par.length ? par[0][1] : 1;
  const bocal = "M28 34H122C136 48 140 62 140 80V140C140 158 130 166 112 166H38C20 166 10 158 10 140V80C10 62 14 48 28 34Z", y = 166 - 126 * niv;
  const env = S.envie, pret = env && Date.now() - env.t > 864e5;
  return [tete("sous", "Mes sous", "Semaine du " + lundi().toLocaleDateString("fr-FR", {day: "numeric", month: "long"})) +
   `<button class="boite miel" style="height:282px;flex:none;border-radius:40px;text-align:left;display:block;width:100%" data-a="budget"><b style="font-size:20px;display:block">${S.budget ? "Il me reste" : "Mon budget"}</b>${S.budget ? `<div class="t" style="font-size:62px;margin-top:6px;white-space:nowrap">${euro(reste)}</div><div style="width:200px;margin-top:14px;font-size:19px">${reste > 0 ? `Environ ${euro(reste / jr)} par jour jusqu'à dimanche` : "C'est fini pour cette semaine, ça repart lundi"}</div>` : `<div class="t" style="font-size:38px;margin-top:14px;width:210px">Touche pour le choisir</div>`}
    <svg aria-hidden="true" width="140" height="160" viewBox="0 0 150 172" style="position:absolute;right:22px;bottom:20px"><defs><clipPath id="bo"><path d="${bocal}"/></clipPath></defs><path d="${bocal}" fill="#fff" fill-opacity=".55"/><rect clip-path="url(#bo)" x="0" y="${y}" width="150" height="172" fill="${C.rose}"/><path d="M24 74C24 60 30 50 38 44M25 92V120" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-opacity=".9"/><g fill="none" stroke="#2f4b4d" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="${bocal}"/><rect x="24" y="8" width="102" height="26" rx="9" fill="#d2e6e1"/><path d="M56 108q5 5 10 0M84 108q5 5 10 0M69 120q6 6 12 0"/></g></svg></button>
    <section class="boite col plein" style="gap:12px"><h2>Où ça part</h2><div class="col defile plein" style="gap:10px">${par.length ? par.map(c => `<div style="display:flex;align-items:center;gap:12px;height:40px;flex:none"><span style="width:78px">${c[0]}</span><span style="flex:1"><span style="display:block;height:30px;border-radius:16px;width:${Math.max(8, c[1] / mx * 100)}%;background:linear-gradient(175deg,#ffffffb3,#ffffff1a 50%,#ffffff66),${c[2]};box-shadow:0 2px 5px #2f4b4d33"></span></span><b style="width:84px;text-align:right">${euro(c[1])}</b></div>`).join("") : `<div class="grand" style="margin:auto 0">Rien dépensé cette semaine</div>`}</div></section>`,
  `<section class="boite col" style="height:436px;flex:none;justify-content:space-between;border-radius:40px"><h2 style="font-size:38px">J'ai dépensé…</h2><div class="rang">${[2, 5, 10, 20].map(m => `<button class="pi" aria-pressed="${V.montant === m}" data-a="montant:${m}" style="font-size:20px;min-height:54px;${V.montant === m ? "background:linear-gradient(175deg,#648d8d,#426668);color:#fff7ea" : ""}">${m} €</button>`).join("")}<button class="pi" aria-pressed="${![2, 5, 10, 20].includes(V.montant)}" data-a="montantautre" style="min-height:54px;${[2, 5, 10, 20].includes(V.montant) ? "" : "background:linear-gradient(175deg,#648d8d,#426668);color:#fff7ea"}">${[2, 5, 10, 20].includes(V.montant) ? "Autre" : euro(V.montant)}</button></div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">${CATS.map(c => `<button class="pi on" aria-pressed="${V.cat === c[0]}" data-a="cat:${c[0]}" style="--p:${c[1]};min-height:56px;${V.cat === c[0] ? "box-shadow:0 0 0 3px #2f4b4d,var(--petit)" : ""}">${c[0]}</button>`).join("")}</div>
    <button class="b n" style="height:64px;font-size:22px" data-a="noter">Noter ${euro(V.montant)} en ${V.cat.toLowerCase()}</button><div style="display:flex;justify-content:space-between;align-items:center;min-height:44px"><span class="l1">${sem.length ? "Dernier : " + euro(sem[sem.length - 1].m) + ", " + sem[sem.length - 1].c.toLowerCase() : "Deux gestes et c'est noté"}</span>${sem.length ? `<button class="lien" data-a="annuler">Annuler</button>` : ""}</div></section>
   <div class="rang plein" style="min-height:0"><button class="boite rose2 x col" style="justify-content:space-between;text-align:left;padding:18px 20px" data-a="cote"><h2 style="font-size:27px">Je mets de côté</h2>${S.cote ? `<div><b class="l2">${esc(S.cote.t)}</b><div style="height:26px;border-radius:14px;background:#fffaf0;margin:10px 0;overflow:hidden;box-shadow:inset 0 2px 5px #0f363940"><div style="height:100%;border-radius:14px;background:#bd8c69;width:${Math.min(100, S.cote.m / S.cote.but * 100)}%"></div></div>${euro(S.cote.m)} sur ${euro(S.cote.but)}</div>` : `<b>Choisir un but</b>`}</button>
   <button class="boite x col" style="justify-content:space-between;text-align:left;padding:18px 20px" data-a="envie"><h2 style="font-size:27px">J'y repense demain</h2>${env ? `<div><b class="l2">${esc(env.n)}${env.p ? " à " + euro(env.p) : ""}</b><div style="margin-top:6px">${pret ? "Alors, encore envie ?" : "On en reparle demain"}</div></div>` : `<b>Poser une envie d'achat</b>`}</button></div>`];
};

P.idees = () => { const K = ["#ecd3bd", C.eau2, "#d8e8e4", C.rose2];
  return [tete("idees", "Mes idées", "En vrac, on triera après") + `<section class="boite miel col" style="gap:14px;flex:none"><b>Vite, avant que ça s'envole</b><form data-f="idee" class="rang"><input class="champ" name="t" aria-label="Mon idée" placeholder="J'ai pensé à…" autocomplete="off" required maxlength="300"><button class="b n">Garder</button></form></section>
    <div class="defile plein" style="display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:minmax(142px,auto);align-content:start;gap:14px;padding:4px 6px 12px 4px">${S.idees.length ? S.idees.map((x, i) => `<div class="boite col" style="--c:${K[i % 4]};border-radius:28px;padding:16px 18px;justify-content:space-between"><b class="lisible" style="overflow-wrap:anywhere">${esc(x.t)}</b><button class="lien" style="align-self:flex-end;font-size:17px" data-a="ideeok:${x.id}">Fait ou jeté</button></div>`).join("") : `<div class="grand" style="grid-column:1/3;margin-top:30px">Ta tête est vide ? Profite !</div>`}</div>`,
  `<section class="boite col plein" style="gap:14px;border-radius:40px"><div style="display:flex;justify-content:space-between;align-items:flex-start"><h2 style="font-size:46px">À voir,<br>à lire</h2><button class="b" style="min-height:48px" data-a="voir">Ajouter</button></div><div>Touche quand c'est fait</div><div class="col defile plein" style="gap:12px;padding:4px 6px 10px 4px">${S.voir.length ? S.voir.map(x => `<button class="ligne" style="min-height:76px;${x.ok ? `background:${C.rose2}` : ""}" aria-pressed="${!!x.ok}" data-a="voirok:${x.id}">${etoile("#bd8c69", 28)}<b style="font-size:20px">${esc(x.t)}${x.ok ? " ✓" : ""}</b></button>`).join("") : `<div class="grand" style="margin:auto 0">Un film, un livre, une expo… pose-les ici.</div>`}</div>${S.voir.some(x => x.ok) ? `<button class="lien" data-a="voirnet">Enlever ce qui est fait</button>` : ""}</section>`]; };

/* ---------- assistant : prépare un message, la réponse se fait dans Claude ---------- */
const IA = ["Je suis bloquée", "Découpe-moi ça", "Refais ma journée", "Trie mes idées"];
const sujets = () => { const t = today(); return blocs().filter(b => b.date >= t && !Hope.estFait(b.id)).filter((b, i, l) => l.findIndex(x => x.matiere === b.matiere && x.pour === b.pour) === i).slice(0, 8); };
function message(){
  const su = sujets(), b = su[V.iaT % (su.length || 1)], h = hh(min()), quoi = b ? `${b.matiere} : « ${b.tache} », pour ${Hope.quand(b.pour)}` : "";
  const m = [
    () => `Je suis bloquée${b ? ` sur ${quoi}` : ""}. Donne-moi juste les 3 premiers petits gestes, très concrets, pour réussir à m'y mettre.`,
    () => `${b ? `J'ai ça à faire : ${quoi}.` : "J'ai quelque chose à faire."} Découpe-le en petites étapes de 20 minutes maximum, avec ce que je fais dans chacune.`,
    () => { const r = blocsDu(today()).filter(x => !Hope.estFait(x.id)), e = (Hope.edtJour(today()) || []).filter(c => c.debut > min() && "crsa".includes(c.type)); return `Il est ${h}. ${r.length ? "Il me reste à faire : " + r.map(x => `${x.matiere} (${x.minutes} min)`).join(", ") + "." : "Je n'ai plus de devoirs aujourd'hui."}${e.length ? " J'ai déjà : " + e.map(c => `${c.nom} à ${hh(c.debut)}`).join(", ") + "." : ""} Refais-moi une fin de journée légère, avec des pauses.`; },
    () => S.idees.length ? `Voici mes idées en vrac : ${S.idees.slice(0, 25).map(x => x.t).join(" ; ")}. Trie-les en trois : à faire, plus tard, pour le plaisir.` : "Aide-moi à vider ma tête : pose-moi des petites questions, une par une, puis trie ce que je te dis en trois : à faire, plus tard, pour le plaisir."
  ][V.ia]();
  return (m + (V.detail.trim() ? " " + V.detail.trim() : "")).slice(0, 4000);
}
const urlIA = () => "https://claude.ai/new?q=" + encodeURIComponent(message());
P.assistant = () => { const n = sujets().length;
  return [tete("assistant", "Mon assistant", "Il propose, tu décides") + `<div class="col plein" style="gap:14px">${IA.map((x, i) => `<button class="ligne" style="flex:1;border-radius:34px;padding:0 26px;gap:18px;${V.ia === i ? "background:linear-gradient(170deg,#ffffffb3,#ffffff1a 50%,#ffffff66),#f0b9bf" : ""}" aria-pressed="${V.ia === i}" data-a="ia:${i}">${etoile(C.miel, 30)}<b style="font-size:23px">${x}</b></button>`).join("")}</div>
    <section class="boite miel col" style="gap:12px;flex:none"><label for="detail"><b style="font-size:21px">Ajouter un détail</b></label><input id="detail" class="champ" value="${esc(V.detail)}" maxlength="400" autocomplete="off" placeholder="Je suis fatiguée, j'ai 20 min…"><div>Il s'ajoute à la fin du message</div></section>`,
  `<section class="boite col plein" style="gap:16px;border-radius:40px"><div><h2 style="font-size:35px">Ton message est prêt</h2><div style="margin-top:6px">Relis-le, puis envoie-le à Claude</div></div><div id="msg" class="lisible defile" style="flex:1;min-height:0;padding:22px 26px;border-radius:34px 34px 34px 10px;font-size:22px;line-height:1.42;background:#fff;box-shadow:0 4px 12px #0f363926;overflow-wrap:anywhere">${esc(message())}</div>${V.ia < 2 && n > 1 ? `<button class="b" data-a="iaautre">Un autre devoir</button>` : ""}
    <div class="rang"><a class="b n" id="ouvrir" style="flex:1;height:68px;font-size:23px" href="${esc(urlIA())}" target="_blank" rel="noopener" data-a="iaouvrir">Ouvrir Claude</a><button class="b" style="height:68px" data-a="iacopier">Copier</button></div><div style="text-align:center">Si Claude s'ouvre vide, colle : le message est déjà copié.</div></section>`]; };

/* ---------- besoin de calme ---------- */
const SENS = [[5, "choses que tu vois"], [4, "choses que tu touches"], [3, "sons que tu entends"], [2, "odeurs que tu sens"], [1, "goût dans ta bouche"]];
const ICS = ["M6 12a6 6 0 1 0 12 0a6 6 0 1 0-12 0M2 12h1M21 12h1", "M12 12V4a3 3 0 1 1 0 .1M12 12l7 4a3 3 0 1 1-.1 0M12 12l-7 4a3 3 0 1 0 .1 0", "M4 9a4 4 0 1 0 8 0a4 4 0 1 0-8 0M13 16a4 4 0 1 0 8 0a4 4 0 1 0-8 0M15 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0", "M2 12c5-8 15-8 20 0c-5 8-15 8-20 0M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0"];
P.sos = () => {
  const aile = (r, c) => `<g transform="rotate(${r})"><path d="M-30 0C-30 -40 -52 -60 -52 -98A52 52 0 1 1 52 -98C52 -60 30 -40 30 0Z" fill="${c}"/><path d="M-34 -112A38 38 0 0 1 4 -136" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="9" stroke-linecap="round"/><circle cy="-98" r="24" fill="#fff" fill-opacity=".55"/></g>`, K = [C.rose2, "#d2e6e1", C.miel2, "#a9d2cb"], ct = S.contact;
  const droite = [`<div style="width:330px;height:330px"><div id="bulle"></div></div><div><div class="t" id="cons" style="font-size:66px">Inspire</div><div id="consd" style="font-size:23px;margin-top:12px">Doucement, par le nez…</div></div>`,
    `<button aria-label="Faire tourner la toupie" data-a="toupie"><svg aria-hidden="true" width="370" height="370" viewBox="-160 -160 320 320"><g id="toupie">${aile(0, C.rose)}${aile(120, C.miel)}${aile(240, "#bd8c69")}</g><circle r="38" fill="#4d7476"/><path transform="translate(-16 -16) scale(1.33)" d="${SP}" fill="${C.miel2}"/></svg></button><div><h2 style="font-size:44px">Tape, elle tourne</h2><div style="font-size:21px;margin-top:12px">Plus tu tapes, plus elle va vite.<br>Regarde-la ralentir.</div></div>`,
    `<div class="pops">${[...Array(30)].map((_, i) => `<button aria-label="Bulle ${i + 1}" aria-pressed="${!!V.pop[i]}" class="${V.pop[i] ? "on" : ""}" style="--c:${K[(i + Math.floor(i / 5)) % 4]}" data-a="pop:${i}"></button>`).join("")}</div>`,
    `<div class="t" style="font-size:270px;line-height:.85">${SENS[V.sens][0]}</div><h2 style="font-size:38px">${SENS[V.sens][1]}</h2><div style="font-size:21px">Prends ton temps,<br>dis-les dans ta tête.</div><button class="b n" style="height:62px;padding:0 44px;font-size:22px" data-a="sens">${V.sens === 4 ? "Recommencer" : "Suivant"}</button>`][V.sos];
  return [`<header class="tete">${etoile(C.rose, 72)}<div><h1>Ça va passer</h1><div>Tu n'as rien à réussir ici</div></div></header>
    <div role="group" aria-label="Ce qui me fait du bien" style="display:grid;grid-template-columns:1fr 1fr;gap:14px;flex:none">${["Respirer", "Toupie", "Bulles", "5 sens"].map((x, i) => `<button class="pi ${V.sos === i ? "on" : ""}" style="height:104px;border-radius:34px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;font-size:20px;--p:${C.rose2}" aria-pressed="${V.sos === i}" data-a="sos:${i}"><svg aria-hidden="true" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#bd8c69" stroke-width="2" stroke-linecap="round"><path d="${ICS[i]}"/></svg>${x}</button>`).join("")}</div>
    <section class="boite col" style="flex:none;gap:10px"><h2 style="font-size:28px">Parler à quelqu'un</h2>${ct ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:12px"><a href="tel:${esc(ct.tel.replace(/[^\d+]/g, ""))}" style="font-size:21px"><b>${esc(ct.nom)}</b><br>${esc(ct.tel)}</a><button class="lien" data-a="contact">Changer</button></div>` : `<button class="b" data-a="contact">Choisir ma personne</button>`}</section>
    <section class="boite rose2 col plein" style="justify-content:space-between"><div style="font-size:19px">Douleur dans la poitrine, malaise, ou tu te sens en danger ?</div><div><b>Appelle le</b><div class="t" style="font-size:52px">15 ou 112</div></div><div style="font-size:19px">Idées noires : <b>3114</b>, jour et nuit</div></section>`,
  `<section class="boite eau col plein arche">${droite}</section>`];
};

/* ---------- session de travail ---------- */
const resteSec = s => Math.max(0, Math.round(s.fin ? (s.fin - Date.now()) / 1000 : s.reste));
P.session = () => { const s = S.session; if (!s) { V.page = "accueil"; return P.accueil(); }
  const fini = s.i >= s.etapes.length;
  return [`<div><button class="b" style="min-height:48px" data-a="quitter">Retour</button><h1 class="l2" style="margin-top:22px;font-size:44px;padding-bottom:4px">${esc(s.titre)}</h1>${s.detail ? `<div class="l2" style="margin-top:8px;font-size:19px">${esc(s.detail)}</div>` : ""}</div>
    <section class="boite rose col plein" style="justify-content:space-between;border-radius:40px;gap:14px"><div style="font-size:19px">${fini ? "Bravo !" : `Étape ${s.i + 1} sur ${s.etapes.length}`}</div><h2 class="l2" style="font-size:35px;padding-bottom:4px">${fini ? "Tu l'as fait, une étoile de plus !" : esc(s.etapes[s.i])}</h2>${fini ? `<div class="col" style="gap:10px"><button class="b n" data-a="fini">J'ai tout fini</button><div class="rang"><button class="b" style="flex:1" data-a="encore">Encore 15 min</button><button class="b" style="flex:1" data-a="stop">J'arrête là</button></div></div>` : `<button class="b n" style="height:64px;font-size:22px" data-a="etape">C'est fait</button>`}</section>
    <section class="boite col" style="gap:12px;flex:none"><b style="font-size:20px">Une pensée qui passe ? Pose-la ici</b><form data-f="pensee" class="rang"><input class="champ" name="t" aria-label="Ma pensée" placeholder="Écris-la, on la garde" autocomplete="off" required maxlength="300"><button class="b">Ranger</button></form><div>Tu la retrouveras dans Idées</div></section>`,
  `<section class="boite eau col plein arche"><svg role="img" aria-label="Étoile qui se vide avec le temps" width="350" height="350" viewBox="-1 -1 26 26"><defs><clipPath id="niv"><rect id="niveau" x="-1" y="0" width="26" height="26"/></clipPath></defs><path d="${SP}" fill="#fdf9f1" stroke="#bd8c69" stroke-width=".3" stroke-linejoin="round"/><path d="${SP}" fill="${C.miel2}" clip-path="url(#niv)"/><path d="M9.300 11.600c.3.45 1 .45 1.300 0M13.400 11.600c.3.45 1 .45 1.300 0M11.200 13.300c.4.45 1.200.45 1.600 0" fill="none" stroke="#bd8c69" stroke-width=".45" stroke-linecap="round"/></svg><div><div class="t" id="reste" style="font-size:52px"></div><div style="font-size:21px;margin-top:8px">Je bosse avec toi</div></div>${fini ? "" : `<button class="b" style="height:62px;padding:0 46px;font-size:21px" data-a="pause">${s.fin ? "Pause" : "Reprendre"}</button>`}</section>`];
};
function partir(c){
  S.session = {titre: c.titre, detail: c.detail || "", bloc: c.bloc || null, tache: !!c.tache, duree: c.min * 60, fin: Date.now() + c.min * 6e4, reste: c.min * 60, i: 0,
    etapes: [maj1(c.geste), c.tache ? "Fais juste le début" : "Fais juste la première partie", "Va un petit peu plus loin"]};
  garder(); if (c.hope) Hope.commence(); aller("session");
}

/* ---------- petite feuille pour écrire ---------- */
let feuilleOk = null, avant = null;
function feuille(o){
  feuilleOk = o.ok || null; avant = document.activeElement;
  $("#feuille").innerHTML = `<h2 id="f-titre" style="font-size:36px">${esc(o.titre)}</h2>${o.texte ? `<div>${o.texte}</div>` : ""}${o.haut || ""}${(o.champs || []).map(c => `<label>${esc(c.l)}<input class="champ" name="${c.n}" type="${c.type || "text"}" ${c.type === "date" ? "" : `autocomplete="off" maxlength="200"`} ${c.mode ? `inputmode="${c.mode}"` : ""} value="${esc(c.v ?? "")}" placeholder="${esc(c.p || "")}" ${c.opt ? "" : "required"}></label>`).join("")}<div role="alert" id="f-err"></div><div class="rang">${o.ok ? `<button class="b n" style="flex:1">${esc(o.oui || "Garder")}</button>` : ""}<button type="button" class="b" style="flex:${o.ok ? "none" : 1}" data-a="fermer">${o.ok ? "Annuler" : "Fermer"}</button></div>`;
  joli($("#feuille")); $("#voile").hidden = false; const p = $("#feuille input"); if (p) p.focus(); else $("#feuille button").focus();
}
function fermer(){ if (!$("#voile").hidden && $("#f-titre")?.textContent === "Bonjour !") rendre(); $("#voile").hidden = true; feuilleOk = null; if (avant && document.contains(avant)) avant.focus(); }
const listeF = (cle, act) => S[cle].length ? `<div class="col defile" style="gap:8px;max-height:270px;padding:2px">${S[cle].map((x, i) => `<div class="ligne" style="padding:6px 16px"><b style="flex:1">${esc(x.t ?? x)}</b><button type="button" class="lien" data-a="${act}:${i}">Enlever</button></div>`).join("")}</div>` : "";
const F = {
  envies: () => feuille({titre: "Mes envies", texte: "Ce qui te fait du bien. Le carnet t'en propose une par jour.", haut: listeF("envies", "envieno"), champs: [{n: "t", l: "Une envie", p: "Jouer de la guitare"}], oui: "Ajouter", ok: f => { S.envies.push({id: id(), t: f.t}); garder(); rendre(); F.envies(); return true; }}),
  taches: () => feuille({titre: "Mes petites tâches", haut: listeF("taches", "tacheno"), champs: [{n: "t", l: "Une petite tâche", p: "Arroser la plante"}], oui: "Ajouter", ok: f => { S.taches.push(f.t); garder(); rendre(); F.taches(); return true; }}),
  oubli: () => feuille({titre: "À ne pas oublier", champs: [{n: "t", l: "Quoi ?", p: "Rendre les livres"}, {n: "date", l: "Quel jour ?", type: "date", v: today()}], ok: f => { if (!/^\d{4}-\d\d-\d\d$/.test(f.date) || f.date < today()) return "Choisis un jour à venir"; S.oublis.push({id: id(), t: f.t, date: f.date}); }}),
  voir: () => feuille({titre: "À voir, à lire", champs: [{n: "t", l: "Un film, un livre, une expo…"}], ok: f => { S.voir.push({id: id(), t: f.t}); }}),
  budget: () => feuille({titre: "Mon budget", texte: "Combien tu veux dépenser par semaine, au maximum ?", champs: [{n: "m", l: "En euros", mode: "decimal", v: S.budget || ""}], ok: f => { const n = nombre(f.m); if (!(n > 0)) return "Écris un nombre, par exemple 20"; S.budget = n; }}),
  montantautre: () => feuille({titre: "Combien ?", champs: [{n: "m", l: "En euros", mode: "decimal", p: "7,50"}], oui: "Choisir", ok: f => { const n = nombre(f.m); if (!(n > 0)) return "Écris un nombre, par exemple 7,50"; V.montant = n; }}),
  cote: () => S.cote ? feuille({titre: S.cote.t, texte: `Déjà ${euro(S.cote.m)} sur ${euro(S.cote.but)}.`, haut: `<button type="button" class="lien" style="align-self:flex-start" data-a="coteno">Changer de but</button>`, champs: [{n: "m", l: "J'ajoute, en euros", mode: "decimal"}], oui: "Ajouter", ok: f => { const n = nombre(f.m); if (!(n > 0)) return "Écris un nombre, par exemple 5"; S.cote.m = Math.round((S.cote.m + n) * 100) / 100; if (S.cote.m >= S.cote.but) toast("But atteint, bravo !"); }})
    : feuille({titre: "Je mets de côté", champs: [{n: "t", l: "Pour quoi ?", p: "Nouveaux feutres"}, {n: "m", l: "Il coûte, en euros", mode: "decimal"}], ok: f => { const n = nombre(f.m); if (!(n > 0)) return "Écris un prix, par exemple 30"; S.cote = {t: f.t, but: n, m: 0}; }}),
  envie: () => S.envie ? feuille({titre: S.envie.n, texte: Date.now() - S.envie.t > 864e5 ? "Tu y as repensé. Encore envie ?" : "Laisse passer une nuit, tu décideras demain.", haut: `<div class="rang"><button type="button" class="b" style="flex:1" data-a="envieoui">Je le prends</button><button type="button" class="b" style="flex:1" data-a="enviefin">Plus envie</button></div>`})
    : feuille({titre: "J'y repense demain", texte: "Pose ton envie d'achat ici, et laisse passer une nuit.", champs: [{n: "n", l: "Quoi ?", p: "Un sac"}, {n: "p", l: "Prix, si tu le connais", mode: "decimal", opt: 1}], ok: f => { S.envie = {n: f.n, p: nombre(f.p) || 0, t: Date.now()}; }}),
  contact: () => feuille({titre: "Ma personne", texte: "Quelqu'un à qui tu peux parler quand ça ne va pas. Ça reste sur cette tablette.", champs: [{n: "nom", l: "Son prénom", v: S.contact?.nom}, {n: "tel", l: "Son numéro", type: "tel", v: S.contact?.tel}], ok: f => { if (f.tel.replace(/\D/g, "").length < 3) return "Vérifie le numéro"; S.contact = {nom: f.nom, tel: f.tel}; }}),
  matin: () => { const J = jour(), c = choses()[0]; feuille({titre: "Bonjour !", texte: "On se réveille doucement.", haut: `<b>Ma nuit</b><div class="rang">${["Reposante", "Moyenne", "Courte"].map(x => pi(x, J.nuit === x, "matinnuit:" + x, C.miel2)).join("")}</div><b>Pour commencer</b><div class="rang">${pi("Une demi-gourde d'eau", J.ml > 0, "matineau", C.eau)}</div>${c ? `<div>Aujourd'hui, juste une chose : <b>${esc(c.titre)}</b>. Mais plus tard, prends ton temps.</div>` : ""}`}); },
  procreate: () => feuille({titre: "Ouvrir Procreate", texte: `À préparer une seule fois, dans l'app Raccourcis de ta tablette :<ol style="margin:10px 0 0;padding-left:26px;line-height:1.6"><li>Touche + pour créer un raccourci</li><li>Choisis « Ouvrir l'app », puis Procreate</li><li>Nomme-le exactement <b>Procreate</b></li></ol>`, haut: `<a class="b n" href="${LIENS.procreate}" data-a="procreateok">C'est prêt, ouvrir</a>`}),
  reglages: () => feuille({titre: "Réglages", texte: `Tout ce que tu écris ici reste sur cette tablette. Fais une copie de temps en temps : si tu supprimes l'appli, tout part avec elle. Ton journal a sa propre copie, dans ses options.<br><br><b>Carnet version ${document.querySelector('script[src*="app.js"]')?.src.split("v=")[1] || "?"}</b><br>${esc(etatEdt())}`, haut: `<div class="col" style="gap:10px"><button type="button" class="b" data-a="posemode">Mode posé : ${S.pose ? "oui" : "non"}</button><button type="button" class="b" data-a="sonmode">Petit son « tadam » : ${S.son ? "oui" : "non"}</button><button type="button" class="b" data-a="carnetmaj">Mettre à jour le carnet</button><button type="button" class="b" data-a="copie">Enregistrer une copie</button><label class="b" style="flex-direction:row" tabindex="0">Remettre une copie<input id="remettre" type="file" accept="application/json,.json" style="position:absolute;opacity:0;width:1px;height:1px"></label>${Hope.ok() ? `<button type="button" class="b" data-a="hopemaj">Actualiser Hope</button><button type="button" class="b" data-a="hopeno">Débrancher Hope</button>` : `<button type="button" class="b" data-a="page:hope">Brancher Hope</button>`}</div>`})
};

/* ---------- Hope, ouvert dans le carnet : l'emploi du temps est celui de Hope, dans son onglet ---------- */
const TITRES = {edt: "Emploi du temps", hope: "Hope"}, EDT = "emploi-du-temps-v1", EDT_ATT = "hope-edt-attente";
let ouvert = null, attOnglet = 0, depart = false;
function siteHope(){
  let f = $("#site-hope"); if (f) return f;
  try { depart = !Hope.edtCompte() && !localStorage.getItem(EDT_ATT); } catch {}
  f = document.createElement("iframe"); f.id = "site-hope"; f.title = "Hope"; f.src = LIENS.hope;
  f.addEventListener("load", () => { if (Hope.edtCompte()) f.contentWindow.EmploiDuTemps?.demarrer(); });   // récupère la dernière version en ligne
  $("#cadre").append(f); return f;
}
function cadre(n, connexion){
  ouvert = n; $("#cadre-titre").textContent = TITRES[n]; const f = siteHope(); $("#cadre").hidden = false;
  clearInterval(attOnglet); attOnglet = setInterval(() => {   // dès que Hope est déverrouillé, on va au bon onglet
    const w = f.contentWindow, d = w?.document, a = d?.querySelector("#app");
    if (!a || a.hidden || !w.EmploiDuTemps) return;
    if (n === "edt" && Hope.edtCompte() && !localStorage.getItem(EDT)) return;   // attendre ton vrai emploi du temps, jamais celui de départ
    clearInterval(attOnglet); d.querySelector(`[data-vue=${n === "edt" ? "edt" : "semaine"}]`)?.click();
    if (n !== "edt") return;
    // (on n'efface plus les modifs de la tablette ici : à la connexion, Hope te demande quelle version garder)
    depart = false;
    if (connexion && !Hope.edtCompte()) d.querySelector("[data-e=connexion]")?.click();
  }, 150);
}
function fermerCadre(){ if (!ouvert) return; ouvert = null; clearInterval(attOnglet); $("#cadre").hidden = true; memo.t = 0; if (Hope.ok()) Hope.cocherRelire(); routinesFraiches(); }
let edtT = 0;   // dernière relecture de l'emploi du temps en ligne (le carnet reste allumé longtemps : on relit souvent)
function edtFrais(relance){   // si le compte est connecté : l'emploi du temps se met à jour sans se montrer
  if (ouvert || !Hope.edtCompte()) return; const f = $("#site-hope");
  if (!f) { siteHope(); return; }
  let e = null, ko = false; try { e = f.contentWindow.EmploiDuTemps; ko = !!f.contentDocument.querySelector("#e-statut.ko"); } catch {}
  // page mal chargée ou synchro coupée (Wi-Fi absent au réveil…) : on la recharge, sinon elle ne se reconnecte jamais. Les modifs en attente sont gardées.
  if (relance || !e || ko) { if (navigator.onLine) f.src = LIENS.hope; } else e.ouvrir();
}
addEventListener("online", () => { edtT = Date.now(); setTimeout(edtFrais, 2000); });
addEventListener("storage", e => { if (e.key === Routines.cle && !saisie() && !V.rt && !ouvert) rendre(); if (e.key !== "emploi-du-temps-v1") return; memo.t = 0; if (!ouvert && !saisie()) rendre(); });

/* ---------- Mon aube : en plein écran, dans le carnet ---------- */
let nuit = false;
const teinte = n => { document.documentElement.style.background = document.body.style.background = n ? "#000" : ""; $('meta[name="theme-color"]').content = n ? "#000000" : "#b4cfca"; };
function aube(){
  const c = $("#aube"); if (!$("#site-aube")) { const f = document.createElement("iframe"); f.id = "site-aube"; f.title = "Mon aube"; f.allow = "screen-wake-lock; fullscreen; autoplay"; f.src = LIENS.aube; c.append(f); }
  fermer(); fermerCadre(); $("#toast").classList.remove("on"); c.hidden = false; $("#scene").inert = true; teinte(true);
}
function fermerAube(){ nuit = false; touche = Date.now(); $("#aube").hidden = true; $("#site-aube")?.remove(); $("#aube-retour").hidden = false; $("#scene").inert = false; teinte(false); aller("accueil"); }
addEventListener("message", e => {
  if (e.origin !== location.origin || e.source !== $("#site-aube")?.contentWindow) return; const m = e.data?.aube;
  if (m === "pret") $("#aube-retour").hidden = true;
  else if (m === "nuit" || m === "jour") { nuit = m === "nuit"; veille(); }
  else if (m === "retour") fermerAube();
  else if (m === "matin") { V.j = 0; fermerAube(); chargerHope(); edtFrais(); F.matin(); }
});
/* ---------- Journal intime : en plein écran, ses pages restent sur la tablette ---------- */
function journal(){
  const c = $("#journal"); let f = $("#site-journal");
  if (!f) { f = document.createElement("iframe"); f.id = "site-journal"; f.title = "Mon journal"; f.allow = "web-share"; f.src = LIENS.journal; c.append(f); }
  else f.contentWindow.postMessage({journal: "ouvert"}, location.origin);
  fermer(); fermerCadre(); $("#toast").classList.remove("on"); c.hidden = false; $("#scene").inert = true;
}
addEventListener("message", e => { if (e.origin !== location.origin || e.source !== $("#site-journal")?.contentWindow || e.data?.journal !== "retour") return;
  $("#journal").hidden = true; $("#scene").inert = false; rendre(); });
const reveilArme = () => { try { const a = JSON.parse(localStorage.getItem("mon-aube-1"))?.arme; return !!a && Date.now() - a.cible < 72e5; } catch { return false; } };

/* ---------- mode posé : après 2 minutes sans toucher, l'essentiel en très grand ---------- */
let touche = Date.now(), posee = "";
const calmeEcran = () => $("#journal").hidden && $("#aube").hidden && $("#voile").hidden && !ouvert && !saisie() && !document.hidden;
const libre = () => calmeEcran() && !["session", "sos", "routine"].includes(V.page) && !(V.page === "routines" && V.rt);
function rappelDoux(){   // 10 minutes toutes les demi-heures, un seul à la fois
  const m = min(), J = jour(); if (m < 540 || m >= 1290 || m % 30 >= 10) return "";
  const repas = [["Matin", 540, 660, "Tu as pris ton petit-déj ?"], ["Midi", 735, 840, "Tu as mangé ce midi ?"], ["Goûter", 960, 1050, "Un petit goûter ?"], ["Soir", 1170, 1290, "Tu as dîné ?"]].find(([k, a, b]) => m >= a && m < b && !J.repas[k]);
  const l = [(J.ml || 0) < 1500 && "Une gorgée d'eau ?", repas && repas[3], "Lève la tête, étire-toi un peu"].filter(Boolean); return l[Math.floor(m / 30) % l.length];
}
/* le décor : le même carnet, avec une fenêtre en arche, une guirlande d'étoiles et une petite étagère */
function decorPose(){
  const et = (x, y, k, c, d = 0) => `<g transform="translate(${x - 12 * k} ${y - 12 * k}) scale(${k})"><path class="p-e" style="animation-delay:-${d}s" d="${SP}" fill="${c}"/></g>`;
  const fil = [[78, 190, 1.15, C.miel], [112, 96, .75, C.rose], [150, 146, .95, C.eau], [480, 128, .8, C.miel], [512, 214, 1.15, C.rose], [540, 84, .75, C.eau]];
  return `<svg class="fond" aria-hidden="true" viewBox="0 0 1194 834"><defs><clipPath id="p-arche"><path d="M125 724V310a190 190 0 0 1 380 0V724q0 26-26 26H151q-26 0-26-26Z"/></clipPath>
    <linearGradient id="p-ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ci1)"/><stop offset="1" stop-color="var(--ci2)"/></linearGradient>
    <linearGradient id="p-refl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".34" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></linearGradient></defs>
    <g class="p-ob"><rect x="16" y="20" width="1162" height="794" rx="36" fill="${C.miel2}" opacity=".45"/><rect x="21" y="25" width="1152" height="784" rx="32" fill="#bd8c69"/></g>
    <path d="M59 38H584a6 6 0 0 1 6 6V790a6 6 0 0 1-6 6H59a24 24 0 0 1-24-24V62a24 24 0 0 1 24-24Z" fill="var(--pg)"/><path d="M610 38h525a24 24 0 0 1 24 24V772a24 24 0 0 1-24 24H610a6 6 0 0 1-6-6V44a6 6 0 0 1 6-6Z" fill="var(--pg)"/>
    <g clip-path="url(#p-arche)"><rect x="125" y="110" width="380" height="650" fill="url(#p-ciel)"/>
      <g class="p-ob"><path d="M100 662c70-52 130-44 196-8s140 22 230-40v160H100Z" fill="${C.eau2}"/><path d="M100 716c90-46 150-20 214-6s120-10 212-50v110H100Z" fill="${C.eau}"/><path d="M100 752c80-34 190-26 270-8s100 0 156-14v50H100Z" fill="#6f9f99"/></g>
      ${et(206, 236, .7, "var(--ec)", 1)}${et(432, 250, .55, "var(--ec)", 3)}${et(316, 168, .95, "var(--ec)", 2)}<rect x="125" y="110" width="380" height="650" fill="url(#p-refl)"/></g>
    <path d="M125 724V310a190 190 0 0 1 380 0V724q0 26-26 26H151q-26 0-26-26Z" fill="none" stroke="#fff" stroke-opacity="var(--li)" stroke-width="5"/>
    <g class="p-ob p-g">${fil.map(([x, y, k, c], i) => `<path d="M${x} 38V${y - 12 * k}" stroke="#bd8c69" stroke-width="2.500"/>${et(x, y, k * 1.25, c, i * .9)}`).join("")}</g>
    <g class="p-ob">${[92, 202, 312, 422, 532, 642, 740].map(y => `<rect x="568" y="${y}" width="58" height="14" rx="7" fill="${C.miel}"/><rect x="573" y="${y + 3}" width="42" height="3" rx="1.500" fill="#fff" fill-opacity=".75"/>`).join("")}
      <rect x="650" y="744" width="464" height="12" rx="6" fill="#bd8c69"/><rect x="656" y="746" width="452" height="3" rx="1.500" fill="#fff" fill-opacity=".45"/>
      <rect x="676" y="718" width="132" height="26" rx="7" fill="#4d7476"/><rect x="690" y="718" width="10" height="26" fill="${C.miel2}"/><rect x="688" y="694" width="112" height="24" rx="7" fill="${C.rose}"/><rect x="770" y="694" width="8" height="24" fill="#fdf9f1"/><rect x="682" y="672" width="104" height="22" rx="7" fill="${C.miel}"/><rect x="696" y="681" width="52" height="4" rx="2" fill="#875a3c"/>
      <path d="M842 692h52l-6 46q-1 6-7 6h-26q-6 0-7-6Z" fill="${C.eau}"/><path d="M842 692h52l-1.500 11h-49Z" fill="#6f9f99"/><path d="M855 692 845 628" stroke="#bd8c69" stroke-width="7" stroke-linecap="round"/><path d="M840 632q-7-18 1-32 11 12 9 30Z" fill="#ad5067"/><path d="M869 692V640" stroke="${C.miel}" stroke-width="8"/><path d="M865 640h8l-4-14Z" fill="#4d7476"/><path d="M881 692 893 646" stroke="${C.rose}" stroke-width="8"/><path d="m889 645 8 2-1-15Z" fill="#875a3c"/>
      <path d="M944 676h30c6 6 8 11 8 18v36q0 14-14 14h-18q-14 0-14-14v-36c0-7 2-12 8-18Z" fill="#fdf9f1" stroke="#4d7476" stroke-width="4"/><path d="M938 706q11-7 21 0t21 0v23q0 13-13 13h-16q-13 0-13-13Z" fill="${C.eau}"/><rect x="947" y="661" width="24" height="13" rx="5" fill="${C.miel}" stroke="#4d7476" stroke-width="3.500"/>
      <path d="M1022 700h58v20q0 24-24 24h-10q-24 0-24-24Z" fill="${C.rose2}"/><path d="M1080 706h6q12 0 12 11t-12 11h-8" fill="none" stroke="${C.rose2}" stroke-width="7"/>${et(1051, 720, .7, "#ad5067", 2)}<g fill="none" stroke="#bd8c69" stroke-width="3.500" stroke-linecap="round" class="p-va"><path d="M1040 690q-6-9 0-17t0-16"/><path d="M1060 690q-6-9 0-17t0-16"/></g></g>
    ${et(1112, 84, 1.3, "var(--ec2)", 1)}${et(1076, 122, .6, "var(--ec2)", 2.500)}</svg>`;
}
function poser(){
  const m = min(), e = $("#pose"), l = maJournee(), ici = l.find(x => x.d <= m), apres = l.find(x => x.d > m), soir = m >= 1200 || m < 420, d = new Date(), doux = rappelDoux(), fragile = !verrou, cle = [fragile, m, doux, ici?.nom, apres?.nom, today()].join("|");
  if (!e.hidden && cle === posee) return; posee = cle; e.className = soir ? (m >= 1320 || m < 420 ? "soir nuit" : "soir") : "";
  if (!$("#p-dyn")) e.innerHTML = `<div class="p-s" id="p-s">${decorPose()}<div id="p-dyn"></div></div>`;
  const [h1, h2] = heure().split(":"), carte = (t, x, c) => `<div class="boite p-c" style="--c:${c}"><span>${t}</span><b class="l2">${esc(x.nom)}</b></div>`;
  $("#p-dyn").innerHTML = `<div class="p-h" role="text" aria-label="${heure()}"><span>${h1}</span><span>${h2}</span></div>
    <div class="p-d"><h1>${maj1(d.toLocaleDateString("fr-FR", {weekday: "long"}))}</h1><div class="p-j">${d.toLocaleDateString("fr-FR", {day: "numeric", month: "long"})}</div>
      <div class="p-l">${ici ? carte("Maintenant", ici, "var(--k1)") : ""}${apres ? carte(`${ici ? "Ensuite, à" : "À"} ${hh(apres.d)}`, apres, "var(--k2)") : ""}${ici || apres ? "" : `<div class="p-v">${soir ? "La journée est finie,<br>repose-toi bien" : "Rien de prévu,<br>profite !"}</div>`}</div>
      ${soir ? `<button class="b" data-a="posenuit">Bonne nuit</button>` : doux ? `<div class="p-m">${etoile(C.rose, 24)}<span>${doux}</span></div>` : ""}</div>
    ${fragile ? `<div class="p-a">L'écran risque de s'éteindre : touche-le une fois, ou règle Verrouillage automatique sur Jamais</div>` : ""}`;
  taille();
  joli(e); if (e.hidden) { e.hidden = false; $("#scene").inert = true; $('meta[name="theme-color"]').content = soir ? "#172728" : "#b4cfca"; document.body.style.background = document.documentElement.style.background = soir ? "#172728" : ""; }
}
function lever(){ if ($("#pose").hidden) return; $("#pose").hidden = true; $("#scene").inert = false; teinte(false); touche = Date.now(); rendre(); }
/* ---------- tadam ! un nouveau moment de la journée commence ---------- */
let ctxSon = null, tadamT = 0, vus = null;
document.addEventListener("click", () => { if (!S.son) return; try { ctxSon ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctxSon.state !== "running") ctxSon.resume().catch(() => {}); } catch {} }, true);   // l'iPad n'autorise le son qu'après un toucher
function carillon(){
  const m = min(); if (!S.son || !ctxSon || ctxSon.state !== "running" || m >= 1320 || m < 420) return;
  const t = ctxSon.currentTime + .05, fort = m >= 1230 ? .07 : .15;
  [[784, 0], [1046.5, .16], [1318.5, .34], [1568, .34]].forEach(([f, q]) => { const o = ctxSon.createOscillator(), g = ctxSon.createGain(); o.type = "triangle"; o.frequency.value = f;
    g.gain.setValueAtTime(0, t + q); g.gain.linearRampToValueAtTime(fort, t + q + .015); g.gain.exponentialRampToValueAtTime(.0004, t + q + 1.3); o.connect(g).connect(ctxSon.destination); o.start(t + q); o.stop(t + q + 1.4); });
}
function finTadam(){ clearTimeout(tadamT); $("#tadam").hidden = true; $("#tadam").innerHTML = ""; }
function tadam(l){
  if (!$("#journal").hidden || !$("#aube").hidden || nuit || document.hidden || V.page === "sos") return;   // jamais pendant le journal, la nuit ou un moment de calme
  const pose = !$("#pose").hidden, x = l[0], e = $("#tadam"), m = min(), bloc = l.find(y => y.bloc);
  e.className = (pose ? "grand" : "petit") + (m >= 1200 || m < 420 ? " soir" : "") + (m >= 1320 || m < 420 ? " tard" : "");
  const rayons = [...Array(12)].map((_, i) => { const a = i * Math.PI / 6, d = i % 2 ? 250 : 320; return `<i style="--x:${Math.round(Math.cos(a) * d)}px;--y:${Math.round(Math.sin(a) * d)}px;animation-delay:${i % 3 * .07}s">${etoile([C.rose, C.miel, C.eau][i % 3], i % 2 ? 30 : 46)}</i>`; }).join("");
  const jusque = `Jusqu'à ${hh(Math.max(...l.map(y => y.f)) % 1440)}`, noms = l.map(y => esc(y.nom)).join(" et ");
  const go = bloc && V.page !== "session" ? `<button class="b n" data-tadam="go">Je m'y mets</button>` : "";
  e.innerHTML = pose ? `<div class="p-s" id="t-s"><div class="t-e">${rayons}</div><section class="t-c" role="alert">${etoile(C.miel, 74)}<div>C'est l'heure !</div><h1>${noms}</h1><div class="t-j">${jusque}</div>${go}<button class="b" data-tadam="ok">D'accord</button></section></div>`
    : `<section class="t-b" role="alert">${etoile(C.miel, 40)}<div><span>C'est l'heure ! ${jusque}</span><b>${noms}</b></div>${go}<button class="b" data-tadam="ok">D'accord</button></section>`;
  joli(e); e.hidden = false; taille(); carillon(); e.dataset.bloc = bloc ? bloc.bloc : "";
  clearTimeout(tadamT); tadamT = setTimeout(finTadam, pose ? 45e3 : 15e3);
}
$("#tadam").addEventListener("click", ev => { ev.stopPropagation(); const b = ev.target.closest("[data-tadam]"), bloc = $("#tadam").dataset.bloc; if (!b && $("#tadam").classList.contains("petit")) return; finTadam();
  if (b?.dataset.tadam === "go") { const c = choses().find(y => y.bloc === bloc); lever(); fermer(); fermerCadre(); if (c) partir(c); } });
/* on compare avec la minute d'avant : un devoir pas encore coché « glisse » avec l'heure, il ne doit pas sonner à chaque fois */
function nouveauMoment(){
  const m = min(); if (vus && vus.m === m) return;
  const l = maJournee(), avant = vus; vus = {m, j: today(), d: Object.fromEntries(l.map(x => [x.cle, x.d]))};
  if (!avant || avant.j !== vus.j || m - avant.m > 2) return;
  const n = l.filter(x => !x.rt && avant.d[x.cle] > avant.m && avant.d[x.cle] <= m && x.d <= m);
  if (n.length) tadam(n);
}
function surveiller(){
  if (nuit) return;
  nouveauMoment();
  if (V.page === "routine" && !S.routine && routineDue()?.id !== V.invite) { V.invite = null; aller("accueil"); }
  if (libre() && Date.now() - touche > 15e3) { const r = routineDue(); if (r) { lever(); finTadam(); V.invite = r.id; aller("routine"); carillon(); return; } }
  if (!$("#pose").hidden) { if (!libre() || !S.pose) lever(); else poser(); }
  else if (S.pose && libre() && Date.now() - touche > 12e4) poser();
}
for (const t of ["pointerdown", "keydown", "input"]) document.addEventListener(t, () => { touche = Date.now(); }, true);
$("#pose").addEventListener("click", e => { if (e.target.closest("[data-a=posenuit]")) { lever(); aube(); } else lever(); e.stopPropagation(); });

/* ---------- gestes ---------- */
const bascule = (o, k) => { if (o[k]) delete o[k]; else o[k] = 1; };
const G = {
  page: x => { fermer(); fermerCadre(); aller(x); }, cadre: x => { cadre(x); return false; }, retour: () => { fermerCadre(); }, fermer, autre: () => { V.autre++; }, partir: () => { const l = choses(); if (l.length) partir(l[V.autre % l.length]); },
  gourde: x => { const J = jour(), ml = J.ml || 0, bas = x * 500; J.ml = ml >= bas + 500 ? bas : ml >= bas ? ml + 250 : bas + 250; if (J.ml === 1500) toast("3 gourdes, bravo !"); }, repas: x => bascule(jour().repas, x), soin: x => bascule(jour().soin, x), zone: x => bascule(jour().zones, x),
  humeur: x => { const J = jour(); J.humeur = J.humeur === x ? "" : x; note(); if (J.humeur === "Mal" || J.humeur === "Bof") toast("On y va doucement. Besoin de calme est juste là"); }, nuit: x => { const J = jour(); J.nuit = J.nuit === x ? "" : x; note(); },
  connecter: () => { cadre("edt", true); return false; },
  rvoir: x => { const r = Routines.liste().find(r => r.id === x); if (r) V.rt = {id: r.id, nom: r.nom, heure: r.rappel?.heure || "", jours: Routines.voulus(r), quand: quandDe(r), etapes: r.etapes.map(e => e.emoji + " " + e.nom).join("\n")}; },
  rnouv: () => { const v = Hope.sansCours(today()); V.rt = {id: "", nom: "", heure: "", jours: v ? [0, 1, 2, 3, 4, 5, 6] : [0, 1, 2, 3, 4], quand: v ? "vac" : "cours", etapes: ""}; },
  rquand: x => { V.rt.quand = x; }, rjour: x => { const j = V.rt.jours, n = +x; V.rt.jours = j.includes(n) ? j.filter(k => k !== n) : [...j, n].sort(); }, rferme: () => { V.rt = null; },
  rsuppr: () => { if (!V.rt.sur) { V.rt.sur = true; return; } const x = V.rt.id; ecrireRoutine(l => l.filter(r => r.id !== x), "Routine supprimée"); return false; },
  rlancer: x => { const r = Routines.liste().find(r => r.id === x); if (!r?.etapes.length) return; V.rt = V.invite = null; S.routine = {id: r.id, nom: r.nom, etapes: r.etapes.map(e => ({emoji: e.emoji, nom: e.nom})), i: 0, debut: Date.now(), res: [], soir: (r.rappel?.heure ? Routines.mn(r.rappel.heure) : min()) >= 1020}; aller("routine"); },
  rplus: x => { const J = jour(); (J.rt ||= {})[x] = {plus: Date.now() + 18e5}; V.invite = null; aller("accueil"); toast("Je reviens dans 30 minutes"); },
  rnon: x => { const J = jour(); (J.rt ||= {})[x] = {non: 1}; V.invite = null; aller("accueil"); toast("Pas grave, on verra demain"); },
  retape: x => { const s = S.routine, e = s.etapes[s.i]; s.res.push({emoji: e.emoji, nom: e.nom, ms: Date.now() - s.debut, statut: x}); s.i++; s.debut = Date.now();
    if (s.i >= s.etapes.length) { S.etoiles++; const f = s.res.filter(r => r.statut === "faite").length; Routines.finir({id: s.id, date: new Date().toISOString(), nom: s.nom, faites: f, passees: s.res.length - f, total: s.res.reduce((a, r) => a + r.ms, 0), etapes: s.res}).catch(() => {}); } },
  rstop: () => { const J = jour(); (J.rt ||= {})[S.routine.id] = {non: 1}; S.routine = null; aller("accueil"); }, rfin: () => { S.routine = null; aller("accueil"); }, rnuit: () => { S.routine = null; garder(); aller("accueil"); aube(); return false; },
  repos: () => { const o = !Hope.repos(); Hope.reposer(o); memo.t = 0; if (o) toast("C'est noté, profite de ta journée !"); },
  carnetmaj: async () => { toast("Je cherche la dernière version…"); try { await (await navigator.serviceWorker.getRegistration())?.update(); } catch {} setTimeout(() => location.reload(), 2500); return false; },
  sonmode: () => { S.son = !S.son; garder(); F.reglages(); if (S.son) setTimeout(carillon, 150); return false; },
  posemode: () => { S.pose = !S.pose; garder(); veille(); F.reglages(); return false; },
  journal: () => { journal(); return false; }, aube: () => { aube(); return false; }, aubefin: () => { fermerAube(); return false; },
  matinnuit: x => { jour().nuit = x; note(); garder(); F.matin(); return false; }, matineau: () => { const J = jour(); J.ml = J.ml ? 0 : 250; garder(); rendre(); F.matin(); return false; },
  tache: () => { S.tacheNo++; }, tacheok: () => { S.tacheNo++; S.etoiles++; toast("Une étoile de plus !"); },
  oubliok: x => { S.oublis = S.oublis.filter(o => o.id !== x); toast("C'est fait !"); },
  jour: x => { V.j = +x; }, coche: x => { const oui = !Hope.estFait(x); Hope.cocher(x, oui); if (oui) { S.etoiles++; Hope.commence(); toast("Bravo !"); } },
  go: x => { const b = blocs().find(b => b.id === x); if (b) partir({titre: b.matiere, detail: b.tache, geste: gesteDe(b), bloc: b.id, min: Math.min(b.minutes || 15, 15), hope: true}); },
  montant: x => { V.montant = +x; }, cat: x => { V.cat = x; },
  noter: () => { S.depenses.push({id: id(), d: today(), m: V.montant, c: V.cat}); toast("Noté !"); },
  annuler: () => { const l = Hope.iso(lundi()); for (let i = S.depenses.length; i--;) if (S.depenses[i].d >= l) { S.depenses.splice(i, 1); break; } },
  coteno: () => { S.cote = null; fermer(); }, envieoui: () => { V.montant = S.envie.p || V.montant; S.envie = null; fermer(); toast("Pense à le noter dans tes dépenses"); }, enviefin: () => { S.envie = null; fermer(); toast("Et voilà, des sous gardés !"); },
  envieno: x => { S.envies.splice(+x, 1); garder(); F.envies(); }, tacheno: x => { S.taches.splice(+x, 1); garder(); F.taches(); },
  ideeok: x => { S.idees = S.idees.filter(i => i.id !== x); }, voirok: x => { const v = S.voir.find(v => v.id === x); if (v) v.ok = !v.ok; }, voirnet: () => { S.voir = S.voir.filter(v => !v.ok); },
  ia: x => { V.ia = +x; }, iaautre: () => { V.iaT++; }, iacopier: async () => { toast(await copier() ? "Copié !" : "Appuie longtemps sur le message pour le copier"); return false; }, iaouvrir: () => { copier(); return false; },
  sos: x => { V.sos = +x; V.sens = 0; t0 = Date.now(); }, sens: () => { V.sens = (V.sens + 1) % 5; }, pop: x => { V.pop[x] = !V.pop[x]; if (Object.values(V.pop).filter(Boolean).length === 30) V.pop = {}; navigator.vibrate?.(12); }, toupie: () => { vit = Math.min(vit + 9, 40); return false; },
  etape: () => { S.session.i++; const s = S.session; if (s.i >= s.etapes.length) { S.etoiles++; s.reste = resteSec(s); s.fin = 0; } }, pause: () => { const s = S.session; if (s.fin) { s.reste = resteSec(s); s.fin = 0; } else s.fin = Date.now() + s.reste * 1000; },
  encore: () => { const s = S.session; s.i = 1; s.duree = 900; s.reste = 900; s.fin = Date.now() + 9e5; }, quitter: () => { aller("accueil"); }, stop: () => { S.session = null; aller("accueil"); },
  fini: () => { const s = S.session; if (s.bloc) Hope.cocher(s.bloc, true); if (s.tache) S.tacheNo++; S.session = null; aller("accueil"); toast("Bravo, c'est coché !"); },
  procreateok: () => { try { localStorage.setItem("mon-carnet-procreate", "1"); } catch {} setTimeout(fermer, 300); return false; },
  copie: () => { const b = new Blob([JSON.stringify(S)], {type: "application/json"}), nom = `mon-carnet-${today()}.json`, f = new File([b], nom, {type: b.type});
    if (navigator.canShare?.({files: [f]})) navigator.share({files: [f]}).catch(() => {}); else { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); } return false; },
  hopemaj: () => { fermer(); chargerHope(true); }, hopeno: () => { Hope.oublier(); memo.t = 0; fermer(); toast("Hope est débranché de cette tablette"); }
};
for (const k in F) G[k] = () => { F[k](); return false; };
function note(){ const J = jour(); S.humeurs[J.date] = {h: J.humeur || "", n: J.nuit || ""}; }
async function copier(){ try { await navigator.clipboard.writeText(message()); return true; } catch { return false; } }

document.addEventListener("click", e => {
  const a = e.target.closest("[data-a]");
  if (!a) { if (e.target.id === "voile") fermer(); return; }
  const [n, ...r] = a.dataset.a.split(":"), g = G[n]; if (!g) return;
  if (g(r.join(":")) === false) return;
  garder(); rendre();
});
async function ecrireRoutine(f, dit){
  try { await Routines.changer(f); V.rt = null; document.activeElement?.blur(); rendre(); toast(dit); }
  catch (e) { if (e.message === "session") edtFrais(true); toast(e.message === "session" ? "Je me reconnecte, réessaie dans 5 secondes" : "Pas de réseau : réessaie avec le Wi-Fi"); }
}
document.addEventListener("submit", async e => {
  e.preventDefault(); const f = e.target, d = Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, String(v).trim()]));
  if (f.id === "feuille") { if (!feuilleOk) return fermer(); if (d.t === "" || d.n === "") return $("#f-err").textContent = "Écris quelque chose d'abord"; const r = feuilleOk(d); if (typeof r === "string") return $("#f-err").textContent = r; if (r === true) return; fermer(); garder(); return rendre(); }
  if (f.dataset.f === "routine") { const e = V.rt, et = e.etapes.split("\n").filter(l => l.trim()).slice(0, 30).map(Routines.lireEtape), dit = !e.nom.trim() ? "Donne-lui un nom" : !/^\d\d:\d\d$/.test(e.heure) ? "Choisis une heure" : !et.length ? "Ajoute au moins une étape" : !e.jours.length ? "Choisis au moins un jour" : ""; if (dit) return toast(dit);
    const x = e.id || Date.now().toString(36), h = Routines.mn(e.heure), fin = Math.min(h + 120, 1439), q = e.quand; 
    return ecrireRoutine(l => { const v = l.find(r => r.id === x), vf = v?.rappel?.fin && Routines.mn(v.rappel.fin) > h ? v.rappel.fin : Hope.hhmm(fin), n = {...v, id: x, nom: e.nom.trim(), etapes: et, conclue: true, rappel: {heure: e.heure, fin: vf, jours: e.jours, voulus: e.jours, quand: q}}; return planR(v ? l.map(r => r.id === x ? n : r) : [...l, n]); }, "Routine enregistrée !"); }
  if (f.dataset.f === "hope") { const b = f.querySelector("button"); b.disabled = true; b.textContent = "J'ouvre…"; const r = await Hope.ouvrir(new FormData(f).get("code"), true); memo.t = 0;
    if (r === "ok") { toast("Hope est branché !"); return rendre(); }
    b.disabled = false; b.textContent = "Brancher"; $("#err-hope").textContent = r === "code" ? "Ce n'est pas le bon code, réessaie." : "Hope ne répond pas. Vérifie le Wi-Fi et réessaie."; return; }
  if (!d.t) return; S.idees.unshift({id: id(), t: d.t}); garder(); rendre(); toast("C'est gardé !");
});
document.addEventListener("input", e => { const c = e.target.dataset?.rt; if (c && V.rt) { V.rt[c] = e.target.value; return; } if (e.target.id === "detail") { V.detail = e.target.value; $("#msg").textContent = message(); $("#ouvrir").href = urlIA(); } });
document.addEventListener("change", async e => { if (e.target.id !== "remettre" || !e.target.files[0]) return;
  try { const o = JSON.parse(await e.target.files[0].text()); if (o.v !== 1) throw 0; S = propre(o); garder(); fermer(); rendre(); toast("Ta copie est remise !"); } catch { $("#f-err").textContent = "Ce fichier n'est pas une copie du carnet."; } });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#voile").hidden) fermer(); });
document.addEventListener("focusout", () => setTimeout(() => { if (!/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) scrollTo(0, 0); }, 60));

/* ---------- affichage ---------- */
const NAV = [["accueil", "Accueil", C.miel], ["assistant", "Assistant", C.rose2], ["edt", "Emploi du temps", C.rose2], ["hope", "Hope", C.miel2], ["routines", "Routines", C.eau2], ["quotidien", "Quotidien", C.miel2], ["sous", "Mes sous", C.rose2], ["idees", "Idées", C.eau2], ["journal", "Journal"], ["aube", "Mon aube"], ["procreate", "Procreate"]];
function nav(){
  const p = V.page === "session" ? "accueil" : V.page === "routine" ? "routines" : V.page; let pret = false; try { pret = localStorage.getItem("mon-carnet-procreate") === "1"; } catch {}
  $("#nav").innerHTML = NAV.map(([n, t, c]) => { const q = `${icone(n)}<span>${t}</span>`;
    if (n === "aube" || n === "journal") return `<button class="o" data-a="${n}">${q}</button>`;
    if (n === "procreate") return pret ? `<a class="o" href="${LIENS.procreate}">${q}</a>` : `<button class="o" data-a="procreate">${q}</button>`;
    return `<button class="o ${p === n ? "on" : ""}" ${p === n ? `aria-current="page" style="--c:${c}"` : ""} data-a="page:${n}">${q}</button>`; }).join("") + `<button class="sosb" data-a="page:sos" ${p === "sos" ? `aria-current="page"` : ""}>${etoile(C.miel2, 24)}Besoin<br>de calme</button>`;
}
function rendre(){
  jour(); const m = $("#main"), meme = m.dataset.p === V.page, haut = meme ? [...m.querySelectorAll(".defile")].map(x => x.scrollTop) : [], foc = meme && m.contains(document.activeElement) ? document.activeElement.dataset?.a : null;
  const [g, d] = P[V.page](); m.innerHTML = `<div class="g-col">${g}</div><div class="d-col">${d}</div>`; m.dataset.p = V.page; nav(); joli(m);
  m.querySelectorAll(".defile").forEach((x, i) => { if (haut[i]) x.scrollTop = haut[i]; });
  if (foc) m.querySelector(`[data-a="${CSS.escape(foc)}"]`)?.focus({preventScroll: true});
  if (!meme && V.page === "edt") m.querySelector(".ici")?.scrollIntoView({block: "center"});
  tic();
}
function joli(n){ const w = document.createTreeWalker(n, 4); while (w.nextNode()) { const t = w.currentNode; if (t.data.includes("'")) t.data = t.data.replace(/'/g, "’"); } }   // belles apostrophes
function aller(p){ V.page = P[p] ? p : "accueil"; V.sens = 0; t0 = Date.now(); garder(); rendre(); veille(); }
const heure = () => new Date().toLocaleTimeString("fr-FR", {hour: "2-digit", minute: "2-digit"});
let t0 = Date.now(), vit = 0, angle = 0, dernier = "";
function tic(){ if (V.page === "routine" && S.routine && $("#rchrono")) $("#rchrono").textContent = duree(Date.now() - S.routine.debut);
  const h = $("#heure"); if (h && h.textContent !== heure()) h.textContent = heure();
  const s = S.session; if (V.page === "session" && s) { const r = resteSec(s), n = Math.ceil(r / 60); $("#reste").textContent = s.i >= s.etapes.length ? "Bravo !" : r ? `Encore ${n} min` : "Pause méritée !"; $("#niveau").setAttribute("y", 24 * (1 - r / s.duree)); if (!r && s.fin) { s.fin = 0; s.reste = 0; garder(); toast("C'est l'heure de la pause !"); } }
}
const calme = matchMedia("(prefers-reduced-motion: reduce)");
function anime(){
  if (V.page === "sos") {
    if (V.sos === 0) { const t = ((Date.now() - t0) % 10000) / 5000, u = t < 1 ? t : 2 - t, b = $("#bulle"); if (b) { b.style.transform = `scale(${calme.matches ? .8 : .55 + .45 * (.5 - Math.cos(u * Math.PI) / 2)})`; const c = t < 1 ? "Inspire" : "Souffle", dd = (t < 1 ? "Doucement, par le nez… " : "Doucement, par la bouche… ") + (Math.floor(t % 1 * 5) + 1); if ($("#cons").textContent !== c) $("#cons").textContent = c; if ($("#consd").textContent !== dd) $("#consd").textContent = dd; } }
    else if (V.sos === 1 && Math.abs(vit) > .05) { vit *= .988; angle = (angle + vit) % 360; $("#toupie")?.setAttribute("transform", `rotate(${angle})`); }
  }
  requestAnimationFrame(anime);
}
/* Garder l'écran allumé. L'iPad peut refuser (pas encore touché, économie d'énergie) ou lâcher tout seul :
   on redemande donc à chaque toucher et toutes les 15 secondes. */
let verrou = null, demande = false, veilleT = 0;
const veut = () => nuit || S.pose || ["session", "sos", "routine"].includes(V.page);
async function veille(){
  veilleT = Date.now();
  if (!veut()) { const v = verrou; verrou = null; v?.release().catch(() => {}); return; }
  if ((verrou && !verrou.released) || demande || document.hidden) return;
  demande = true;
  try { const v = await navigator.wakeLock.request("screen"); verrou = v; v.addEventListener("release", () => { if (verrou === v) verrou = null; }); }
  catch { verrou = null; }
  demande = false; if (verrou && !veut()) veille();
}
document.addEventListener("click", () => veille(), true);
function taille(){ const cs = getComputedStyle(document.body), sup = parseFloat(cs.paddingTop) || 0, w = innerWidth, h = innerHeight - sup, k = Math.min(w / 1194, h / 834); const tr = `translate(${(w - 1194 * k) / 2}px,${sup + (h - 834 * k) / 2}px) scale(${k})`; $("#scene").style.transform = tr; for (const n of ["#p-s", "#t-s"]) if ($(n)) $(n).style.transform = tr; }
let derniereMaj = 0;
async function chargerHope(dire){ const c = Hope.codeGarde(); if (!c) return; const r = await Hope.ouvrir(c, false); derniereMaj = Date.now(); memo.t = 0; if (r === "ok") { if (!saisie()) rendre(); } if (dire) toast(r === "ok" ? "Hope est à jour !" : "Hope ne répond pas, vérifie le Wi-Fi"); }
const saisie = () => /INPUT|TEXTAREA/.test(document.activeElement?.tagName) || !$("#voile").hidden;

const st = (x, y, k, c) => `<path transform="translate(${x} ${y}) scale(${k})" fill="${c}" d="${SP}"/>`;
$("#etoiles").innerHTML = st(1160, 300, .92, C.miel2) + st(1040, 6, .83, C.miel2) + st(1016, 806, .67, C.miel2);
$("#anneaux").innerHTML = [84, 194, 304, 414, 524, 634, 744].map(y => `<rect x="482" y="${y}" width="50" height="13" rx="6.500" fill="${C.miel}"/><rect x="486" y="${y + 3}" width="36" height="3" rx="1.500" fill="#fff" fill-opacity=".75"/>`).join("");
addEventListener("resize", taille); taille(); rendre(); anime(); chargerHope(); edtFrais(); if (S.routine) { if (S.routine.i < S.routine.etapes.length && Date.now() - S.routine.debut < 36e5) aller("routine"); else { S.routine = null; garder(); } } veille(); routinesFraiches(); if (reveilArme()) aube();
let minute = heure();
setInterval(() => { if (Date.now() - veilleT > 15e3) veille(); if (nuit) return; tic(); surveiller(); if (heure() !== minute) { minute = heure(); if (S.jour.date !== today()) V.j = 0; if (!saisie() && ["accueil", "edt"].includes(V.page)) rendre(); if (Date.now() - derniereMaj > 6e5) chargerHope(); if (Date.now() - edtT > 18e4) { edtT = Date.now(); edtFrais(); } if (Date.now() - majR > (Routines.attente() ? 2e4 : 6e5)) routinesFraiches(); } }, 1000);
document.addEventListener("visibilitychange", () => { if (document.hidden) return; veille(); if (nuit) return; if (!saisie()) rendre(); if (Date.now() - derniereMaj > 6e4) { chargerHope(); edtFrais(); routinesFraiches(); } });
navigator.storage?.persist?.().catch(() => {});
/* ---------- mises à jour : le carnet se recharge seul, jamais pendant que tu écris ---------- */
if ("serviceWorker" in navigator) {
  let nouveau = false; const avait = !!navigator.serviceWorker.controller;
  const essai = () => { if (nouveau && (libre() || !$("#pose").hidden)) { nouveau = false; location.reload(); } };
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (avait) { nouveau = true; essai(); } });
  navigator.serviceWorker.register("sw.js").then(r => { setInterval(() => { if (navigator.onLine) r.update().catch(() => {}); }, 18e5); return r; }).then(r => document.addEventListener("visibilitychange", () => { if (!document.hidden) { r.update().catch(() => {}); essai(); } })).catch(() => {});
  setInterval(essai, 5000);
}
})();
