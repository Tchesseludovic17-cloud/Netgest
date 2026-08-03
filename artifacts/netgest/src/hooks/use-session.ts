// Re-export from the shared context so all consumers share the same state
export { useSession, SessionProvider } from "@/contexts/session-context";
export type { Role, SessionData, SessionContextType } from "@/contexts/session-context";
