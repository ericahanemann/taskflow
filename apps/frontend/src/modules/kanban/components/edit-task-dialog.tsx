"use client";

import { useMemo, useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarIcon } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  PRIORITY_LABELS,
  type TaskItem,
  type TaskPriority,
} from "@/modules/kanban/types";
import { useUpdateTask } from "@/modules/tasks/use-tasks";

interface EditTaskDialogProps {
  task: TaskItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface TaskDraft {
  title: string;
  description: string;
  assignee: string;
  priority: TaskPriority;
  dueDate: Date | null;
  tagsText: string;
}

function buildDraft(task: TaskItem): TaskDraft {
  return {
    title: task.title,
    description: task.description,
    assignee: task.assignee,
    priority: task.priority,
    dueDate: task.dueDate ? new Date(task.dueDate) : null,
    tagsText: task.tags.join(", "),
  };
}

export function EditTaskDialog({
  task,
  open,
  onOpenChange,
}: EditTaskDialogProps) {
  const [draft, setDraft] = useState<TaskDraft | null>(null);
  const [draftTaskId, setDraftTaskId] = useState<string | null>(null);
  const updateTaskMutation = useUpdateTask();

  // reset draft when task changes
  if (open && task?.id !== draftTaskId) {
    setDraftTaskId(task?.id ?? null);
    setDraft(task ? buildDraft(task) : null);
  }

  // clear draft when dialog closes
  if (!open && draftTaskId !== null) {
    setDraftTaskId(null);
    setDraft(null);
  }

  const tagPreview = useMemo(() => {
    if (!draft) {
      return [];
    }

    return draft.tagsText
      .split(",")
      .map((tag) => tag.trim().toLowerCase())
      .filter(Boolean);
  }, [draft]);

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
          dueDate: draft.dueDate
            ? format(draft.dueDate, "yyyy-MM-dd")
            : undefined,
        },
      },
      {
        onSuccess: () => {
          onOpenChange(false);
        },
      },
    );
  }

  if (!task || !draft) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-hidden sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Editar card</DialogTitle>
          <DialogDescription>
            Ajuste os dados da tarefa sem sair do board.
          </DialogDescription>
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
              <Input
                id="task-assignee"
                value={draft.assignee}
                onChange={(event) =>
                  setDraft((prev) =>
                    prev
                      ? {
                          ...prev,
                          assignee: event.target.value,
                        }
                      : prev,
                  )
                }
                placeholder="Nome do responsavel"
              />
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
            <Input
              id="task-tags"
              value={draft.tagsText}
              onChange={(event) =>
                setDraft((prev) =>
                  prev
                    ? {
                        ...prev,
                        tagsText: event.target.value,
                      }
                    : prev,
                )
              }
              placeholder="frontend, backlog, urgente"
            />
            <div className="flex flex-wrap gap-1">
              {tagPreview.length > 0 ? (
                tagPreview.map((tag) => (
                  <Badge key={tag} variant="secondary">
                    {tag}
                  </Badge>
                ))
              ) : (
                <p className="text-xs text-muted-foreground">
                  Separe as tags por virgula.
                </p>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-dashed p-3">
            <p className="text-xs font-medium">Historico</p>
            <p className="text-xs text-muted-foreground">
              Integracao do historico real sera conectada com a API de
              TaskHistory.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button type="button" onClick={handleSave}>
            Salvar alteracoes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
