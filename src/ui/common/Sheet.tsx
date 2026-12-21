import { Drawer } from "vaul";
import { X } from "lucide-react";
import type { ReactNode } from "react";
export function Sheet({
  open,
  onClose,
  title,
  description,
  modal = true,
  children,
  className = "",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  modal?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Drawer.Root
      open={open}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
      modal={modal}
      shouldScaleBackground={false}
    >
      <Drawer.Portal>
        {modal && <Drawer.Overlay className="sheet-overlay" />}
        <Drawer.Content className={"sheet " + className} aria-label={title}>
          <div className="sheet-handle" aria-hidden="true" />
          <div className="sheet-header">
            <div>
              <Drawer.Title className="sheet-title">{title}</Drawer.Title>
              <Drawer.Description className="sheet-description">
                {description}
              </Drawer.Description>
            </div>
            <Drawer.Close asChild>
              <button className="icon-button close" aria-label="Close sheet">
                <X size={20} />
              </button>
            </Drawer.Close>
          </div>
          <div className="sheet-body">{children}</div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
