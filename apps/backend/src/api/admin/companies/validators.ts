import { createSelectParams } from "@medusajs/medusa/api/utils/validators";
import { z } from "@medusajs/framework/zod";
import { RegistrationNumber } from "../../../utils/registration-number";

/* Company Validators */
export type AdminGetCompanyParamsType = z.infer<typeof AdminGetCompanyParams>;
export const AdminGetCompanyParams = createSelectParams();

// Companies that signed up before the field existed don't have a number yet.
const AdminRegistrationNumber = z.preprocess(
  (value) => (value === "" ? null : value),
  RegistrationNumber.nullish()
);

export type AdminCreateCompanyType = z.infer<typeof AdminCreateCompany>;
export const AdminCreateCompany = z
  .object({
    name: z.string(),
    registration_number: AdminRegistrationNumber,
    email: z.string(),
    currency_code: z.string(),
    phone: z.string().nullish(),
    address: z.string().nullish(),
    city: z.string().nullish(),
    state: z.string().nullish(),
    zip: z.string().nullish(),
    country: z.string().nullish(),
    logo_url: z.string().nullish(),
  })
  .strict();

export type AdminUpdateCompanyType = z.infer<typeof AdminUpdateCompany>;
export const AdminUpdateCompany = z
  .object({
    name: z.string().optional(),
    registration_number: AdminRegistrationNumber,
    email: z.string().optional(),
    currency_code: z.string().optional(),
    phone: z.string().nullish(),
    address: z.string().nullish(),
    city: z.string().nullish(),
    state: z.string().nullish(),
    zip: z.string().nullish(),
    country: z.string().nullish(),
    logo_url: z.string().nullish(),
  })
  .strict();

export type AdminGetCustomerGroupParamsType = z.infer<
  typeof AdminGetCustomerGroupParams
>;
export const AdminGetCustomerGroupParams = createSelectParams();

export type AdminAddCompanyToCustomerGroupType = z.infer<
  typeof AdminAddCompanyToCustomerGroup
>;
export const AdminAddCompanyToCustomerGroup = z.object({
  group_id: z.string(),
});

export type AdminRemoveCompanyFromCustomerGroupType = z.infer<
  typeof AdminRemoveCompanyFromCustomerGroup
>;
export const AdminRemoveCompanyFromCustomerGroup = z.object({
  group_id: z.string(),
});

/* Employee Validators */

export type AdminGetEmployeeParamsType = z.infer<typeof AdminGetEmployeeParams>;
export const AdminGetEmployeeParams = createSelectParams();

export type AdminCreateEmployeeType = z.infer<typeof AdminCreateEmployee>;
export const AdminCreateEmployee = z
  .object({
    spending_limit: z.number().optional(),
    raw_spending_limit: z
      .object({
        value: z.number().optional(),
        precision: z.number().optional(),
      })
      .optional(),
    is_admin: z.boolean().optional(),
    customer_id: z.string(),
  })
  .strict();

export type AdminUpdateEmployeeType = z.infer<typeof AdminUpdateEmployee>;
export const AdminUpdateEmployee = z
  .object({
    id: z.string(),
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
export type AdminGetApprovalSettingsParamsType = z.infer<
  typeof AdminGetApprovalSettingsParams
>;
export const AdminGetApprovalSettingsParams = createSelectParams();

export type AdminCreateApprovalSettingsType = z.infer<
  typeof AdminCreateApprovalSettings
>;
export const AdminCreateApprovalSettings = z
  .object({
    company_id: z.string(),
    requires_admin_approval: z.boolean(),
    requires_sales_manager_approval: z.boolean(),
  })
  .strict();

export type AdminUpdateApprovalSettingsType = z.infer<
  typeof AdminUpdateApprovalSettings
>;
export const AdminUpdateApprovalSettings = z
  .object({
    id: z.string(),
    requires_admin_approval: z.boolean(),
    requires_sales_manager_approval: z.boolean(),
  })
  .strict();

export type AdminDeleteApprovalSettingsType = z.infer<
  typeof AdminDeleteApprovalSettings
>;
export const AdminDeleteApprovalSettings = z.object({
  ids: z.array(z.string()),
});
