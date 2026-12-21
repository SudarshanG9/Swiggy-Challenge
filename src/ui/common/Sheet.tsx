import { Drawer } from "vaul";
import { X } from "lucide-react";
import { useRef, type ReactNode, type RefObject } from "react";
export function Sheet({
  open,
  onClose,
  title,
  description,
  modal = true,
  children,
  footer,
  locked = false,
  className = "",
  direction = "bottom",
  returnFocusRef,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  modal?: boolean;
  children: ReactNode;
  footer?: ReactNode;
  locked?: boolean;
  className?: string;
  direction?: "bottom" | "left";
  returnFocusRef?: RefObject<HTMLElement | null>;
}) {
  const closeButton = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  return (
    <Drawer.Root
      open={open}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
      modal={modal}
      direction={direction}
      handleOnly
      dismissible={!locked}
      shouldScaleBackground={false}
    >
      <Drawer.Portal>
        {modal && <Drawer.Overlay className="sheet-overlay" />}
        <Drawer.Content
          className={"sheet " + className}
          aria-label={title}
          onOpenAutoFocus={() => {
            if (!modal) return;
            const active = document.activeElement;
            previousFocus.current =
              active instanceof HTMLElement ? active : null;
            closeButton.current?.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={(event) => {
            const target = returnFocusRef?.current ?? previousFocus.current;
            if (!target?.isConnected) return;
            event.preventDefault();
            target.focus({ preventScroll: true });
          }}
        >
          {direction === "bottom" && (
            <Drawer.Handle className="sheet-handle" preventCycle />
          )}
          <div className="sheet-header">
            <div>
              <Drawer.Title className="sheet-title">{title}</Drawer.Title>
              <Drawer.Description className="sheet-description">
                {description}
              </Drawer.Description>
            </div>
            <Drawer.Close asChild>
              <button
                ref={closeButton}
                className="icon-button close"
                aria-label="Close sheet"
                disabled={locked}
              >
                <X size={20} />
              </button>
            </Drawer.Close>
          </div>
          <div className="sheet-body">{children}</div>
          {footer && <div className="sheet-footer">{footer}</div>}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
