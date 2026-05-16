import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .min(1, "E-mail é obrigatório")
    .email("Digite um endereço de e-mail válido")
    .transform((val) => val.toLowerCase().trim()),

  password: z.string().min(1, "Senha é obrigatória"),
});

export const registerSchema = z
  .object({
    name: z
      .string()
      .min(2, "Nome deve ter no mínimo 2 caracteres")
      .max(100, "Nome muito longo")
      .transform((val) => val.trim()),

    email: z
      .string()
      .min(1, "E-mail é obrigatório")
      .email("Digite um endereço de e-mail válido")
      .transform((val) => val.toLowerCase().trim()),

    password: z
      .string()
      .min(8, "Senha deve ter no mínimo 8 caracteres")
      // bcrypt silently truncates passwords longer than 72 chars — enforce the limit here.
      .max(72, "Senha não pode exceder 72 caracteres"),

    confirmPassword: z.string().min(1, "Por favor confirme sua senha"),
  })
  .superRefine((data, ctx) => {
    // superRefine lets us attach the error to a specific field instead of the form root.
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: "custom",
        message: "As senhas não coincidem",
        path: ["confirmPassword"],
      });
    }
  });

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
