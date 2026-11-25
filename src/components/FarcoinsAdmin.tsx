import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Coins, Search, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { usePrefs } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

export function FarcoinsAdmin() {
  const { t } = usePrefs(); const qc = useQueryClient();
  const [email, setEmail] = useState('');
  const [selected, setSelected] = useState<{ email: string; balance: number } | null>(null);
  const [amount, setAmount] = useState('0'); const [mode, setMode] = useState('set'); const [busy, setBusy] = useState(false);
  const lookup = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setSelected(null);
    try { const { data, error } = await supabase.rpc('admin_get_farcoins', { _email: email.trim() }); if (error) throw error; const row = data?.[0]; if (!row) toast.error(t('userNotFound')); else { setSelected(row); setAmount(String(row.balance)); } }
    catch (error) { toast.error((error as Error).message); } finally { setBusy(false); }
  };
  const adjust = async (e: React.FormEvent) => {
    e.preventDefault(); if (!selected) return; setBusy(true);
    try { const { data, error } = await supabase.rpc('admin_adjust_farcoins', { _email: selected.email, _amount: Number(amount), _set: mode === 'set' }); if (error) throw error; setSelected({ ...selected, balance: data }); await qc.invalidateQueries({ queryKey: ['farcoins'] }); toast.success(t('saved')); }
    catch (error) { toast.error((error as Error).message); } finally { setBusy(false); }
  };
  return <section className="space-y-4 border-b pb-6"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-xl font-bold"><Coins />{t('manageCoins')}</h2><Button disabled={busy} onClick={async () => {
    if (!confirm(t('publishUpdateConfirm'))) return; setBusy(true);
    try { const { data, error } = await supabase.rpc('publish_pending_update'); if (error) throw error; await qc.invalidateQueries(); toast.success(data ? `${data} ${t('publishedCount')}` : t('nothingQueued')); }
    catch (error) { toast.error((error as Error).message); } finally { setBusy(false); }
  }}><Upload />{t('publishUpdate')}</Button></div>
    <form onSubmit={lookup} className="max-w-lg space-y-2"><Label htmlFor="coins-email">{t('userEmail')}</Label><div className="flex gap-2"><Input id="coins-email" type="email" required value={email} onChange={e => { setEmail(e.target.value); setSelected(null); }} /><Button type="submit" disabled={busy}><Search />{t('find')}</Button></div></form>
    {selected && <form onSubmit={adjust} className="max-w-lg space-y-3"><p className="break-all text-sm">{selected.email} · {t('currentBalance')}: <strong>{selected.balance} Farcoins</strong></p><Tabs value={mode} onValueChange={v => { setMode(v); setAmount(v === 'set' ? String(selected.balance) : '0'); }}><TabsList className="h-auto flex-wrap"><TabsTrigger value="set">{t('setBalance')}</TabsTrigger><TabsTrigger value="adjust">{t('addRemove')}</TabsTrigger></TabsList></Tabs><Label htmlFor="coins-amount">{t('amount')}</Label><div className="flex gap-2"><Input id="coins-amount" type="number" step="1" min={mode === 'set' ? 0 : -2147483647} max={2147483647} required value={amount} onChange={e => setAmount(e.target.value)} /><Button type="submit" disabled={busy}>{t('save')}</Button></div></form>}
  </section>;
}