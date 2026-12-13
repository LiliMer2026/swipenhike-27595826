import { useEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Camera } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { saveProfilePhoto } from '@/lib/meetups.functions';
import { profilePhotoError } from '@/lib/profile-photos';

export function ProfilePhoto({ userId, path, name, onSaved }: { userId: string; path: string | null; name: string; onSaved: () => Promise<void> }) {
  const input = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const save = useServerFn(saveProfilePhoto);
  const mutation = useMutation({ mutationFn: save });
  useEffect(() => {
    let active = true; setUrl('');
    if (path) void supabase.storage.from('profile-photos').createSignedUrl(path, 3600).then(({ data }) => { if (active) setUrl(data?.signedUrl ?? ''); });
    return () => { active = false; };
  }, [path]);
  return <div className="profile-photo-control"><span className="avatar">{url ? <img src={url} alt={`Foto de perfil de ${name}`} width={80} height={80}/> : name.slice(0,1)}</span>
    <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Elegir foto de perfil" className="sr-only" onChange={async event => {
      const file = event.target.files?.[0]; event.target.value = ''; if (!file || uploading) return;
      const error = profilePhotoError(file); if (error) { toast.error(error); return; }
      setUploading(true); const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
      const next = `${userId}/${crypto.randomUUID()}.${ext}`;
      let committed = false;
      try {
        const { error: uploadError } = await supabase.storage.from('profile-photos').upload(next, file, { contentType: file.type, upsert: false });
        if (uploadError) throw new Error('No se pudo subir la foto. Inténtalo de nuevo.');
        await mutation.mutateAsync({ data: { path: next } }); committed = true;
        await onSaved();
        if (path) await supabase.storage.from('profile-photos').remove([path]);
        toast.success('Tu foto de perfil está guardada.');
      } catch (error) { if (!committed) await supabase.storage.from('profile-photos').remove([next]); toast.error(error instanceof Error ? error.message : 'No se pudo guardar la foto.'); }
      finally { setUploading(false); }
    }}/>
    <Button type="button" variant="outline" size="sm" disabled={uploading} onClick={() => input.current?.click()}><Camera/>{uploading ? 'Subiendo foto…' : path ? 'Cambiar foto de perfil' : 'Añadir foto de perfil'}</Button>
  </div>;
}