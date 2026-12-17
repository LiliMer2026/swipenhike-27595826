import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { PlanContact } from '@/components/plan-contact';

const state = vi.hoisted(() => ({ user: null as null | { id: string }, data: null as null | string, isError: false }));
vi.mock('@/components/ritmo-session', () => ({ useRitmoSession: () => ({ user: state.user }) }));
vi.mock('@tanstack/react-query', () => ({ useQuery: () => ({ data: state.data, isError: state.isError }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
afterEach(() => { cleanup(); state.user = null; state.data = null; state.isError = false; });

it('no expone un enlace privado sin sesión incluso si queda en caché', () => {
  state.data = 'https://chat.whatsapp.com/Private123';
  render(<PlanContact meetupId="plan"/>);
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
});
it('abre el enlace real devuelto bajo las políticas de la cuenta', () => {
  state.user = { id: 'accepted' }; state.data = 'https://chat.whatsapp.com/Private123';
  render(<PlanContact meetupId="plan"/>);
  expect(screen.getByRole('link', { name: 'Abrir grupo de WhatsApp' })).toHaveAttribute('href', state.data);
});
it('no muestra ni siquiera el enlace inventado antes de ser aceptado', () => {
  render(<PlanContact meetupId="plan" demo/>);
  expect(screen.queryByText('https://chat.whatsapp.com/EjemploTroop')).not.toBeInTheDocument();
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
});
it('no abre una dirección ajena a grupos de WhatsApp', () => {
  state.user = { id: 'accepted' }; state.data = 'https://example.com';
  render(<PlanContact meetupId="plan"/>);
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
});
it.each(['pendiente', 'espera', 'rechazada', 'cancelada'])('no muestra grupo cuando la política no permite leerlo: %s', status => {
  state.user = { id: status };
  render(<PlanContact meetupId="plan" demo/>);
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
  expect(screen.queryByText("https://chat.whatsapp.com/EjemploTroop")).not.toBeInTheDocument();
});
