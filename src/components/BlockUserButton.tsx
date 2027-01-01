import { Ban, Undo2 } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { Button } from './ui/button';

export function BlockUserButton({ blockedId, username }: { blockedId: string; username?: string }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const current = useQuery({
    queryKey: ['user-block', user?.id, blockedId],
    enabled: !!user && user.id !== blockedId,
    queryFn: async () => {
      const { data, error } = await supabase.from('user_blocks').select('blocked_id').eq('blocked_id', blockedId).maybeSingle();
      if (error) throw error;
      return !!data;
    },
  });
  const change = useMutation({
    mutationFn: async (blocked: boolean) => {
      const { error } = await supabase.rpc('set_user_block', { _blocked_id: blockedId, _blocked: blocked });
      if (error) throw new Error(error.message);
      return blocked;
    },
    onSuccess: async blocked => {
      toast.success(blocked ? `${username ?? 'Utilizador'} bloqueado.` : `${username ?? 'Utilizador'} desbloqueado.`);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['user-block'] }),
        qc.invalidateQueries({ queryKey: ['friendships'] }),
        qc.invalidateQueries({ queryKey: ['friend_messages'] }),
        qc.invalidateQueries({ queryKey: ['game_invites'] }),
      ]);
    },
    onError: error => toast.error(error.message),
  });
  if (!user || user.id === blockedId) return null;
  const blocked = !!current.data;
  return <Button type="button" size="sm" variant={blocked ? 'outline' : 'ghost'} disabled={current.isPending || change.isPending} onClick={() => change.mutate(!blocked)}>
    {blocked ? <Undo2 /> : <Ban />}{blocked ? 'Desbloquear' : 'Bloquear'}
  </Button>;
}
