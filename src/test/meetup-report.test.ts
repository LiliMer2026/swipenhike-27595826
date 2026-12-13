import {describe,it,expect} from 'vitest';
import {canReportMeetup} from '@/lib/meetups';
describe('Reportar una quedada',()=>{
 it('no muestra reportar a quien organiza su propio plan',()=>{expect(canReportMeetup({organizer_id:'lili'},'lili')).toBe(false);});
 it('permite reportar un plan ajeno con sesión',()=>{expect(canReportMeetup({organizer_id:'otra'},'lili')).toBe(true);expect(canReportMeetup({organizer_id:null},'lili')).toBe(true);});
 it('no muestra reportar sin sesión',()=>{expect(canReportMeetup({organizer_id:'otra'},null)).toBe(false);});
});
