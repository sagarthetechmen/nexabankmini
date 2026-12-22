import {
  ArrowDownToLine,
  ArrowUpFromLine,
  LayoutDashboard,
  ReceiptText,
  UserRound,
  WalletCards,
} from "lucide-react";

export const NAV_ITEMS = [
  { title: "Dashboard", to: "/dashboard", icon: LayoutDashboard },
  { title: "Deposit", to: "/deposit", icon: ArrowDownToLine },
  { title: "Withdraw", to: "/withdraw", icon: ArrowUpFromLine },
  { title: "Transactions", to: "/transactions", icon: ReceiptText },
  { title: "My Account", to: "/account", icon: WalletCards },
  { title: "Profile", to: "/profile", icon: UserRound },
] as const;
