"use client";

import { deleteProduct } from "@/app/marketplace/sell/actions";
import { BTN } from "@/components/dashboard/ui";
import SubmitButton from "./SubmitButton";

export default function DeleteProductButton({ id, title }: { id: string; title: string }) {
  return (
    <form
      action={deleteProduct}
      onSubmit={(e) => {
        if (!confirm(`Delete “${title}”? Buyers will no longer see it. This can’t be undone.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <SubmitButton bare pendingText="Deleting…" className={BTN.danger}>
        Delete
      </SubmitButton>
    </form>
  );
}
