import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { Loader2, LogOut, UserRound, WalletCards } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AppSidebar } from "@/components/bank/app-sidebar";
import { useBank } from "@/components/bank/bank-provider";
import { LogoMark } from "@/components/bank/logo";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { formatLongDate, initials } from "@/lib/bank/format";

export const Route = createFileRoute("/_authenticated")({
  // The session lives in the browser, so this section never renders on the server.
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/" });
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { status, user, signOut } = useBank();
  const navigate = useNavigate();
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (status === "signedOut") void navigate({ to: "/", replace: true });
  }, [status, navigate]);

  if (!user) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <div className="flex flex-col items-center gap-4 text-muted-foreground">
          <LogoMark className="size-12" />
          <Loader2 className="size-5 animate-spin" />
        </div>
      </div>
    );
  }

  async function confirmLogout() {
    setSigningOut(true);
    await signOut();
    void navigate({ to: "/", replace: true });
    toast.success("Signed out", { description: "See you again soon." });
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar onLogout={() => setLogoutOpen(true)} />

        <SidebarInset className="min-w-0 bg-transparent">
          <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur-md sm:px-6">
            <SidebarTrigger className="size-9 rounded-xl text-muted-foreground hover:text-foreground" />
            <p className="hidden truncate text-sm text-muted-foreground sm:block">
              {formatLongDate(new Date())}
            </p>
            <div className="ml-auto">
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label="Account menu"
                  className="flex items-center gap-2.5 rounded-full border border-border bg-card py-1 pr-3 pl-1 text-sm font-semibold transition-colors hover:border-primary/50 focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-hidden"
                >
                  <span className="grid size-8 place-items-center rounded-full bg-primary/20 text-xs font-bold text-primary-glow">
                    {initials(user.fullName)}
                  </span>
                  <span className="hidden max-w-36 truncate sm:block">{user.fullName}</span>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 rounded-xl">
                  <DropdownMenuLabel className="font-normal">
                    <span className="block truncate text-sm font-semibold">{user.fullName}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {user.email}
                    </span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/profile">
                      <UserRound />
                      Profile
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/account">
                      <WalletCards />
                      My Account
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={() => setLogoutOpen(true)}
                    className="text-destructive focus:text-destructive"
                  >
                    <LogOut />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <div className="relative flex-1">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-96 bg-app-glow" />
            <div className="relative mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
              <Outlet />
            </div>
          </div>
        </SidebarInset>
      </div>

      <AlertDialog open={logoutOpen} onOpenChange={(open) => !signingOut && setLogoutOpen(open)}>
        <AlertDialogContent className="rounded-2xl sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Log out of NEXBANK?</AlertDialogTitle>
            <AlertDialogDescription>
              You'll need to sign in again to see your balance and transactions.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={signingOut} className="rounded-xl">
              Stay signed in
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={signingOut}
              className="bg-destructive text-destructive-foreground shadow-none hover:bg-destructive/90"
              onClick={(event) => {
                event.preventDefault();
                void confirmLogout();
              }}
            >
              {signingOut && <Loader2 className="animate-spin" />}
              {signingOut ? "Logging out…" : "Log out"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SidebarProvider>
  );
}
