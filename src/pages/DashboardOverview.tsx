import { useState, useMemo, useCallback } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import type { Notizen, NotizErstellen } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { NotizenDialog } from '@/components/dialogs/NotizenDialog';
import { NotizErstellenDialog } from '@/components/dialogs/NotizErstellenDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  AlertCircle, Plus, Search, Pencil, Trash2,
  FileText, Clock, StickyNote, X
} from 'lucide-react';
import { formatDate } from '@/lib/formatters';
import { format, parseISO, isToday, isThisWeek } from 'date-fns';

// ---- Helpers ----------------------------------------------------------------

function timeLabel(dt?: string): string {
  if (!dt) return '';
  try {
    const d = parseISO(dt);
    if (isToday(d)) return format(d, 'HH:mm');
    if (isThisWeek(d)) return format(d, 'EEE');
    return format(d, 'dd.MM.');
  } catch {
    return '';
  }
}

const NOTE_COLORS = [
  'bg-yellow-50 border-yellow-200',
  'bg-blue-50 border-blue-200',
  'bg-green-50 border-green-200',
  'bg-pink-50 border-pink-200',
  'bg-purple-50 border-purple-200',
  'bg-orange-50 border-orange-200',
];

function noteColor(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) & 0xffffffff;
  return NOTE_COLORS[Math.abs(hash) % NOTE_COLORS.length];
}

// ---- Main Component ---------------------------------------------------------

export default function DashboardOverview() {
  const { notizen, notizErstellen, loading, error, fetchAll } = useDashboardData();

  // Dialog state: notizen
  const [notizenDialogOpen, setNotizenDialogOpen] = useState(false);
  const [editNotiz, setEditNotiz] = useState<Notizen | null>(null);
  const [deleteNotiz, setDeleteNotiz] = useState<Notizen | null>(null);

  // Dialog state: notizErstellen
  const [erstellenDialogOpen, setErstellenDialogOpen] = useState(false);
  const [editErstellen, setEditErstellen] = useState<NotizErstellen | null>(null);
  const [deleteErstellen, setDeleteErstellen] = useState<NotizErstellen | null>(null);

  // UI state
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'notizen' | 'erstellen'>('notizen');

  // Filtered data
  const filteredNotizen = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return notizen;
    return notizen.filter(n =>
      (n.fields.titel ?? '').toLowerCase().includes(q) ||
      (n.fields.inhalt ?? '').toLowerCase().includes(q)
    );
  }, [notizen, search]);

  const filteredErstellen = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return notizErstellen;
    return notizErstellen.filter(n =>
      (n.fields.notiz_titel ?? '').toLowerCase().includes(q) ||
      (n.fields.notiz_inhalt ?? '').toLowerCase().includes(q)
    );
  }, [notizErstellen, search]);

  // CRUD handlers
  const handleCreateNotiz = useCallback(async (fields: Notizen['fields']) => {
    await LivingAppsService.createNotizenEntry(fields);
    fetchAll();
  }, [fetchAll]);

  const handleUpdateNotiz = useCallback(async (fields: Notizen['fields']) => {
    if (!editNotiz) return;
    await LivingAppsService.updateNotizenEntry(editNotiz.record_id, fields);
    setEditNotiz(null);
    fetchAll();
  }, [editNotiz, fetchAll]);

  const handleDeleteNotiz = useCallback(async () => {
    if (!deleteNotiz) return;
    await LivingAppsService.deleteNotizenEntry(deleteNotiz.record_id);
    setDeleteNotiz(null);
    fetchAll();
  }, [deleteNotiz, fetchAll]);

  const handleCreateErstellen = useCallback(async (fields: NotizErstellen['fields']) => {
    await LivingAppsService.createNotizErstellenEntry(fields);
    fetchAll();
  }, [fetchAll]);

  const handleUpdateErstellen = useCallback(async (fields: NotizErstellen['fields']) => {
    if (!editErstellen) return;
    await LivingAppsService.updateNotizErstellenEntry(editErstellen.record_id, fields);
    setEditErstellen(null);
    fetchAll();
  }, [editErstellen, fetchAll]);

  const handleDeleteErstellen = useCallback(async () => {
    if (!deleteErstellen) return;
    await LivingAppsService.deleteNotizErstellenEntry(deleteErstellen.record_id);
    setDeleteErstellen(null);
    fetchAll();
  }, [deleteErstellen, fetchAll]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const totalNotes = notizen.length + notizErstellen.length;
  const todayNotes = notizen.filter(n => n.fields.erstellt_am && isToday(parseISO(n.fields.erstellt_am))).length;

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Meine Notizen</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {totalNotes} {totalNotes === 1 ? 'Notiz' : 'Notizen'} gesamt
            {todayNotes > 0 && <span className="ml-2 text-primary font-medium">· {todayNotes} heute</span>}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative flex-1 sm:flex-none sm:w-60">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Notizen suchen..."
              className="pl-9 h-9"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-muted-foreground hover:text-foreground"
              >
                <X size={14} />
              </button>
            )}
          </div>
          <Button
            onClick={() => {
              setActiveTab('notizen');
              setNotizenDialogOpen(true);
            }}
            size="sm"
            className="shrink-0"
          >
            <Plus size={16} className="mr-1 shrink-0" />
            Neue Notiz
          </Button>
          <Button
            onClick={() => {
              setActiveTab('erstellen');
              setErstellenDialogOpen(true);
            }}
            size="sm"
            variant="outline"
            className="shrink-0"
          >
            <StickyNote size={16} className="mr-1 shrink-0" />
            <span className="hidden sm:inline">Schnellnotiz</span>
            <span className="sm:hidden">Schnell</span>
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-border">
        <button
          onClick={() => setActiveTab('notizen')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'notizen'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Notizen
          <Badge variant="secondary" className="ml-2 text-xs">{notizen.length}</Badge>
        </button>
        <button
          onClick={() => setActiveTab('erstellen')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'erstellen'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Schnellnotizen
          <Badge variant="secondary" className="ml-2 text-xs">{notizErstellen.length}</Badge>
        </button>
      </div>

      {/* Content */}
      {activeTab === 'notizen' && (
        <>
          {filteredNotizen.length === 0 ? (
            <EmptyState
              icon={<FileText size={48} className="text-muted-foreground" />}
              title={search ? 'Keine Notizen gefunden' : 'Noch keine Notizen'}
              desc={search ? 'Versuche einen anderen Suchbegriff.' : 'Klicke auf „Neue Notiz" um die erste Notiz zu erstellen.'}
              action={!search ? (
                <Button size="sm" onClick={() => setNotizenDialogOpen(true)}>
                  <Plus size={16} className="mr-1" /> Neue Notiz
                </Button>
              ) : undefined}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredNotizen.map(note => (
                <NoteCard
                  key={note.record_id}
                  title={note.fields.titel}
                  content={note.fields.inhalt}
                  time={timeLabel(note.fields.erstellt_am)}
                  colorClass={noteColor(note.record_id)}
                  onEdit={() => setEditNotiz(note)}
                  onDelete={() => setDeleteNotiz(note)}
                />
              ))}
              {/* Add card */}
              <button
                onClick={() => setNotizenDialogOpen(true)}
                className="min-h-[140px] rounded-2xl border-2 border-dashed border-border hover:border-primary/50 hover:bg-primary/5 transition-colors flex flex-col items-center justify-center gap-2 text-muted-foreground hover:text-primary group"
              >
                <Plus size={24} className="group-hover:scale-110 transition-transform" />
                <span className="text-sm font-medium">Neue Notiz</span>
              </button>
            </div>
          )}
        </>
      )}

      {activeTab === 'erstellen' && (
        <>
          {filteredErstellen.length === 0 ? (
            <EmptyState
              icon={<StickyNote size={48} className="text-muted-foreground" />}
              title={search ? 'Keine Schnellnotizen gefunden' : 'Noch keine Schnellnotizen'}
              desc={search ? 'Versuche einen anderen Suchbegriff.' : 'Klicke auf „Schnellnotiz" um eine zu erstellen.'}
              action={!search ? (
                <Button size="sm" onClick={() => setErstellenDialogOpen(true)}>
                  <Plus size={16} className="mr-1" /> Schnellnotiz erstellen
                </Button>
              ) : undefined}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredErstellen.map(note => (
                <NoteCard
                  key={note.record_id}
                  title={note.fields.notiz_titel}
                  content={note.fields.notiz_inhalt}
                  colorClass={noteColor(note.record_id)}
                  onEdit={() => setEditErstellen(note)}
                  onDelete={() => setDeleteErstellen(note)}
                />
              ))}
              {/* Add card */}
              <button
                onClick={() => setErstellenDialogOpen(true)}
                className="min-h-[140px] rounded-2xl border-2 border-dashed border-border hover:border-primary/50 hover:bg-primary/5 transition-colors flex flex-col items-center justify-center gap-2 text-muted-foreground hover:text-primary group"
              >
                <Plus size={24} className="group-hover:scale-110 transition-transform" />
                <span className="text-sm font-medium">Schnellnotiz</span>
              </button>
            </div>
          )}
        </>
      )}

      {/* Notizen Dialog (create) */}
      <NotizenDialog
        open={notizenDialogOpen}
        onClose={() => setNotizenDialogOpen(false)}
        onSubmit={handleCreateNotiz}
        defaultValues={undefined}
        enablePhotoScan={AI_PHOTO_SCAN['Notizen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Notizen']}
      />

      {/* Notizen Dialog (edit) */}
      {editNotiz && (
        <NotizenDialog
          open={!!editNotiz}
          onClose={() => setEditNotiz(null)}
          onSubmit={handleUpdateNotiz}
          defaultValues={editNotiz.fields}
          enablePhotoScan={AI_PHOTO_SCAN['Notizen']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Notizen']}
        />
      )}

      {/* Notiz Erstellen Dialog (create) */}
      <NotizErstellenDialog
        open={erstellenDialogOpen}
        onClose={() => setErstellenDialogOpen(false)}
        onSubmit={handleCreateErstellen}
        defaultValues={undefined}
        enablePhotoScan={AI_PHOTO_SCAN['NotizErstellen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['NotizErstellen']}
      />

      {/* Notiz Erstellen Dialog (edit) */}
      {editErstellen && (
        <NotizErstellenDialog
          open={!!editErstellen}
          onClose={() => setEditErstellen(null)}
          onSubmit={handleUpdateErstellen}
          defaultValues={editErstellen.fields}
          enablePhotoScan={AI_PHOTO_SCAN['NotizErstellen']}
          enablePhotoLocation={AI_PHOTO_LOCATION['NotizErstellen']}
        />
      )}

      {/* Delete confirm — notizen */}
      <ConfirmDialog
        open={!!deleteNotiz}
        title="Notiz löschen"
        description={`„${deleteNotiz?.fields.titel ?? 'Diese Notiz'}" wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.`}
        onConfirm={handleDeleteNotiz}
        onClose={() => setDeleteNotiz(null)}
      />

      {/* Delete confirm — erstellen */}
      <ConfirmDialog
        open={!!deleteErstellen}
        title="Schnellnotiz löschen"
        description={`„${deleteErstellen?.fields.notiz_titel ?? 'Diese Notiz'}" wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.`}
        onConfirm={handleDeleteErstellen}
        onClose={() => setDeleteErstellen(null)}
      />
    </div>
  );
}

// ---- Sub Components ---------------------------------------------------------

interface NoteCardProps {
  title?: string;
  content?: string;
  time?: string;
  colorClass: string;
  onEdit: () => void;
  onDelete: () => void;
}

function NoteCard({ title, content, time, colorClass, onEdit, onDelete }: NoteCardProps) {
  return (
    <div className={`group relative rounded-2xl border p-4 min-h-[140px] flex flex-col gap-2 overflow-hidden transition-shadow hover:shadow-md cursor-pointer ${colorClass}`}
      onClick={onEdit}
    >
      {/* Time badge */}
      {time && (
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Clock size={11} className="shrink-0" />
          <span>{time}</span>
        </div>
      )}

      {/* Title */}
      {title && (
        <h3 className="font-semibold text-sm text-foreground leading-snug line-clamp-2">{title}</h3>
      )}

      {/* Content */}
      {content && (
        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-4 flex-1">{content}</p>
      )}

      {(!title && !content) && (
        <p className="text-xs text-muted-foreground italic flex-1">Leere Notiz</p>
      )}

      {/* Actions — appear on hover */}
      <div
        className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
        onClick={e => e.stopPropagation()}
      >
        <button
          onClick={onEdit}
          className="p-1.5 rounded-lg bg-white/80 hover:bg-white text-muted-foreground hover:text-foreground shadow-sm transition-colors"
          title="Bearbeiten"
        >
          <Pencil size={13} />
        </button>
        <button
          onClick={onDelete}
          className="p-1.5 rounded-lg bg-white/80 hover:bg-white text-muted-foreground hover:text-destructive shadow-sm transition-colors"
          title="Löschen"
        >
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
}

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  desc: string;
  action?: React.ReactNode;
}

function EmptyState({ icon, title, desc, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
      <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center">
        {icon}
      </div>
      <div>
        <h3 className="font-semibold text-foreground">{title}</h3>
        <p className="text-sm text-muted-foreground mt-1 max-w-xs">{desc}</p>
      </div>
      {action}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="flex gap-4">
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-8 w-24" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(8)].map((_, i) => <Skeleton key={i} className="h-36 rounded-2xl" />)}
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <AlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
