// Translate provider and API errors only when displaying them to the shopper.
export function storeErrorMessage(message?: string | null) {
  if (!message) return "Алдаа гарлаа. Дахин оролдоно уу."
  if (/[а-яөүё]/i.test(message)) return message
  if (/out of stock|insufficient (stock|inventory)|not enough inventory|required inventory/i.test(message))
    return "Барааны үлдэгдэл хүрэлцэхгүй байна. Тоо хэмжээгээ багасгана уу."
  if (/not have a price/i.test(message))
    return "Энэ барааны үнэ тохируулаагүй тул захиалах боломжгүй байна."
  if (/spending limit/i.test(message))
    return "Захиалгын дүн худалдан авалтын дээд хязгаараас хэтэрсэн байна."
  if (/pending approval/i.test(message))
    return "Худалдан авах хүсэлт зөвшөөрөл хүлээж байна."
  if (/expired card|card has expired/i.test(message))
    return "Картын хугацаа дууссан байна. Өөр карт ашиглана уу."
  if (/insufficient funds/i.test(message))
    return "Дансны үлдэгдэл хүрэлцэхгүй байна."
  if (/card.*declined/i.test(message))
    return "Картын төлбөрийг зөвшөөрсөнгүй. Өөр төлбөрийн арга сонгоно уу."
  if (/card|cvc|expiry/i.test(message))
    return "Картын мэдээллээ шалгаад дахин оролдоно уу."
  // There is no delivery to choose, so this is never the customer's mistake.
  if (/shipping (option|method|profile)/i.test(message))
    return "Сагсанд захиалах боломжгүй бараа байна. Борлуулагчтай холбогдоно уу."
  if (/network|failed to fetch/i.test(message))
    return "Холболт тасарлаа. Интернэт холболтоо шалгаад дахин оролдоно уу."
  return "Хүсэлтийг биелүүлж чадсангүй. Мэдээллээ шалгаад дахин оролдоно уу."
}
