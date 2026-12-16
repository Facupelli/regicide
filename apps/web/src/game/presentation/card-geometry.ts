export type Center = Readonly<{ centerX: number; centerY: number }>;
export type CardGeometry = Center & Readonly<{ width: number; height: number; rotation: number }>;
export type Anchor = { element: HTMLElement; rotation: number };

export function measureAnchor(
  anchor: Anchor | undefined,
  within?: HTMLElement,
): CardGeometry | null {
  if (!anchor) {
    return null;
  }
  const { element, rotation } = anchor;
  const bounds = element.getBoundingClientRect();
  if (
    !bounds.width ||
    !bounds.height ||
    bounds.right <= 0 ||
    bounds.bottom <= 0 ||
    bounds.left >= window.innerWidth ||
    bounds.top >= window.innerHeight
  ) {
    return null;
  }
  if (within) {
    const field = within.getBoundingClientRect();
    const left = field.left + within.clientLeft;
    const top = field.top + within.clientTop;
    if (
      bounds.left < Math.max(0, left) ||
      bounds.top < Math.max(0, top) ||
      bounds.right > Math.min(window.innerWidth, left + within.clientWidth) ||
      bounds.bottom > Math.min(window.innerHeight, top + within.clientHeight)
    ) {
      return null;
    }
  }
  const style = getComputedStyle(element);
  const matrix = style.transform === 'none' ? null : new DOMMatrixReadOnly(style.transform);
  return {
    centerX: bounds.left + bounds.width / 2,
    centerY: bounds.top + bounds.height / 2,
    width: parseFloat(style.width) || element.offsetWidth,
    height: parseFloat(style.height) || element.offsetHeight,
    rotation: rotation + (matrix ? (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI : 0),
  };
}

export function placementStyle({ centerX, centerY, width, height, rotation }: CardGeometry) {
  return {
    left: centerX - width / 2,
    top: centerY - height / 2,
    width,
    height,
    transform: `rotate(${rotation}deg)`,
  };
}

export function centeredAt(card: CardGeometry | null, point: Center | null): CardGeometry | null {
  return card && point ? { ...card, centerX: point.centerX, centerY: point.centerY } : null;
}
