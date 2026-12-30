// Gør talen til tekst. onDel får det, der stadig kan ændre sig, onFast det endelige.
const b64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
/** Beder om lyden fra en fane. */
export async function delFane() {
  const strom = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, suppressLocalAudioPlayback: false } });
  if (!strom.getAudioTracks().length) { strom.getTracks().forEach(t => t.stop()); throw new Error('Der kom ingen lyd med. Vælg en fane i Chrome, og slå »Del også lyd fra fanen« til.'); }
  return strom;
}
export async function lyt({ kilde, nyUrl, onDel, onFast, onTop, onTilstand, strom: givet }) {
  // Støjfjernelse og ekkodæmpning er til samtaler og æder stemmen fra et tv.
  const strom = givet ?? (kilde === 'fane' ? await delFane() : await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } }));
  const ctx = new AudioContext({ sampleRate: 16000 }); await ctx.audioWorklet.addModule('/pcm.js'); await ctx.resume();
  const node = new AudioWorkletNode(ctx, 'pcm', { numberOfOutputs: 0 }); ctx.createMediaStreamSource(new MediaStream(strom.getAudioTracks())).connect(node);
  let ws, klar = false, stoppet = false, koe = [], hale = '', svar = Date.now(), hoert = 0, venter = 0, foerste = true;
  const send = buf => { const d = { message_type: 'input_audio_chunk', audio_base_64: b64(buf), commit: false, sample_rate: 16000 }; if (foerste && hale) d.previous_text = hale.slice(-48); foerste = false; ws.send(JSON.stringify(d)); };
  const igen = hvorfor => { if (stoppet || venter) return; klar = false; try { ws?.close(); } catch { /* lukket */ } ws = null; onTilstand('igen', hvorfor); venter = setTimeout(() => { venter = 0; forbind(); }, 1200); };
  async function forbind() {
    let url; try { url = await nyUrl(); } catch (e) { return igen(e.message); }
    if (stoppet) return;
    const w = ws = new WebSocket(url); foerste = true; svar = Date.now(); hoert = 0;
    w.onmessage = e => {
      if (w !== ws) return; const m = JSON.parse(e.data); svar = Date.now(); hoert = 0;
      if (m.message_type === 'session_started') { klar = true; onTilstand('lytter'); for (const b of koe.splice(0)) send(b); }
      else if (m.message_type === 'partial_transcript') onDel(m.text ?? '');
      else if (m.message_type === 'committed_transcript') { if (m.text) hale = (hale + ' ' + m.text).slice(-200); onFast(m.text ?? ''); }
      else if (m.error) { console.warn(m); igen(m.error); }
    };
    w.onclose = e => { if (w === ws) igen(e.reason || 'Forbindelsen faldt'); };
  }
  node.port.onmessage = ({ data }) => {
    onTop(data.top); if (data.top > .02) hoert++;
    if (klar && ws?.readyState === 1) send(data.lyd); else { koe.push(data.lyd); if (koe.length > 120) koe.shift(); } // Højst 30 sekunder i kø.
    if (ws && hoert > 60 && Date.now() - svar > 15000) igen('Tjenesten svarer ikke'); // 15 sekunder med lyd og intet svar, også hvis forbindelsen aldrig blev klar.
  };
  const stop = () => { if (stoppet) return; stoppet = true; clearTimeout(venter); ws?.close(); strom.getTracks().forEach(t => t.stop()); ctx.close(); onTilstand('stoppet'); };
  strom.getAudioTracks()[0].onended = stop; await forbind(); return stop;
}
/** Reserven: Chromes egen genkendelse. Den er gratis og uafhængig af lydtjenesten. Med strom hører den fanen, ellers mikrofonen. Den stopper selv, så den startes igen. */
export async function lytChrome({ onDel, onFast, onTilstand, strom }) {
  const R = window.SpeechRecognition ?? window.webkitSpeechRecognition; if (!R) throw new Error('Denne browser kan ikke genkende tale. Brug Chrome.');
  let stoppet = false; const spor = strom?.getAudioTracks()[0], r = new R(), koer = () => spor ? r.start(spor) : r.start(); r.lang = 'da-DK'; r.continuous = true; r.interimResults = true;
  r.onstart = () => onTilstand('lytter');
  r.onresult = e => { let del = ''; for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) onFast(e.results[i][0].transcript); else del += e.results[i][0].transcript; onDel(del); };
  r.onerror = e => { if (e.error === 'network' && !stoppet) onTilstand('igen', 'Chromes genkendelse har ingen forbindelse.'); if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'language-not-supported') { stoppet = true; onTilstand('stoppet', e.error); } };
  r.onend = () => { if (!stoppet) setTimeout(() => { if (!stoppet) try { koer(); } catch { /* kører */ } }, 150); };
  const stop = () => { if (stoppet) return; stoppet = true; r.stop(); strom?.getTracks().forEach(t => t.stop()); onTilstand('stoppet'); };
  if (spor) spor.addEventListener('ended', stop); koer(); return stop;
}
