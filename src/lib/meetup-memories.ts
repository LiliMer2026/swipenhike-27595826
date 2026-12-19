/** Personal memories are only created after the plan is marked as completed. */
export function canAddMemory(status: string, organized: boolean, accepted: boolean) {
  return status === 'realizada' && (organized || accepted);
}
/** Publication is explicit and restricted to the owner's selected story. */
export function canPublishMemory(memory: { profile_id: string; is_story: boolean }, userId: string) {
  return memory.profile_id === userId && memory.is_story;
}
export function ownsMemoryPath(path: string, userId: string, meetupId: string) {
  return path.startsWith(`${userId}/${meetupId}/`) && /^[0-9a-f-]{36}\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(path);
}

/** An album contains only this account’s photos from completed own plans. */
export function personalAlbumMemories<T extends { profile_id: string; meetup_id: string }>(memories: T[], completedPlanIds: string[], userId: string | undefined): T[] {
  if (!userId) return [];
  const completed = new Set(completedPlanIds);
  return memories.filter(memory => memory.profile_id === userId && completed.has(memory.meetup_id));
}
