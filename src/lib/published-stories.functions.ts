import { createServerFn } from '@tanstack/react-start';
import { publicClient } from './public-client.server';

/** Only explicitly published stories; never reads the private memories table. */
export const listPublishedStories = createServerFn({ method: 'GET' }).handler(async () => {
  const client = publicClient();
  const { data: stories, error } = await client.from('published_stories').select('id,meetup_id,profile_id').order('published_at', { ascending: false }).limit(40);
  if (error) throw new Error('No pudimos cargar los stories publicados.');
  if (!stories.length) return [];
  const [plans, people] = await Promise.all([
    client.from('meetups').select('*').in('id', [...new Set(stories.map(story => story.meetup_id))]),
    client.from('profiles').select('id,name').in('id', [...new Set(stories.map(story => story.profile_id))]),
  ]);
  if (plans.error || people.error) throw new Error('No pudimos cargar los stories publicados.');
  return stories.flatMap(story => {
    const meetup = plans.data.find(plan => plan.id === story.meetup_id);
    if (!meetup) return [];
    return [{ ...meetup, story_id: story.id, story_author: people.data.find(person => person.id === story.profile_id)?.name ?? 'Tu comunidad', story_image: `/api/public/story-image/${story.id}` }];
  });
});