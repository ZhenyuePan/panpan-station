import { useEffect, useState } from "react";

export function useOnceOpened(open: boolean) {
  const [ever, setEver] = useState(open);
  useEffect(() => {
    if (open) setEver(true);
  }, [open]);
  return ever;
}
