import test from 'node:test'; import assert from 'node:assert/strict'; import { sendetid } from '../public/sendetid.js'; import { find } from '../public/match.js';
const L = 1_000_000_000, ids = t => find(t).map(x => x.id);
test('værten, musikken, kongen, »Gud bevare Danmark« og nationalsangen', () => {
  const s = sendetid(); let n = L - 60000; const sig = (t, efter = 2000) => { n += efter; s.udkast(t.slice(0, 9), n); n += 1500; s.fast(t, n); };
  sig('Om lidt taler kongen fra Amalienborg.', 0); s.nulstil(); s.afbrudt(n); sig('Hans Majestæt Kongens nytårstale.'); s.tik(n, true); assert.equal(s.fase, 'venter'); assert.equal(s.talt(), '');
  n += 25000; s.udkast('(musik)', n); s.fast('[Musik]', n); sig('Værten igen.'); n += 200000; sig('Gud bevare Danmark.'); s.tik(n, true); assert.equal(s.fase, 'venter', 'studiet starter aldrig selv');
  s.start(n); sig('Kære alle. Der er krig i Europa.'); assert.equal(s.fase, 'paa'); assert.equal(s.talt(), 'Kære alle. Der er krig i Europa.');
  for (let i = 0; i < 100; i++) { sig(`Sætning ${i}.`, i === 50 ? 20000 : 5000); s.tik(n, true); } assert.equal(s.fase, 'paa'); assert.match(s.talt(), /^Kære alle/, 'en pause midt i talen flytter ikke starten');
  sig('Rigtig godt nytår. Gud bevare Danmark. Kong Christian stod ved højen mast.'); assert.equal(s.fase, 'slut'); assert.equal(s.hvordan, 'ord'); sig('Det var kongen fra Amalienborg.');
  const r = ids(s.talt()); assert.ok(r.includes('gud-bevare-danmark')); for (const x of ['christian', 'amalienborg', 'nytaarstale']) assert.ok(!r.includes(x), x);
  s.fortsaet(); assert.ok(ids(s.talt()).includes('amalienborg'), 'intet er tabt, hvis slutningen var forkert'); sig('Gud bevare Danmark.'); assert.equal(s.fase, 'paa', 'spørger ikke igen');
});
test('slutningen findes allerede i udkastet', () => { const s = sendetid(); s.start(L); s.udkast('Kære alle', L); s.fast('Kære alle.', L + 1000); s.udkast('Gud bevare Danmark kong', L + 700000); assert.equal(s.fase, 'slut'); assert.equal(s.taler(), 'Gud bevare Danmark'); s.fast('Gud bevare Danmark. Kong Christian', L + 701000); assert.equal(s.talt(), 'Kære alle. Gud bevare Danmark'); s.udkast('Kong Christian', L + 702000); assert.equal(s.taler(), ''); });
test('trykket kom for tidligt eller for sent', () => {
  const s = sendetid(); s.start(L); s.fast('Den plejer at slutte med Gud bevare Danmark.', L + 1000); assert.equal(s.fase, 'paa', 'slutordene tæller ikke de første tre minutter');
  s.fortryd(L + 2000); assert.equal(s.fase, 'venter'); assert.equal(s.talt(), ''); s.fast('Kære alle.', L + 20000); s.start(L + 21000); s.fast('Vi var i Nuuk.', L + 22000); assert.equal(s.talt(), 'Vi var i Nuuk.');
  s.startVed(1, L + 23000); assert.equal(s.talt(), 'Kære alle. Vi var i Nuuk.', 'det, der blev sagt før trykket, kan hentes med');
});
test('tryk i hånden, og en forbindelse der falder', () => {
  const s = sendetid(); s.udkast('Værten siger fred', L + 1000); s.start(L + 1100); s.udkast('Værten siger fred Kære alle', L + 2000); assert.equal(s.taler().trim(), 'Kære alle');
  s.afbrudt(L + 3000); s.fast('Kære alle. Vi var i Nuuk.', L + 14000); assert.equal(s.talt(), 'Kære alle. Vi var i Nuuk.', 'intet klippes af den nye tekst'); s.slut(); s.fast('Værten igen.', L + 15000); assert.equal(s.talt(), 'Kære alle. Vi var i Nuuk.');
});
test('stilhed slutter kun, når forbindelsen er god, og kun langt inde', () => { const s = sendetid(); s.start(L); s.fast('Kære alle.', L); s.tik(L + 60000, true); assert.equal(s.fase, 'paa'); s.fast('Mere.', L + 350000); s.tik(L + 395000, false); assert.equal(s.fase, 'paa'); s.afbrudt(L + 395000); s.tik(L + 396000, true); assert.equal(s.fase, 'paa', 'nettet var væk'); s.tik(L + 436000, true); assert.equal(s.fase, 'slut'); s.fast('Vi er her endnu. Gud bevare Danmark.', L + 440000); assert.match(s.talt(), /Mere\. Vi er her endnu\. Gud bevare Danmark$/); });
test('underteksterne slutter først: lyden når sin egen slutning', () => {
  const ny = () => { const s = sendetid(); s.start(L); s.fast('Kære alle.', L + 1000); s.slutTekst(L + 700000); assert.equal(s.fase, 'slut'); return s; }, H = 'Kære alle. Grønland. Gud bevare Danmark';
  let s = ny(); s.fast('Grønland. Gud bevare Danmark. Nu til Aarhus.', L + 703000); s.fast('Vejret i Odense.', L + 704000); assert.equal(s.talt(), H);
  s = ny(); s.fast('Grønland. Gud bevare', L + 703000); s.fast('Danmark. Nu til Aarhus.', L + 704000); s.fast('Vejret i Odense.', L + 705000); s.udkast('Fred i', L + 706000); assert.equal(s.talt(), H, 'delt over to linjer'); assert.equal(s.taler(), '');
  s = ny(); s.fast('Grønland.', L + 703000); s.tik(L + 712000, true); s.fast('Nu til Aarhus.', L + 713000); assert.equal(s.talt(), 'Kære alle. Grønland.', 'højst tolv sekunder');
  s = ny(); s.tik(L + 711000, false); s.fast('Grønland. Gud bevare Danmark.', L + 720000); assert.equal(s.talt(), H, 'forbindelsen var væk'); s = ny(); s.tik(L + 760000, false); s.fast('Nu til Aarhus.', L + 761000); assert.equal(s.talt(), 'Kære alle.', 'men højst et minut');
});
test('et udkast, der falder bort', () => {
  const ny = () => { const s = sendetid(); s.start(L); s.fast('Kære alle.', L); s.udkast('Fred er godt', L + 1000); s.afbrudt(L + 2000, true); return s; };
  let s = ny(); assert.equal(s.talt(), 'Kære alle. Fred er', 'lyden kommer ikke igen, så det bliver stående uden det halve ord'); s.fast('Brød er godt.', L + 3000); s.glemUdkast(); assert.equal(s.talt(), 'Kære alle. Fred er Brød er godt.', 'en nyere linje låser det');
  s = ny(); s.glemUdkast(); s.fast('Brød er godt.', L + 3000); assert.equal(s.talt(), 'Kære alle. Brød er godt.', 'reserven skriver det selv');
  s = sendetid(); s.udkast('Værten siger fred', L); s.start(L); s.udkast('Værten siger fred Kære alle', L); s.afbrudt(L, true); assert.equal(s.talt(), 'Kære'); s.glemUdkast(); s.fast('Kære alle.', L); assert.equal(s.talt(), 'Kære alle.');
});
