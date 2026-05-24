import MessagesPanel from "../../components/MessagesPanel";

export default function AdminChat() {
  return (
    <div className="flex max-w-5xl flex-col gap-4 h-full min-h-0">
      <div className="shrink-0">
        <h1 className="text-2xl font-bold text-foreground">Telehealth</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Message doctors and patients. Send the same welcome guidance to practitioners as needed.
        </p>
      </div>
      <div className="min-h-0 flex-1">
        <MessagesPanel showInviteForm panelTitle="Telehealth" className="max-h-none h-full" />
      </div>
    </div>
  );
}
