"use client";

import { useMemo, useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  CalendarIcon,
  Download,
  Loader2,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  type TaskItem,
  type TaskPriority,
} from "@/modules/kanban/types";
import { tasksService } from "@/modules/tasks/tasks.service";
import {
  useDeleteTaskAttachment,
  useDeleteTask,
  useTaskAttachments,
  useTaskHistory,
  useUpdateTask,
  useUploadTaskAttachment,
} from "@/modules/tasks/use-tasks";
import { useUsersForAssignee } from "@/modules/users/use-users";

/**
 * @interface EditTaskDialogProps
 * @description Props for task edit modal dialog
 */
interface EditTaskDialogProps {
  task: TaskItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * @interface TaskDraft
 * @description Internal form state for task editing
 */
interface TaskDraft {
  title: string;
  description: string;
  assigneeId: string | null;
  priority: TaskPriority;
  dueDate: Date | null;
  tagsInput: string;
  tags: string[];
}

function buildDraft(task: TaskItem): TaskDraft {
  return {
    title: task.title,
    description: task.description,
    assigneeId: task.assigneeId,
    priority: task.priority,
    dueDate: task.dueDate ? new Date(task.dueDate) : null,
    tagsInput: "",
    tags: task.tags,
  };
}

function normalizeTag(value: string) {
  return value.trim().toLowerCase();
}

function formatBytes(sizeBytes: number) {
  if (sizeBytes < 1024) {
    return `${sizeBytes} B`;
  }
  if (sizeBytes < 1024 * 1024) {
    return `${(sizeBytes / 1024).toFixed(1)} KB`;
  }
  return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
}

const ACCEPTED_ATTACHMENT_MIME_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "text/plain",
];

const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
const HISTORY_PAGE_SIZE = 10;

/**
 * @component EditTaskDialog
 * @description Modal de edicao completa de card com campos principais, historico, anexos e acoes destrutivas com confirmacao.
 */
export function EditTaskDialog({
  task,
  open,
  onOpenChange,
}: EditTaskDialogProps) {
  const [draft, setDraft] = useState<TaskDraft | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showDeleteAttachmentConfirm, setShowDeleteAttachmentConfirm] =
    useState(false);
  const [attachmentToDelete, setAttachmentToDelete] = useState<string | null>(
    null,
  );
  const [historyPage, setHistoryPage] = useState(1);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [selectedUploadFileName, setSelectedUploadFileName] = useState<
    string | null
  >(null);
  const [lastTaskId, setLastTaskId] = useState<string | null>(null);

  const updateTaskMutation = useUpdateTask();
  const deleteTaskMutation = useDeleteTask();
  const uploadAttachmentMutation = useUploadTaskAttachment(task?.id ?? "");
  const deleteAttachmentMutation = useDeleteTaskAttachment(task?.id ?? "");

  // Initialize draft when dialog opens with a new task
  if (open && task && task.id !== lastTaskId) {
    setDraft(buildDraft(task));
    setLastTaskId(task.id);
    setHistoryPage(1);
  } else if (!open && lastTaskId !== null) {
    // Reset when dialog closes
    setDraft(null);
    setLastTaskId(null);
    setHistoryPage(1);
    setSelectedUploadFileName(null);
    setUploadProgress(null);
  }

  const usersQuery = useUsersForAssignee({
    page: 1,
    limit: 50,
  });

  const historyQuery = useTaskHistory(
    task?.id ?? "",
    { page: historyPage, limit: HISTORY_PAGE_SIZE },
    open && Boolean(task?.id),
  );

  const attachmentsQuery = useTaskAttachments(
    task?.id ?? "",
    open && Boolean(task?.id),
  );

  const assigneeName = useMemo(() => {
    if (!draft) {
      return null;
    }

    const selected = usersQuery.data?.data.find(
      (user) => user.id === draft.assigneeId,
    );

    return selected?.name ?? task?.assigneeName ?? null;
  }, [draft, usersQuery.data, task?.assigneeName]);

  function addTag() {
    const raw = draft?.tagsInput ?? "";
    const normalized = normalizeTag(raw);

    if (!draft || !normalized) {
      return;
    }

    if (draft.tags.includes(normalized)) {
      setDraft({ ...draft, tagsInput: "" });
      return;
    }

    if (draft.tags.length >= 20) {
      toast.error("Limite de 20 tags por card.");
      return;
    }

    setDraft({
      ...draft,
      tagsInput: "",
      tags: [...draft.tags, normalized],
    });
  }

  function removeTag(tagToRemove: string) {
    if (!draft) {
      return;
    }

    setDraft({
      ...draft,
      tags: draft.tags.filter((tag) => tag !== tagToRemove),
    });
  }

  function handleSave() {
    if (!task || !draft) {
      return;
    }

    const title = draft.title.trim();

    if (!title) {
      toast.error("Titulo e obrigatorio.");
      return;
    }

    updateTaskMutation.mutate(
      {
        id: task.id,
        dto: {
          title,
          description: draft.description.trim() || undefined,
          priority: draft.priority,
          dueDate: draft.dueDate ? draft.dueDate.toISOString() : null,
          assigneeId: draft.assigneeId,
          tags: draft.tags,
        },
      },
      {
        onSuccess: () => {
          onOpenChange(false);
        },
      },
    );
  }

  function handleFileUpload(file: File | null) {
    if (!task || !file) {
      return;
    }

    if (file.size > MAX_ATTACHMENT_BYTES) {
      toast.error("Arquivo maior que 10MB.");
      return;
    }

    if (!ACCEPTED_ATTACHMENT_MIME_TYPES.includes(file.type)) {
      toast.error("Tipo de arquivo nao permitido.");
      return;
    }

    setSelectedUploadFileName(file.name);
    setUploadProgress(0);

    uploadAttachmentMutation.mutate(
      {
        file,
        onUploadProgress: (progress) => setUploadProgress(progress),
      },
      {
        onSettled: () => {
          setUploadProgress(null);
          setSelectedUploadFileName(null);
        },
      },
    );
  }

  function handleDeleteAttachment(attachmentId: string) {
    setAttachmentToDelete(attachmentId);
    setShowDeleteAttachmentConfirm(true);
  }

  function confirmDeleteAttachment() {
    if (!attachmentToDelete) return;
    deleteAttachmentMutation.mutate(
      { attachmentId: attachmentToDelete },
      {
        onSuccess: () => {
          setShowDeleteAttachmentConfirm(false);
          setAttachmentToDelete(null);
        },
      },
    );
  }

  function handleDeleteTask() {
    if (!task) return;
    deleteTaskMutation.mutate(task.id, {
      onSuccess: () => {
        setShowDeleteConfirm(false);
        onOpenChange(false);
      },
    });
  }

  if (!task || !draft) {
    return null;
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          className="flex max-h-[90vh] flex-col sm:max-w-2xl"
          aria-describedby={undefined}
        >
          <DialogHeader>
            <DialogTitle className="text-xl">Editar card</DialogTitle>
          </DialogHeader>

          <div className="grid gap-4 overflow-y-auto pr-1">
            <div className="grid gap-2">
              <Label htmlFor="task-title">Titulo</Label>
              <Input
                id="task-title"
                value={draft.title}
                onChange={(event) =>
                  setDraft((prev) =>
                    prev
                      ? {
                          ...prev,
                          title: event.target.value,
                        }
                      : prev,
                  )
                }
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="task-description">Descricao</Label>
              <Textarea
                id="task-description"
                value={draft.description}
                onChange={(event) =>
                  setDraft((prev) =>
                    prev
                      ? {
                          ...prev,
                          description: event.target.value,
                        }
                      : prev,
                  )
                }
                rows={4}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="task-assignee">Responsavel</Label>
                <Select
                  value={draft.assigneeId ?? "unassigned"}
                  onValueChange={(value) =>
                    setDraft((prev) =>
                      prev
                        ? {
                            ...prev,
                            assigneeId: value === "unassigned" ? null : value,
                          }
                        : prev,
                    )
                  }
                >
                  <SelectTrigger id="task-assignee" className="w-full">
                    <SelectValue placeholder="Selecione um responsavel">
                      {draft.assigneeId
                        ? (assigneeName ?? "Selecionado")
                        : "Sem responsavel"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unassigned">Sem responsavel</SelectItem>
                    {(usersQuery.data?.data ?? []).map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.name} ({user.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label>Prioridade</Label>
                <Select
                  value={draft.priority}
                  onValueChange={(value: TaskPriority) =>
                    setDraft((prev) =>
                      prev
                        ? {
                            ...prev,
                            priority: value,
                          }
                        : prev,
                    )
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LOW">{PRIORITY_LABELS.LOW}</SelectItem>
                    <SelectItem value="MEDIUM">
                      {PRIORITY_LABELS.MEDIUM}
                    </SelectItem>
                    <SelectItem value="HIGH">{PRIORITY_LABELS.HIGH}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-2">
              <Label>Data de entrega</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className={cn(
                      "w-full justify-start font-normal",
                      !draft.dueDate && "text-muted-foreground",
                    )}
                  >
                    <CalendarIcon className="size-4" />
                    {draft.dueDate
                      ? format(draft.dueDate, "dd/MM/yyyy", { locale: ptBR })
                      : "Selecionar data"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    locale={ptBR}
                    selected={draft.dueDate ?? undefined}
                    onSelect={(date: Date | undefined) =>
                      setDraft((prev) =>
                        prev
                          ? {
                              ...prev,
                              dueDate: date ?? null,
                            }
                          : prev,
                      )
                    }
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="task-tags">Tags</Label>
              <div className="flex gap-2">
                <Input
                  id="task-tags"
                  value={draft.tagsInput}
                  onChange={(event) =>
                    setDraft((prev) =>
                      prev
                        ? {
                            ...prev,
                            tagsInput: event.target.value,
                          }
                        : prev,
                    )
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === ",") {
                      event.preventDefault();
                      addTag();
                    }
                  }}
                  placeholder="Digite uma tag e pressione Enter"
                  maxLength={30}
                />
                <Button type="button" variant="outline" onClick={addTag}>
                  Adicionar
                </Button>
              </div>
              <div className="flex flex-wrap gap-1">
                {draft.tags.length > 0 ? (
                  draft.tags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="gap-1">
                      {tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className="rounded-sm hover:text-destructive"
                        aria-label={`Remover tag ${tag}`}
                      >
                        <X className="size-3" />
                      </button>
                    </Badge>
                  ))
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Sem tags neste card.
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-3 rounded-lg border p-3">
              <p className="text-xs font-medium">Anexos</p>
              {uploadProgress !== null ? (
                <p className="text-xs text-muted-foreground">
                  Enviando {selectedUploadFileName}: {uploadProgress}%
                </p>
              ) : null}
              <div className="space-y-2">
                {(attachmentsQuery.data ?? []).length === 0 ? (
                  <p className="text-xs text-muted-foreground">Nenhum anexo.</p>
                ) : (
                  (attachmentsQuery.data ?? []).map((attachment) => (
                    <div
                      key={attachment.id}
                      className="flex items-center justify-between gap-3 rounded-md border p-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium">
                          {attachment.originalName}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {formatBytes(attachment.sizeBytes)} -{" "}
                          {format(
                            new Date(attachment.createdAt),
                            "dd/MM/yyyy HH:mm",
                          )}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <a
                          href={tasksService.getAttachmentDownloadUrl(
                            task.id,
                            attachment.id,
                          )}
                          className="inline-flex"
                          target="_blank"
                          rel="noreferrer"
                        >
                          <Button
                            type="button"
                            size="icon-xs"
                            variant="outline"
                          >
                            <Download className="size-3" />
                          </Button>
                        </a>
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="outline"
                          onClick={() => handleDeleteAttachment(attachment.id)}
                          disabled={deleteAttachmentMutation.isPending}
                        >
                          <Trash2 className="size-3" />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <label className="inline-flex">
                <input
                  type="file"
                  className="hidden"
                  accept=".pdf,.png,.jpg,.jpeg,.txt"
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null;
                    handleFileUpload(file);
                    event.target.value = "";
                  }}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="w-full"
                  disabled={uploadAttachmentMutation.isPending}
                  asChild
                >
                  <span>
                    {uploadAttachmentMutation.isPending ? (
                      <Loader2 className="size-3 animate-spin" />
                    ) : (
                      <Upload className="size-3" />
                    )}
                    Enviar
                  </span>
                </Button>
              </label>{" "}
            </div>

            <div className="rounded-lg border border-dashed p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-medium">Historico</p>
                {historyQuery.data?.meta.totalPages &&
                historyQuery.data.meta.totalPages > 1 ? (
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      disabled={historyPage <= 1}
                      onClick={() =>
                        setHistoryPage((prev) => Math.max(1, prev - 1))
                      }
                    >
                      Anterior
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      disabled={
                        historyPage >= historyQuery.data.meta.totalPages
                      }
                      onClick={() =>
                        setHistoryPage((prev) =>
                          Math.min(
                            historyQuery.data?.meta.totalPages ?? prev,
                            prev + 1,
                          ),
                        )
                      }
                    >
                      Proxima
                    </Button>
                  </div>
                ) : null}
              </div>

              {historyQuery.isLoading ? (
                <p className="text-xs text-muted-foreground">
                  Carregando historico...
                </p>
              ) : historyQuery.isError ? (
                <p className="text-xs text-destructive">
                  Erro ao carregar historico.
                </p>
              ) : (historyQuery.data?.data.length ?? 0) === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Sem movimentacoes para este card.
                </p>
              ) : (
                <ScrollArea className="h-48 pr-3">
                  <div className="space-y-2">
                    {historyQuery.data?.data.map((entry) => (
                      <div
                        key={entry.id}
                        className="rounded border p-2 text-xs"
                      >
                        <p className="font-medium">
                          {entry.changedBy.name} moveu de{" "}
                          {entry.fromStatus
                            ? STATUS_LABELS[entry.fromStatus]
                            : "-"}{" "}
                          para {STATUS_LABELS[entry.toStatus]}
                        </p>
                        <p className="text-muted-foreground">
                          {format(
                            new Date(entry.changedAt),
                            "dd/MM/yyyy HH:mm",
                          )}
                        </p>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </div>

            <Button
              type="button"
              variant="destructive"
              className="mt-4 w-full"
              onClick={() => setShowDeleteConfirm(true)}
              disabled={
                deleteTaskMutation.isPending || updateTaskMutation.isPending
              }
            >
              {deleteTaskMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Trash2 className="size-4" />
              )}
              Excluir card
            </Button>
          </div>

          <DialogFooter className="justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={
                updateTaskMutation.isPending || deleteTaskMutation.isPending
              }
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              disabled={
                updateTaskMutation.isPending || deleteTaskMutation.isPending
              }
            >
              {updateTaskMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : null}
              Salvar alteracoes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir card</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir o card{" "}
              <strong>&quot;{task.title}&quot;</strong>? Esta acao nao pode ser
              desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              <Button
                type="button"
                variant="outline"
                disabled={deleteTaskMutation.isPending}
              >
                Cancelar
              </Button>
            </AlertDialogCancel>
            <AlertDialogAction>
              <Button
                type="button"
                variant="destructive"
                onClick={handleDeleteTask}
                disabled={deleteTaskMutation.isPending}
              >
                {deleteTaskMutation.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : null}
                Excluir
              </Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={showDeleteAttachmentConfirm}
        onOpenChange={setShowDeleteAttachmentConfirm}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir anexo</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja remover este anexo? Esta acao nao pode ser
              desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              <Button
                type="button"
                variant="outline"
                disabled={deleteAttachmentMutation.isPending}
              >
                Cancelar
              </Button>
            </AlertDialogCancel>
            <AlertDialogAction>
              <Button
                type="button"
                variant="destructive"
                onClick={confirmDeleteAttachment}
                disabled={deleteAttachmentMutation.isPending}
              >
                {deleteAttachmentMutation.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : null}
                Excluir
              </Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
