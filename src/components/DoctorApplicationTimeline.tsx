import { Clock } from "lucide-react";

export type ApplicationHistoryEntry = {
  id: number;
  action: string;
  fromStatus?: string | null;
  toStatus?: string | null;
  actorType?: string;
  actorName?: string | null;
  notes?: string | null;
  at: string;
};

const ACTION_LABELS: Record<string, string> = {
  submitted: "Application submitted",
  approved: "Approved",
  rejected: "Rejected",
  more_info: "Application rejected",
};

const ACTION_STYLES: Record<string, string> = {
  submitted: "bg-blue-50 text-blue-700 border-blue-200",
  approved: "bg-green-50 text-green-700 border-green-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
  more_info: "bg-amber-50 text-amber-700 border-amber-200",
};

export default function DoctorApplicationTimeline({ history }: { history: ApplicationHistoryEntry[] }) {
  if (!history.length) {
    return <p className="text-sm text-muted-foreground">No activity recorded yet.</p>;
  }

  return (
    <ol className="space-y-3">
      {[...history].reverse().map((entry) => (
        <li key={entry.id} className="flex gap-3 text-sm">
          <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5">
            <Clock className="w-4 h-4 text-muted-foreground" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded-full border ${
                  ACTION_STYLES[entry.action] ?? "bg-muted text-foreground border-border"
                }`}
              >
                {ACTION_LABELS[entry.action] ?? entry.action}
              </span>
              <span className="text-xs text-muted-foreground">{entry.at}</span>
            </div>
            <p className="text-foreground mt-1">
              {entry.actorName ? (
                <>
                  <span className="font-medium">{entry.actorName}</span>
                  <span className="text-muted-foreground"> · {entry.actorType}</span>
                </>
              ) : (
                <span className="text-muted-foreground capitalize">{entry.actorType ?? "system"}</span>
              )}
              {entry.fromStatus && entry.toStatus && entry.fromStatus !== entry.toStatus && (
                <span className="text-muted-foreground">
                  {" "}
                  ({entry.fromStatus} → {entry.toStatus})
                </span>
              )}
            </p>
            {entry.notes && (
              <p className="text-muted-foreground mt-1 text-xs bg-muted/50 rounded-lg px-3 py-2 whitespace-pre-wrap">
                {entry.notes}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
