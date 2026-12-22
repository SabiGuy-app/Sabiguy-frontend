import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MoreVertical } from "lucide-react";

const menuOpenEvent = "sabiguy:order-actions-menu-open";

export default function OrderActionsMenu({ label = "Order actions", children }) {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState(null);
  const menuId = useId();
  const containerRef = useRef(null);
  const menuRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    const closeOtherMenus = (event) => {
      if (event.detail !== menuId) setIsOpen(false);
    };
    document.addEventListener(menuOpenEvent, closeOtherMenus);
    return () => document.removeEventListener(menuOpenEvent, closeOtherMenus);
  }, [menuId]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerDown = (event) => {
      if (
        !containerRef.current?.contains(event.target) &&
        !menuRef.current?.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  useLayoutEffect(() => {
    if (!isOpen) {
      setPosition(null);
      return undefined;
    }

    const updatePosition = () => {
      const trigger = triggerRef.current?.getBoundingClientRect();
      const menu = menuRef.current?.getBoundingClientRect();
      if (!trigger || !menu) return;

      const viewportPadding = 8;
      const spaceBelow = window.innerHeight - trigger.bottom;
      const spaceAbove = trigger.top;
      const showBelow =
        spaceBelow >= menu.height + viewportPadding || spaceBelow >= spaceAbove;
      const unclampedTop = showBelow
        ? trigger.bottom + 4
        : trigger.top - menu.height - 4;
      const top = Math.max(
        viewportPadding,
        Math.min(unclampedTop, window.innerHeight - menu.height - viewportPadding),
      );
      const left = Math.max(
        viewportPadding,
        Math.min(
          trigger.right - menu.width,
          window.innerWidth - menu.width - viewportPadding,
        ),
      );

      setPosition({ top, left });
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [isOpen]);

  const openMenu = () => {
    if (isOpen) {
      setIsOpen(false);
      return;
    }
    setPosition(null);
    setIsOpen(true);
    document.dispatchEvent(
      new CustomEvent(menuOpenEvent, { detail: menuId }),
    );
  };

  return (
    <div
      ref={containerRef}
      className="inline-flex"
      onClick={(event) => {
        event.stopPropagation();
        if (
          menuRef.current?.contains(event.target) &&
          event.target.closest("button, a")
        ) {
          setIsOpen(false);
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        onClick={openMenu}
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown" || isOpen) return;
          event.preventDefault();
          openMenu();
          requestAnimationFrame(() => {
            menuRef.current?.querySelector('[role="menuitem"]')?.focus();
          });
        }}
        className="inline-flex h-10 w-10 items-center justify-center rounded-full text-gray-600 transition hover:bg-gray-100 hover:text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005823]"
      >
        <MoreVertical size={20} aria-hidden="true" />
      </button>
      {isOpen &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-label={label}
            onKeyDown={(event) => {
              const items = Array.from(
                menuRef.current?.querySelectorAll('[role="menuitem"]') || [],
              );
              const currentIndex = items.indexOf(document.activeElement);
              let nextIndex = currentIndex;

              if (event.key === "ArrowDown") {
                nextIndex = (currentIndex + 1 + items.length) % items.length;
              } else if (event.key === "ArrowUp") {
                nextIndex = (currentIndex - 1 + items.length) % items.length;
              } else if (event.key === "Home") {
                nextIndex = 0;
              } else if (event.key === "End") {
                nextIndex = items.length - 1;
              } else {
                return;
              }

              event.preventDefault();
              items[nextIndex]?.focus();
            }}
            style={{
              position: "fixed",
              top: position?.top ?? 0,
              left: position?.left ?? 0,
              visibility: position ? "visible" : "hidden",
            }}
            className="z-[100] max-h-[min(70vh,20rem)] w-44 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-xl border border-gray-100 bg-white p-1.5 shadow-lg"
          >
            {children}
          </div>,
          document.body,
        )}
    </div>
  );
}
