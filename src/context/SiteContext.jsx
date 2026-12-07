import { createContext, useContext, useEffect, useState } from "react";
import api, { apiError } from "../api";

const SiteContext = createContext({ settings: {}, loading: true, error: "" });

export function SiteProvider({ children }) {
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  return (
    <SiteContext.Provider value={{ settings, loading, error }}>{children}</SiteContext.Provider>
  );
}

export function useSite() {
  return useContext(SiteContext);
}
