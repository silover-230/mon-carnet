"use strict";
/* Routines : les mêmes que dans Differents (même compte, clé « routines-beta »).
   On relit toujours la version en ligne juste avant d'écrire, pour ne rien effacer de ce qui vient du téléphone. */
const Routines = (() => {
const BASE = "https://jwrgbjflioysmttcgudf.supabase.co", PUB = "sb_publishable_v52joOn5zmgYV3bBkunY1g_7rYqDDa-"; // clé publique, comme dans Differents
const JETON = "sb-jwrgbjflioysmttcgudf-auth-token", R = "routines-beta", H = "routines-historique-beta", FILE = "mon-carnet-routines-file";
const lis = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const pose = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const jeton = () => { const j = lis(JETON, null); return j && j.access_token && j.user?.id ? j : null; };
const frais = j => !j.expires_at || j.expires_at * 1000 > Date.now() + 3e4;
async function appel(chemin, o = {}){
  const j = jeton(); if (!j) throw new Error("compte"); if (!frais(j)) throw new Error("session");
  const r = await fetch(BASE + "/rest/v1/donnees" + chemin, {...o, cache: "no-store", headers: {apikey: PUB, Authorization: "Bearer " + j.access_token, "Content-Type": "application/json", ...o.headers}});
  if (r.status === 401) throw new Error("session"); if (!r.ok) throw new Error("reseau"); return r;
}
async function tirer(){
  const l = await (await appel(`?select=cle,valeur&cle=in.(%22${R}%22,%22${H}%22)`)).json(), out = {};
  for (const x of l) if (x.cle === R || x.cle === H) { const v = JSON.parse(x.valeur); if (!Array.isArray(v)) throw new Error("reseau"); out[x.cle] = v; pose(x.cle, x.valeur); }
  return out;
}
async function ecrire(cle, v){
  const valeur = JSON.stringify(v);
  await appel("?on_conflict=user_id,cle", {method: "POST", headers: {Prefer: "resolution=merge-duplicates,return=minimal"}, body: JSON.stringify([{user_id: jeton().user.id, cle, valeur, maj: new Date().toISOString()}])});
  pose(cle, valeur);
}
let encours = Promise.resolve();
const seul = f => (encours = encours.catch(() => {}).then(f));   // une écriture à la fois
const maj = f => seul(async () => {
  const t = await tirer(), att = lis(FILE, []);
  if (att.length) { const h = t[H] || [], vu = new Set(h.map(x => x.id + x.date)), plus = att.filter(x => !vu.has(x.id + x.date));
    if (plus.length) await ecrire(H, h.concat(plus));
    pose(FILE, JSON.stringify(lis(FILE, []).filter(x => !att.some(a => a.id === x.id && a.date === x.date)))); }
  if (f && t[R]) { const n = f(t[R]); if (JSON.stringify(n) !== JSON.stringify(t[R])) await ecrire(R, n); }
});
const changer = f => seul(async () => { const t = await tirer(); await ecrire(R, f(t[R] || [])); });
const etape = t => typeof t === "string" ? {emoji: "✨", nom: t} : t;
const liste = () => lis(R, []).filter(r => r && r.id && r.nom).map(r => ({...r, etapes: (r.etapes || []).map(etape)}));
const mn = h => { const [a, b] = String(h).split(":").map(Number); return a * 60 + b; };
const faite = (id, jour) => [...lis(H, []), ...lis(FILE, [])].some(h => h.id === id && new Date(h.date).toDateString() === jour.toDateString());
/* « Cours » ou « Vacances » : ton choix, sinon deviné avec le nom */
const devine = nom => /vacance|repos/i.test(nom) ? "vac" : /cours|[ée]cole|lyc[ée]e/i.test(nom) ? "cours" : "tout";
/* « voulus » = les jours choisis. « jours » = ceux des 7 prochains jours où elle sert vraiment :
   c'est ce que lit le serveur qui envoie les rappels sur le téléphone. (Même calcul dans Differents.) */
const voulus = r => (r.rappel?.voulus || r.rappel?.jours || [0, 1, 2, 3, 4, 5, 6]).filter(j => j >= 0);
function planifier(r, quand, vacances, iso){
  if (!r.rappel?.heure) return r;
  const v = voulus(r), m = new Date(), auj = (m.getDay() + 6) % 7, passe = m.getHours() * 60 + m.getMinutes() > mn(r.rappel.fin || r.rappel.heure), soir = mn(r.rappel.heure) >= 17 * 60;
  const ok = quand === "tout" ? v : v.filter(j => { let k = (j - auj + 7) % 7; if (!k && passe) k = 7; return !!vacances(iso(new Date(m.getFullYear(), m.getMonth(), m.getDate() + k + (soir ? 1 : 0)))) === (quand === "vac"); });
  return {...r, rappel: {...r.rappel, quand, voulus: v, jours: ok.length ? ok : [-1]}};
}
/* La routine du soir prépare demain : la veille de la rentrée, c'est déjà celle des cours. */
function prevue(r, quand, jour, vacances, iso){
  if (!r.etapes.length || !r.rappel?.heure || !voulus(r).includes((jour.getDay() + 6) % 7)) return false;
  if (quand === "tout") return true;
  const j = new Date(jour); if (mn(r.rappel.heure) >= 17 * 60) j.setDate(j.getDate() + 1);
  return !!vacances(iso(j)) === (quand === "vac");
}
const MOTS = [[/dent/i, "🦷"], [/douche|laver|visage/i, "🚿"], [/habill|pyjama|v[êe]tement|tenue/i, "👕"], [/d[ée]jeuner|manger|go[ûu]ter/i, "🍳"], [/eau|boire|gourde/i, "💧"], [/sac/i, "🎒"], [/cr[èe]me/i, "🧴"], [/lit|dormir|coucher/i, "🛏"], [/ranger/i, "🧹"], [/lire|livre|devoir/i, "📚"], [/t[ée]l[ée]phone/i, "📱"], [/musique/i, "🎧"], [/respir|[ée]tir/i, "🧘"], [/partir|sortir/i, "🚪"]];
function lireEtape(l){ const m = l.trim().match(/^(\p{Extended_Pictographic}[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F\u200D]*)\s*(.+)$/u); return m ? {emoji: m[1], nom: m[2]} : {emoji: (MOTS.find(([r]) => r.test(l)) || [0, "✨"])[1], nom: l.trim()}; }
return {liste, faite, prevue, voulus, planifier, devine, lireEtape, mn, maj, changer, connecte: () => !!jeton(), attente: () => lis(FILE, []).length,
  finir: e => { pose(FILE, JSON.stringify([...lis(FILE, []), e])); return maj(); }, cle: R};
})();
