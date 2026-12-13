import { useQuery } from '@tanstack/react-query';
import { meetupPoint } from '@/lib/geo';
import { forecastUrl, readTemperature } from '@/lib/weather';
import type { Meetup } from '@/lib/meetups';

/** Estimated temperature at the plan's start, from its start point or zone; null while unknown or too far ahead. */
export function useTemperature(meetup: Pick<Meetup, 'id' | 'starts_at' | 'lat' | 'lng' | 'zone'>) {
  const url = forecastUrl(meetupPoint(meetup), meetup.starts_at, Date.now());
  const { data } = useQuery({
    queryKey: ['temperature', meetup.id, meetup.starts_at],
    enabled: url !== null, staleTime: 3600000, retry: false,
    queryFn: async () => { if (!url) return null; const answer = await fetch(url); return answer.ok ? readTemperature(await answer.json()) : null; },
  });
  return data ?? null;
}
