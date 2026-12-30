// Hvornår taler kongen? Ren logik uden lyd og skærm, så den kan prøves med tekst og klokkeslæt alene.
// Start: de første ord efter en pause, for før talen er der musik og ingen, der taler. Slut: »Gud bevare Danmark«, som begge kongens taler er endt med.
// Al tekst gemmes også uden for talen. Derfor kan en forkert start eller slutning altid rettes, uden at et ord går tabt.
export const PAUSE = 8000, SENEST = 120000, MINDST = 180000, TAVS = 40000, TAVS_FRA = 360000, OM_IGEN = 60000;
const SLUT = /(?<!\p{L})gud[\s,.]+bevare?[\s,.]+danmark(?!\p{L})/iu;
const rens = t => String(t ?? '').replace(/[[(][^\])]*(?:[\])]|$)/g, ' ').replace(/\s+/g, ' ').trim(); // Lydtjenesten kan skrive (musik).
const ny = () => ({ fase: 'venter', linjer: [], fra: null, til: null, hvordan: '', vedPaa: 0, sidst: 0, bliv: false });

export function sendetid(gemt) {
  let s = { ...ny(), ...gemt }, del = '', delT = 0, delP = 0, faldt = 0;
  const klip = t => { const m = !s.bliv && SLUT.exec(t); return m ? t.slice(0, m.index + m[0].length) : t; };
  const begynd = (nu, hvordan, i, c = 0) => { s.fase = 'paa'; s.hvordan = hvordan; s.fra = { i, c }; s.til = null; s.vedPaa = nu; s.bliv = false; };
  const afslut = (hvordan, til) => { s.fase = 'slut'; s.hvordan = hvordan; s.til = til; };
  function hoert(t, nu) { // Nye ord: er det kongen, der begynder?
    if (!del) { delT = nu; delP = nu - s.sidst; } const pause = nu - s.sidst; s.sidst = nu; if (pause < PAUSE) return;
    if (s.fase === 'venter' || s.fase === 'paa' && s.hvordan !== 'manuel' && nu - s.vedPaa < OM_IGEN) begynd(nu, 'pause', s.linjer.length); // Kom der en pause mere lige efter, var det første nok værten.
  }
  function slutord(t, nu, mindst) {
    if (!SLUT.test(t)) return;
    if (s.fase === 'paa' && !s.bliv && nu - s.vedPaa >= mindst || s.fase === 'slut' && s.hvordan === 'stille') afslut('ord', s.linjer.length + 1);
  }
  return {
    get fase() { return s.fase; }, get hvordan() { return s.hvordan; }, get linjer() { return s.linjer; }, get fra() { return s.fra?.i ?? -1; }, get del() { return del; }, get stand() { return s; },
    udkast(t, nu, mindst = MINDST) { t = rens(t); if (t && t !== del) hoert(t, nu); if (t) slutord(t, nu, mindst); del = t; },
    fast(t, nu, mindst = MINDST) {
      t = rens(t); if (t && t !== del) { if (!del) hoert(t, nu); else s.sidst = nu; } if (t) { slutord(t, nu, mindst); s.linjer.push({ t: delT, p: delP, s: t }); } else if (s.fra?.i === s.linjer.length) s.fra.c = 0;
      del = '';
    },
    /** Forbindelsen faldt: udkastet er væk, og stilheden var ikke en pause. Var pausen der allerede, før den faldt, gælder den stadig, for musikken før talen giver ingen ord. Tiden uden forbindelse tæller ikke med. klar: vi er på igen. */
    afbrudt(nu, klar = true) { del = ''; if (s.fra?.i === s.linjer.length) s.fra.c = 0; if (s.sidst) s.sidst = faldt ? s.sidst + nu - faldt : s.fase !== 'venter' || nu - s.sidst < PAUSE ? nu : s.sidst; faldt = klar ? 0 : nu; },
    /** Kaldes hvert sekund. laas er lukketiden, eller null i prøvetiden. */
    tik(nu, laas, forbundet) {
      if (s.fase === 'venter' && laas && nu - laas >= SENEST && nu - s.sidst < 5000) { // Der kom aldrig en tydelig pause. Den længste efter kl. 18 er det bedste bud.
        const l = s.linjer.map((x, i) => ({ ...x, i })).filter(x => x.t >= laas && x.p >= 2500).sort((a, b) => b.p - a.p)[0]; begynd(nu, 'gaet', l ? l.i : s.linjer.length);
      }
      if (s.fase === 'paa' && forbundet && nu - s.vedPaa >= TAVS_FRA && nu - s.sidst >= TAVS) afslut('stille', s.linjer.length);
    },
    start(nu) { begynd(nu, 'manuel', s.linjer.length, del.length); }, startVed(i, nu) { const paa = s.fase === 'venter' ? nu : s.vedPaa; const { fase, til, bliv, hvordan } = s; begynd(paa, 'manuel', i); if (fase === 'slut') Object.assign(s, { fase, til, bliv, hvordan }); },
    slut() { afslut('manuel', s.linjer.length + (del ? 1 : 0)); }, fortsaet() { s.fase = 'paa'; s.til = null; s.bliv = true; }, fortryd(nu) { s = { ...ny(), linjer: s.linjer, sidst: nu }; },
    nulstil() { s = { ...ny(), linjer: del ? s.linjer.slice(-3) : s.linjer.slice(-4), sidst: s.sidst }; },
    /** Det, kongen har sagt, og som står fast. */
    talt() { if (!s.fra) return ''; const t = s.linjer.slice(s.fra.i, s.til ?? undefined).map((l, k) => k ? l.s : l.s.slice(s.fra.c)).join(' ').trim(); return s.fase === 'slut' && s.hvordan === 'ord' ? klip(t) : t; },
    /** Det, der stadig kan ændre sig. Tomt, når kongen ikke taler. */
    taler() { if (!s.fra || !del || s.til !== null && s.linjer.length >= s.til) return ''; const t = s.fra.i === s.linjer.length ? del.slice(s.fra.c) : del; return s.fase === 'slut' ? klip(t) : t; },
  };
}
