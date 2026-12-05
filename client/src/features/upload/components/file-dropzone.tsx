import { useState } from 'react'
import { useDropzone, type Accept } from 'react-dropzone'
import { CloudUpload, File as FileIcon, Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ErrorAlert } from '@/components/common/error-alert'
import { cn } from '@/lib/utils'

const MAX_SIZE = 200 * 1024 * 1024
const ACCEPT: Accept = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'application/msword': ['.doc'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
  'application/vnd.ms-excel': ['.xls'],
  'text/plain': ['.txt'],
  'application/rtf': ['.rtf'],
  'text/rtf': ['.rtf'],
}

const formatSize = (bytes: number) =>
  bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`

interface FileDropzoneProps {
  files: File[]
  onChange: (files: File[]) => void
  disabled?: boolean
}

export function FileDropzone({ files, onChange, disabled }: FileDropzoneProps) {
  const [error, setError] = useState<Error | null>(null)

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    accept: ACCEPT,
    maxSize: MAX_SIZE,
    disabled,
    noClick: files.length > 0,
    onDrop: (accepted) => {
      setError(null)
      if (accepted.length) onChange([...files, ...accepted])
    },
    onDropRejected: ([rejection]) => {
      const code = rejection?.errors[0]?.code
      const name = rejection?.file.name
      setError(
        new Error(
          code === 'file-too-large'
            ? `"${name}" lớn hơn 200MB.`
            : code === 'file-invalid-type'
              ? `"${name}" không thuộc định dạng hỗ trợ.`
              : `Không thêm được "${name}".`,
        ),
      )
    },
  })

  return (
    <div className="flex flex-col gap-3">
      <div
        {...getRootProps({
          className: cn(
            'rounded-2xl border-[1.5px] border-dashed border-input bg-muted/60 transition-colors',
            files.length === 0 && 'cursor-pointer hover:border-brand hover:bg-brand-soft',
            isDragActive && 'border-brand bg-brand-soft',
            files.length > 0 && 'border-solid border-border bg-card',
          ),
        })}
      >
        <input {...getInputProps()} />
        {files.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
            <span className="mb-1.5 grid size-13 place-items-center rounded-full bg-card text-brand-strong shadow-sm" aria-hidden>
              <CloudUpload className="size-6" />
            </span>
            <strong className="font-semibold">{isDragActive ? 'Thả file vào đây' : 'Kéo thả file vào đây, hoặc bấm để chọn'}</strong>
            <span className="text-sm text-muted-foreground">PDF, Word, Excel, ảnh JPG/PNG, TXT, RTF · tối đa 200MB mỗi file (ảnh 20MB)</span>
          </div>
        ) : (
          <ul className="flex flex-col gap-0.5 p-2">
            {files.map((file, i) => (
              <li key={`${file.name}-${i}`} className="flex items-center gap-3 rounded-lg py-1.5 pr-1.5 pl-3 hover:bg-muted">
                <FileIcon className="size-4.5 shrink-0 text-muted-foreground" aria-hidden />
                <span className="min-w-0 flex-1 truncate">{file.name}</span>
                <span className="text-sm text-muted-foreground tabular-nums">{formatSize(file.size)}</span>
                {!disabled && (
                  <Button variant="ghost" size="icon-sm" onClick={() => onChange(files.filter((_, j) => j !== i))} aria-label={`Bỏ ${file.name}`}>
                    <X />
                  </Button>
                )}
              </li>
            ))}
            {!disabled && (
              <li>
                <Button variant="ghost" size="sm" onClick={open}>
                  <Plus />
                  Thêm file
                </Button>
              </li>
            )}
          </ul>
        )}
      </div>
      <ErrorAlert error={error} />
    </div>
  )
}
