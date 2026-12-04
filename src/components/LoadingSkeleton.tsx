export default function LoadingSkeleton() {
  return (
    <div className="flex h-dvh flex-col" role="status" aria-label="Loading">
      <div className="h-14 border-b border-border" />
      <div className="mx-auto w-full max-w-3xl flex-1 space-y-4 px-6 py-10">
        <div className="h-8 w-2/3 animate-pulse rounded-lg bg-muted" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}
