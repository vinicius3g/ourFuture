"use client";

import { Download } from "lucide-react";
import { useEffect, useState } from "react";

type InstallPrompt = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function InstallApp() {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [message, setMessage] = useState("");
  const [iosInstruction, setIosInstruction] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const frame = window.requestAnimationFrame(() => setIosInstruction(!standalone && ios));
    const listener = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPrompt);
    };
    window.addEventListener("beforeinstallprompt", listener);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("beforeinstallprompt", listener);
    };
  }, []);

  if (!prompt && !message && !iosInstruction) return null;
  if (!prompt) {
    return <p className="px-3 text-xs text-muted-foreground" role="status">
      {message || "No iPhone ou iPad: toque em Compartilhar e depois em “Adicionar à Tela de Início”."}
    </p>;
  }
  return (
    <div className="space-y-1">
      <button
        type="button"
        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground"
        onClick={async () => {
          await prompt.prompt();
          const choice = await prompt.userChoice;
          setMessage(choice.outcome === "accepted" ? "Aplicativo instalado." : "Instalação não concluída.");
          setIosInstruction(false);
          setPrompt(null);
        }}
      >
        <Download className="size-4" aria-hidden="true" />
        Instalar aplicativo
      </button>
    </div>
  );
}
