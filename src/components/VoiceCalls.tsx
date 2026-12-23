import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Phone, PhoneOff, Mic, MicOff, Volume2, VolumeX, GripHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { signAvatarUrl } from '@/lib/roles';
import { VOICE_STUN, isRingingCall, formatCallTime, clampCallPanel } from '@/lib/voice-call';
import type { Database, Json } from '@/integrations/supabase/types';
import { Button } from './ui/button';
import { UserAvatar } from './RoleBadge';

type Call = Database['public']['Tables']['voice_calls']['Row'];
type Signal = Database['public']['Tables']['voice_signals']['Row'];
const VoiceContext = createContext({ start: async (_id: string) => {}, busy: false });
export function CallButton({ friendId }: { friendId: string }) {
  const voice = useContext(VoiceContext);
  return <Button type="button" variant="outline" size="icon" aria-label="Ligar por voz" title="Ligar por voz" disabled={voice.busy} onClick={() => void voice.start(friendId)}><Phone className="h-4 w-4" /></Button>;
}

export function VoiceCallsProvider({ children }: { children: ReactNode }) {
  const { user, activeBan } = useAuth();
  const [call, setCall] = useState<Call | null>(null);
  const callRef = useRef<Call | null>(null);
  const [busy, setBusy] = useState(false);
  const [peerName, setPeerName] = useState('Amigo');
  const [avatar, setAvatar] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [deafened, setDeafened] = useState(false);
  const [connected, setConnected] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [speaking, setSpeaking] = useState({ local: false, remote: false });
  const [position, setPosition] = useState({ x: 12, y: 90 });
  const peer = useRef<RTCPeerConnection | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const contexts = useRef<AudioContext[]>([]);
  const analyses = useRef<{ analyser: AnalyserNode; local: boolean }[]>([]);
  const pendingIce = useRef<RTCIceCandidateInit[]>([]);
  const seen = useRef(new Set<string>());
  const started = useRef<string | null>(null);
  const serial = useRef(Promise.resolve());
  const generation = useRef(0);
  const cleanup = () => {
    generation.current++;
    peer.current?.close(); peer.current = null;
    stream.current?.getTracks().forEach(t => t.stop()); stream.current = null;
    if (audio.current) { audio.current.pause(); audio.current.srcObject = null; }
    contexts.current.forEach(c => void c.close()); contexts.current = []; analyses.current = [];
    started.current = null; pendingIce.current = []; seen.current.clear();
    setConnected(false); setMuted(false); setDeafened(false); setSpeaking({ local: false, remote: false });
  };
  const update = (next: Call | null) => { callRef.current = next; setCall(next); };
  const finish = async (action = 'end') => {
    const current = callRef.current;
    cleanup(); update(null);
    if (current) { const { error } = await supabase.rpc('respond_voice_call', { _call_id: current.id, _action: action }); if (error) toast.error('Não foi possível confirmar o fim da chamada.'); }
  };
  const handlers = useRef({ receiveCall: (_c: Call) => {}, receiveSignal: (_s: Signal) => {} });
  handlers.current.receiveCall = c => {
    const current = callRef.current;
    if (current && current.id !== c.id) return;
    if (c.status === 'active' || isRingingCall(c)) update(c);
    else if (current?.id === c.id) { cleanup(); update(null); }
  };
  const send = async (id: string, kind: string, payload: object) => {
    const { error } = await supabase.rpc('send_voice_signal', { _call_id: id, _kind: kind, _payload: JSON.parse(JSON.stringify(payload)) as Json });
    if (error) throw error;
  };
  handlers.current.receiveSignal = signal => {
    if (signal.call_id !== callRef.current?.id || seen.current.has(signal.id)) return;
    seen.current.add(signal.id);
    serial.current = serial.current.then(async () => {
      const pc = peer.current;
      if (!pc || signal.call_id !== callRef.current?.id) { seen.current.delete(signal.id); return; }
      if (signal.kind === 'ice') {
        const ice = signal.payload as RTCIceCandidateInit;
        if (pc.remoteDescription) await pc.addIceCandidate(ice); else pendingIce.current.push(ice);
      } else {
        const description = signal.payload as unknown as RTCSessionDescriptionInit;
        if (description.type !== 'offer' && description.type !== 'answer') return;
        await pc.setRemoteDescription(description);
        for (const ice of pendingIce.current.splice(0)) await pc.addIceCandidate(ice);
        if (signal.kind === 'offer') { const answer = await pc.createAnswer(); await pc.setLocalDescription(answer); await send(signal.call_id, 'answer', answer); }
      }
    }).catch(() => { toast.error('A ligação de voz falhou. Tenta outra rede.'); void finish(); });
  };
  useEffect(() => {
    if (!user || activeBan) { cleanup(); update(null); return; }
    const ch = supabase.channel(`voice-inbox-${user.id}-${crypto.randomUUID()}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'voice_calls', filter: `recipient_id=eq.${user.id}` }, p => handlers.current.receiveCall(p.new as Call))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'voice_calls', filter: `recipient_id=eq.${user.id}` }, p => handlers.current.receiveCall(p.new as Call))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'voice_calls', filter: `caller_id=eq.${user.id}` }, p => handlers.current.receiveCall(p.new as Call))
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'voice_signals', filter: `recipient_id=eq.${user.id}` }, p => handlers.current.receiveSignal(p.new as Signal))
      .subscribe(status => { if (status === 'SUBSCRIBED') void supabase.from('voice_calls').select('*').or(`caller_id.eq.${user.id},recipient_id.eq.${user.id}`).in('status', ['ringing', 'active']).gte('created_at', new Date(Date.now() - 4 * 3600000).toISOString()).order('created_at', { ascending: false }).limit(1).then(r => { if (r.data?.[0]) handlers.current.receiveCall(r.data[0]); }); });
    return () => { cleanup(); void supabase.removeChannel(ch); };
  }, [user?.id, !!activeBan]);
  useEffect(() => {
    if (!call || !user) return;
    let cancelled = false;
    const id = call.caller_id === user.id ? call.recipient_id : call.caller_id;
    void supabase.from('profiles').select('username,avatar_path').eq('user_id', id).maybeSingle().then(async r => {
      const url = r.data?.avatar_path ? await signAvatarUrl(r.data.avatar_path) : null;
      if (!cancelled) { setPeerName(r.data?.username ?? 'Amigo'); setAvatar(url); }
    });
    return () => { cancelled = true; };
  }, [call?.id, user?.id]);
  useEffect(() => {
    if (!call || call.status !== 'ringing') return;
    const timer = setTimeout(() => void finish(), Math.max(0, 45000 - (Date.now() - Date.parse(call.created_at))));
    let ring: AudioContext | null = null;
    const sound = () => { try { ring ??= new AudioContext(); const o = ring.createOscillator(), g = ring.createGain(); o.connect(g); g.connect(ring.destination); o.frequency.value = 520; g.gain.value = .045; o.start(); o.stop(ring.currentTime + .25); } catch { /* browser may require a gesture */ } };
    if (call.recipient_id === user?.id) sound();
    const interval = setInterval(() => { if (call.recipient_id === user?.id) sound(); }, 2200);
    return () => { clearTimeout(timer); clearInterval(interval); if (ring) void ring.close(); };
  }, [call?.id, call?.status]);
  useEffect(() => {
    if (!call || call.status !== 'active' || !user || started.current === call.id) return;
    started.current = call.id;
    const epoch = generation.current;
    const measure = (media: MediaStream, local: boolean) => { const ctx = new AudioContext(); const analyser = ctx.createAnalyser(); analyser.fftSize = 256; ctx.createMediaStreamSource(media).connect(analyser); contexts.current.push(ctx); analyses.current.push({ analyser, local }); };
    void (async () => {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Microfone indisponível. Usa HTTPS e permite acesso ao microfone.');
      const media = stream.current ?? await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      if (epoch !== generation.current) { media.getTracks().forEach(t => t.stop()); return; }
      stream.current = media;
      const pc = new RTCPeerConnection({ iceServers: [{ urls: VOICE_STUN }] }); peer.current = pc;
      media.getTracks().forEach(t => pc.addTrack(t, media)); measure(media, true);
      pc.onicecandidate = e => { if (e.candidate) void send(call.id, 'ice', e.candidate.toJSON()).catch(() => void finish()); };
      pc.ontrack = e => { const remote = e.streams[0] ?? new MediaStream([e.track]); if (audio.current) { audio.current.srcObject = remote; void audio.current.play().catch(() => toast.info('Clica no controlo de áudio para ouvir a chamada.')); } measure(remote, false); };
      pc.onconnectionstatechange = () => { setConnected(pc.connectionState === 'connected'); if (pc.connectionState === 'failed') { toast.error('Não foi possível ligar nesta rede. Sem servidor TURN, algumas redes bloqueiam chamadas.'); void finish(); } };
      const signals = await supabase.from('voice_signals').select('*').eq('call_id', call.id).eq('recipient_id', user.id).order('created_at').order('id');
      signals.data?.forEach(s => handlers.current.receiveSignal(s));
      if (call.caller_id === user.id) { const offer = await pc.createOffer(); await pc.setLocalDescription(offer); await send(call.id, 'offer', offer); }
    })().catch(e => { toast.error(e instanceof Error ? e.message : 'Permite acesso ao microfone para ligar.'); void finish(); });
    const fail = setTimeout(() => { if (peer.current?.connectionState !== 'connected') { toast.error('A chamada não conseguiu ligar. Tenta outra rede.'); void finish(); } }, 35000);
    return () => clearTimeout(fail);
  }, [call?.id, call?.status, user?.id]);
  useEffect(() => {
    if (call?.status !== 'active') return;
    const timer = setInterval(() => {
      setSeconds(Math.max(0, (Date.now() - Date.parse(call.answered_at ?? call.created_at)) / 1000));
      const state = { local: false, remote: false };
      for (const entry of analyses.current) { const data = new Uint8Array(entry.analyser.fftSize); entry.analyser.getByteTimeDomainData(data); const talking = data.some(v => Math.abs(v - 128) > 12); if (entry.local) state.local = talking && !muted; else state.remote = talking; }
      setSpeaking(state);
    }, 250);
    return () => clearInterval(timer);
  }, [call?.status, muted]);
  const start = async (friendId: string) => {
    if (!user || callRef.current || busy) return;
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc('start_voice_call', { _friend_id: friendId }); if (error || !data) throw error;
      const result = await supabase.from('voice_calls').select('*').eq('id', data).single(); if (result.error) throw result.error; update(result.data);
    } catch { toast.error('Não foi possível ligar. O amigo pode estar ocupado ou indisponível.'); } finally { setBusy(false); }
  };
  const accept = async () => {
    if (!call || busy) return; setBusy(true);
    const epoch = generation.current;
    try {
      const media = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      if (epoch !== generation.current) { media.getTracks().forEach(t => t.stop()); return; }
      stream.current = media;
      const result = await supabase.rpc('respond_voice_call', { _call_id: call.id, _action: 'accept' }); if (result.error) throw result.error;
      const next = await supabase.from('voice_calls').select('*').eq('id', call.id).single(); if (next.error) throw next.error; handlers.current.receiveCall(next.data);
    } catch { toast.error('Não foi possível aceitar. Permite acesso ao microfone.'); void finish('decline'); } finally { setBusy(false); }
  };
  return <VoiceContext.Provider value={{ start, busy: busy || !!call }}>
    {children}<audio ref={audio} autoPlay playsInline />
    {call && <div role="region" aria-label="Chamada de voz" className="fixed w-[min(320px,calc(100vw-16px))] rounded-2xl border bg-card p-4 text-card-foreground shadow-xl" style={{ left: position.x, top: position.y, zIndex: 2147483000 }}>
      <div className="mb-2 flex cursor-grab touch-none items-center justify-between" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.dataset['dx'] = String(e.clientX - position.x); e.currentTarget.dataset['dy'] = String(e.clientY - position.y); }} onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) setPosition(clampCallPanel(e.clientX - Number(e.currentTarget.dataset['dx']), e.clientY - Number(e.currentTarget.dataset['dy']), window.innerWidth, window.innerHeight)); }} onPointerUp={e => e.currentTarget.releasePointerCapture(e.pointerId)}><span className="text-xs text-muted-foreground">{call.status === 'ringing' ? call.recipient_id === user?.id ? 'Chamada a receber' : 'A chamar…' : connected ? `Em chamada · ${formatCallTime(seconds)}` : 'A ligar…'}</span><GripHorizontal className="h-4 w-4" /></div>
      <div className="flex items-center gap-3"><div className={speaking.remote ? 'rounded-full ring-4 ring-primary' : ''}><UserAvatar username={peerName} avatarUrl={avatar} /></div><strong className="min-w-0 flex-1 truncate">{peerName}</strong>{speaking.local && <span className="text-xs text-primary">A falar</span>}</div>
      <div className="mt-3 flex gap-2">{call.status === 'ringing' && call.recipient_id === user?.id ? <><Button disabled={busy} onClick={() => void accept()}><Phone />Aceitar</Button><Button variant="destructive" onClick={() => void finish('decline')}>Recusar</Button></> : call.status === 'active' ? <><Button size="icon" variant={muted ? 'destructive' : 'outline'} aria-label={muted ? 'Ativar microfone' : 'Mutar microfone'} onClick={() => { stream.current?.getAudioTracks().forEach(t => { t.enabled = muted; }); setMuted(!muted); }}>{muted ? <MicOff /> : <Mic />}</Button><Button size="icon" variant={deafened ? 'destructive' : 'outline'} aria-label={deafened ? 'Ativar áudio' : 'Desativar áudio'} onClick={() => { if (audio.current) { audio.current.muted = !deafened; void audio.current.play().catch(() => {}); } setDeafened(!deafened); }}>{deafened ? <VolumeX /> : <Volume2 />}</Button></> : null}<Button size="icon" variant="destructive" aria-label="Desligar chamada" onClick={() => void finish()}><PhoneOff /></Button></div>
    </div>}
  </VoiceContext.Provider>;
}
