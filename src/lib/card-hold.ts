// A hold opens the same popover as the keyboard-accessible button. Ordinary taps,
// scrolling and pinching keep their native behavior.
export function holdCardMenu(trigger: HTMLElement) {
  const card = trigger.closest<HTMLElement>('.action-target');
  const button = trigger.querySelector('button');
  if (!card || !button) return;

  let press: { id: number; x: number; y: number } | undefined;
  let timer: ReturnType<typeof setTimeout>;
  let held = false;

  function stop() {
    clearTimeout(timer);
    press = undefined;
  }

  function open() {
    if (!press || held) return;
    held = true;
    button?.click();
  }

  function down(event: PointerEvent) {
    stop();
    held = false;
    if (event.pointerType === 'mouse' || !event.isPrimary || event.button !== 0) return;
    if (!(event.target instanceof Element) || event.target.closest('button, dialog, [popover]')) return;
    press = { id: event.pointerId, x: event.clientX, y: event.clientY };
    timer = setTimeout(open, 500);
  }

  function move(event: PointerEvent) {
    if (press?.id === event.pointerId && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 10) stop();
  }

  function release(event: PointerEvent) {
    // A touch that began outside the popover can light-dismiss it on pointerup.
    if (held && press?.id === event.pointerId && !button?.popoverTargetElement?.matches(':popover-open')) button?.click();
    stop();
  }

  function context(event: MouseEvent) {
    if (press || held) {
      event.preventDefault();
      open();
    }
  }

  function click(event: MouseEvent) {
    if (held && event.detail !== 0) {
      held = false;
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }

  const controller = new AbortController();
  const options = { signal: controller.signal };
  card.addEventListener('pointerdown', down, options);
  card.addEventListener('pointermove', move, options);
  card.addEventListener('pointerup', release, options);
  card.addEventListener('pointercancel', stop, options);
  card.addEventListener('pointerleave', stop, options);
  card.addEventListener('contextmenu', context, options);
  card.addEventListener('click', click, { ...options, capture: true });
  return () => { stop(); controller.abort(); };
}
