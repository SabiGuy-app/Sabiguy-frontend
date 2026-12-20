import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

export default function PackagePhoto({ booking }) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef(null);
  const closeRef = useRef(null);
  const imageUrl = booking?.originalData?.packageImage || booking?.packageImage;

  useEffect(() => {
    if (!isOpen) return;

    const trigger = triggerRef.current;
    closeRef.current?.focus();
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setIsOpen(false);
      } else if (event.key === "Tab") {
        event.preventDefault();
        closeRef.current?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      trigger?.focus();
    };
  }, [isOpen]);

  if (typeof imageUrl !== "string" || !/^https?:\/\//i.test(imageUrl)) {
    return null;
  }

  return (
    <>
      <figure className="min-w-0">
        <figcaption className="mb-2 text-sm font-semibold text-gray-900">
          Package photo
        </figcaption>
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="View full-size package photo"
          className="inline-block max-w-full rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005823]"
        >
          <img
            src={imageUrl}
            alt="Package to be delivered"
            loading="lazy"
            className="h-40 w-full max-w-72 rounded-md border border-gray-200 bg-gray-50 object-contain"
          />
        </button>
      </figure>
      {isOpen && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 sm:p-8"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Package photo"
            className="flex max-h-full max-w-5xl flex-col items-end gap-3"
          >
            <button
              ref={closeRef}
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close package photo"
              className="rounded-md p-2 text-white hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <X size={24} aria-hidden="true" />
            </button>
            <img
              src={imageUrl}
              alt="Package to be delivered"
              className="max-h-[calc(100vh-8rem)] max-w-full rounded-md object-contain"
            />
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
