import { useEffect, useRef, useState } from 'react';
import { responsiveImage } from '@/lib/responsive-image';
import { Check, ImagePlus } from 'lucide-react';
import { toast } from 'sonner';
import { templateImages, type MeetupImageKey } from '@/lib/meetup-images';
import { prepareGalleryPhoto,GALLERY_PHOTO_ACCEPT } from '@/lib/photo-upload';

/** Cover choice when publishing: four templates for the activity, or a photo of your own. */
export function MeetupImagePicker({ sport, value, onChange, file, onFile, currentImage }: {
  sport: string; value: MeetupImageKey | 'custom'; onChange: (value: MeetupImageKey | 'custom') => void;
  file: File | null; onFile: (file: File) => void; currentImage?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState('');
  const [preparing,setPreparing]=useState(false);
  useEffect(() => {
    if (!file) { setPreview(''); return; }
    const url = URL.createObjectURL(file); setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return <fieldset className="meetup-image-picker wide"><legend>Imagen del plan</legend>
    <p>Elige una plantilla o una foto de tu galería de hasta 25 MB. La preparamos automáticamente.</p>
    <input ref={input} type="file" accept={GALLERY_PHOTO_ACCEPT} disabled={preparing} aria-hidden="true" tabIndex={-1} className="sr-only" onChange={async event => {
      const next = event.target.files?.[0]; event.target.value = ''; if (!next) return;
      setPreparing(true);
      try { const prepared=await prepareGalleryPhoto(next); onFile(prepared); onChange('custom'); }
      catch(error){toast.error(error instanceof Error?error.message:'No se pudo preparar la foto.');}
      finally{setPreparing(false);}
    }}/>
    <div className="meetup-image-options">
      {(file && preview) || currentImage
        ? <label className="meetup-image-option"><input type="radio" name="image_choice" value="custom" checked={value === 'custom'} onChange={() => onChange('custom')}/>
            <img {...responsiveImage(preview || currentImage, 'picker')} alt="" width={160} height={200}/>
            <span>Tu foto <button type="button" className="meetup-image-change" disabled={preparing} onClick={() => input.current?.click()}>Cambiar</button></span><Check className="image-selection-check" aria-hidden="true"/></label>
        : <button type="button" className="meetup-image-option meetup-image-upload" disabled={preparing} onClick={() => input.current?.click()}><ImagePlus aria-hidden="true"/><span>{preparing?'Preparando foto…':'Subir foto propia'}</span></button>}
      {templateImages(sport).map(image => <label key={image.key} className="meetup-image-option">
        <input type="radio" name="image_choice" value={image.key} checked={value === image.key} onChange={() => onChange(image.key)}/>
        <img {...responsiveImage(image.url, 'picker')} alt="" width={160} height={200} loading="lazy"/>
        <span>{image.label}</span><Check className="image-selection-check" aria-hidden="true"/>
      </label>)}
    </div>
  </fieldset>;
}
