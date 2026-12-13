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
