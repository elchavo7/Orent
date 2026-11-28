"use client";

import { useTranslations } from "next-intl";
import { cancelBooking, cancelBookingAsLessor } from "./actions";
import { ActionDialog } from "./action-dialog";

// Cancellation moves real money (refund/deposit release), so it's gated
// behind a confirmation dialog rather than firing on a single click. The
// trigger is a quiet secondary button; the destructive weight lives on the
// dialog's confirm button. Backing out makes no server call — same
// semantics as the native confirm() this replaced.
export function CancelButton({
  bookingId,
  role,
}: {
  bookingId: string;
  role: "renter" | "lessor";
}) {
  const t = useTranslations("bookings");

  return (
    <ActionDialog
      triggerLabel={t("cancelButton")}
      title={t("dialogs.cancelTitle")}
      description={t("cancelConfirm")}
      submitLabel={t("cancelButton")}
      submitVariant="danger"
      dismissLabel={t("dialogs.keepBooking")}
      onSubmit={async () => {
        const result = await (role === "renter"
          ? cancelBooking(bookingId)
          : cancelBookingAsLessor(bookingId));
        return result.ok ? null : result.error;
      }}
    />
  );
}
