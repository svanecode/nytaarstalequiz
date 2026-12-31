// Gør talen til tekst. onDel får det, der stadig kan ændre sig, onFast det endelige.
const b64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
/** Fejl, som et nyt forsøg ikke løser af sig selv. */
const NYTTELOES = { quota_exceeded: 'Kvoten hos ElevenLabs er brugt op.', auth_error: 'ElevenLabs afviser adgangen.', unaccepted_terms: 'ElevenLabs mangler dit ja til vilkårene.' };
export async function lyt({ kilde, nyUrl, onDel, onFast, onTop, onTilstand, onLyd, onBillede }) {
  // Støjfjernelse og ekkodæmpning er til samtaler og æder stemmen fra et tv.
  const raa = { echoCancellation: false, noiseSuppression: false, autoGainControl: kilde === 'mik' };
  const strom = kilde === 'fane' ? await navigator.mediaDevices.getDisplayMedia({ video: true, audio: { ...raa, suppressLocalAudioPlayback: false } }) : await navigator.mediaDevices.getUserMedia({ audio: raa });
  if (!strom.getAudioTracks().length) { strom.getTracks().forEach(t => t.stop()); throw new Error('Der kom ingen lyd med. Vælg en fane i Chrome, og slå »Del også lyd fra fanen« til.'); }
  const billede = strom.getVideoTracks()[0]; if (billede) onBillede?.(billede); // Underteksterne læses i billedet.
  const ctx = new AudioContext({ sampleRate: 16000 }); await ctx.audioWorklet.addModule('/pcm.js'); await ctx.resume();
  const node = new AudioWorkletNode(ctx, 'pcm', { numberOfOutputs: 0 }); ctx.createMediaStreamSource(new MediaStream(strom.getAudioTracks())).connect(node);
  let ws, klar = false, stoppet = false, koe = [], hale = '', svar = Date.now(), hoert = 0, venter = 0, foerste = true;
  const send = buf => { const d = { message_type: 'input_audio_chunk', audio_base_64: b64(buf), commit: false, sample_rate: 16000 }; if (foerste && hale) d.previous_text = hale.slice(-48); foerste = false; ws.send(JSON.stringify(d)); };
  const igen = (hvorfor, ms = 1200) => { if (stoppet || venter) return; klar = false; try { ws?.close(); } catch { /* lukket */ } ws = null; onTilstand('igen', hvorfor); venter = setTimeout(() => { venter = 0; forbind(); }, ms); };
  async function forbind() {
    let url; try { url = await nyUrl(); } catch (e) { return igen(e.message); }
    if (stoppet) return;
    const w = ws = new WebSocket(url); foerste = true; svar = Date.now(); hoert = 0;
    w.onmessage = e => {
      if (w !== ws) return; const m = JSON.parse(e.data); svar = Date.now(); hoert = 0;
      if (m.message_type === 'session_started') { klar = true; onTilstand('lytter'); for (const b of koe.splice(0)) send(b); }
      else if (m.message_type === 'partial_transcript') onDel(m.text ?? '');
      else if (m.message_type === 'committed_transcript') { if (m.text) hale = (hale + ' ' + m.text).slice(-200); onFast(m.text ?? ''); }
      else if (m.error) { console.warn(m); const d = NYTTELOES[m.message_type]; igen(d ? `${d} Søg ordene frem, og tryk på dem.` : m.error, d ? 5000 : 1200); }
    };
    w.onclose = e => { if (w === ws) igen(e.reason || 'Forbindelsen faldt'); };
  }
  node.port.onmessage = ({ data }) => {
    onTop(data.top); try { onLyd?.(data.lyd, data.top); } catch (e) { console.warn('reserven', e); } if (data.top > .02) hoert++;
    if (klar && ws?.readyState === 1) send(data.lyd); else { koe.push(data.lyd); if (koe.length > 120) koe.shift(); } // Højst 30 sekunder i kø.
    if (ws && hoert > 60 && Date.now() - svar > 15000) igen('Tjenesten svarer ikke'); // 15 sekunder med lyd og intet svar, også hvis forbindelsen aldrig blev klar.
  };
  const stop = () => { if (stoppet) return; stoppet = true; clearTimeout(venter); ws?.close(); strom.getTracks().forEach(t => t.stop()); ctx.close(); onTilstand('stoppet'); };
  strom.getAudioTracks()[0].onended = stop; await forbind(); return stop;
}
/** Nødløsning uden nøgle: Chromes egen genkendelse. Kun mikrofon, og den stopper selv, så den startes igen. */
export async function lytChrome({ onDel, onFast, onTilstand }) {
  const R = window.SpeechRecognition ?? window.webkitSpeechRecognition; if (!R) throw new Error('Denne browser kan ikke genkende tale. Brug Chrome.');
  let stoppet = false; const r = new R(); r.lang = 'da-DK'; r.continuous = true; r.interimResults = true;
  r.onstart = () => onTilstand('lytter');
  r.onresult = e => { let del = ''; for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) onFast(e.results[i][0].transcript); else del += e.results[i][0].transcript; onDel(del); };
  r.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'language-not-supported') { stoppet = true; onTilstand('stoppet', e.error); } };
  r.onend = () => { if (!stoppet) setTimeout(() => { try { r.start(); } catch { /* kører */ } }, 150); };
  r.start(); return () => { stoppet = true; r.stop(); onTilstand('stoppet'); };
}
