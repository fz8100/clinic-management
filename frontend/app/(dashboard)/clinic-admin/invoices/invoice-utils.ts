export const getInvoiceStatusColor = (status: string) => {
  switch (status) {
    case "pending":
      return "warning";
    case "sent":
      return "info";
    case "paid":
      return "success";
    case "overdue":
      return "danger";
    case "cancelled":
      return "neutral";
    default:
      return "warning";
  }
};
