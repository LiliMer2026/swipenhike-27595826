/** Personal memories are only created after the plan is marked as completed. */
export function canAddMemory(status: string, organized: boolean, accepted: boolean) {
  return status === 'realizada' && (organized || accepted);
}
export function ownsMemoryPath(path: string, userId: string, meetupId: string) {
  return path.startsWith(`${userId}/${meetupId}/`) && /^[0-9a-f-]{36}\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(path);
}
