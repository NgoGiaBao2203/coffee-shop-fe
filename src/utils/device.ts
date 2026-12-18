// True on devices with a mouse. Phones and tablets have no hover, only touch.
export const canHover = () => window.matchMedia('(hover: hover)').matches;
