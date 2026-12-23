import { createDataTableFilterHelper } from "@medusajs/ui";
import { ApprovalStatusType } from "../../../../../types/approval";

const filterHelper = createDataTableFilterHelper<any>();

export const useApprovalsTableFilters = () => [
  filterHelper.accessor("status", {
    label: "Төлөв",
    type: "select",
    options: [
      { label: "Хүлээгдэж буй", value: ApprovalStatusType.PENDING },
      { label: "Батлагдсан", value: ApprovalStatusType.APPROVED },
      { label: "Татгалзсан", value: ApprovalStatusType.REJECTED },
    ],
  }),
];
