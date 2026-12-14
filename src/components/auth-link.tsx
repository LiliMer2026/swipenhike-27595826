import { Link, useLocation } from '@tanstack/react-router';
import { forwardRef, type ReactNode, type AnchorHTMLAttributes } from 'react';
import { authReturnPath } from '@/lib/auth-return';

export const AuthLink = forwardRef<HTMLAnchorElement, Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { children: ReactNode; meetupId?: string }>(function AuthLink({ children, meetupId, target, ...props }, ref) {
  const location = useLocation();
  return <Link {...props} {...(target ? { target } : {})} ref={ref} to="/auth" search={{ redirect: authReturnPath(location.href, meetupId) }}>{children}</Link>;
});