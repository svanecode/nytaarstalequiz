// Reserven: OpenAI lytter med på den samme lyd som ElevenLabs. Studiet bruger den kun, når ElevenLabs falder ud, eller når værten beder om det.
// Alt, der går galt her, bliver her. Hovedsporet mærker det ikke.
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
/** Fra 16 til 24 kHz, som er det eneste, OpenAI tager imod. To prøver bliver til tre. sidst er den sidste prøve fra bidden før. */
export function til24(buf, sidst = 0) {
  const ind = new Int16Array(buf), n = Math.floor(ind.length * 3 / 2), ud = new Int16Array(n), x = i => i ? ind[i - 1] : sidst;
  for (let k = 0; k < n; k++) { const p = k * 2 / 3, i = Math.floor(p), f = p - i; ud[k] = Math.round(x(i) * (1 - f) + x(i + 1) * f); }
  return ud;
}
export function reserve({ nyAdgang, onDel, onFast, onTilstand }) {
  let ws, klar = false, stoppet = false, koe = [], sidst = 0, venter = 0, forsoeg = 0, svar = Date.now(), hoert = 0, bidder = 0, tale = false, loft = 0; const dele = new Map();
  const afsted = o => ws.send(JSON.stringify(o));
  const igen = hvorfor => { if (stoppet || venter) return; if (!klar) forsoeg++; klar = false; bidder = 0; tale = false; dele.clear(); try { ws?.close(); } catch { /* lukket */ } ws = null; onTilstand('igen', hvorfor); venter = setTimeout(() => { venter = 0; forbind(); }, Math.min(10000, 1500 + forsoeg * 1000)); };
  function send({ lyd, top }) {
    const u = til24(lyd, sidst); sidst = new Int16Array(lyd).at(-1) ?? 0; afsted({ type: 'input_audio_buffer.append', audio: b64(new Uint8Array(u.buffer)) });
    // OpenAI deler ikke selv talen op. Vi sætter punktum ved en pause efter tre sekunder og senest efter tolv.
    loft = Math.max(top, loft * .98); bidder++; tale ||= top > .02; if (tale && (bidder >= 12 && top < Math.max(.008, loft * .12) || bidder >= 48)) { afsted({ type: 'input_audio_buffer.commit' }); bidder = 0; tale = false; }
  }
  async function forbind() {
    let a; try { a = await nyAdgang(); } catch (e) { return igen(e.message); } if (stoppet) return;
    let w; try { w = ws = new WebSocket(forsoeg % 2 ? a.url.split('?')[0] : a.url, ['realtime', 'openai-insecure-api-key.' + a.noegle]); } catch (e) { return igen(e.message); }
    svar = Date.now(); hoert = 0;
    w.onmessage = e => {
      if (w !== ws) return; let m; try { m = JSON.parse(e.data); } catch { return; } svar = Date.now(); hoert = 0; const t = m.type ?? '';
      if (/session\.(created|updated)$/.test(t)) { if (klar) return; klar = true; forsoeg = 0; onTilstand('lytter'); for (const b of koe.splice(0)) send(b); }
      else if (t.endsWith('input_audio_transcription.delta')) { dele.set(m.item_id, (dele.get(m.item_id) ?? '') + (m.delta ?? '')); onDel([...dele.values()].join(' ')); }
      else if (t.endsWith('input_audio_transcription.completed')) { dele.delete(m.item_id); onFast(m.transcript ?? ''); if (dele.size) onDel([...dele.values()].join(' ')); }
      else if (t.endsWith('input_audio_transcription.failed')) { const s = dele.get(m.item_id); dele.delete(m.item_id); if (s) onFast(s); }
      else if (t === 'error') { console.warn('reserven', m.error?.code, m.error?.message); if (!klar || /quota|billing|expired|auth|key/i.test(`${m.error?.code} ${m.error?.type}`)) igen(m.error?.message); } // Andre fejl gælder én besked, og forbindelsen lever.
    };
    w.onclose = e => { if (w === ws) igen(e.reason || 'Forbindelsen faldt'); };
  }
  forbind();
  return {
    lyd(lyd, top) { if (stoppet) return; if (top > .02) hoert++; if (klar && ws?.readyState === 1) send({ lyd, top }); else { koe.push({ lyd, top }); if (koe.length > 160) koe.shift(); } if (ws && hoert > 80 && Date.now() - svar > 20000) igen('Tjenesten svarer ikke'); },
    stop() { stoppet = true; clearTimeout(venter); try { ws?.close(); } catch { /* lukket */ } },
  };
}
