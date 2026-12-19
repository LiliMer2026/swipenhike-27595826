import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ otp: vi.fn(), navigate: vi.fn(), error: vi.fn() }));
vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (config: object) => ({ ...config, useSearch: () => ({ redirect: '/perfil#resume' }) }),
  useNavigate: () => state.navigate, useHydrated: () => true,
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));
vi.mock('@/components/ritmo-session', () => ({ useRitmoSession: () => ({ user: null }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth: { signInWithOtp: state.otp } } }));
vi.mock('@/integrations/lovable', () => ({ lovable: { auth: {} } }));
vi.mock('sonner', () => ({ toast: { error: state.error } }));
import { Route } from '@/routes/auth';
Element.prototype.scrollIntoView = vi.fn();
afterEach(() => { cleanup(); vi.clearAllMocks(); });
const Auth = (Route as unknown as { component: () => React.ReactNode }).component;
it('iniciar sesión por email no registra una cuenta nueva y conserva la pantalla de retorno', async () => {
  state.otp.mockResolvedValue({ error: null });
  render(<Auth/>);
  fireEvent.click(screen.getByRole('button', { name: 'Ya tengo cuenta · Iniciar sesión' }));
  fireEvent.change(screen.getByLabelText('Tu email'), { target: { value: 'existing@example.com' } });
  fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión con email' }));
  await waitFor(() => expect(state.otp).toHaveBeenCalledWith({ email: 'existing@example.com', options: { shouldCreateUser: false, emailRedirectTo: expect.stringContaining('redirect=%2Fperfil%23resume') } }));
  expect(await screen.findByText(/Ábrelo para iniciar sesión en tu cuenta de troop/)).toBeInTheDocument();
});
it('registrarme conserva la creación de cuenta por enlace', async () => {
  state.otp.mockResolvedValue({ error: null });
  render(<Auth/>);
  fireEvent.change(screen.getByLabelText('Tu email'), { target: { value: 'new@example.com' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enviarme un enlace' }));
  await waitFor(() => expect(state.otp).toHaveBeenCalledWith(expect.objectContaining({ options: expect.objectContaining({ shouldCreateUser: true }) })));
});
it('un acceso fallido no muestra el banner de envío ni navega', async () => {
  state.otp.mockResolvedValue({ error: { message: 'Signups not allowed for otp' } });
  render(<Auth/>);
  fireEvent.click(screen.getByRole('button', { name: 'Ya tengo cuenta · Iniciar sesión' }));
  fireEvent.change(screen.getByLabelText('Tu email'), { target: { value: 'unknown@example.com' } });
  fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión con email' }));
  await waitFor(() => expect(state.error).toHaveBeenCalled());
  expect(screen.queryByText('Revisa tu correo')).not.toBeInTheDocument();
  expect(state.navigate).not.toHaveBeenCalled();
});
