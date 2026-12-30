import { useEffect, useState } from "react";

import { getInstallationId } from "@/lib/installation";

/** Resolve the installation identifier before querying the task list. */
export function useInstallationId() {
  const [installationId, setInstallationId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    void getInstallationId().then((id) => {
      if (active) setInstallationId(id);
    });

    return () => {
      active = false;
    };
  }, []);

  return installationId;
}
