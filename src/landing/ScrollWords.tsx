"use client";

import { animate, onScroll, splitText, stagger } from "animejs";
import { useEffect, useRef } from "react";

/** A heading whose words darken as it scrolls into reading position. */
export function ScrollWords({ children, id }: { children: string; id?: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const element = heading.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const split = splitText(element, { words: true });
    const fill = animate(split.words, {
      opacity: [0.16, 1],
      ease: "linear",
      duration: 300,
      delay: stagger(140),
      autoplay: onScroll({ target: element, enter: "88% top", leave: "48% bottom", sync: true }),
    });
    return () => {
      fill.revert();
      split.revert();
    };
  }, []);
  return (
    <h2 ref={heading} id={id}>
      {children}
    </h2>
  );
}
