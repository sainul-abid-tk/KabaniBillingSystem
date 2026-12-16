export const queryKeys = {
  me: ["auth", "me"],
  dashboard: ["dashboard"],
  customers: (search = "") => ["customers", { search }],
  customer: (id) => ["customers", id],
  invoices: (status = "all") => ["invoices", { status }],
  invoice: (id) => ["invoices", id],
  notifications: ["notifications"],
};
