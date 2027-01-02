import { z } from "zod";

export const guestSideSchema = z.enum(["bride", "groom", "both"]);
export const guestSides = { bride: "Noiva", groom: "Noivo", both: "Ambos" } as const;

export const guestSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome.").max(200, "Use até 200 caracteres."),
  side: guestSideSchema,
  companions: z.string().trim().regex(/^(?:1?\d|20)$/, "Use um número inteiro entre 0 e 20."),
});

export function countPeople(guests: { companions: number }[]) {
  return guests.reduce((total, guest) => total + 1 + guest.companions, 0);
}
