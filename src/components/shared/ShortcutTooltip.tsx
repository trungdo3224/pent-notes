import { cloneElement, type ReactElement } from "react";
import type { ShortcutAction } from "../../lib/shortcuts";
import { useShortcutHint } from "../../store/useShortcutPreferences";
import {
  Tooltip,
  TooltipContent,
  TooltipPortal,
  TooltipProvider,
  TooltipTrigger,
} from "../ui/tooltip";

interface ShortcutTooltipProps {
  action: ShortcutAction;
  label: string;
  children: ReactElement<{
    "aria-label"?: string;
    "aria-keyshortcuts"?: string;
  }>;
}

export function ShortcutTooltip({
  action,
  label,
  children,
}: ShortcutTooltipProps) {
  const shortcut = useShortcutHint(action);

  return (
    <TooltipProvider delayDuration={400}>
      <Tooltip>
        <TooltipTrigger asChild>
          {cloneElement(children, {
            "aria-label": children.props["aria-label"] ?? label,
            "aria-keyshortcuts": shortcut.aria,
          })}
        </TooltipTrigger>
        <TooltipPortal>
          <TooltipContent className="shortcut-tooltip" sideOffset={6}>
            <span>{label}</span>
            <kbd>{shortcut.label}</kbd>
          </TooltipContent>
        </TooltipPortal>
      </Tooltip>
    </TooltipProvider>
  );
}
