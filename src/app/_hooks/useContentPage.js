// useContentPage: the shared state of a post, gallery or staff profile page: ?edit=1, the Published
// switch's request, the delete flow and the error dialog. Not a data hook: the page's item hook fetches.

"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

// path: the page's own address. setStatus(status): the item hook's, which stores the API's copy on
// success, so the pill and the switch move together. remove(): deletes this item.
export function useContentPage({ path, setStatus, remove }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // ?edit=1 (the ⋮ menu's Edit) opens the form; it shows once the item has loaded.
  const openEditOnLoad = searchParams.get("edit") === "1";
  const [editing, setEditing] = useState(openEditOnLoad);
  const [statusPending, setStatusPending] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deletePending, setDeletePending] = useState(false);
  // The open error dialog's text: a failed status change or delete.
  const [message, setMessage] = useState(null);

  // Drops ?edit=1 from the address once read, so a refresh or Back doesn't reopen the form.
  useEffect(() => {
    if (openEditOnLoad) router.replace(path);
  }, [openEditOnLoad, router, path]);

  async function changeStatus(published) {
    setStatusPending(true);
    try {
      await setStatus(published ? "published" : "draft");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setStatusPending(false);
    }
  }

  // The confirm dialog closes first; the Delete button reads "Deleting…" while the request is in
  // flight. Back on /dashboard the layout fetches the websites again, so the item isn't listed.
  async function deleteItem() {
    setConfirmingDelete(false);
    setDeletePending(true);
    try {
      await remove();
      router.push("/dashboard");
    } catch (err) {
      setDeletePending(false);
      setMessage(err.message);
    }
  }

  return {
    editing,
    setEditing,
    statusPending,
    changeStatus,
    confirmingDelete,
    setConfirmingDelete,
    deletePending,
    deleteItem,
    message,
    setMessage,
  };
}
