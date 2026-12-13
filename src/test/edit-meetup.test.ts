import {describe,it,expect} from 'vitest';
import {canEditMeetup,editMeetupSchema,validEditedDate} from '@/lib/meetups';
describe('Editar quedadas propias',()=>{
 it('solo permite editar a quien organiza',()=>{expect(canEditMeetup({organizer_id:'lili'},'lili')).toBe(true);expect(canEditMeetup({organizer_id:'lili'},'otra')).toBe(false);expect(canEditMeetup({organizer_id:null},'lili')).toBe(false);expect(canEditMeetup({organizer_id:'lili'},null)).toBe(false);});
 it('mantiene la fecha histórica pero no permite cambiarla a otra fecha pasada',()=>{const now=Date.parse('2026-12-13T12:00Z');expect(validEditedDate('2026-12-01T10:00Z','2026-12-01T10:00Z',now)).toBe(true);expect(validEditedDate('2026-12-02T10:00Z','2026-12-01T10:00Z',now)).toBe(false);expect(validEditedDate('2027-01-09T10:00Z','2026-12-01T10:00Z',now)).toBe(true);});
 it('admite editar un grupo lleno sin obligar a añadir plazas',()=>{const plan={title:'Entre pinos',sport:'trekking',starts_at:'2027-01-09T10:00Z',location:'Cercedilla',zone:'Sierra de Guadarrama',distance:10,elevation:300,pace:6,trek_pace:'moderado',duration_min:180,spots:0,car_spots:0,women_only:false,description:'',safety:'Material recomendado',route_url:''};expect(editMeetupSchema.safeParse(plan).success).toBe(true);expect(editMeetupSchema.safeParse({...plan,spots:-1}).success).toBe(false);});
});
