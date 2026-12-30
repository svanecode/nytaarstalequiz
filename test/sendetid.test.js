import test from 'node:test'; import assert from 'node:assert/strict'; import { sendetid } from '../public/sendetid.js'; import { find } from '../public/match.js';
const L = 1_000_000_000, ids = t => find(t).map(x => x.id);
test('værten, musikken, kongen, »Gud bevare Danmark« og nationalsangen', () => {
  const s = sendetid(); let n = L - 60000; const sig = (t, efter = 2000) => { n += efter; s.udkast(t.slice(0, 9), n); n += 1500; s.fast(t, n); };
  sig('Om lidt taler kongen fra Amalienborg.', 0); s.nulstil(); s.afbrudt(n); s.fortryd(n); sig('Hans Majestæt Kongens nytårstale.'); s.tik(n, L, true); assert.equal(s.fase, 'venter'); assert.equal(s.talt(), '');
  n += 25000; s.udkast('(musik)', n); s.fast('[Musik]', n); assert.equal(s.fase, 'venter', 'musik er ikke ord');
  sig('Kære alle. Der er krig i Europa.'); assert.equal(s.fase, 'paa'); assert.equal(s.hvordan, 'pause'); assert.equal(s.talt(), 'Kære alle. Der er krig i Europa.');
  for (let i = 0; i < 100; i++) { sig(`Sætning ${i}.`, 5000); s.tik(n, L, true); } assert.equal(s.fase, 'paa');
  sig('Rigtig godt nytår. Gud bevare Danmark. Kong Christian stod ved højen mast.'); assert.equal(s.fase, 'slut'); assert.equal(s.hvordan, 'ord'); sig('Det var kongen fra Amalienborg.');
  const r = ids(s.talt()); assert.ok(r.includes('gud-bevare-danmark')); for (const x of ['christian', 'amalienborg', 'nytaarstale']) assert.ok(!r.includes(x), x);
  s.fortsaet(); assert.ok(ids(s.talt()).includes('amalienborg'), 'intet er tabt, hvis slutningen var forkert'); sig('Gud bevare Danmark.'); assert.equal(s.fase, 'paa', 'spørger ikke igen');
});
test('slutningen findes allerede i udkastet', () => { const s = sendetid(); s.udkast('Kære alle', L); s.fast('Kære alle.', L + 1000); s.udkast('Gud bevare Danmark kong', L + 700000); assert.equal(s.fase, 'slut'); assert.equal(s.taler(), 'Gud bevare Danmark'); s.fast('Gud bevare Danmark. Kong Christian', L + 701000); assert.equal(s.talt(), 'Kære alle. Gud bevare Danmark'); s.udkast('Kong Christian', L + 702000); assert.equal(s.taler(), ''); });
test('værten nævner slutordene i starten', () => { const s = sendetid(); s.fast('Den plejer at slutte med Gud bevare Danmark.', L); assert.equal(s.fase, 'paa'); s.fast('Nu kommer han.', L + 20000); assert.equal(s.talt(), 'Nu kommer han.', 'en pause mere lige efter flytter starten'); });
test('uden pause bruges den længste efter kl. 18', () => {
  const s = sendetid(); let n = L - 9000; s.fortryd(n - 100); for (let i = 0; i < 60; i++) { n += i === 20 ? 5000 : 2300; s.fast(`Linje ${i}.`, n); s.tik(n, L, true); }
  assert.equal(s.fase, 'paa'); assert.equal(s.hvordan, 'gaet'); assert.match(s.talt(), /^Linje 20\./); s.startVed(22, n); assert.match(s.talt(), /^Linje 22\./);
});
test('tryk i hånden, og en forbindelse der falder', () => {
  const s = sendetid(); s.fortryd(L); s.udkast('Værten siger fred', L + 1000); s.start(L + 1100); s.udkast('Værten siger fred Kære alle', L + 2000); assert.equal(s.taler().trim(), 'Kære alle');
  s.afbrudt(L + 3000); s.fast('Kære alle. Vi var i Nuuk.', L + 14000); assert.equal(s.talt(), 'Kære alle. Vi var i Nuuk.', 'intet klippes af den nye tekst'); s.slut(); s.fast('Værten igen.', L + 15000); assert.equal(s.talt(), 'Kære alle. Vi var i Nuuk.');
});
test('stilhed slutter kun, når forbindelsen er god, og kun langt inde', () => { const s = sendetid(); s.fast('Kære alle.', L); s.tik(L + 60000, L, true); assert.equal(s.fase, 'paa'); s.fast('Mere.', L + 350000); s.tik(L + 395000, L, false); assert.equal(s.fase, 'paa'); s.tik(L + 395000, L, true); assert.equal(s.fase, 'slut'); s.fast('Vi er her endnu. Gud bevare Danmark.', L + 400000); assert.match(s.talt(), /Mere\. Vi er her endnu\. Gud bevare Danmark$/); });
test('forbindelsen må gerne falde under musikken, men et udfald er ikke selv en pause', () => {
  let s = sendetid();
  s.fast('Værten siger noget.', L); s.fortryd(L); s.afbrudt(L + 15000, false); s.afbrudt(L + 17000, true); s.fast('Godaften.', L + 20000); assert.equal(s.fase, 'paa', 'musikken var pausen');
  s = sendetid(); s.fast('Værten siger noget.', L); s.fortryd(L); s.afbrudt(L + 1000, false); s.afbrudt(L + 9000, false); s.afbrudt(L + 21000, true); s.fast('Værten igen.', L + 23000); assert.equal(s.fase, 'venter', 'nettet var væk, og værten talte');
});
