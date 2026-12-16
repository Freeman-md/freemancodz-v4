"use client";

import { useEffect, useRef, useState } from "react";

export function FooterCopyright() {
  const row = useRef<HTMLDivElement>(null);

  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!row.current) {
      return;
    }

    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));

    observer.observe(row.current);

    return () => observer.disconnect();
  }, []);

  return (
    <div className="site-footer-copyright" ref={row}>
      <p>© 2026 Freeman Madudili.</p>
      <button
        className="site-back-to-top"
        data-visible={visible || undefined}
        tabIndex={visible ? 0 : -1}
        type="button"
        onClick={() => window.scrollTo({ top: 0 })}
      >
        Back to top <span aria-hidden="true">↑</span>
      </button>
    </div>
  );
}
