import { usePrompt } from "@medusajs/ui";
import { useEffect } from "react";
import { useBlocker } from "react-router-dom";

/**
 * Asks before leaving a page with unsaved changes. Returns the same question,
 * for the page's own cancel button.
 */
export const useUnsavedChanges = (isDirty: boolean) => {
  const prompt = usePrompt();
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty && currentLocation.pathname !== nextLocation.pathname
  );

  const askToLeave = () =>
    prompt({
      title: "Хадгалахгүй гарах уу?",
      description: "Өөрчилсөн мэдээлэл тань хадгалагдахгүй.",
      confirmText: "Гарах",
      cancelText: "Үргэлжлүүлэн засах",
    });

  useEffect(() => {
    if (blocker.state === "blocked") {
      askToLeave().then((isConfirmed) =>
        isConfirmed ? blocker.proceed() : blocker.reset()
      );
    }
  }, [blocker.state]);

  // Closing or reloading the tab
  useEffect(() => {
    if (!isDirty) {
      return;
    }

    const warn = (event: BeforeUnloadEvent) => event.preventDefault();

    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  return askToLeave;
};
