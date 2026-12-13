import { describe,it,expect } from 'vitest';
import {canJoin,meetupSchema,profileSchema} from '@/lib/meetups';
describe('Reglas de participación',()=>{
it('solo cuentas mujer pueden unirse a planes solo mujeres',()=>{expect(canJoin(true,'mujer')).toBe(true);expect(canJoin(true,'hombre')).toBe(false);expect(canJoin(true,'otro')).toBe(false);});
it('requiere mayoría de edad y condiciones',()=>{const p={name:'Lili',gender:'mujer',pace:6,last_km:10,last_elevation:300,bio:'',adult:true,terms:true};expect(profileSchema.safeParse(p).success).toBe(true);expect(profileSchema.safeParse({...p,adult:false}).success).toBe(false);expect(profileSchema.safeParse({...p,terms:false}).success).toBe(false);});
it('rechaza fechas pasadas',()=>{const m={title:'Ruta de prueba',sport:'running',starts_at:'2020-01-01T10:00',location:'Puerta del Retiro',distance:6,elevation:0,pace:6,duration_min:45,zone:'Centro',spots:4,car_spots:0,women_only:false,description:'',safety:'',route_url:'',whatsapp_url:'https://chat.whatsapp.com/Abc123'};expect(meetupSchema.safeParse({...m,starts_at:'2099-01-01T10:00'}).success).toBe(true);expect(meetupSchema.safeParse(m).success).toBe(false);});
it('no permite enlaces ajenos a grupos WhatsApp',()=>{const m={title:'Ruta de prueba',sport:'running',starts_at:'2099-01-01T10:00',location:'Puerta del Retiro',distance:6,elevation:0,pace:6,duration_min:45,zone:'Centro',spots:4,car_spots:0,women_only:false,description:'',safety:'',route_url:'',whatsapp_url:'https://example.com/Abc123'};expect(meetupSchema.safeParse(m).success).toBe(false);});
});
