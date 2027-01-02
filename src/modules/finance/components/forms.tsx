"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { createAccount, deleteTransaction, saveTransaction } from "../actions";
import { accountSchema, transactionSchema } from "../schemas";
import type { Account, Transaction } from "../service";

const buttonClass = "rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50";
const inputClass = "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm";

export function AccountForm() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<z.input<typeof accountSchema>>({
    resolver: zodResolver(accountSchema),
    defaultValues: { name: "", scope: "personal" },
  });
  return (
    <form className="space-y-3" onSubmit={handleSubmit(async (values) => {
      setMessage("");
      try {
        const result = await createAccount(values);
        setMessage(result.message);
        if (result.ok) {
          reset();
          router.refresh();
        }
      } catch {
        setMessage("Não foi possível conectar ao servidor.");
      }
    })}>
      <label className="block space-y-1">
        <span>Nome da conta</span>
        <input className={inputClass} maxLength={100} {...register("name")} />
        {errors.name && <span role="alert" className="text-sm text-destructive">{errors.name.message}</span>}
      </label>
      <label className="block space-y-1">
        <span>Visibilidade</span>
        <select className={inputClass} {...register("scope")}>
          <option value="personal">Individual — somente você</option>
          <option value="shared">Compartilhada — membros do ambiente</option>
        </select>
      </label>
      {message && <p role="status">{message}</p>}
      <button className={buttonClass} disabled={isSubmitting}>{isSubmitting ? "Criando..." : "Criar conta"}</button>
    </form>
  );
}

function TransactionForm({ accounts, transaction, onSaved }: {
  accounts: Account[];
  transaction?: Transaction;
  onSaved?: () => void;
}) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const eligibleAccounts = transaction ? accounts.filter((account) => account.scope === transaction.scope) : accounts;
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<z.input<typeof transactionSchema>>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      accountId: transaction?.account_id ?? eligibleAccounts[0]?.id ?? "",
      description: transaction?.description ?? "",
      amount: transaction?.amount.replace(".", ",") ?? "",
      type: transaction?.type ?? "expense",
      date: transaction?.occurred_date ?? "",
    },
  });

  if (!eligibleAccounts.length) return <p>Crie uma conta antes de adicionar lançamentos.</p>;
  return (
    <form className="space-y-3" onSubmit={handleSubmit(async (values) => {
      setMessage("");
      try {
        const result = await saveTransaction(values, transaction?.id);
        setMessage(result.message);
        if (result.ok) {
          if (!transaction) reset({ ...values, description: "", amount: "" });
          onSaved?.();
          router.refresh();
        }
      } catch {
        setMessage("Não foi possível conectar ao servidor.");
      }
    })}>
      <label className="block space-y-1">
        <span>Conta</span>
        <select className={inputClass} {...register("accountId")}>
          {eligibleAccounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name} — {account.scope === "personal" ? "individual" : "compartilhada"}
            </option>
          ))}
        </select>
        {errors.accountId && <span role="alert" className="text-sm text-destructive">{errors.accountId.message}</span>}
      </label>
      <label className="block space-y-1">
        <span>Descrição</span>
        <input className={inputClass} maxLength={200} {...register("description")} />
        {errors.description && <span role="alert" className="text-sm text-destructive">{errors.description.message}</span>}
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1">
          <span>Valor</span>
          <input className={inputClass} inputMode="decimal" placeholder="0,00" {...register("amount")} />
          {errors.amount && <span role="alert" className="text-sm text-destructive">{errors.amount.message}</span>}
        </label>
        <label className="block space-y-1">
          <span>Tipo</span>
          <select className={inputClass} {...register("type")}>
            <option value="expense">Despesa</option>
            <option value="income">Receita</option>
          </select>
        </label>
      </div>
      <label className="block space-y-1">
        <span>Data</span>
        <input className={inputClass} type="date" min="1900-01-01" max="9998-12-31" {...register("date")} />
        {errors.date && <span role="alert" className="text-sm text-destructive">{errors.date.message}</span>}
      </label>
      <p className="text-sm text-muted-foreground">O lançamento terá a mesma visibilidade da conta.</p>
      {message && <p role="status">{message}</p>}
      <button className={buttonClass} disabled={isSubmitting}>
        {isSubmitting ? "Salvando..." : transaction ? "Salvar alterações" : "Adicionar lançamento"}
      </button>
    </form>
  );
}

export function NewTransactionForm({ accounts }: { accounts: Account[] }) {
  return <TransactionForm accounts={accounts} />;
}

export function TransactionControls({ accounts, transaction }: { accounts: Account[]; transaction: Transaction }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <div className="space-y-3">
      <div className="flex gap-4 text-sm">
        <button className="text-primary underline" onClick={() => setEditing(!editing)}>
          {editing ? "Cancelar edição" : "Editar"}
        </button>
        <button className="text-destructive underline disabled:opacity-50" disabled={pending} onClick={async () => {
          if (!window.confirm("Excluir este lançamento?")) return;
          setPending(true);
          setMessage("");
          try {
            const result = await deleteTransaction(transaction.id);
            setMessage(result.message);
            if (result.ok) router.refresh();
          } catch {
            setMessage("Não foi possível conectar ao servidor.");
          } finally {
            setPending(false);
          }
        }}>Excluir</button>
      </div>
      {message && <p role="status">{message}</p>}
      {editing && <TransactionForm accounts={accounts} transaction={transaction} onSaved={() => setEditing(false)} />}
    </div>
  );
}
