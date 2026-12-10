import { useEffect } from "react";
import { Coffee } from "lucide-react";

type NetEffect = { destroy: () => void };

type NetOptions = {
  el: string;
  color: number;
  backgroundColor: number;
  minHeight: number;
  minWidth: number;
  mouseControls: boolean;
  touchControls: boolean;
  points: number;
  spacing: number;
  maxDistance: number;
  showDots: boolean;
};

declare global {
  interface Window {
    VANTA?: { NET?: (options: NetOptions) => NetEffect };
  }
}

export function PortalHeader() {
  useEffect(() => {
    let effect: NetEffect | undefined;

    function startNet() {
      effect = window.VANTA?.NET?.({
        el: "#vanta-canvas",
        color: 0xa88a81,
        backgroundColor: 0x1f1b17,
        minHeight: 150,
        minWidth: 0,
        points: 8,
        spacing: 18,
        maxDistance: 20,
        mouseControls: true,
        touchControls: true,
        showDots: true,
      });
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", startNet, { once: true });
    } else {
      startNet();
    }

    return () => {
      document.removeEventListener("DOMContentLoaded", startNet);
      effect?.destroy();
    };
  }, []);

  return (
    <header id="vanta-canvas" className="relative h-[150px] overflow-hidden border-b border-sidebar-border bg-sidebar">
      <div className="pointer-events-none absolute top-4 left-4 z-10">
        <span className="inline-flex items-center gap-2 rounded-md border border-sidebar-border bg-card/85 px-2.5 py-1 font-mono text-xs font-medium text-sidebar-foreground">
          <Coffee className="size-3.5 text-primary" aria-hidden="true" /> SECURE ACCESS
        </span>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-sidebar-foreground">Cafe Pos</h1>
        <div className="mt-2 h-1 w-12 rounded-full bg-primary" aria-hidden="true" />
      </div>
    </header>
  );
}
