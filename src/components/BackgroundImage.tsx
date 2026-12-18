import { useEffect, useState, type ImgHTMLAttributes } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';

// Read with the current session, not a transferable signed URL. Blob URLs are
// local to this browser and released when the image or account changes.
export function BackgroundImage({ path, ...props }: Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & { path: string }) {
  const { user, role, activeBan } = useAuth();
  const key = `${path}:${user?.id ?? ''}:${role}:${activeBan?.id ?? ''}`;
  const [image, setImage] = useState<{ key: string; url: string } | null>(null);
  useEffect(() => {
    let disposed = false;
    let url: string | undefined;
    setImage(null);
    void supabase.storage.from('site-backgrounds').download(path, {}, { cache: 'no-store' }).then(({ data, error }) => {
      if (disposed || error || !data) return;
      url = URL.createObjectURL(data);
      setImage({ key, url });
    }).catch(() => { /* Denied or unavailable images remain hidden. */ });
    return () => {
      disposed = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [path, key]);
  if (!image || image.key !== key) return <span aria-hidden="true" className={props.className} />;
  return <img {...props} src={image.url} />;
}