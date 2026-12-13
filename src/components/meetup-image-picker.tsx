import { Check } from 'lucide-react';
import { meetupImages, type MEETUP_IMAGE_KEYS } from '@/lib/meetup-images';

export function MeetupImagePicker({ value, onChange }: {
  value: typeof MEETUP_IMAGE_KEYS[number];
  onChange: (value: typeof MEETUP_IMAGE_KEYS[number]) => void;
}) {
  return <fieldset className="meetup-image-picker wide"><legend>Imagen del plan</legend>
    <p>Elige una de estas fotos para la portada de tu quedada.</p>
    <div className="meetup-image-options">{meetupImages.map(image => <label key={image.key} className="meetup-image-option">
      <input type="radio" name="image_key" value={image.key} checked={value === image.key} onChange={() => onChange(image.key)}/>
      <img src={image.url} alt="" width={160} height={200} loading="lazy"/>
      <span>{image.label}</span><Check className="image-selection-check" aria-hidden="true"/>
    </label>)}</div>
  </fieldset>;
}