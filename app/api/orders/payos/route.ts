import { route } from "@/lib/server/http";
import { handleCreateOrReusePayosOrder } from "@/lib/server/order-creation";

export const POST = route((req: Request) =>
  handleCreateOrReusePayosOrder(req, {
    rateKeyPrefix: "orders-payos",
    includeLegacyFields: false,
  }),
);
