export const CMD_START_OR_RESTART = 'confirm';
export const CMD_START_OVERTIME = 'overtime';
export const CMD_PICK_PERK = 'perk';
export const CMD_TOGGLE_PAUSE = 'pause';
export const CMD_TOGGLE_MUTE = 'mute';
export const CMD_POINTER_CLICK = 'click';

/**
 * Responsive keyboard and mouse input controller:
 * WASD/Arrows sneak, Space/E Parcel Box disguise, Shift Feather Dash,
 * F / Right-Click Turkey Hop vault, Left-Click Decoy Letter throw, P/Esc pause, M mute.
 */
export function createInputController(canvas, onCommand) {
  const heldKeys = new Set();
  const pointer = { x: canvas.width * 0.5, y: canvas.height * 0.5, inside: false, pressed: false };
  let rightClickHop = false;

  function mapToCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return { x: canvas.width * 0.5, y: canvas.height * 0.5 };
    }
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function handleKeyDown(event) {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
    const freshPress = !heldKeys.has(event.code);
    heldKeys.add(event.code);
    if (!freshPress) return;

    if (event.code === 'Enter') {
      onCommand(CMD_START_OR_RESTART);
    } else if (event.code === 'Digit1') {
      onCommand(CMD_PICK_PERK, 0);
      onCommand(CMD_START_OR_RESTART);
    } else if (event.code === 'Digit2') {
      onCommand(CMD_PICK_PERK, 1);
      onCommand(CMD_START_OVERTIME);
    } else if (event.code === 'Digit3') {
      onCommand(CMD_PICK_PERK, 2);
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      onCommand(CMD_TOGGLE_PAUSE);
    } else if (event.code === 'KeyM') {
      onCommand(CMD_TOGGLE_MUTE);
    }
  }

  function handleKeyUp(event) {
    heldKeys.delete(event.code);
  }

  function handleBlur() {
    heldKeys.clear();
    pointer.pressed = false;
    rightClickHop = false;
  }

  function handlePointerMove(event) {
    const pt = mapToCanvas(event);
    pointer.x = pt.x;
    pointer.y = pt.y;
    pointer.inside = true;
  }

  function handlePointerDown(event) {
    const pt = mapToCanvas(event);
    pointer.x = pt.x;
    pointer.y = pt.y;
    pointer.inside = true;
    pointer.pressed = true;
    if (event.button === 0) {
      onCommand(CMD_POINTER_CLICK, pt);
    } else if (event.button === 2) {
      rightClickHop = true;
    }
  }

  function handlePointerUp(event) {
    pointer.pressed = false;
    if (event.button === 2) rightClickHop = false;
  }

  function handleContextMenu(event) {
    event.preventDefault();
  }

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', handleBlur);
  canvas.addEventListener('pointermove', handlePointerMove);
  canvas.addEventListener('pointerdown', handlePointerDown);
  canvas.addEventListener('contextmenu', handleContextMenu);
  window.addEventListener('pointerup', handlePointerUp);

  return {
    get axisX() {
      const right = heldKeys.has('KeyD') || heldKeys.has('ArrowRight') ? 1 : 0;
      const left = heldKeys.has('KeyA') || heldKeys.has('ArrowLeft') ? 1 : 0;
      return right - left;
    },
    get axisY() {
      const down = heldKeys.has('KeyS') || heldKeys.has('ArrowDown') ? 1 : 0;
      const up = heldKeys.has('KeyW') || heldKeys.has('ArrowUp') ? 1 : 0;
      return down - up;
    },
    get holdingBox() {
      return heldKeys.has('Space') || heldKeys.has('KeyE');
    },
    get wantsDash() {
      return heldKeys.has('ShiftLeft') || heldKeys.has('ShiftRight');
    },
    get wantsHop() {
      return heldKeys.has('KeyF') || rightClickHop;
    },
    pointer,
    dispose() {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('pointerup', handlePointerUp);
    },
  };
}
