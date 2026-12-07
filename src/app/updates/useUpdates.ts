import { useContext } from "react";

import { UpdateContext } from "./updateContext";

export function useUpdates() {
  return useContext(UpdateContext);
}
