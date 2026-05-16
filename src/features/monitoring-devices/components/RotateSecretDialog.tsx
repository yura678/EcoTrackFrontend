import { AlertTriangle, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog'

interface Props {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly secret: string | null
}

export const RotateSecretDialog = ({ open, onOpenChange, secret }: Props) => {
  const copy = async () => {
    if (!secret) return
    try {
      await navigator.clipboard.writeText(secret)
      toast.success('Secret copied to clipboard')
    } catch {
      toast.error('Copy failed — select and copy the secret manually')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>New ingestion secret</DialogTitle>
          <DialogDescription>
            Use this secret to authenticate measurement uploads from the device.
          </DialogDescription>
        </DialogHeader>

        <Alert variant="destructive">
          <AlertTriangle className="size-4" />
          <AlertTitle>Shown only once</AlertTitle>
          <AlertDescription>
            This secret will not be displayed again — only its hash is stored on the server.
            Copy it now and configure the device immediately. If you lose it, rotate again to issue a new one.
          </AlertDescription>
        </Alert>

        <div className="rounded-md border bg-muted p-3">
          <code className="font-mono text-sm break-all select-all">{secret ?? ''}</code>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={copy} disabled={!secret}>
            <Copy className="mr-2 size-4" /> Copy
          </Button>
          <Button type="button" onClick={() => onOpenChange(false)}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
