"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { addGuest, deleteGuest } from "../actions";
import { guestSchema } from "../schemas";

const input = "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm";
const button = "rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50";

export function GuestForm() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<z.input<typeof guestSchema>>({
    resolver: zodResolver(guestSchema), defaultValues: { name: "", side: "both", companions: "0" },
  });
  return (
    <form className="space-y-3" onSubmit={handleSubmit(async (values) => {
      setMessage("");
      try {
        const result = await addGuest(values);
        setMessage(result.message);
        if (result.ok) { reset(); router.refresh(); }
      } catch { setMessage("Não foi possível conectar ao servidor."); }
    })}>
      <label className="block space-y-1"><span>Nome</span><input className={input} maxLength={200} {...register("name")} />
        {errors.name && <span role="alert" className="text-sm text-destructive">{errors.name.message}</span>}
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1"><span>Lado</span><select className={input} {...register("side")}>
          <option value="both">Ambos</option><option value="bride">Noiva</option><option value="groom">Noivo</option>
        </select></label>
        <label className="block space-y-1"><span>Acompanhantes</span>
          <input className={input} type="number" inputMode="numeric" min={0} max={20} step={1} {...register("companions")} />
          {errors.companions && <span role="alert" className="text-sm text-destructive">{errors.companions.message}</span>}
        </label>
      </div>
      {message && <p role="status">{message}</p>}
      <button className={button} disabled={isSubmitting}>{isSubmitting ? "Adicionando..." : "Adicionar convidado"}</button>
    </form>
  );
}

export function DeleteGuestButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <div className="shrink-0 text-right">
      <button className="text-sm text-destructive underline disabled:opacity-50" disabled={pending}
        aria-label={`Excluir ${name}`} onClick={async () => {
          if (!window.confirm(`Excluir ${name} da lista de convidados?`)) return;
          setPending(true); setMessage("");
          try { const result = await deleteGuest(id); setMessage(result.message); if (result.ok) router.refresh(); }
          catch { setMessage("Não foi possível conectar ao servidor."); }
          finally { setPending(false); }
        }}>Excluir</button>
      {message && <p role="status" className="text-sm">{message}</p>}
    </div>
  );
}
