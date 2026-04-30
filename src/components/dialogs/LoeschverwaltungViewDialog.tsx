import type { Loeschverwaltung, AppArchiv } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { IconPencil } from '@tabler/icons-react';
import { format, parseISO } from 'date-fns';
import { de } from 'date-fns/locale';

function formatDate(d?: string) {
  if (!d) return '—';
  try { return format(parseISO(d), 'dd.MM.yyyy', { locale: de }); } catch { return d; }
}

interface LoeschverwaltungViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: Loeschverwaltung | null;
  onEdit: (record: Loeschverwaltung) => void;
  app_archivList: AppArchiv[];
}

export function LoeschverwaltungViewDialog({ open, onClose, record, onEdit, app_archivList }: LoeschverwaltungViewDialogProps) {
  function getAppArchivDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return app_archivList.find(r => r.record_id === id)?.fields.app_name ?? '—';
  }

  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Löschverwaltung anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <IconPencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Archivierte LivingApp</Label>
            <p className="text-sm">{getAppArchivDisplayName(record.fields.archivierte_app)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Vorname des Antragstellers</Label>
            <p className="text-sm">{record.fields.antragsteller_vorname ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Nachname des Antragstellers</Label>
            <p className="text-sm">{record.fields.antragsteller_nachname ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">E-Mail des Antragstellers</Label>
            <p className="text-sm">{record.fields.antragsteller_email ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Datum des Löschantrags</Label>
            <p className="text-sm">{formatDate(record.fields.antragsdatum)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Begründung des Löschantrags</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.antrag_begruendung ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Vorname der genehmigenden Person</Label>
            <p className="text-sm">{record.fields.genehmigt_vorname ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Nachname der genehmigenden Person</Label>
            <p className="text-sm">{record.fields.genehmigt_nachname ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Datum der Genehmigung</Label>
            <p className="text-sm">{formatDate(record.fields.genehmigungsdatum)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Geplantes Löschdatum</Label>
            <p className="text-sm">{formatDate(record.fields.geplantes_loeschdatum)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Tatsächliches Löschdatum</Label>
            <p className="text-sm">{formatDate(record.fields.tatsaechliches_loeschdatum)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Löschstatus</Label>
            <Badge variant="secondary">{record.fields.loeschstatus?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Bemerkungen zur Löschung</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.bemerkungen_loeschung ?? '—'}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}