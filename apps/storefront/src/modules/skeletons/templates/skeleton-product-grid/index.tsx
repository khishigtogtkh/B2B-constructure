export default function SkeletonProductGrid({ count = 8 }: { count?: number }) {
  return (
    <div role="status" className="w-full">
      <span className="sr-only">Барааг ачаалж байна…</span>
      <ul
        className="grid grid-cols-1 small:grid-cols-3 medium:grid-cols-4 gap-3"
        data-testid="products-list-loader"
        aria-hidden="true"
      >
        {Array.from({ length: Math.min(count, 8) }, (_, i) => (
          <li key={i} className="store-panel p-3">
            <div className="store-skeleton aspect-square" />
            <div className="store-skeleton mt-4 h-4 w-4/5" />
            <div className="store-skeleton mt-3 h-5 w-1/2" />
            <div className="store-skeleton mt-4 h-11" />
          </li>
        ))}
      </ul>
    </div>
  )
}
