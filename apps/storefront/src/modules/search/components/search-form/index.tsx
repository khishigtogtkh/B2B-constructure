import { clx } from "@medusajs/ui"

type SearchFormProps = {
  countryCode: string
  defaultValue?: string
  className?: string
}

/** Plain GET form so search works without JavaScript and for browser agents. */
const SearchForm = ({
  countryCode,
  defaultValue,
  className,
}: SearchFormProps) => (
  <form
    role="search"
    method="get"
    action={`/${countryCode}/search`}
    className={clx("flex gap-2", className)}
    {...{
      toolname: "search_products",
      tooldescription: "Түлхүүр үгээр бүтээгдэхүүн хайх",
    }}
  >
    <label htmlFor="search-q" className="sr-only">
      Бүтээгдэхүүн хайх
    </label>
    <input
      id="search-q"
      type="search"
      name="q"
      defaultValue={defaultValue}
      placeholder="Бүтээгдэхүүн хайх"
      className="flex-1 h-10 px-4 border rounded-full border-ui-border-base bg-ui-bg-field txt-compact-medium"
    />
    <button
      type="submit"
      className="h-10 px-4 rounded-full bg-neutral-900 text-white text-sm hover:bg-neutral-800"
    >
      Хайх
    </button>
  </form>
)

export default SearchForm
