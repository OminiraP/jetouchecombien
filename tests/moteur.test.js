// Tests du moteur de calcul. Lancer avec : node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  impotRevenu, simulerMicro, remunerationTNS, cotisationsSalaire, brutDepuisCout,
  impotSocietes, cotisationsTNS, simulerSASU, simulerTout, caDepuisTJM,
} from "../assets/js/moteur.js";

const seul = { parts: 1, couple: false, autresRevenus: 0 };
const proche = (a, b, tol = 1) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b} (±${tol})`);

test("barème IR 2027 : célibataire 40 000 €", () => {
  // (30 230 - 11 855) × 11 % + (40 000 - 30 230) × 30 % = 2 021,25 + 2 931
  assert.equal(impotRevenu(40000, 1), 4952);
});

test("barème IR : décote pour un petit impôt", () => {
  // impôt brut (15 000 - 11 855) × 11 % = 345,95 ; décote 915 - 45,25 % × 345,95 > 345,95 → 0
  assert.equal(impotRevenu(15000, 1), 0);
  // impôt brut (30 000 - 11 855) × 11 % = 1 995,95 ; décote 915 - 903,17 = 11,83 → 1 984
  assert.equal(impotRevenu(30000, 1), 1984);
});

test("barème IR : plafonnement du quotient familial", () => {
  const sansEnfant = impotRevenu(150000, 2, true);
  const unEnfant = impotRevenu(150000, 2.5, true);
  proche(sansEnfant - unEnfant, 1847, 1);
});

test("micro BNC 60 000 € : cotisations 25,6 % + CFP 0,2 %", () => {
  const r = simulerMicro({ ca: 60000, activite: "bnc" }, seul);
  proche(r.cotisations, 15480);
  assert.equal(r.revenuImposable, 39600);
  proche(r.net, 60000 - 15480 - 4832);
});

test("micro avec versement libératoire", () => {
  const r = simulerMicro({ ca: 50000, activite: "bicServices", versementLiberatoire: true }, seul);
  proche(r.impot, 850);
});

test("micro : alerte au-delà du plafond de CA", () => {
  const r = simulerMicro({ ca: 90000, activite: "bnc" }, seul);
  assert.ok(r.alertes.some((a) => a.includes("plafond")));
});

test("TNS : enveloppe 60 000 € → net autour de 40 780 €", () => {
  const r = remunerationTNS(60000);
  assert.equal(r.assiette, 44400);
  // écart avec 2026 (40 748) : + 35,2 de maladie (ratio au PASS plus bas) - 2,1 de CFP
  proche(r.net, 40781);
});

test("TNS : retraite de base 17,87 % jusqu'au PASS, 0,72 % sur la seule part au-delà", () => {
  const PASS = 48900;
  proche(cotisationsTNS(40000).retraiteBase, 40000 * 0.1787, 0.01);
  proche(cotisationsTNS(100000).retraiteBase, PASS * 0.1787 + (100000 - PASS) * 0.0072, 0.01);
});

test("SASU : alerte PUMa si salaire faible et dividendes élevés", () => {
  const alerte = (tjm) => simulerSASU({ ca: tjm * 200, charges: 1500, fraisSociete: 2000 }, seul).alertes.some((a) => a.includes("PUMa"));
  assert.equal(alerte(200), true);
  assert.equal(alerte(300), false);
});

test("TNS : le net augmente toujours avec l'enveloppe", () => {
  let avant = -Infinity;
  for (let b = 5000; b <= 400000; b += 5000) {
    const n = remunerationTNS(b).net;
    assert.ok(n > avant, `net non croissant à ${b}`);
    avant = n;
  }
});

test("salaire : coût et brut sont cohérents", () => {
  const s = cotisationsSalaire(40000);
  proche(brutDepuisCout(s.cout), 40000, 0.01);
  assert.ok(s.net / s.brut > 0.75 && s.net / s.brut < 0.82);
});

test("IS : 15 % jusqu'à 42 500 € puis 25 %", () => {
  proche(impotSocietes(100000), 42500 * 0.15 + 57500 * 0.25);
});

test("SASU optimisée ≥ 100 % salaire et ≥ 100 % dividendes", () => {
  const e = { ca: 90000, fraisSociete: 2000 };
  const opt = simulerSASU({ ...e, strategie: "optimise" }, seul).net;
  assert.ok(opt >= simulerSASU({ ...e, strategie: "salaire" }, seul).net);
  assert.ok(opt >= simulerSASU({ ...e, strategie: "dividendes" }, seul).net);
});

test("le net reste inférieur au CA pour tous les statuts", () => {
  for (const ca of [10000, 50000, 120000]) {
    const r = simulerTout({ ca, activite: "bnc", fraisSociete: 1500 });
    for (const s of Object.values(r)) assert.ok(s.net < ca);
  }
});

test("CA depuis TJM", () => {
  assert.equal(caDepuisTJM(500, 200), 100000);
});

test("micro hors plafond : non éligible", () => {
  assert.equal(simulerMicro({ ca: 90000, activite: "bnc" }, seul).eligible, false);
  assert.equal(simulerMicro({ ca: 80000, activite: "bnc" }, seul).eligible, true);
});
