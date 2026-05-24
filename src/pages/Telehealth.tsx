import MessagesPanel from "../components/MessagesPanel";
import { useAuth } from "../context/AuthContext";

export default function Telehealth() {
  const { user } = useAuth();
  const isStaff = user?.role === "doctor" || user?.role === "admin";

  return (
    <div className="flex max-w-5xl flex-col gap-4 h-full min-h-0">
      <div className="shrink-0">
        <h1 className="text-2xl font-bold text-foreground">Telehealth</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          {isStaff
            ? "Message patients and send video session links for telehealth appointments."
            : "Chat with your care team. Video session links appear here when your GP sends them."}
        </p>
      </div>
      <div className="min-h-0 flex-1">
        <MessagesPanel showInviteForm={isStaff} panelTitle="Telehealth" className="max-h-none h-full" />
      </div>
    </div>
  );
}
