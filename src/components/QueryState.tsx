import { AlertCircle } from "lucide-react";
import { Skeleton } from "../app/components/ui/skeleton";

export function QueryLoading({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-16 w-full rounded-xl" />
      ))}
    </div>
  );
}

export function QueryError({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <AlertCircle className="w-10 h-10 text-red-500 mb-3" />
      <p className="font-medium text-foreground">{message || "Something went wrong"}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 text-sm text-primary font-medium hover:underline"
        >
          Try again
        </button>
      )}
    </div>
  );
}
