export default function RouteLoading() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Loading portal page">
      <div className="mb-4 space-y-2 sm:mb-6">
        <div className="h-6 w-40 rounded-lg bg-slate-200 sm:h-8 sm:w-56" />
        <div className="h-3 w-64 max-w-full rounded bg-slate-200/70 sm:h-4 sm:w-96" />
      </div>
      <div className="mb-4 grid grid-cols-2 gap-2 sm:mb-6 sm:gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-14 rounded-xl border border-slate-200 bg-white shadow-sm sm:h-24 sm:rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-3 sm:gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="h-56 rounded-xl border border-slate-200 bg-white shadow-sm sm:h-72 sm:rounded-2xl" />
        <div className="h-40 rounded-xl border border-slate-200 bg-white shadow-sm sm:h-72 sm:rounded-2xl" />
      </div>
    </div>
  );
}
