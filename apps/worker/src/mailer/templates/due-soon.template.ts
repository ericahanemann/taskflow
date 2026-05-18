import { TaskDueSoonPayload } from "../../notifications/notification.types";

export function dueSoonEmail(p: TaskDueSoonPayload): {
  subject: string;
  text: string;
  html: string;
} {
  const formattedDate = new Date(p.dueDate).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  });

  return {
    subject: `[TaskFlow] Card "${p.taskTitle}" vence em menos de 24h`,
    text: [
      `Olá ${p.assigneeName},`,
      "",
      `O card "${p.taskTitle}" vence em: ${formattedDate}`,
      "",
      "Acesse o app para atualizar o status antes do prazo.",
      "",
      "— Equipe TaskFlow",
    ].join("\n"),
    html: `
<p>Olá <strong>${escapeHtml(p.assigneeName)}</strong>,</p>
<p>
  O card <strong>"${escapeHtml(p.taskTitle)}"</strong> vence em:
  <strong>${escapeHtml(formattedDate)}</strong>
</p>
<p>Acesse o app para atualizar o status antes do prazo.</p>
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
