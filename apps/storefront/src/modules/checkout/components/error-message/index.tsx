import { storeErrorMessage } from "@/lib/util/store-error-message"

const ErrorMessage = ({ error, 'data-testid': dataTestid }: { error?: string | null, 'data-testid'?: string }) => {
  if (!error) {
    return null
  }

  return (
    <div className="pt-2 text-rose-500 text-small-regular" data-testid={dataTestid}>
      <span>{storeErrorMessage(error)}</span>
    </div>
  )
}

export default ErrorMessage
