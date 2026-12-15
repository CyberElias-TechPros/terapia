'use client'

// Admin: the pictures that belong to one question (migration 0011).
//
// Files go to the public `question-pictures` storage bucket and a row per file goes to
// `question_assets`; both are writable by admins only (row-level security). The `cbt`
// function reads those rows and sends the pictures with the question.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, Box, Button, IconButton, Stack, TextField, Tooltip, Typography } from '@mui/material'
import DeleteOutline from '@mui/icons-material/DeleteOutline'
import { supabase } from '../lib/supabase'

const BUCKET = 'question-pictures'
const MAX_BYTES = 1_048_576
const TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']
const MAX_PICTURES = 4

interface Asset {
  id: string
  storage_path: string
  alt_text: string | null
  position: number
}

/** A file name that is safe inside a storage path. */
export function safeFileName(name: string): string {
  const dot = name.lastIndexOf('.')
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) : ''
  const base = (dot > 0 ? name.slice(0, dot) : name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return `${base || 'picture'}${ext ? `.${ext}` : ''}`
}

export default function QuestionPictureEditor({ questionId }: { questionId: string }) {
  const [assets, setAssets] = useState<Asset[] | null>(null)
  const [alt, setAlt] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    if (!supabase) return
    const { data, error: loadError } = await supabase
      .from('question_assets')
      .select('id, storage_path, alt_text, position')
      .eq('question_id', questionId)
      .like('mime_type', 'image/%')
      .order('position')
      .order('created_at')
    if (loadError) {
      // `position` arrives with migration 0011; without it pictures are not switched on.
      setAssets([])
      setError(
        /position/.test(loadError.message)
          ? 'Pictures are not switched on yet. Run supabase/aceminds/ops/go-live.sql in the Supabase SQL editor, then reopen this question.'
          : `Could not load pictures: ${loadError.message}`,
      )
      return
    }
    setAssets((data ?? []) as Asset[])
  }, [questionId])

  useEffect(() => {
    setAssets(null)
    setError('')
    setAlt('')
    void load()
  }, [load])

  if (!supabase) return null
  const sb = supabase
  const urlOf = (path: string) => sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl

  async function upload(file: File) {
    setError('')
    if (!TYPES.includes(file.type)) return setError('Use a PNG, JPEG, WebP or GIF file.')
    if (file.size > MAX_BYTES) return setError('That file is over 1 MB. Crop or shrink it and try again.')
    const description = alt.trim()
    if (description.length < 5) {
      return setError('Describe the picture first (for example "A triangle PQR with angle Q marked 90°"). Screen readers read it out.')
    }
    setBusy(true)
    try {
      const path = `${questionId}/${Date.now()}-${safeFileName(file.name)}`
      const { error: upError } = await sb.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false })
      if (upError) {
        throw new Error(
          /bucket not found/i.test(upError.message)
            ? 'The picture store does not exist yet. Run supabase/aceminds/ops/go-live.sql in the Supabase SQL editor; if it still is not there, create a public Storage bucket named "question-pictures" (see migration 0011).'
            : upError.message,
        )
      }
      const { error: rowError } = await sb.from('question_assets').insert({
        question_id: questionId,
        storage_path: path,
        mime_type: file.type,
        alt_text: description,
        position: (assets ?? []).reduce((n, a) => Math.max(n, a.position + 1), 0),
      })
      if (rowError) {
        // Do not leave a file nobody points at.
        await sb.storage.from(BUCKET).remove([path])
        throw new Error(rowError.message)
      }
      setAlt('')
      await load()
    } catch (e) {
      setError(`Could not add the picture: ${(e as Error).message}`)
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  async function remove(asset: Asset) {
    setError('')
    setBusy(true)
    try {
      const { error: rowError } = await sb.from('question_assets').delete().eq('id', asset.id)
      if (rowError) throw new Error(rowError.message)
      // The row is gone, so learners no longer get the picture; a file left behind is harmless.
      await sb.storage.from(BUCKET).remove([asset.storage_path])
      await load()
    } catch (e) {
      setError(`Could not remove the picture: ${(e as Error).message}`)
    } finally {
      setBusy(false)
    }
  }

  async function saveAlt(asset: Asset, value: string) {
    const next = value.trim()
    if (next === (asset.alt_text ?? '')) return
    if (next.length < 5) return setError('A description needs at least a few words.')
    setError('')
    const { error: rowError } = await sb.from('question_assets').update({ alt_text: next }).eq('id', asset.id)
    if (rowError) setError(`Could not save the description: ${rowError.message}`)
    else await load()
  }

  const full = (assets?.length ?? 0) >= MAX_PICTURES

  return (
    <Box>
      <Typography variant="caption" color="text.secondary" fontWeight={700}>
        Pictures — shown under the question text
      </Typography>
      {assets === null && (
        <Typography variant="body2" color="text.secondary" role="status" sx={{ mt: 1 }}>
          Loading pictures…
        </Typography>
      )}
      {assets?.map((a) => (
        <Stack key={a.id} direction="row" spacing={1.5} alignItems="center" sx={{ mt: 1 }}>
          <Box
            component="img"
            src={urlOf(a.storage_path)}
            alt=""
            sx={{ width: 72, height: 72, objectFit: 'contain', bgcolor: '#fff', border: '1px solid', borderColor: 'divider', borderRadius: 1, flexShrink: 0 }}
          />
          <TextField
            size="small"
            fullWidth
            label="What the picture shows"
            defaultValue={a.alt_text ?? ''}
            onBlur={(e) => void saveAlt(a, e.target.value)}
            inputProps={{ maxLength: 300 }}
          />
          <Tooltip title="Remove this picture">
            <span>
              <IconButton aria-label="Remove this picture" onClick={() => void remove(a)} disabled={busy}>
                <DeleteOutline />
              </IconButton>
            </span>
          </Tooltip>
        </Stack>
      ))}
      {assets !== null && !full && (
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }} sx={{ mt: 1.5 }}>
          <TextField
            size="small"
            fullWidth
            label="Describe the new picture"
            placeholder="A triangle PQR with angle Q marked 90°"
            value={alt}
            onChange={(e) => setAlt(e.target.value)}
            inputProps={{ maxLength: 300 }}
          />
          <Button component="label" variant="outlined" disabled={busy} sx={{ flexShrink: 0 }}>
            {busy ? 'Working…' : 'Choose file'}
            <input
              ref={fileRef}
              type="file"
              hidden
              accept={TYPES.join(',')}
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void upload(file)
              }}
            />
          </Button>
        </Stack>
      )}
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
        PNG, JPEG, WebP or GIF, up to 1 MB, up to {MAX_PICTURES} per question. A picture is saved as soon as it is chosen.
        Use only pictures you drew yourself or have the right to use. A question that was withdrawn because it needs a
        picture goes live again when you move it back to Published.
      </Typography>
      {error && <Alert severity="error" role="alert" sx={{ mt: 1 }}>{error}</Alert>}
    </Box>
  )
}
