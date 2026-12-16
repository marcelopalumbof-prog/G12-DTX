/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { applyTheme, useApp } from "./app-provider";

export function ThemeToggle() {
  const { data, setTheme } = useApp();
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("geracoes-tema") || "sistema";
    const isDark = saved === "escuro" || (saved === "sistema" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    setDark(isDark);
  }, []);

  function toggle() {
    const next = dark ? "claro" : "escuro";
    setTheme(next);
    setDark(!dark);
    void data;
  }

  return (
    <button className="icon-button" onClick={toggle} aria-label={dark ? "Ativar tema claro" : "Ativar tema escuro"} title={dark ? "Tema claro" : "Tema escuro"}>
      {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
    </button>
  );
}

export function applyStoredTheme(theme: "claro" | "escuro" | "sistema") {
  applyTheme(theme);
}
