import browser from "webextension-polyfill";
import { Fetcher } from "./service/fetcher.js";
import { Formatter } from "./service/formatter.js";
import { Writer } from "./service/writer.js";
import { ErrorType } from "./utils/enum.js";

const formatter = new Formatter();
const writer = new Writer();

function downloadJson(json: string, filename = "data.json") {
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    browser.downloads.download({
        url: url,
        filename: filename,
        saveAs: false
    }).then((downloadId) => {
        // Clean memory
        browser.downloads.onChanged.addListener(function onChanged(delta) {
            if (delta.id === downloadId && delta.state && delta.state.current === "complete") {
                URL.revokeObjectURL(url);
                browser.downloads.onChanged.removeListener(onChanged);
            }
        });
    }).catch((error) => {
        console.error("Download failed:", error);
        URL.revokeObjectURL(url);
    });
}

function hasFetchFailed(response: any): boolean {
    const status = response["status"] as number;
    return !status || Math.round(status / 100) !== 2;
}

export async function exportIssue(origin: string, url: string, projectId: string | undefined) {
    const fetcher = new Fetcher(origin, url, projectId);

    const [issueResponse, issueNotesResponse, issueMergeRequestsResponse] = await Promise.all([
        fetcher.getIssue(),
        fetcher.getIssueNotes(),
        fetcher.getIssueMergeRequests()
    ]);

    const fetchErrors = [];
    if (hasFetchFailed(issueResponse)) { fetchErrors.push("Error when fetching issue."); }
    if (hasFetchFailed(issueNotesResponse)) { fetchErrors.push("Error when fetching issue notes."); }
    if (hasFetchFailed(issueMergeRequestsResponse)) { fetchErrors.push("Error when fetching issue merge requests."); }

    if (fetchErrors.length !== 0) {
        throw new Error(ErrorType.FETCH_ERROR, { cause: fetchErrors });
    }

    const notes = await issueNotesResponse.json();
    const formattedNotes = formatter.formatIssueNotes(notes);

    const mrs = await issueMergeRequestsResponse.json();
    const formattedMergeRequests = formatter.formatIssueMergeRequests(mrs);

    const issue = await issueResponse.json();
    const formattedIssue = formatter.formatIssue(issue, formattedMergeRequests, formattedNotes);

    const issueJson = writer.writeJson(formattedIssue);

    downloadJson(issueJson, `issue#${formattedIssue.getIid()}.json`);
}
