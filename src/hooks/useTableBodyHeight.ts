import { useEffect, useRef, useState, type CSSProperties } from 'react';

// Smallest scroll area kept for the table body, so several rows always stay visible even when
// the table sits far down a scrolling page (e.g. forecasts, below the charts)
const MIN_BODY_HEIGHT = 240;
const MIN_BODY_VIEWPORT_RATIO = 0.5;

function paddingBottomOf(element: Element): number {
  return Number.parseFloat(getComputedStyle(element).paddingBottom) || 0;
}

// How far the ancestors of `element`, up to and including `stop`, are scrolled down
function ancestorScroll(element: Element, stop: Element): number {
  let scrolled = 0;
  let node = element.parentElement;
  while (node) {
    scrolled += node.scrollTop;
    if (node === stop) break;
    node = node.parentElement;
  }
  return scrolled;
}

/**
 * Height for the table body's own scroll area, so the page card fits the content area exactly
 * and only the table scrolls: the current body height minus how far the page card overflows.
 * Pages have toolbars of different heights (1–3 rows on a phone), so a fixed `calc(100vh - Npx)`
 * cannot fit them all; this measures instead and re-measures when the page or window resizes.
 * `bodyHeight` is `undefined` until measured and when `enabled` is false. `wrapperStyle` exposes it
 * as `--table-body-height` so the stylesheet can keep the body at full height with few rows.
 */
export function useTableBodyHeight(enabled: boolean) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [bodyHeight, setBodyHeight] = useState<number>();

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!enabled || !wrapper) return;

    const page = wrapper.parentElement;
    const content = wrapper.closest('.ant-layout-content');

    const measure = () => {
      const body = wrapper.querySelector<HTMLElement>('.ant-table-body');
      if (!page || !content || !body) return;
      // How far the page card overflows the content area (negative = free space left).
      // Measured, not summed from parts, so margins, borders and gaps are all included.
      const pageBottom = page.getBoundingClientRect().bottom + ancestorScroll(page, content);
      const contentBottom = content.getBoundingClientRect().bottom - paddingBottomOf(content);
      const overflow = pageBottom - contentBottom;
      const min = Math.max(MIN_BODY_HEIGHT, window.innerHeight * MIN_BODY_VIEWPORT_RATIO);
      const next = Math.floor(Math.max(min, body.offsetHeight - overflow));
      setBodyHeight((current) => (current === next ? current : next));
    };

    // Toolbar rows wrapping, filters appearing, or the pagination changing all resize the page
    const observer = new ResizeObserver(measure);
    if (page) observer.observe(page);
    // Viewport height changes (rotation, mobile address bar) do not always resize the page
    window.addEventListener('resize', measure);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [enabled]);

  const measuredHeight = enabled ? bodyHeight : undefined;
  const wrapperStyle = measuredHeight
    ? ({ '--table-body-height': `${measuredHeight}px` } as CSSProperties)
    : undefined;

  return { wrapperRef, bodyHeight: measuredHeight, wrapperStyle };
}
