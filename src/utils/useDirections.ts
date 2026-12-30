import { useEffect, useState } from "react";
import {
  getDirections,
  type Route,
  type TravelMode,
} from "../api/directionsApi";
import type { Coordinates } from "./location";

/** Loads the way to a restaurant. Does nothing while restaurantId is null. */
export const useDirections = (
  restaurantId: string | null,
  from: Coordinates | null,
) => {
  const [mode, setMode] = useState<TravelMode>("car");
  const [loaded, setLoaded] = useState<{ key: string; route: Route } | null>(
    null,
  );
  const [failed, setFailed] = useState<{ key: string; message: string } | null>(
    null,
  );
  const [attempt, setAttempt] = useState(0); // goes up when Retry is tapped

  // Only show an answer for the restaurant and mode chosen now
  const key = `${restaurantId}-${mode}`;

  useEffect(() => {
    if (!restaurantId || !from) return;
    let active = true; // ignore a late answer for an old choice
    getDirections(restaurantId, from, mode)
      .then((route) => {
        if (!active) return;
        setLoaded({ key, route });
        setFailed(null);
      })
      .catch((e) => {
        if (!active) return;
        setFailed({
          key,
          message:
            e instanceof Error ? e.message : "Could not load directions.",
        });
      });
    return () => {
      active = false;
    };
  }, [restaurantId, from, mode, key, attempt]);

  return {
    mode,
    setMode,
    route: loaded?.key === key ? loaded.route : null,
    error: failed?.key === key ? failed.message : "",
    retry: () => {
      setFailed(null);
      setAttempt((n) => n + 1);
    },
  };
};