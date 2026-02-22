"use client";

import * as React from "react";

export type RightPanelTab = "context" | "progress" | "runs";

type RightPanelState = {
  open: boolean;
  tab: RightPanelTab;
  setOpen: (v: boolean) => void;
  setTab: (t: RightPanelTab) => void;
  openTab: (t: RightPanelTab) => void;
};

const Ctx = React.createContext<RightPanelState | null>(null);

export function RightPanelProvider({ children }: { children: React.ReactNode }) {
  // Default closed so main pages (especially Chat) have full width.
  // RHN opens explicitly via Quick actions (Context / Progress / Runs).
  const [open, setOpen] = React.useState<boolean>(false);
  const [tab, setTab] = React.useState<RightPanelTab>("progress");

  const openTab = React.useCallback((t: RightPanelTab) => {
    setTab(t);
    setOpen(true);
  }, []);

  const value = React.useMemo(() => ({ open, tab, setOpen, setTab, openTab }), [open, tab, openTab]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useRightPanel() {
  const v = React.useContext(Ctx);
  if (!v) throw new Error("useRightPanel must be used within <RightPanelProvider>");
  return v;
}
