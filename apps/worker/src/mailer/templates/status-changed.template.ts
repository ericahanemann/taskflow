import { TaskStatusChangedPayload } from "../../notifications/notification.types";

const STATUS_LABELS: Record<string, string> = {
  TODO: "A fazer",
  IN_PROGRESS: "Em progresso",
  IN_REVIEW: "Em revisão",
  DONE: "Concluído",
};

function label(status: string): string {
  return STATUS_LABELS[status] ?? status;
}

export function statusChangedEmail(p: TaskStatusChangedPayload): {
  subject: string;
  text: string;
  html: string;
} {
  const from = label(p.fromStatus);
  const to = label(p.toStatus);

  return {
    subject: `[TaskFlow] Status do card "${p.taskTitle}" foi alterado`,
    text: [
      `Olá ${p.assigneeName},`,
      "",
      `${p.changedByName} atualizou o status do card "${p.taskTitle}":`,
      `  ${from} → ${to}`,
      "",
      "Acesse o app para acompanhar o progresso.",
      "",
      "— Equipe TaskFlow",
    ].join("\n"),
    html: `
<p>Olá <strong>${escapeHtml(p.assigneeName)}</strong>,</p>
<p>
  <strong>${escapeHtml(p.changedByName)}</strong> atualizou o status do card
  <strong>"${escapeHtml(p.taskTitle)}"</strong>:
</p>
<p>
  <span style="color:#888">${escapeHtml(from)}</span>
  &nbsp;→&nbsp;
  <strong>${escapeHtml(to)}</strong>
</p>
<p>Acesse o app para acompanhar o progresso.</p>
<p style="color:#888;font-size:12px">— Equipe TaskFlow</p>
`.trim(),
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
