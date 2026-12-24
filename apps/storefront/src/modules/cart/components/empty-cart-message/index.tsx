import InteractiveLink from "@/modules/common/components/interactive-link"
import { Heading, Text } from "@medusajs/ui"

const EmptyCartMessage = () => {
  return (
    <div
      className="py-48 px-2 flex flex-col justify-center items-start"
      data-testid="empty-cart-message"
    >
      <Heading
        level="h1"
        className="flex flex-row text-3xl-regular gap-x-2 items-baseline"
      >
        Сагс
      </Heading>
      <Text className="text-base-regular mt-4 mb-6 max-w-[32rem]">
        Та бүтээгдэхүүнээ сонгоод сагсанд нэмээрэй.
      </Text>
      <div>
        <InteractiveLink href="/store">Бүтээгдэхүүн үзэх</InteractiveLink>
      </div>
    </div>
  )
}

export default EmptyCartMessage
