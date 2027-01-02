"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { addContribution, deleteGoal, deletePurchase, saveGoal, savePurchase } from "../actions";
import { contributionSchema, goalSchema, purchaseSchema } from "../schemas";
import type { Goal, ProjectChoice, Purchase } from "../service";

const input = "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm";
const button = "rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50";

export function PurchaseForm({ choices, purchase, onSaved }: { choices: ProjectChoice[]; purchase?: Purchase; onSaved?: () => void }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<z.input<typeof purchaseSchema>>({
    resolver: zodResolver(purchaseSchema),
    defaultValues: {
      name: purchase?.name ?? "", category: purchase?.category ?? "", room: purchase?.room ?? "",
      projectId: purchase?.project_id ?? "", estimatedPrice: purchase?.estimated_price?.replace(".", ",") ?? "",
      actualPrice: purchase?.actual_price?.replace(".", ",") ?? "", status: purchase?.status ?? "planned",
    },
  });
  return (
    <form className="space-y-3" onSubmit={handleSubmit(async (values) => {
      setMessage("");
      try {
        const result = await savePurchase(values, purchase?.id);
        setMessage(result.message);
        if (result.ok) { if (!purchase) reset(); onSaved?.(); router.refresh(); }
      } catch { setMessage("Não foi possível conectar ao servidor."); }
    })}>
      <label className="block space-y-1"><span>Nome</span><input className={input} maxLength={200} {...register("name")} />
        {errors.name && <span role="alert" className="text-sm text-destructive">{errors.name.message}</span>}
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1"><span>Categoria (opcional)</span><input className={input} maxLength={100} {...register("category")} />
          {errors.category && <span role="alert" className="text-sm text-destructive">{errors.category.message}</span>}
        </label>
        <label className="block space-y-1"><span>Ambiente (opcional)</span><input className={input} maxLength={100} {...register("room")} />
          {errors.room && <span role="alert" className="text-sm text-destructive">{errors.room.message}</span>}
        </label>
      </div>
      <label className="block space-y-1"><span>Projeto (opcional)</span><select className={input} {...register("projectId")}>
        <option value="">Sem projeto</option>
        {choices.map((choice) => <option key={choice.id} value={choice.id}>{choice.name}</option>)}
      </select>
        {errors.projectId && <span role="alert" className="text-sm text-destructive">{errors.projectId.message}</span>}
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1"><span>Preço estimado (opcional)</span><input className={input} inputMode="decimal" placeholder="0,00" {...register("estimatedPrice")} />
          {errors.estimatedPrice && <span role="alert" className="text-sm text-destructive">{errors.estimatedPrice.message}</span>}
        </label>
        <label className="block space-y-1"><span>Preço real (opcional)</span><input className={input} inputMode="decimal" placeholder="0,00" {...register("actualPrice")} />
          {errors.actualPrice && <span role="alert" className="text-sm text-destructive">{errors.actualPrice.message}</span>}
        </label>
      </div>
      <label className="block space-y-1"><span>Status</span><select className={input} {...register("status")}>
        <option value="planned">Planejada</option><option value="research">Em pesquisa</option><option value="purchased">Comprada</option>
      </select></label>
      {message && <p role="status">{message}</p>}
      <button className={button} disabled={isSubmitting}>{isSubmitting ? "Salvando..." : purchase ? "Salvar compra" : "Criar compra"}</button>
    </form>
  );
}

export function PurchaseControls({ purchase, choices }: { purchase: Purchase; choices: ProjectChoice[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <div className="space-y-3">
      <div className="flex gap-4 text-sm">
        <button className="text-primary underline" onClick={() => setEditing(!editing)}>{editing ? "Cancelar edição" : "Editar"}</button>
        <button className="text-destructive underline disabled:opacity-50" disabled={pending} onClick={async () => {
          if (!window.confirm("Excluir esta compra?")) return;
          setPending(true); setMessage("");
          try { const result = await deletePurchase(purchase.id); setMessage(result.message); if (result.ok) router.refresh(); }
          catch { setMessage("Não foi possível conectar ao servidor."); }
          finally { setPending(false); }
        }}>Excluir</button>
      </div>
      {message && <p role="status">{message}</p>}
      {editing && <PurchaseForm choices={choices} purchase={purchase} onSaved={() => setEditing(false)} />}
    </div>
  );
}

export function GoalForm({ goal, onSaved }: { goal?: Goal; onSaved?: () => void }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<z.input<typeof goalSchema>>({
    resolver: zodResolver(goalSchema),
    defaultValues: {
      name: goal?.name ?? "", description: goal?.description ?? "", scope: goal?.scope ?? "personal",
      targetAmount: goal?.target_amount.replace(".", ",") ?? "", targetDate: goal?.target_date ?? "", justification: "",
    },
  });
  return (
    <form className="space-y-3" onSubmit={handleSubmit(async (values) => {
      setMessage("");
      try {
        const result = await saveGoal(values, goal?.id);
        setMessage(result.message);
        if (result.ok) { if (!goal) reset(); onSaved?.(); router.refresh(); }
      } catch { setMessage("Não foi possível conectar ao servidor."); }
    })}>
      <label className="block space-y-1"><span>Nome</span><input className={input} maxLength={100} {...register("name")} />
        {errors.name && <span role="alert" className="text-sm text-destructive">{errors.name.message}</span>}
      </label>
      <label className="block space-y-1"><span>Descrição</span><textarea className={input} maxLength={2000} {...register("description")} />
        {errors.description && <span role="alert" className="text-sm text-destructive">{errors.description.message}</span>}
      </label>
      {goal ? <><input type="hidden" {...register("scope")} /><p>Visibilidade: {goal.scope === "personal" ? "individual" : "compartilhada"} (não pode ser alterada)</p></> : (
        <label className="block space-y-1"><span>Visibilidade</span><select className={input} {...register("scope")}>
          <option value="personal">Individual — somente você</option><option value="shared">Compartilhada — membros do ambiente</option>
        </select></label>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1"><span>Valor desejado</span><input className={input} inputMode="decimal" placeholder="0,00" {...register("targetAmount")} />
          {errors.targetAmount && <span role="alert" className="text-sm text-destructive">{errors.targetAmount.message}</span>}
        </label>
        <label className="block space-y-1"><span>Data objetivo (opcional)</span><input className={input} type="date" min="1900-01-01" max="9998-12-31" {...register("targetDate")} />
          {errors.targetDate && <span role="alert" className="text-sm text-destructive">{errors.targetDate.message}</span>}
        </label>
      </div>
      {goal && <label className="block space-y-1"><span>Justificativa, se a alteração fizer o acumulado ultrapassar a meta pela primeira vez</span>
        <textarea className={input} maxLength={1000} {...register("justification")} />
        {errors.justification && <span role="alert" className="text-sm text-destructive">{errors.justification.message}</span>}
      </label>}
      {message && <p role="status">{message}</p>}
      <button className={button} disabled={isSubmitting}>{isSubmitting ? "Salvando..." : goal ? "Salvar meta" : "Criar meta"}</button>
    </form>
  );
}

export function GoalControls({ goal }: { goal: Goal }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <div className="space-y-3">
      <div className="flex gap-4">
        <button className="text-primary underline" onClick={() => setEditing(!editing)}>{editing ? "Cancelar edição" : "Editar meta"}</button>
        <button className="text-destructive underline disabled:opacity-50" disabled={pending} onClick={async () => {
          if (!window.confirm("Excluir esta meta permanentemente? Todo o histórico de contribuições também será apagado e não poderá ser recuperado.")) return;
          setPending(true); setMessage("");
          try {
            const result = await deleteGoal(goal.id); setMessage(result.message);
            if (result.ok) { router.push("/metas"); router.refresh(); }
          } catch { setMessage("Não foi possível conectar ao servidor."); }
          finally { setPending(false); }
        }}>Excluir meta</button>
      </div>
      {message && <p role="status">{message}</p>}
      {editing && <GoalForm goal={goal} onSaved={() => setEditing(false)} />}
    </div>
  );
}

export function ContributionForm({ goalId }: { goalId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<z.input<typeof contributionSchema>>({
    resolver: zodResolver(contributionSchema), defaultValues: { amount: "", justification: "" },
  });
  return (
    <form className="space-y-3" onSubmit={handleSubmit(async (values) => {
      if (!window.confirm(`Registrar a contribuição de ${values.amount}? Depois ela não poderá ser alterada ou removida.`)) return;
      setMessage("");
      try {
        const result = await addContribution(goalId, values); setMessage(result.message);
        if (result.ok) { reset(); router.refresh(); }
      } catch { setMessage("Não foi possível conectar ao servidor."); }
    })}>
      <label className="block space-y-1"><span>Valor da contribuição</span><input className={input} inputMode="decimal" placeholder="0,00" {...register("amount")} />
        {errors.amount && <span role="alert" className="text-sm text-destructive">{errors.amount.message}</span>}
      </label>
      <label className="block space-y-1"><span>Justificativa (obrigatória na primeira ultrapassagem da meta)</span>
        <textarea className={input} maxLength={1000} {...register("justification")} />
        {errors.justification && <span role="alert" className="text-sm text-destructive">{errors.justification.message}</span>}
      </label>
      {message && <p role="status">{message}</p>}
      <button className={button} disabled={isSubmitting}>{isSubmitting ? "Registrando..." : "Registrar contribuição"}</button>
    </form>
  );
}
