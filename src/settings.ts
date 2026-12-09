import { DEFAULT_LANG, loadLanguage } from "./utils/lang.js";

document.querySelector("#save-button")?.addEventListener("click", () => {
    const backLink = document.getElementById("menu-link");
    backLink?.click();
});

loadLanguage(DEFAULT_LANG);