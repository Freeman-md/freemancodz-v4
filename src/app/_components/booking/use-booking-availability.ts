import { useEffect, useState } from "react";
import type { BookingActions, BookingAvailability } from "./types";

function fetchAvailability(loadSlots: BookingActions["loadSlots"]) {
  return loadSlots().catch(() => ({ status: "unavailable" }) as const);
}

export function useBookingAvailability(loadSlots: BookingActions["loadSlots"]) {
  const [availability, setAvailability] = useState<BookingAvailability | null>(null);

  useEffect(() => {
    let active = true;

    void fetchAvailability(loadSlots).then((next) => {
      if (active) {
        setAvailability(next);
      }
    });

    return () => {
      active = false;
    };
  }, [loadSlots]);

  function refreshSlots() {
    setAvailability(null);

    return fetchAvailability(loadSlots).then(setAvailability);
  }

  return { availability, refreshSlots };
}
