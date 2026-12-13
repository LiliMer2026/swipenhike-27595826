CREATE TABLE public.invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meetup_id uuid NOT NULL REFERENCES public.meetups(id) ON DELETE CASCADE,
  inviter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  invitee_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente','aceptada','rechazada')),
  created_at timestamptz NOT NULL DEFAULT now(),
  responded_at timestamptz,
  UNIQUE (meetup_id, invitee_id),
  CHECK (inviter_id <> invitee_id)
);
CREATE INDEX invitations_invitee_idx ON public.invitations (invitee_id, status);
CREATE INDEX invitations_inviter_idx ON public.invitations (inviter_id);
GRANT SELECT, INSERT ON public.invitations TO authenticated;
GRANT ALL ON public.invitations TO service_role;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.can_invite_to_meetup(p_meetup uuid, p_invitee uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.meetups m
    WHERE m.id = p_meetup AND m.status = 'activa' AND NOT m.hidden AND m.starts_at > now()
      AND public.profile_visible(auth.uid()) AND public.profile_visible(p_invitee)
      AND (m.organizer_id = auth.uid() OR EXISTS (SELECT 1 FROM public.requests r WHERE r.meetup_id = m.id AND r.profile_id = auth.uid() AND r.status = 'aceptada'))
      AND m.organizer_id IS DISTINCT FROM p_invitee
      AND NOT EXISTS (SELECT 1 FROM public.requests r WHERE r.meetup_id = m.id AND r.profile_id = p_invitee)
      AND (NOT m.women_only OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = p_invitee AND p.gender = 'mujer'))
  )
$$;
REVOKE ALL ON FUNCTION public.can_invite_to_meetup(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_invite_to_meetup(uuid, uuid) TO authenticated;

CREATE POLICY invitations_select ON public.invitations FOR SELECT TO authenticated
  USING (inviter_id = (SELECT auth.uid()) OR invitee_id = (SELECT auth.uid()));
CREATE POLICY invitations_insert ON public.invitations FOR INSERT TO authenticated
  WITH CHECK (inviter_id = (SELECT auth.uid()) AND status = 'pendiente' AND responded_at IS NULL AND public.can_invite_to_meetup(meetup_id, invitee_id));

CREATE OR REPLACE FUNCTION public.respond_invitation(p_invitation uuid, p_accept boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE changed integer;
BEGIN
  UPDATE public.invitations SET status = CASE WHEN p_accept THEN 'aceptada' ELSE 'rechazada' END, responded_at = now()
  WHERE id = p_invitation AND invitee_id = auth.uid() AND status = 'pendiente';
  GET DIAGNOSTICS changed = ROW_COUNT;
  RETURN changed = 1;
END $$;
REVOKE ALL ON FUNCTION public.respond_invitation(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.respond_invitation(uuid, boolean) TO authenticated;