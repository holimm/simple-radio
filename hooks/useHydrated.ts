"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

// False on the server and during hydration, true once the client owns the tree.
export default function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
}
