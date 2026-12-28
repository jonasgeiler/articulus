function getElement<H extends HTMLElement>(elementId: string): H {
	const element = document.getElementById(elementId);
	if (!element) {
		const error = new Error(`Element with id="${elementId}" not found`);
		error.name = "ElementNotFoundError";
		alert(error);
		throw error;
	}

	return element as H;
}

export const manifestUrlInput =
	getElement<HTMLInputElement>("manifestUrlInput");

export const loadingSpinner = getElement<HTMLProgressElement>("loadingSpinner");

export const mainGrid = getElement<HTMLElement>("mainGrid");
export const infoColumn = getElement<HTMLDivElement>("infoColumn");
export const sequencesColumn = getElement<HTMLDivElement>("sequencesColumn");
export const canvasColumn = getElement<HTMLDivElement>("canvasColumn");

export const errorModal = getElement<HTMLDialogElement>("errorModal");
export const errorModalTrace = getElement("errorModalTrace");
