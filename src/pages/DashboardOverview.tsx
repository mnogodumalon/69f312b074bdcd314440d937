import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichLoeschverwaltung } from '@/lib/enrich';
import type { EnrichedLoeschverwaltung } from '@/types/enriched';
import type { AppArchiv } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl, extractRecordId } from '@/services/livingAppsService';
import { formatDate } from '@/lib/formatters';
import { useState, useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { AppArchivDialog } from '@/components/dialogs/AppArchivDialog';
import { LoeschverwaltungDialog } from '@/components/dialogs/LoeschverwaltungDialog';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import {
  IconAlertCircle, IconTool, IconRefresh, IconCheck,
  IconPlus, IconPencil, IconTrash, IconSearch,
  IconArchive, IconClockHour4, IconCircleCheck, IconFileText,
  IconUser, IconCalendar, IconBuildingStore,
} from '@tabler/icons-react';

const APPGROUP_ID = '69f312b074bdcd314440d937';
const REPAIR_ENDPOINT = '/claude/build/repair';

type ArchivStatus = 'archiviert' | 'zur_loeschung' | 'geloescht';

const STATUS_CONFIG: Record<ArchivStatus, { label: string; color: string; badgeClass: string; icon: React.ReactNode }> = {
  archiviert: {
    label: 'Archiviert',
    color: 'bg-amber-50 border-amber-200',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    icon: <IconArchive size={16} className="text-amber-600 shrink-0" />,
  },
  zur_loeschung: {
    label: 'Zur Löschung',
    color: 'bg-orange-50 border-orange-200',
    badgeClass: 'bg-orange-100 text-orange-800 border-orange-200',
    icon: <IconClockHour4 size={16} className="text-orange-600 shrink-0" />,
  },
  geloescht: {
    label: 'Gelöscht',
    color: 'bg-slate-50 border-slate-200',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    icon: <IconCircleCheck size={16} className="text-slate-500 shrink-0" />,
  },
};

const LOESCHSTATUS_CONFIG: Record<string, { label: string; badgeClass: string }> = {
  beantragt: { label: 'Beantragt', badgeClass: 'bg-blue-100 text-blue-800 border-blue-200' },
  genehmigt: { label: 'Genehmigt', badgeClass: 'bg-purple-100 text-purple-800 border-purple-200' },
  abgelehnt: { label: 'Abgelehnt', badgeClass: 'bg-red-100 text-red-800 border-red-200' },
  durchgefuehrt: { label: 'Durchgeführt', badgeClass: 'bg-green-100 text-green-800 border-green-200' },
};

export default function DashboardOverview() {
  const {
    appArchiv, loeschverwaltung,
    appArchivMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const enrichedLoeschverwaltung = enrichLoeschverwaltung(loeschverwaltung, { appArchivMap });

  // All hooks before early returns
  const [searchQuery, setSearchQuery] = useState('');
  const [activeStatus, setActiveStatus] = useState<ArchivStatus | 'alle'>('alle');

  // AppArchiv dialog state
  const [appArchivDialogOpen, setAppArchivDialogOpen] = useState(false);
  const [editAppArchiv, setEditAppArchiv] = useState<AppArchiv | null>(null);
  const [deleteAppArchiv, setDeleteAppArchiv] = useState<AppArchiv | null>(null);

  // Löschverwaltung dialog state
  const [loeschDialogOpen, setLoeschDialogOpen] = useState(false);
  const [editLoesch, setEditLoesch] = useState<EnrichedLoeschverwaltung | null>(null);
  const [deleteLoesch, setDeleteLoesch] = useState<EnrichedLoeschverwaltung | null>(null);
  const [prefilledAppId, setPrefilledAppId] = useState<string | undefined>(undefined);

  // Selected app for detail panel
  const [selectedApp, setSelectedApp] = useState<AppArchiv | null>(null);

  const filteredApps = useMemo(() => {
    let apps = appArchiv;
    if (activeStatus !== 'alle') {
      apps = apps.filter(a => a.fields.archiv_status?.key === activeStatus);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      apps = apps.filter(a =>
        (a.fields.app_name ?? '').toLowerCase().includes(q) ||
        (a.fields.bereich ?? '').toLowerCase().includes(q) ||
        (a.fields.eigentuemer_vorname ?? '').toLowerCase().includes(q) ||
        (a.fields.eigentuemer_nachname ?? '').toLowerCase().includes(q)
      );
    }
    return apps;
  }, [appArchiv, activeStatus, searchQuery]);

  const loeschByApp = useMemo(() => {
    const map = new Map<string, EnrichedLoeschverwaltung[]>();
    enrichedLoeschverwaltung.forEach(l => {
      const id = extractRecordId(l.fields.archivierte_app);
      if (!id) return;
      if (!map.has(id)) map.set(id, []);
      map.get(id)!.push(l);
    });
    return map;
  }, [enrichedLoeschverwaltung]);

  const stats = useMemo(() => {
    const total = appArchiv.length;
    const archiviert = appArchiv.filter(a => a.fields.archiv_status?.key === 'archiviert').length;
    const zur_loeschung = appArchiv.filter(a => a.fields.archiv_status?.key === 'zur_loeschung').length;
    const geloescht = appArchiv.filter(a => a.fields.archiv_status?.key === 'geloescht').length;
    return { total, archiviert, zur_loeschung, geloescht };
  }, [appArchiv]);

  const selectedAppLoesch = selectedApp ? (loeschByApp.get(selectedApp.record_id) ?? []) : [];

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  return (
    <div className="space-y-6">
      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Gesamt"
          value={String(stats.total)}
          description="Archivierte Apps"
          icon={<IconBuildingStore size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Archiviert"
          value={String(stats.archiviert)}
          description="Im Archiv"
          icon={<IconArchive size={18} className="text-amber-500" />}
        />
        <StatCard
          title="Zur Löschung"
          value={String(stats.zur_loeschung)}
          description="Warten auf Löschung"
          icon={<IconClockHour4 size={18} className="text-orange-500" />}
        />
        <StatCard
          title="Gelöscht"
          value={String(stats.geloescht)}
          description="Endgültig gelöscht"
          icon={<IconCircleCheck size={18} className="text-slate-500" />}
        />
      </div>

      {/* Main Content: App-Liste + Detail-Panel */}
      <div className="flex flex-col lg:flex-row gap-4 min-h-0">
        {/* Left: App-Liste */}
        <div className="flex-1 min-w-0">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <div className="relative flex-1 min-w-0" style={{ minWidth: 180 }}>
              <IconSearch size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground shrink-0" />
              <Input
                placeholder="Suchen..."
                className="pl-8 h-9 text-sm"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
            <Button size="sm" onClick={() => { setEditAppArchiv(null); setAppArchivDialogOpen(true); }}>
              <IconPlus size={14} className="mr-1 shrink-0" />
              <span className="hidden sm:inline">Neue App</span>
              <span className="sm:hidden">Neu</span>
            </Button>
          </div>

          {/* Status Filter Tabs */}
          <div className="flex flex-wrap gap-1.5 mb-3">
            {(['alle', 'archiviert', 'zur_loeschung', 'geloescht'] as const).map(s => (
              <button
                key={s}
                onClick={() => setActiveStatus(s)}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                  activeStatus === s
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-background text-muted-foreground border-border hover:border-primary/50'
                }`}
              >
                {s === 'alle' ? 'Alle' : STATUS_CONFIG[s].label}
                {s !== 'alle' && (
                  <span className="ml-1 opacity-70">
                    ({s === 'archiviert' ? stats.archiviert : s === 'zur_loeschung' ? stats.zur_loeschung : stats.geloescht})
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* App Cards */}
          <div className="space-y-2 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 360px)', minHeight: 200 }}>
            {filteredApps.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
                <IconArchive size={40} className="text-muted-foreground/40" stroke={1.5} />
                <p className="text-sm text-muted-foreground">
                  {searchQuery ? 'Keine Apps gefunden.' : 'Noch keine archivierten Apps.'}
                </p>
                <Button size="sm" variant="outline" onClick={() => { setEditAppArchiv(null); setAppArchivDialogOpen(true); }}>
                  <IconPlus size={14} className="mr-1" />App archivieren
                </Button>
              </div>
            ) : (
              filteredApps.map(app => {
                const statusKey = (app.fields.archiv_status?.key ?? 'archiviert') as ArchivStatus;
                const statusCfg = STATUS_CONFIG[statusKey] ?? STATUS_CONFIG.archiviert;
                const appLoeschList = loeschByApp.get(app.record_id) ?? [];
                const isSelected = selectedApp?.record_id === app.record_id;

                return (
                  <div
                    key={app.record_id}
                    className={`rounded-xl border p-3 cursor-pointer transition-all ${statusCfg.color} ${
                      isSelected ? 'ring-2 ring-primary shadow-sm' : 'hover:shadow-sm'
                    }`}
                    onClick={() => setSelectedApp(isSelected ? null : app)}
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <div className="mt-0.5 shrink-0">{statusCfg.icon}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-sm truncate">{app.fields.app_name ?? '—'}</span>
                          <span className={`text-xs px-1.5 py-0.5 rounded-full border ${statusCfg.badgeClass}`}>
                            {statusCfg.label}
                          </span>
                          {appLoeschList.length > 0 && (
                            <span className="text-xs px-1.5 py-0.5 rounded-full border bg-blue-50 text-blue-700 border-blue-200">
                              {appLoeschList.length} Löschantrag{appLoeschList.length > 1 ? 'anträge' : ''}
                            </span>
                          )}
                        </div>
                        {app.fields.bereich && (
                          <p className="text-xs text-muted-foreground mt-0.5 truncate">{app.fields.bereich}</p>
                        )}
                        <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1">
                          {(app.fields.eigentuemer_vorname || app.fields.eigentuemer_nachname) && (
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <IconUser size={11} className="shrink-0" />
                              {[app.fields.eigentuemer_vorname, app.fields.eigentuemer_nachname].filter(Boolean).join(' ')}
                            </span>
                          )}
                          {app.fields.archivierungsdatum && (
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <IconCalendar size={11} className="shrink-0" />
                              {formatDate(app.fields.archivierungsdatum)}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 ml-auto">
                        <button
                          className="p-1.5 rounded-lg hover:bg-white/80 transition-colors text-muted-foreground hover:text-foreground"
                          onClick={e => { e.stopPropagation(); setEditAppArchiv(app); setAppArchivDialogOpen(true); }}
                          title="Bearbeiten"
                        >
                          <IconPencil size={14} />
                        </button>
                        <button
                          className="p-1.5 rounded-lg hover:bg-white/80 transition-colors text-muted-foreground hover:text-destructive"
                          onClick={e => { e.stopPropagation(); setDeleteAppArchiv(app); }}
                          title="Löschen"
                        >
                          <IconTrash size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Detail Panel */}
        <div className="w-full lg:w-96 shrink-0">
          {selectedApp ? (
            <div className="rounded-xl border bg-card p-4 space-y-4 overflow-hidden">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-bold text-base truncate">{selectedApp.fields.app_name ?? '—'}</h3>
                  {selectedApp.fields.bereich && (
                    <p className="text-xs text-muted-foreground mt-0.5">{selectedApp.fields.bereich}</p>
                  )}
                </div>
                <button
                  className="text-muted-foreground hover:text-foreground text-lg leading-none shrink-0"
                  onClick={() => setSelectedApp(null)}
                  title="Schließen"
                >
                  ×
                </button>
              </div>

              {/* App Details */}
              <div className="space-y-2 text-sm">
                {selectedApp.fields.app_identifier && (
                  <div className="flex gap-2 min-w-0">
                    <span className="text-muted-foreground shrink-0 w-32">Identifier:</span>
                    <span className="truncate font-mono text-xs">{selectedApp.fields.app_identifier}</span>
                  </div>
                )}
                {selectedApp.fields.archiv_status && (
                  <div className="flex gap-2 items-center">
                    <span className="text-muted-foreground shrink-0 w-32">Status:</span>
                    <Badge variant="outline" className={`text-xs ${STATUS_CONFIG[(selectedApp.fields.archiv_status.key as ArchivStatus) ?? 'archiviert']?.badgeClass ?? ''}`}>
                      {selectedApp.fields.archiv_status.label}
                    </Badge>
                  </div>
                )}
                {selectedApp.fields.archivierungsgrund && (
                  <div className="flex gap-2 min-w-0">
                    <span className="text-muted-foreground shrink-0 w-32">Grund:</span>
                    <span className="text-foreground">{selectedApp.fields.archivierungsgrund.label}</span>
                  </div>
                )}
                {selectedApp.fields.archivierungsdatum && (
                  <div className="flex gap-2 min-w-0">
                    <span className="text-muted-foreground shrink-0 w-32">Archiviert am:</span>
                    <span>{formatDate(selectedApp.fields.archivierungsdatum)}</span>
                  </div>
                )}
                {selectedApp.fields.letzte_nutzung && (
                  <div className="flex gap-2 min-w-0">
                    <span className="text-muted-foreground shrink-0 w-32">Letzte Nutzung:</span>
                    <span>{formatDate(selectedApp.fields.letzte_nutzung)}</span>
                  </div>
                )}
                {selectedApp.fields.anzahl_datensaetze != null && (
                  <div className="flex gap-2 min-w-0">
                    <span className="text-muted-foreground shrink-0 w-32">Datensätze:</span>
                    <span>{selectedApp.fields.anzahl_datensaetze}</span>
                  </div>
                )}
                {selectedApp.fields.abloesung && (
                  <div className="flex gap-2 min-w-0">
                    <span className="text-muted-foreground shrink-0 w-32">Abgelöst durch:</span>
                    <span className="truncate">{selectedApp.fields.abloesung}</span>
                  </div>
                )}
                {(selectedApp.fields.eigentuemer_vorname || selectedApp.fields.eigentuemer_nachname) && (
                  <div className="flex gap-2 min-w-0">
                    <span className="text-muted-foreground shrink-0 w-32">Eigentümer:</span>
                    <span className="truncate">{[selectedApp.fields.eigentuemer_vorname, selectedApp.fields.eigentuemer_nachname].filter(Boolean).join(' ')}</span>
                  </div>
                )}
                {selectedApp.fields.eigentuemer_email && (
                  <div className="flex gap-2 min-w-0">
                    <span className="text-muted-foreground shrink-0 w-32">E-Mail:</span>
                    <a href={`mailto:${selectedApp.fields.eigentuemer_email}`} className="text-primary truncate hover:underline text-xs">
                      {selectedApp.fields.eigentuemer_email}
                    </a>
                  </div>
                )}
                {selectedApp.fields.app_beschreibung && (
                  <div className="flex gap-2 min-w-0">
                    <span className="text-muted-foreground shrink-0 w-32">Beschreibung:</span>
                    <span className="text-foreground line-clamp-2">{selectedApp.fields.app_beschreibung}</span>
                  </div>
                )}
                {selectedApp.fields.bemerkungen && (
                  <div className="flex gap-2 min-w-0">
                    <span className="text-muted-foreground shrink-0 w-32">Bemerkungen:</span>
                    <span className="line-clamp-2">{selectedApp.fields.bemerkungen}</span>
                  </div>
                )}
              </div>

              {/* Löschanträge Section */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-sm font-semibold flex items-center gap-1.5">
                    <IconFileText size={14} className="shrink-0" />
                    Löschanträge ({selectedAppLoesch.length})
                  </h4>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={() => {
                      setPrefilledAppId(selectedApp.record_id);
                      setEditLoesch(null);
                      setLoeschDialogOpen(true);
                    }}
                  >
                    <IconPlus size={12} className="mr-1" />Antrag
                  </Button>
                </div>

                {selectedAppLoesch.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-2">Kein Löschantrag vorhanden.</p>
                ) : (
                  <div className="space-y-2">
                    {selectedAppLoesch.map(l => {
                      const lstatusKey = l.fields.loeschstatus?.key ?? '';
                      const lstatusCfg = LOESCHSTATUS_CONFIG[lstatusKey];
                      return (
                        <div key={l.record_id} className="rounded-lg border bg-background p-2.5">
                          <div className="flex items-start justify-between gap-1 min-w-0">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {lstatusCfg && (
                                  <span className={`text-xs px-1.5 py-0.5 rounded-full border ${lstatusCfg.badgeClass}`}>
                                    {lstatusCfg.label}
                                  </span>
                                )}
                                <span className="text-xs text-muted-foreground">
                                  {[l.fields.antragsteller_vorname, l.fields.antragsteller_nachname].filter(Boolean).join(' ') || '—'}
                                </span>
                              </div>
                              {l.fields.antragsdatum && (
                                <p className="text-xs text-muted-foreground mt-0.5">
                                  Beantragt: {formatDate(l.fields.antragsdatum)}
                                </p>
                              )}
                              {l.fields.geplantes_loeschdatum && (
                                <p className="text-xs text-muted-foreground">
                                  Geplant: {formatDate(l.fields.geplantes_loeschdatum)}
                                </p>
                              )}
                            </div>
                            <div className="flex gap-1 shrink-0">
                              <button
                                className="p-1 rounded hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
                                onClick={() => { setEditLoesch(l); setPrefilledAppId(undefined); setLoeschDialogOpen(true); }}
                                title="Bearbeiten"
                              >
                                <IconPencil size={12} />
                              </button>
                              <button
                                className="p-1 rounded hover:bg-accent transition-colors text-muted-foreground hover:text-destructive"
                                onClick={() => setDeleteLoesch(l)}
                                title="Löschen"
                              >
                                <IconTrash size={12} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border bg-card/50 p-6 flex flex-col items-center justify-center text-center gap-3 h-48">
              <IconFileText size={32} className="text-muted-foreground/30" stroke={1.5} />
              <p className="text-sm text-muted-foreground">App auswählen,<br />um Details und Löschanträge zu sehen.</p>
            </div>
          )}
        </div>
      </div>

      {/* AppArchiv Dialog */}
      <AppArchivDialog
        open={appArchivDialogOpen}
        onClose={() => { setAppArchivDialogOpen(false); setEditAppArchiv(null); }}
        onSubmit={async (fields) => {
          if (editAppArchiv) {
            await LivingAppsService.updateAppArchivEntry(editAppArchiv.record_id, fields);
          } else {
            await LivingAppsService.createAppArchivEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editAppArchiv?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['AppArchiv']}
        enablePhotoLocation={AI_PHOTO_LOCATION['AppArchiv']}
      />

      {/* Löschverwaltung Dialog */}
      <LoeschverwaltungDialog
        open={loeschDialogOpen}
        onClose={() => { setLoeschDialogOpen(false); setEditLoesch(null); setPrefilledAppId(undefined); }}
        onSubmit={async (fields) => {
          if (editLoesch) {
            await LivingAppsService.updateLoeschverwaltungEntry(editLoesch.record_id, fields);
          } else {
            await LivingAppsService.createLoeschverwaltungEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={
          editLoesch
            ? editLoesch.fields
            : prefilledAppId
              ? { archivierte_app: createRecordUrl(APP_IDS.APP_ARCHIV, prefilledAppId) }
              : undefined
        }
        app_archivList={appArchiv}
        enablePhotoScan={AI_PHOTO_SCAN['Loeschverwaltung']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Loeschverwaltung']}
      />

      {/* Delete AppArchiv Confirm */}
      <ConfirmDialog
        open={!!deleteAppArchiv}
        title="App löschen"
        description={`"${deleteAppArchiv?.fields.app_name ?? ''}" wirklich aus dem Archiv entfernen?`}
        onConfirm={async () => {
          if (deleteAppArchiv) {
            await LivingAppsService.deleteAppArchivEntry(deleteAppArchiv.record_id);
            if (selectedApp?.record_id === deleteAppArchiv.record_id) setSelectedApp(null);
            setDeleteAppArchiv(null);
            fetchAll();
          }
        }}
        onClose={() => setDeleteAppArchiv(null)}
      />

      {/* Delete Löschantrag Confirm */}
      <ConfirmDialog
        open={!!deleteLoesch}
        title="Löschantrag entfernen"
        description="Diesen Löschantrag wirklich löschen?"
        onConfirm={async () => {
          if (deleteLoesch) {
            await LivingAppsService.deleteLoeschverwaltungEntry(deleteLoesch.record_id);
            setDeleteLoesch(null);
            fetchAll();
          }
        }}
        onClose={() => setDeleteLoesch(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <div className="flex gap-4">
        <div className="flex-1 space-y-2">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-8 w-72" />
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
        </div>
        <Skeleton className="hidden lg:block w-96 h-64 rounded-xl" />
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const [repairing, setRepairing] = useState(false);
  const [repairStatus, setRepairStatus] = useState('');
  const [repairDone, setRepairDone] = useState(false);
  const [repairFailed, setRepairFailed] = useState(false);

  const handleRepair = async () => {
    setRepairing(true);
    setRepairStatus('Reparatur wird gestartet...');
    setRepairFailed(false);

    const errorContext = JSON.stringify({
      type: 'data_loading',
      message: error.message,
      stack: (error.stack ?? '').split('\n').slice(0, 10).join('\n'),
      url: window.location.href,
    });

    try {
      const resp = await fetch(REPAIR_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ appgroup_id: APPGROUP_ID, error_context: errorContext }),
      });

      if (!resp.ok || !resp.body) {
        setRepairing(false);
        setRepairFailed(true);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith('data: ')) continue;
          const content = line.slice(6);
          if (content.startsWith('[STATUS]')) {
            setRepairStatus(content.replace(/^\[STATUS]\s*/, ''));
          }
          if (content.startsWith('[DONE]')) {
            setRepairDone(true);
            setRepairing(false);
          }
          if (content.startsWith('[ERROR]') && !content.includes('Dashboard-Links')) {
            setRepairFailed(true);
          }
        }
      }
    } catch {
      setRepairing(false);
      setRepairFailed(true);
    }
  };

  if (repairDone) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center">
          <IconCheck size={22} className="text-green-500" />
        </div>
        <div className="text-center">
          <h3 className="font-semibold text-foreground mb-1">Dashboard repariert</h3>
          <p className="text-sm text-muted-foreground max-w-xs">Das Problem wurde behoben. Bitte laden Sie die Seite neu.</p>
        </div>
        <Button size="sm" onClick={() => window.location.reload()}>
          <IconRefresh size={14} className="mr-1" />Neu laden
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          {repairing ? repairStatus : error.message}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onRetry} disabled={repairing}>Erneut versuchen</Button>
        <Button size="sm" onClick={handleRepair} disabled={repairing}>
          {repairing
            ? <span className="inline-block w-3.5 h-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-1" />
            : <IconTool size={14} className="mr-1" />}
          {repairing ? 'Reparatur läuft...' : 'Dashboard reparieren'}
        </Button>
      </div>
      {repairFailed && <p className="text-sm text-destructive">Automatische Reparatur fehlgeschlagen. Bitte kontaktieren Sie den Support.</p>}
    </div>
  );
}
