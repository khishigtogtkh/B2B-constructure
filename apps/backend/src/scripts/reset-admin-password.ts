import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"

export default async function resetPassword({
  container,
}: ExecArgs) {
  const authService = container.resolve(Modules.AUTH)

  const password = process.env.NEW_ADMIN_PASSWORD

  if (!password || password.length < 12) {
    throw new Error("Password must be at least 12 characters")
  }

  const result = await authService.updateProvider(
    "emailpass",
    {
      entity_id: "admin@test.com",
      password,
    }
  )

  if (!result.success) {
    throw new Error("Password update failed")
  }

  console.log("Admin password updated successfully")
}