import { eq } from "drizzle-orm";
import { CalendarDays, ChevronRight, IdCard, Phone, PlusCircle, Shield, UserRound } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Avatar } from "@/components/ui/avatar";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { ensureUserRow } from "@/lib/auth/ensure-user";
import { isAdminEmail } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { users } from "@/lib/schema";
import { createClient } from "@/lib/supabase/server";
import { SignOutButton } from "./sign-out-button";

// Post-sign-in landing hub — also the simplest place to guarantee the
// public.users row exists (idempotent), covering any sign-in path that
// didn't already call ensureUserRow (e.g. a session restored by middleware
// alone).
export default async function AccountPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in?next=%2Faccount");

  await ensureUserRow();
  const t = await getTranslations("account");

  const db = getDb();
  const [row] = await db
    .select({
      phoneVerified: users.phoneVerified,
      idPhotoUrl: users.idPhotoUrl,
      idVerified: users.idVerified,
    })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  const phoneVerified = row?.phoneVerified ?? false;
  const idTone: BadgeTone = row?.idPhotoUrl ? (row.idVerified ? "success" : "warning") : "neutral";
  const idStatus = row?.idPhotoUrl
    ? row.idVerified
      ? t("statusVerified")
      : t("idStatusPending")
    : t("idStatusNotUploaded");

  // "Done" for progress = nothing left for the user to do (an uploaded ID
  // awaiting admin review counts — the next step is ours, not theirs).
  const steps = [
    {
      href: "/onboarding/phone",
      icon: Phone,
      label: t("phoneLinkLabel"),
      description: phoneVerified ? t("phoneDoneHint") : t("phoneTodoHint"),
      tone: (phoneVerified ? "success" : "warning") as BadgeTone,
      status: phoneVerified ? t("statusVerified") : t("statusNotVerified"),
      done: phoneVerified,
    },
    {
      href: "/onboarding/id-photo",
      icon: IdCard,
      label: t("idPhotoLinkLabel"),
      description: row?.idPhotoUrl
        ? row.idVerified
          ? t("idDoneHint")
          : t("idPendingHint")
        : t("idTodoHint"),
      tone: idTone,
      status: idStatus,
      done: Boolean(row?.idPhotoUrl),
    },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const nextStep = steps.find((s) => !s.done);

  const shortcuts: { href: string; icon: LucideIcon; label: string; description: string }[] = [
    { href: "/bookings", icon: CalendarDays, label: t("myBookings"), description: t("myBookingsHint") },
    { href: "/listings/new", icon: PlusCircle, label: t("listItem"), description: t("listItemHint") },
    { href: `/users/${user.id}`, icon: UserRound, label: t("publicProfile"), description: t("publicProfileHint") },
  ];
  if (isAdminEmail(user.email)) {
    shortcuts.push({ href: "/admin/settings", icon: Shield, label: t("admin"), description: t("adminHint") });
  }

  return (
    <Container size="narrow" className="flex flex-col gap-10 py-8 sm:py-12">
      <header className="flex items-center gap-4">
        <Avatar name={user.email} size="lg" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <h1 className="text-[1.625rem] font-semibold tracking-tight text-foreground sm:text-[2rem]">
            {t("title")}
          </h1>
          <p className="truncate text-base text-muted-foreground">
            <bdi>{user.email}</bdi>
          </p>
        </div>
      </header>

      <section aria-labelledby="verification-heading" className="flex flex-col gap-4">
        <div className="flex items-end justify-between gap-4">
          <h2 id="verification-heading" className="text-xl font-semibold text-foreground sm:text-[1.375rem]">
            {t("verificationHeading")}
          </h2>
          <span className="text-sm text-muted-foreground tabular-nums">
            {t("progress", { done: doneCount, total: steps.length })}
          </span>
        </div>

        <Card padding="none" className="overflow-hidden">
          {nextStep && (
            <div className="flex flex-col gap-4 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="flex flex-col gap-1">
                <p className="font-semibold text-foreground">{t("progressTitle")}</p>
                <p className="text-sm text-muted-foreground">{t("progressBody")}</p>
              </div>
              <Link href={nextStep.href} className={buttonClassName("primary", "w-full sm:w-auto", "lg")}>
                {nextStep === steps[0] ? t("verifyPhoneCta") : t("uploadIdCta")}
              </Link>
            </div>
          )}
          <ul className="divide-y divide-border">
            {steps.map((step) => (
              <li key={step.href}>
                <RowLink
                  href={step.href}
                  icon={step.icon}
                  label={step.label}
                  description={step.description}
                  trailing={<Badge tone={step.tone}>{step.status}</Badge>}
                />
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <section aria-labelledby="shortcuts-heading" className="flex flex-col gap-4">
        <h2 id="shortcuts-heading" className="text-xl font-semibold text-foreground sm:text-[1.375rem]">
          {t("shortcutsHeading")}
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {shortcuts.map((s) => (
            <li key={s.href}>
              <Link
                href={s.href}
                className="group flex h-full flex-col gap-3 rounded-2xl border border-border bg-surface p-5 transition-[border-color,box-shadow] duration-200 ease-out hover:border-border-strong hover:shadow-card"
              >
                <s.icon className="size-6 text-foreground" strokeWidth={1.5} aria-hidden />
                <span className="flex flex-col gap-0.5">
                  <span className="font-semibold text-foreground">{s.label}</span>
                  <span className="text-sm text-muted-foreground">{s.description}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="border-t border-border pt-8">
        <SignOutButton />
      </div>
    </Container>
  );
}

function RowLink({
  href,
  icon: Icon,
  label,
  description,
  trailing,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  description: string;
  trailing: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="flex min-h-16 items-center gap-4 px-5 py-4 transition-colors duration-150 hover:bg-surface-muted sm:px-6"
    >
      <Icon className="size-5 shrink-0 text-foreground" strokeWidth={1.5} aria-hidden />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-medium text-foreground">{label}</span>
        <span className="text-sm text-muted-foreground">{description}</span>
      </span>
      {trailing}
      <ChevronRight className="size-4 shrink-0 text-muted-foreground rtl:-scale-x-100" strokeWidth={1.5} aria-hidden />
    </Link>
  );
}
