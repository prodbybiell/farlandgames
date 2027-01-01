import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Switch } from './ui/switch';

export function SiteNoticeAdmin() {
  const { profile } = useAuth();
  const qc = useQueryClient();
  const [loaded, setLoaded] = useState(false);
  const [username, setUsername] = useState('');
  const [message, setMessage] = useState('');
  const [textColor, setTextColor] = useState('#ffffff');
  const [backgroundColor, setBackgroundColor] = useState('#7c3aed');
  const [enabled, setEnabled] = useState(false);
  const current = useQuery({ queryKey: ['admin-site-notice'], queryFn: async () => {
    const { data, error } = await supabase.from('site_notices').select('*').eq('id', true).maybeSingle();
    if (error) throw error;
    return data;
  } });
  useEffect(() => {
    if (loaded || current.isPending) return;
    setUsername(profile?.username ?? '');
    setMessage(current.data?.message ?? '');
    setTextColor(current.data?.text_color ?? '#ffffff');
    setBackgroundColor(current.data?.background_color ?? '#7c3aed');
    setEnabled(current.data?.enabled ?? false);
    setLoaded(true);
  }, [loaded, current.isPending, current.data, profile?.username]);
  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc('configure_site_notice', { _username: username.trim(), _message: message.trim(), _text_color: textColor, _background_color: backgroundColor, _enabled: enabled });
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      toast.success('Aviso global salvo.');
      await Promise.all([qc.invalidateQueries({ queryKey: ['site-notice'] }), qc.invalidateQueries({ queryKey: ['admin-site-notice'] })]);
    },
    onError: error => toast.error(error.message),
  });
  return <section className="space-y-4 rounded-2xl border bg-card p-5">
    <div><h2 className="text-xl font-bold">Aviso flutuante global</h2><p className="text-sm text-muted-foreground">Aparece no canto superior e acompanha o scroll. O autor precisa ser Admin, Owner ou Content Creator.</p></div>
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2"><Label htmlFor="notice-author">Nome do autor</Label><Input id="notice-author" required maxLength={50} value={username} onChange={event => setUsername(event.target.value)} /></div>
      <div className="flex items-end gap-3 pb-2"><Switch id="notice-enabled" checked={enabled} onCheckedChange={setEnabled} /><Label htmlFor="notice-enabled">Aviso visível</Label></div>
    </div>
    <div className="space-y-2"><Label htmlFor="notice-message">Mensagem</Label><Textarea id="notice-message" required maxLength={500} rows={3} value={message} onChange={event => setMessage(event.target.value)} /></div>
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2"><Label htmlFor="notice-text-color">Cor do texto</Label><Input id="notice-text-color" type="color" value={textColor} onChange={event => setTextColor(event.target.value)} /></div>
      <div className="space-y-2"><Label htmlFor="notice-background-color">Cor do fundo</Label><Input id="notice-background-color" type="color" value={backgroundColor} onChange={event => setBackgroundColor(event.target.value)} /></div>
    </div>
    <Button disabled={save.isPending || current.isPending || !username.trim() || !message.trim()} onClick={() => save.mutate()}>{save.isPending ? 'A guardar…' : 'Salvar aviso'}</Button>
    {current.isError && <p role="alert" className="text-sm text-destructive">Não foi possível carregar o aviso.</p>}
  </section>;
}
