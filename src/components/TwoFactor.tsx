import { useEffect, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';

export function TwoFactorSettings() {
 const [enrollment,setEnrollment]=useState<{id:string;qr:string;secret:string}|null>(null);
 const [code,setCode]=useState(''); const [busy,setBusy]=useState(false);
 const factors=useQuery({queryKey:['mfa-factors'],queryFn:async()=>{const {data,error}=await supabase.auth.mfa.listFactors();if(error)throw error;return data.totp;}});
 const activate=async()=>{setBusy(true);try{const {data,error}=await supabase.auth.mfa.enroll({factorType:'totp',friendlyName:`FarlandGames ${Date.now()}`});if(error)throw error;setEnrollment({id:data.id,qr:data.totp.qr_code,secret:data.totp.secret});}catch{toast.error('Não foi possível iniciar a proteção de duas etapas.');}finally{setBusy(false);}};
 const verify=async(e:React.FormEvent)=>{e.preventDefault();if(!enrollment)return;setBusy(true);try{const {error}=await supabase.auth.mfa.challengeAndVerify({factorId:enrollment.id,code});if(error)throw error;setEnrollment(null);setCode('');await factors.refetch();toast.success('Verificação de duas etapas ativada.');}catch{toast.error('Código inválido. Verifique o aplicativo autenticador.');}finally{setBusy(false);}};
 const remove=async(id:string)=>{if(!confirm('Desativar a proteção de duas etapas?'))return;setBusy(true);const {error}=await supabase.auth.mfa.unenroll({factorId:id});if(error)toast.error('Confirme a segunda etapa antes de desativar.');else await factors.refetch();setBusy(false);};
 return <section className="space-y-4 rounded-2xl bg-card p-6 ring-1 ring-border"><h2 className="text-lg font-bold">Verificação de duas etapas</h2><p className="text-sm text-muted-foreground">Proteja a conta com um aplicativo autenticador. Guarde a chave num local seguro; será necessário um código ao entrar.</p>{factors.isError?<p role="alert">Não foi possível consultar a proteção. <Button onClick={()=>void factors.refetch()}>Tentar novamente</Button></p>:factors.isPending?<p>Carregando…</p>:factors.data.some(f=>f.status==='verified')?factors.data.filter(f=>f.status==='verified').map(f=><div key={f.id} className="flex items-center justify-between"><p>Proteção ativa</p><Button variant="outline" disabled={busy} onClick={()=>void remove(f.id)}>Desativar duas etapas</Button></div>):!enrollment?<Button disabled={busy} onClick={()=>void activate()}>Ativar duas etapas</Button>:null}
 {enrollment&&<form onSubmit={verify} className="space-y-3"><img alt="Código QR para o aplicativo autenticador" src={enrollment.qr.startsWith('data:')?enrollment.qr:`data:image/svg+xml;charset=utf-8,${encodeURIComponent(enrollment.qr)}`} width={200} height={200}/><p className="break-all text-sm">Chave de configuração: {enrollment.secret}</p><Label htmlFor="mfa-enroll-code">Código de 6 dígitos</Label><Input id="mfa-enroll-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required maxLength={6} value={code} onChange={e=>setCode(e.target.value)}/><Button disabled={busy}>Confirmar ativação</Button></form>}</section>;
}

export function TwoFactorGate({children}:{children:ReactNode}) {
 const {user,ready,refreshAuth,signOut}=useAuth();const qc=useQueryClient();const [code,setCode]=useState('');const [busy,setBusy]=useState(false);
 const assurance=useQuery({queryKey:['mfa-assurance',user?.id],enabled:ready&&!!user,queryFn:async()=>{const {data,error}=await supabase.auth.mfa.getAuthenticatorAssuranceLevel();if(error)throw error;return data;}});
 useEffect(()=>{const {data}=supabase.auth.onAuthStateChange(event=>{if(event==='MFA_CHALLENGE_VERIFIED')void assurance.refetch();});return()=>data.subscription.unsubscribe();},[user?.id]);
 const confirm=async(e:React.FormEvent)=>{e.preventDefault();setBusy(true);try{const {data,error}=await supabase.auth.mfa.listFactors();if(error)throw error;const factor=data.totp.find(f=>f.status==='verified');if(!factor)throw new Error();const result=await supabase.auth.mfa.challengeAndVerify({factorId:factor.id,code});if(result.error)throw result.error;setCode('');await assurance.refetch();await refreshAuth();await qc.invalidateQueries();}catch{toast.error('Não foi possível confirmar o código de segurança.');}finally{setBusy(false);}};
 if(!user)return children;
 if(assurance.isPending)return <p className="p-8">Verificando segurança da conta…</p>;
 if(assurance.isError)return <div className="p-8"><p role="alert">Não foi possível verificar a segurança.</p><Button onClick={()=>void assurance.refetch()}>Tentar novamente</Button><Button variant="outline" onClick={()=>void signOut()}>Sair</Button></div>;
 if(assurance.data?.nextLevel==='aal2'&&assurance.data.currentLevel!=='aal2')return <form onSubmit={confirm} className="mx-auto my-12 max-w-md space-y-4 rounded-xl border bg-card p-6"><h1 className="text-xl font-bold">Confirme a segunda etapa</h1><Label htmlFor="mfa-login-code">Código do aplicativo autenticador</Label><Input id="mfa-login-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required maxLength={6} value={code} onChange={e=>setCode(e.target.value)}/><Button disabled={busy}>Verificar código</Button><Button type="button" variant="outline" onClick={()=>void signOut()}>Sair</Button></form>;
 return children;
}
