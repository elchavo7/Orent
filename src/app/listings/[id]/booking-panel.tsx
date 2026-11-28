"use client";

import { ShieldAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClassName } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { formatPrice, formatShekels } from "@/lib/format";
import { RequestBookingForm } from "./request-booking-form";

// Who is looking decides what the card offers. Computed on the server from
// the same checks the page always made (published? signed in? owner? phone
// verified?) — this component only renders the result.
export type BookingState =
  "notBookable" | "signIn" | "own" | "verifyPhone" | "form";

type Props = {
  state: BookingState;
  listingId: string;
  pricePerDay: string;
  minRentalDays: number;
  depositAmount: string;
  today: string;
  signInHref: string;
  verifyHref: string;
};

// Desktop: sticky elevated card in the side column. Mobile: a fixed bottom
// bar (price + CTA); the booking form opens in a bottom sheet.
export function BookingPanel(props: Props) {
  const t = useTranslations("listingsDetail");
  const tCommon = useTranslations("common");
  const [sheetOpen, setSheetOpen] = useState(false);
  const { state, pricePerDay, minRentalDays, depositAmount } = props;
  const deposit = Number(depositAmount);

  const price = (
    <p className="flex items-baseline gap-1.5">
      <span className="text-[1.375rem] font-semibold tabular-nums text-foreground">
        {formatShekels(pricePerDay)}
      </span>
      <span className="text-muted-foreground">{tCommon("perDay")}</span>
    </p>
  );

  const terms = (
    <p className="text-sm text-muted-foreground">
      {t("minDays", { days: minRentalDays })}
      {" · "}
      {deposit > 0
        ? t("deposit", { amount: formatPrice(deposit) })
        : t("noDeposit")}
    </p>
  );

  return (
    <>
      {/* Desktop card */}
      <Card
        elevated
        padding="md"
        className="sticky top-28 hidden flex-col gap-5 lg:flex"
      >
        <div className="flex flex-col gap-1">
          {price}
          {terms}
        </div>
        <StateBody {...props} />
      </Card>

      {/* Mobile bar */}
      <div
        data-mobile-action-bar
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <div className="flex h-20 items-center justify-between gap-4 px-6 md:px-10">
          <div className="flex min-w-0 flex-col">
            {price}
            <p className="truncate text-xs text-muted-foreground">
              {deposit > 0
                ? t("deposit", { amount: formatPrice(deposit) })
                : t("noDeposit")}
            </p>
          </div>
          <MobileCta {...props} onOpen={() => setSheetOpen(true)} />
        </div>
      </div>

      {state === "form" && (
        <Dialog
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          title={t("bookTitle")}
          description={terms}
          closeLabel={tCommon("close")}
        >
          <RequestBookingForm
            listingId={props.listingId}
            pricePerDay={pricePerDay}
            minRentalDays={minRentalDays}
            depositAmount={depositAmount}
            today={props.today}
          />
        </Dialog>
      )}
    </>
  );
}

function StateBody({
  state,
  listingId,
  pricePerDay,
  minRentalDays,
  depositAmount,
  today,
  signInHref,
  verifyHref,
}: Props) {
  const t = useTranslations("listingsDetail");
  switch (state) {
    case "notBookable":
      return <Alert tone="warning">{t("notBookable")}</Alert>;
    case "signIn":
      return (
        <div className="flex flex-col gap-3">
          <Link
            href={signInHref}
            className={buttonClassName("primary", "w-full", "lg")}
          >
            {t("signInToBook")}
          </Link>
          <p className="text-center text-sm text-muted-foreground">
            {t("signInHint")}
          </p>
        </div>
      );
    case "own":
      return <Alert tone="info">{t("ownListing")}</Alert>;
    case "verifyPhone":
      return (
        <Alert
          tone="warning"
          icon={ShieldAlert}
          action={
            <Link
              href={verifyHref}
              className={buttonClassName("secondary", "w-full")}
            >
              {t("verifyPhoneAction")}
            </Link>
          }
        >
          {t("verifyPhonePrompt")}
        </Alert>
      );
    case "form":
      return (
        <RequestBookingForm
          listingId={listingId}
          pricePerDay={pricePerDay}
          minRentalDays={minRentalDays}
          depositAmount={depositAmount}
          today={today}
        />
      );
  }
}

function MobileCta({
  state,
  signInHref,
  verifyHref,
  onOpen,
}: Props & { onOpen: () => void }) {
  const t = useTranslations("listingsDetail");
  switch (state) {
    case "form":
      return (
        <Button size="lg" onClick={onOpen} aria-haspopup="dialog">
          {t("bookCta")}
        </Button>
      );
    case "signIn":
      return (
        <Link
          href={signInHref}
          className={buttonClassName("primary", undefined, "lg")}
        >
          {t("signInToBook")}
        </Link>
      );
    case "verifyPhone":
      return (
        <Link
          href={verifyHref}
          className={buttonClassName("primary", undefined, "lg")}
        >
          {t("verifyPhoneAction")}
        </Link>
      );
    case "own":
      return (
        <p className="shrink-0 text-sm font-medium text-muted-foreground">
          {t("ownListing")}
        </p>
      );
    case "notBookable":
      return (
        <p className="shrink-0 text-sm font-medium text-muted-foreground">
          {t("notBookableShort")}
        </p>
      );
  }
}
