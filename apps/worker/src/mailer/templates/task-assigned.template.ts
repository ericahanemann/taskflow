import { TaskAssignedPayload } from "../../notifications/notification.types";

export function taskAssignedEmail(p: TaskAssignedPayload): {
  subject: string;
  text: string;
  html: string;
} {
  return {
    subject: `[TaskFlow] Você foi atribuído ao card "${p.taskTitle}"`,
    text: [
      `Olá ${p.assigneeName},`,
      "",
      `${p.assignedByName} atribuiu o card "${p.taskTitle}" a você no TaskFlow.`,
      "",
      "Acesse o app para ver os detalhes e começar a trabalhar.",
      "",
      "— Equipe TaskFlow",
    ].join("\n"),
    html: `
<p>Olá <strong>${escapeHtml(p.assigneeName)}</strong>,</p>
<p>
  <strong>${escapeHtml(p.assignedByName)}</strong> atribuiu o card
  <strong>"${escapeHtml(p.taskTitle)}"</strong> a você no TaskFlow.
</p>
<p>Acesse o app para ver os detalhes e começar a trabalhar.</p>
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
