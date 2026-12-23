import { StatusBadge, createDataTableColumnHelper } from "@medusajs/ui";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { DateCell } from "../../../../../admin/components/common/table/table-cells/date-cell";
import { ApprovalStatusType } from "../../../../../types/approval";
import { TextCell } from "../../../../components/common/table/table-cells/text-cell";
import { ApprovalActions } from "../approval-actions";
import ItemsPopover from "../approvals-items-popover";

const columnHelper = createDataTableColumnHelper<any>();

const approvalStatusLabels: Record<ApprovalStatusType, string> = {
  [ApprovalStatusType.PENDING]: "Хүлээгдэж буй",
  [ApprovalStatusType.APPROVED]: "Батлагдсан",
  [ApprovalStatusType.REJECTED]: "Татгалзсан",
};

export const useApprovalsTableColumns = () => {
  const { t } = useTranslation();

  return useMemo(
    () => [
      columnHelper.accessor("id", {
        header: t("fields.id"),
        cell: ({ getValue }) => <TextCell text={`#${getValue().slice(-4)}`} />,
      }),
      columnHelper.accessor("updated_at", {
        header: "Шинэчилсэн огноо",
        cell: ({ getValue }) => <DateCell date={getValue()} />,
      }),
      columnHelper.accessor("company.name", {
        header: t("fields.company"),
        cell: ({ getValue }) => <TextCell text={getValue()} />,
      }),
      columnHelper.accessor("approval_status.status", {
        header: t("fields.status"),
        cell: ({ getValue }) => {
          const status = getValue();
          return (
            <StatusBadge
              color={
                status === ApprovalStatusType.APPROVED
                  ? "green"
                  : status === ApprovalStatusType.REJECTED
                  ? "red"
                  : "purple"
              }
            >
              {approvalStatusLabels[status as ApprovalStatusType] ?? "Тодорхойгүй"}
            </StatusBadge>
          );
        },
      }),
      columnHelper.accessor("items", {
        header: t("fields.items"),
        cell: ({ getValue, row }) => (
          <ItemsPopover
            items={getValue()}
            currencyCode={row.original.currency_code}
          />
        ),
      }),
      columnHelper.display({
        id: "actions",
        header: "Үйлдэл",
        cell: ({ row }) => <ApprovalActions cart={row.original} />,
      }),
    ],
    [t]
  );
};
