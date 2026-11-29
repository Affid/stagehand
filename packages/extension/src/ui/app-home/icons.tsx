// The home screen's line icons (mockup: design/app-screens), drawn in the
// text colour.
import type { ComponentChildren } from "preact";

function Icon(props: { readonly children: ComponentChildren }) {
  return (
    <svg class="sth-icon" viewBox="0 0 24 24" aria-hidden="true">
      {props.children}
    </svg>
  );
}

export const Dots = () => (
  <Icon>
    <circle cx="12" cy="5" r="1.4" />
    <circle cx="12" cy="12" r="1.4" />
    <circle cx="12" cy="19" r="1.4" />
  </Icon>
);

export const Plus = () => (
  <Icon>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);

export const Unlock = () => (
  <Icon>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 7.5-2" />
  </Icon>
);

export const Check = () => (
  <Icon>
    <path d="M5 12l5 5 9-10" />
  </Icon>
);

export const Warn = () => (
  <Icon>
    <path d="M12 4l9 16H3zM12 10v4M12 17h.01" />
  </Icon>
);

export const History = () => (
  <Icon>
    <path d="M4 12a8 8 0 1 0 3-6.2M4 4v4h4M12 8v4l3 2" />
  </Icon>
);

/**
 * Stagehand's mark, Fly rope (design/app-icon), in its drawing for 32 px
 * and below: an open pulley, a thick rope and a big sandbag.
 */
export const Mark = () => (
  <span class="sth-mark" aria-hidden="true">
    <svg viewBox="22 21 64 64" focusable="false">
      <rect x="33" y="26" width="42" height="4.5" fill="#6a5b8c" />
      <circle cx="54" cy="41" r="11" fill="#d9a441" />
      <circle cx="54" cy="41" r="4.5" fill="#2a2340" />
      <path
        d="M43,77 V41 A11,11 0 0 1 65,41 V60"
        fill="none"
        stroke="#efe3c8"
        stroke-width="4.6"
      />
      <path
        fill="#c0584a"
        d="M65,58 C58.5,62.5 56.5,71 57.5,76 Q65,82.5 72.5,76 C73.5,71 71.5,62.5 65,58 Z"
      />
    </svg>
  </span>
);

export const ArrowUpCircle = () => (
  <Icon>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 16.5V8M8.5 11.5 12 8l3.5 3.5" />
  </Icon>
);

export const External = () => (
  <Icon>
    <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
  </Icon>
);
