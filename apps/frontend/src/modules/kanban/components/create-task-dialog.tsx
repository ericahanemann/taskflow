"use client";

import { Loader2, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
  STATUS_LABELS,
  STATUS_ORDER,
  type TaskPriority,
  type TaskStatus,
} from "@/modules/kanban/types";
import { useCreateTask } from "@/modules/tasks/use-tasks";

const PRIORITY_ORDER: TaskPriority[] = ["LOW", "MEDIUM", "HIGH"];
const DEFAULT_PRIORITY: TaskPriority = "MEDIUM";
const DEFAULT_STATUS: TaskStatus = "TODO";

export function CreateTaskDialog() {
  const createTaskMutation = useCreateTask();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>(DEFAULT_STATUS);
  const [priority, setPriority] = useState<TaskPriority>(DEFAULT_PRIORITY);

  function resetForm() {
    setTitle("");
    setDescription("");
    setStatus(DEFAULT_STATUS);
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
        status,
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
        <Button type="button" className="gap-2">
          <Plus className="size-4" />
          Novo card
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Novo card</DialogTitle>
          <DialogDescription>
            Crie uma nova tarefa e adicione direto no board.
          </DialogDescription>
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

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label>Status inicial</Label>
              <Select
                value={status}
                onValueChange={(value) => setStatus(value as TaskStatus)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_ORDER.map((statusValue) => (
                    <SelectItem key={statusValue} value={statusValue}>
                      {STATUS_LABELS[statusValue]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
          </div>
        </form>

        <DialogFooter>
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
