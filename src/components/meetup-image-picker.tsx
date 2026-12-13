import { Check } from 'lucide-react';
import { meetupImages, type MeetupImageKey } from '@/lib/meetup-images';

export function MeetupImagePicker({ value, onChange, images = meetupImages }: {
  value: MeetupImageKey; onChange: (value: MeetupImageKey) => void;
  images?: readonly (typeof meetupImages)[number][];
}) {
  return <fieldset className="meetup-image-picker wide"><legend>Imagen del plan</legend>
    <p>Elige la portada de tu quedada. Mientras queden fotos libres, se ocultan las que ya usa otro plan.</p>
    <div className="meetup-image-options">{images.map(image => <label key={image.key} className="meetup-image-option">
      <input type="radio" name="image_key" value={image.key} checked={value === image.key} onChange={() => onChange(image.key)}/>
      <img src={image.url} alt="" width={160} height={200} loading="lazy"/>
      <span>{image.label}</span><Check className="image-selection-check" aria-hidden="true"/>
    </label>)}</div>
  </fieldset>;
}
