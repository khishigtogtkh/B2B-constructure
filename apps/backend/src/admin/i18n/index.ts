import translation from "./mn.json";
import "../hidden-fields.css";

// Set the dashboard's initial language before Barilga initializes i18next.
// Keep any language the administrator selects afterwards.
if (typeof window !== "undefined") {
  const initializedKey = "b2b-admin-language-initialized";

  try {
    if (!window.localStorage.getItem(initializedKey)) {
      document.cookie = "lng=mn; path=/; SameSite=Lax";
      window.localStorage.setItem("lng", "mn");
      window.localStorage.setItem(initializedKey, "true");
    }
  } catch {
    document.cookie = "lng=mn; path=/; SameSite=Lax";
  }
}

export default {
  mn: { translation },
};
