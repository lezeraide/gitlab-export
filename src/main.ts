import browser from "webextension-polyfill";
import { exportIssue } from "./export.js";
import { clearElementChildren } from "./utils/dom.js";
import { ErrorType, ErrorMessage } from "./utils/enum.js";
import { loadLanguage, DEFAULT_LANG } from "./utils/lang.js";

interface PageContext {
    origin: string;
    url: string;
    projectId: string | undefined;
}

// La popup n'a pas accès à la page : on exécute un script dans l'onglet actif pour récupérer son URL et le projectId.
async function getPageContext(tab: any): Promise<PageContext> {
    const results: browser.Scripting.InjectionResult[] = await browser.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
            return {
                origin: location.origin,
                url: location.href,
                projectId: document.body.dataset.projectId
            };
        }
    });

    if (!results) { return {} as PageContext; }

    return results[0]?.result as PageContext;
}

function handleNotGitlabOrigin(): void {
    const exportButton = document.getElementById("export-issue");
    exportButton?.remove();

    const settingsLink = document.getElementById("settings-link");
    settingsLink?.remove();
    
    const contentContainer = document.getElementById("content-container");

    const notOnGitlabContainer = document.createElement("div");
    notOnGitlabContainer.id = "not-on-gitlab-container";

    const image = document.createElement("img");
    image.src = "../img/juliennon.gif";

    const text = document.createElement("span");
    text.dataset.i18n = "menu.impass";
    text.dataset.innerHTML = "true";
    text.style.fontWeight = "800";

    notOnGitlabContainer.appendChild(image);
    notOnGitlabContainer.appendChild(text);
    contentContainer?.appendChild(notOnGitlabContainer);
}

function getErrorMessage(e: any): ErrorMessage|null {
    switch(e.message) {
        case ErrorType.FETCH_ERROR:
            return ErrorMessage.FETCH_ERROR;
        default:
            return null;
    }
}

async function main() {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    const { origin, url, projectId } = await getPageContext(tab);

    if (!origin.includes("gitlab")) { 
        handleNotGitlabOrigin();
        return;
    }

    document.querySelector("#export-issue")?.addEventListener("click", async () => {
        const genericOrigin = new URL(origin) + "*";
        const ok = await browser.permissions.request({ origins: [genericOrigin] });

        if (!ok) {
            console.error("No permission to continue !");
            return;
        }

        exportIssue(origin, url, projectId).catch((e) => {
            console.error(e);

            const errorsContainer = document.getElementById("errors");
            clearElementChildren(errorsContainer);

            const error = document.createElement("span");
            error.textContent = getErrorMessage(e);
            errorsContainer?.appendChild(error);
        });

    });
}

(async () => {
    await main().catch(console.error);
    loadLanguage(DEFAULT_LANG);
})();


