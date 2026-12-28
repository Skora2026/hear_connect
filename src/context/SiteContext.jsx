import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import api, { apiError } from "../api";

const SiteContext = createContext({
  settings: {},
  loading: true,
  error: "",
  consultation: { open: false, service: "", note: "" },
  openConsultation: () => {},
  closeConsultation: () => {},
});

export function SiteProvider({ children }) {
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [consultation, setConsultation] = useState({ open: false, service: "", note: "" });
  const triggerRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    api
      .get("/settings")
      .then(({ data }) => {
        if (!cancelled) setSettings(data || {});
      })
      .catch((requestError) => {
        if (!cancelled) setError(apiError(requestError, "Could not load clinic details."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const openConsultation = useCallback((options) => {
    triggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (typeof options === "string") {
      setConsultation({ open: true, service: options, note: "" });
      return;
    }
    if (options && typeof options === "object" && !("nativeEvent" in options)) {
      setConsultation({
        open: true,
        service: options.service || "",
        note: options.note || "",
      });
      return;
    }
    setConsultation({ open: true, service: "", note: "" });
  }, []);

  const closeConsultation = useCallback(() => {
    setConsultation((current) => ({ ...current, open: false }));
    requestAnimationFrame(() => triggerRef.current?.focus?.());
  }, []);

  return (
    <SiteContext.Provider
      value={{ settings, loading, error, consultation, openConsultation, closeConsultation }}
    >
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  return useContext(SiteContext);
}
