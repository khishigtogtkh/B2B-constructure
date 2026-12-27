import { createSelectParams } from "@medusajs/medusa/api/utils/validators";
import { z } from "@medusajs/framework/zod";
import { ApprovalStatusType } from "../../../types/approval";
import { PhoneNumber } from "../../../utils/phone-number";
import { RegistrationNumber } from "../../../utils/registration-number";

/* Company Validators */
export type StoreGetCompanyParamsType = z.infer<typeof StoreGetCompanyParams>;
export const StoreGetCompanyParams = createSelectParams();

const companyContactFields = {
  name: z.string().trim().min(1),
  email: z.string().trim().email(),
  phone: PhoneNumber,
  address: z.string().trim().min(1),
  city: z.string().trim().min(1),
};

export type StoreCreateCompanyType = z.infer<typeof StoreCreateCompany>;
export const StoreCreateCompany = z
  .object({
    ...companyContactFields,
    registration_number: RegistrationNumber,
  })
  .strict();

// The currency and country can only be changed by the merchant, since invoices
// are issued with them. A registration number can be filled in once, see the
// route.
export type StoreUpdateCompanyType = z.infer<typeof StoreUpdateCompany>;
export const StoreUpdateCompany = z
  .object({ ...companyContactFields, registration_number: RegistrationNumber })
  .partial()
  .strict();

/* Employee Validators */
export type StoreGetEmployeeParamsType = z.infer<typeof StoreGetEmployeeParams>;
export const StoreGetEmployeeParams = createSelectParams();

export type StoreUpdateEmployeeType = z.infer<typeof StoreUpdateEmployee>;
export const StoreUpdateEmployee = z
  .object({
    spending_limit: z.number().optional(),
    raw_spending_limit: z
      .object({
        value: z.number().optional(),
        precision: z.number().optional(),
      })
      .optional(),
    is_admin: z.boolean().optional(),
  })
  .strict();

/* Approval Settings Validators */
export type StoreGetApprovalSettingsParamsType = z.infer<
  typeof StoreGetApprovalSettingsParams
>;
export const StoreGetApprovalSettingsParams = createSelectParams();

export type StoreUpdateApprovalSettingsType = z.infer<
  typeof StoreUpdateApprovalSettings
>;
export const StoreUpdateApprovalSettings = z
  .object({
    requires_admin_approval: z.boolean(),
  })
  .strict();

/* Approval Validators */
export type StoreGetApprovalParamsType = z.infer<typeof StoreGetApprovalParams>;
export const StoreGetApprovalParams = createSelectParams();

export type StoreUpdateApprovalType = z.infer<typeof StoreUpdateApproval>;
export const StoreUpdateApproval = z.object({
  status: z.nativeEnum(ApprovalStatusType),
  handled_by: z.string(),
});

export type StoreDeleteApprovalType = z.infer<typeof StoreDeleteApproval>;
export const StoreDeleteApproval = z.object({
  id: z.string(),
});
``;
