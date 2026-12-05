import { api } from '@/lib/api-client'
import { useInvalidatingMutation } from '@/lib/query-client'
import { deckKeys } from '@/features/decks/api'
import type { GenerateDeckResponse, Id, UploadResponse } from '@/types/api'

export function uploadFiles(files: File[]) {
  const form = new FormData()
  files.forEach((file) => form.append('files', file))
  // Large files on a slow connection take a while: allow up to 10 minutes.
  return api.post<UploadResponse>('/upload', form, { timeout: 600_000 })
}

export const useGenerateDeck = () =>
  useInvalidatingMutation(
    ({ fileIds, name }: { fileIds: Id[]; name?: string }) =>
      api.post<GenerateDeckResponse>('/process', { file_ids: fileIds, deck_name: name || undefined }, { timeout: 300_000 }),
    () => [deckKeys.all],
  )
