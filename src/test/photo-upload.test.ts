import {describe,it,expect} from 'vitest';
import {galleryPhotoError,GALLERY_PHOTO_LIMIT,preparedPhotoDimensions} from '@/lib/photo-upload';
describe('Fotos de la galería móvil',()=>{
 it('admite fotos de cámara que superan el antiguo límite de 5 MB',()=>{expect(galleryPhotoError({name:'movil.jpg',type:'image/jpeg',size:12*1024*1024})).toBeNull();});
 it('admite HEIC y HEIF de iPhone, también cuando no se indica el formato',()=>{expect(galleryPhotoError({name:'IMG.HEIC',type:'image/heic',size:4000000})).toBeNull();expect(galleryPhotoError({name:'IMG.HEIF',type:'',size:4000000})).toBeNull();});
 it('limita los originales a 25 MB',()=>{expect(galleryPhotoError({name:'foto.jpg',type:'image/jpeg',size:GALLERY_PHOTO_LIMIT})).toBeNull();expect(galleryPhotoError({name:'foto.jpg',type:'image/jpeg',size:GALLERY_PHOTO_LIMIT+1})).not.toBeNull();});
 it('rechaza archivos que no son fotos y archivos vacíos',()=>{expect(galleryPhotoError({name:'foto.svg',type:'image/svg+xml',size:100})).not.toBeNull();expect(galleryPhotoError({name:'foto.jpg',type:'image/jpeg',size:0})).not.toBeNull();});
 it('reduce sin deformar ni ampliar las fotos pequeñas',()=>{expect(preparedPhotoDimensions(6000,4000)).toEqual({width:2560,height:1707});expect(preparedPhotoDimensions(3000,6000)).toEqual({width:1280,height:2560});expect(preparedPhotoDimensions(800,600)).toEqual({width:800,height:600});});
});
