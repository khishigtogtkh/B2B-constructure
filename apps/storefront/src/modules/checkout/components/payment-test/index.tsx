import { Badge } from "@medusajs/ui"

const PaymentTest = ({ className }: { className?: string }) => {
  return (
    <Badge color="orange" className={className}>
      <span className="font-semibold">Анхааруулга</span> Зөвхөн туршилтад зориулав.
    </Badge>
  )
}

export default PaymentTest
