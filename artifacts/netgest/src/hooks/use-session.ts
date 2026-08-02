import { useState, useCallback } from 'react';
import { useLocation } from 'wouter';

export type Role = "patron" | "employe";

export interface SessionData {
  role: Role | null;
  maquisId: number | null;
  maquisNom: string | null;
  maquisCode: string | null;
  employeId: number | null;
  employePrenom: string | null;
}

export function useSession() {
  const [, setLocation] = useLocation();

  const [session, setSession] = useState<SessionData>(() => ({
    role: localStorage.getItem('netgest_role') as Role | null,
    maquisId: Number(localStorage.getItem('netgest_maquis_id')) || null,
    maquisNom: localStorage.getItem('netgest_maquis_nom'),
    maquisCode: localStorage.getItem('netgest_maquis_code'),
    employeId: Number(localStorage.getItem('netgest_employe_id')) || null,
    employePrenom: localStorage.getItem('netgest_employe_prenom'),
  }));

  const loginPatron = useCallback((maquisId: number, nom: string, code: string) => {
    localStorage.setItem('netgest_role', 'patron');
    localStorage.setItem('netgest_maquis_id', String(maquisId));
    localStorage.setItem('netgest_maquis_nom', nom);
    localStorage.setItem('netgest_maquis_code', code);
    setSession({
      role: 'patron',
      maquisId,
      maquisNom: nom,
      maquisCode: code,
      employeId: null,
      employePrenom: null,
    });
    setLocation('/scan');
  }, [setLocation]);

  const loginEmploye = useCallback((maquisId: number, nom: string, code: string, employeId: number, prenom: string) => {
    localStorage.setItem('netgest_role', 'employe');
    localStorage.setItem('netgest_maquis_id', String(maquisId));
    localStorage.setItem('netgest_maquis_nom', nom);
    localStorage.setItem('netgest_maquis_code', code);
    localStorage.setItem('netgest_employe_id', String(employeId));
    localStorage.setItem('netgest_employe_prenom', prenom);
    setSession({
      role: 'employe',
      maquisId,
      maquisNom: nom,
      maquisCode: code,
      employeId,
      employePrenom: prenom,
    });
    setLocation('/scan');
  }, [setLocation]);

  const logout = useCallback(() => {
    localStorage.removeItem('netgest_role');
    localStorage.removeItem('netgest_maquis_id');
    localStorage.removeItem('netgest_maquis_nom');
    localStorage.removeItem('netgest_maquis_code');
    localStorage.removeItem('netgest_employe_id');
    localStorage.removeItem('netgest_employe_prenom');
    setSession({
      role: null,
      maquisId: null,
      maquisNom: null,
      maquisCode: null,
      employeId: null,
      employePrenom: null,
    });
    setLocation('/');
  }, [setLocation]);

  return { ...session, loginPatron, loginEmploye, logout };
}
