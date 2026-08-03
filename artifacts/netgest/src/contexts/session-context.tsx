import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import { useLocation } from "wouter";

export type Role = "patron" | "employe";

export interface SessionData {
  role: Role | null;
  maquisId: number | null;
  maquisNom: string | null;
  maquisCode: string | null;
  maquisParrainage: string | null;
  modeSolo: boolean;
  employeId: number | null;
  employePrenom: string | null;
}

interface SessionActions {
  loginPatron: (
    maquisId: number,
    nom: string,
    code: string,
    parrainage: string,
    modeSolo: boolean
  ) => void;
  loginEmploye: (
    maquisId: number,
    nom: string,
    code: string,
    employeId: number,
    prenom: string
  ) => void;
  logout: () => void;
}

export type SessionContextType = SessionData & SessionActions;

const SessionContext = createContext<SessionContextType | null>(null);

function readSession(): SessionData {
  return {
    role: localStorage.getItem("netgest_role") as Role | null,
    maquisId: Number(localStorage.getItem("netgest_maquis_id")) || null,
    maquisNom: localStorage.getItem("netgest_maquis_nom"),
    maquisCode: localStorage.getItem("netgest_maquis_code"),
    maquisParrainage: localStorage.getItem("netgest_maquis_parrainage"),
    modeSolo: localStorage.getItem("netgest_mode_solo") === "true",
    employeId: Number(localStorage.getItem("netgest_employe_id")) || null,
    employePrenom: localStorage.getItem("netgest_employe_prenom"),
  };
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [, setLocation] = useLocation();
  const [session, setSession] = useState<SessionData>(readSession);

  const loginPatron = useCallback(
    (maquisId: number, nom: string, code: string, parrainage: string, modeSolo: boolean) => {
      localStorage.setItem("netgest_role", "patron");
      localStorage.setItem("netgest_maquis_id", String(maquisId));
      localStorage.setItem("netgest_maquis_nom", nom);
      localStorage.setItem("netgest_maquis_code", code);
      localStorage.setItem("netgest_maquis_parrainage", parrainage);
      localStorage.setItem("netgest_mode_solo", String(modeSolo));
      localStorage.removeItem("netgest_employe_id");
      localStorage.removeItem("netgest_employe_prenom");
      setSession({
        role: "patron",
        maquisId,
        maquisNom: nom,
        maquisCode: code,
        maquisParrainage: parrainage,
        modeSolo,
        employeId: null,
        employePrenom: null,
      });
      setLocation("/scan");
    },
    [setLocation]
  );

  const loginEmploye = useCallback(
    (maquisId: number, nom: string, code: string, employeId: number, prenom: string) => {
      localStorage.setItem("netgest_role", "employe");
      localStorage.setItem("netgest_maquis_id", String(maquisId));
      localStorage.setItem("netgest_maquis_nom", nom);
      localStorage.setItem("netgest_maquis_code", code);
      localStorage.removeItem("netgest_maquis_parrainage");
      localStorage.removeItem("netgest_mode_solo");
      localStorage.setItem("netgest_employe_id", String(employeId));
      localStorage.setItem("netgest_employe_prenom", prenom);
      setSession({
        role: "employe",
        maquisId,
        maquisNom: nom,
        maquisCode: code,
        maquisParrainage: null,
        modeSolo: false,
        employeId,
        employePrenom: prenom,
      });
      setLocation("/scan");
    },
    [setLocation]
  );

  const logout = useCallback(() => {
    localStorage.removeItem("netgest_role");
    localStorage.removeItem("netgest_maquis_id");
    localStorage.removeItem("netgest_maquis_nom");
    localStorage.removeItem("netgest_maquis_code");
    localStorage.removeItem("netgest_maquis_parrainage");
    localStorage.removeItem("netgest_mode_solo");
    localStorage.removeItem("netgest_employe_id");
    localStorage.removeItem("netgest_employe_prenom");
    setSession({
      role: null,
      maquisId: null,
      maquisNom: null,
      maquisCode: null,
      maquisParrainage: null,
      modeSolo: false,
      employeId: null,
      employePrenom: null,
    });
    setLocation("/");
  }, [setLocation]);

  return (
    <SessionContext.Provider value={{ ...session, loginPatron, loginEmploye, logout }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside <SessionProvider>");
  return ctx;
}
