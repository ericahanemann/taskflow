"use client";

import { Loader2, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  PRIORITY_LABELS,
  type TaskPriority,
  type TaskStatus,
} from "@/modules/kanban/types";
import { useCreateTask } from "@/modules/tasks/use-tasks";

const PRIORITY_ORDER: TaskPriority[] = ["LOW", "MEDIUM", "HIGH"];
const DEFAULT_PRIORITY: TaskPriority = "MEDIUM";
const DEFAULT_STATUS: TaskStatus = "TODO";

interface CreateTaskDialogProps {
  defaultStatus?: TaskStatus;
  trigger?: React.ReactNode;
}

/**
 * @component CreateTaskDialog
 * @description Modal de criacao de card com status fixo da coluna de origem e validacao basica de formulario.
 */
export function CreateTaskDialog({
  defaultStatus,
  trigger,
}: CreateTaskDialogProps = {}) {
  const createTaskMutation = useCreateTask();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>(DEFAULT_PRIORITY);
  const fixedStatus = defaultStatus ?? DEFAULT_STATUS;

  function resetForm() {
    setTitle("");
    setDescription("");
    setPriority(DEFAULT_PRIORITY);
  }

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);

    if (!nextOpen && !createTaskMutation.isPending) {
      resetForm();
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const normalizedTitle = title.trim();
    if (!normalizedTitle) {
      return;
    }

    createTaskMutation.mutate(
      {
        title: normalizedTitle,
        description: description.trim() || undefined,
        status: fixedStatus,
        priority,
      },
      {
        onSuccess: () => {
          resetForm();
          setOpen(false);
        },
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button type="button" className="gap-2">
            <Plus className="size-4" />
            Novo card
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="sm:max-w-lg" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle className="text-xl">Novo card</DialogTitle>
        </DialogHeader>

        <form
          id="create-task-form"
          onSubmit={handleSubmit}
          className="space-y-4"
        >
          <div className="grid gap-2">
            <Label htmlFor="new-task-title">Titulo</Label>
            <Input
              id="new-task-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Ex: Revisar PR da sprint"
              maxLength={200}
              autoFocus
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="new-task-description">Descricao</Label>
            <Textarea
              id="new-task-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Detalhes da tarefa (opcional)"
              maxLength={2000}
              rows={4}
            />
          </div>

          <div className="grid gap-2">
            <Label>Prioridade</Label>
            <Select
              value={priority}
              onValueChange={(value) => setPriority(value as TaskPriority)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRIORITY_ORDER.map((priorityValue) => (
                  <SelectItem key={priorityValue} value={priorityValue}>
                    {PRIORITY_LABELS[priorityValue]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </form>

        <DialogFooter className="justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={createTaskMutation.isPending}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="create-task-form"
            disabled={createTaskMutation.isPending || !title.trim()}
          >
            {createTaskMutation.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : null}
            Criar card
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
