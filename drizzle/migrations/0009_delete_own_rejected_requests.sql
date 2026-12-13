GRANT DELETE ON public.requests TO authenticated;
CREATE POLICY requests_delete_rejected ON public.requests FOR DELETE TO authenticated
  USING (profile_id = (SELECT auth.uid()) AND status = 'rechazada');