import { useEffect, useRef, useState } from 'react';
import { Check, ImagePlus } from 'lucide-react';
import { toast } from 'sonner';
import { templateImages, type MeetupImageKey } from '@/lib/meetup-images';
import { profilePhotoError } from '@/lib/profile-photos';

/** Cover choice when publishing: four templates for the activity, or a photo of your own. */
export function MeetupImagePicker({ sport, value, onChange, file, onFile, currentImage }: {
  sport: string; value: MeetupImageKey | 'custom'; onChange: (value: MeetupImageKey | 'custom') => void;
  file: File | null; onFile: (file: File) => void; currentImage?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState('');
  useEffect(() => {
    if (!file) { setPreview(''); return; }
    const url = URL.createObjectURL(file); setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return <fieldset className="meetup-image-picker wide"><legend>Imagen del plan</legend>
    <p>Elige una plantilla o sube una foto tuya (JPG, PNG o WebP, hasta 5 MB).</p>
    <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" aria-hidden="true" tabIndex={-1} className="sr-only" onChange={event => {
      const next = event.target.files?.[0]; event.target.value = ''; if (!next) return;
      const error = profilePhotoError(next); if (error) { toast.error(error); return; }
      onFile(next); onChange('custom');
    }}/>
    <div className="meetup-image-options">
      {(file && preview) || currentImage
        ? <label className="meetup-image-option"><input type="radio" name="image_choice" value="custom" checked={value === 'custom'} onChange={() => onChange('custom')}/>
            <img src={preview || currentImage} alt="" width={160} height={200}/>
            <span>Tu foto <button type="button" className="meetup-image-change" onClick={() => input.current?.click()}>Cambiar</button></span><Check className="image-selection-check" aria-hidden="true"/></label>
        : <button type="button" className="meetup-image-option meetup-image-upload" onClick={() => input.current?.click()}><ImagePlus aria-hidden="true"/><span>Subir foto propia</span></button>}
      {templateImages(sport).map(image => <label key={image.key} className="meetup-image-option">
        <input type="radio" name="image_choice" value={image.key} checked={value === image.key} onChange={() => onChange(image.key)}/>
        <img src={image.url} alt="" width={160} height={200} loading="lazy"/>
        <span>{image.label}</span><Check className="image-selection-check" aria-hidden="true"/>
      </label>)}
    </div>
  </fieldset>;
}
