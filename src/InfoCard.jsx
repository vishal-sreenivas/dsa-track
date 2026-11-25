import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";

// A small card that opens into a big centered card when clicked.
export default function InfoCard({ title, text, station, accent }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // no page scroll behind the card
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open]);

  return (
    <>
      <div className={"st-card" + (accent ? " ind" : "")} role="button" tabIndex={0}
           title="Click to expand"
           onClick={() => setOpen(true)}
           onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setOpen(true))}>
        <div className="mono">{title}</div>
        <p>{text}</p>
        <span className="st-expand" aria-hidden="true">⤢</span>
      </div>

      {open && createPortal(
        <div className="modal-back" onClick={() => setOpen(false)}>
          <div className={"modal-card" + (accent ? " ind" : "")} role="dialog" aria-modal="true" aria-label={title}
               onClick={(e) => e.stopPropagation()}>
            <button className="modal-x" aria-label="Close" onClick={() => setOpen(false)}>×</button>
            <div className="mono modal-st">{station}</div>
            <h3 className="modal-title">{title}</h3>
            <p className="modal-text">{text}</p>
            <div className="mono modal-hint">Esc or click outside to close</div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
