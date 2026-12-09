export function clearElementChildren(elt: HTMLElement|null): void {
    if (!elt) { return; }
    for(const child of elt.children) { elt.removeChild(child); }
}