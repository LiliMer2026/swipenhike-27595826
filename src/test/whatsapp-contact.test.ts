import { describe, expect, it } from 'vitest';
import { meetupSchema, whatsappGroupUrl } from '@/lib/meetups';
const plan = { title: 'Salida de prueba', sport: 'running', starts_at: '2099-01-01T10:00', location: 'Puerta del Retiro', distance: 6, elevation: 0, pace: 6, duration_min: 60, zone: 'Centro', spots: 4, car_spots: 0, women_only: false, description: '', safety: '', route_url: '' };
describe('Contacto al publicar', () => {
 it('permite publicar sin grupo para contactar posteriormente', () => {
  expect(meetupSchema.parse(plan).whatsapp_url).toBe('');
  expect(meetupSchema.parse({ ...plan, whatsapp_url: '' }).whatsapp_url).toBe('');
 });
 it('acepta enlaces pegados con espacios, barra final y parámetros de compartir', () => {
  const url = '  https://chat.whatsapp.com/Test123/?mode=ac_t  ';
  expect(meetupSchema.parse({ ...plan, whatsapp_url: url }).whatsapp_url).toBe('https://chat.whatsapp.com/Test123');
  expect(whatsappGroupUrl(url)).toBe('https://chat.whatsapp.com/Test123');
 });
 it('rechaza enlaces ajenos, inseguros o sin código de invitación', () => {
  for (const url of ['https://example.com/abc', 'http://chat.whatsapp.com/abc', 'https://chat.whatsapp.com.evil.com/abc', 'https://chat.whatsapp.com/', 'https://chat.whatsapp.com/abc/extra', 'https://user:pass@chat.whatsapp.com/abc', 'javascript:alert(1)']) {
   expect(whatsappGroupUrl(url)).toBeNull();
   expect(meetupSchema.safeParse({ ...plan, whatsapp_url: url }).success).toBe(false);
  }
 });
});
