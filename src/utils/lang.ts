export async function loadLanguage(lang: string): Promise<void> {
    const trads = await fetch(`../lang/${lang}.json`);
    const json = await trads.json();

    const elts = document.querySelectorAll<HTMLElement>('[data-i18n]');

    elts.forEach(element => {
        const key = element.getAttribute("data-i18n");
        if (!key) { return; }

        const splitted = key.split(".");
        let current = json;
        for(const fragment of splitted) {
            current = current[fragment];
        }

        if (element.dataset.innerHTML === "true") {
            element.innerHTML = current;
        } else {
            element.textContent = current;
        }
    });
}

export const DEFAULT_LANG = "fr";