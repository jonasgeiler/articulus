import "beercss";
import "./styles/custom.css";
import { CanvasCard, ListCard, MetadataCard } from "./lib/components.ts";
import {
	canvasColumn,
	infoColumn,
	loadingSpinner,
	mainGrid,
	sequencesColumn,
} from "./lib/elements.ts";
import { manifestUrl } from "./lib/manifest-url.ts";
import { displayError } from "./utils/error.ts";
import { getProviders, getRequiredStatement } from "./utils/iiif.ts";
import { fetchAndParseURL } from "./utils/parse.ts";

const result = await fetchAndParseURL<{
	license?: string | string[];
}>(manifestUrl);
if (result.type === "error") {
	const error = new Error(result.message);
	switch (result.code) {
		case "INVALID_URL":
			error.name = "InvalidURLError";
			break;
		case "INVALID_HTTP_RESPONSE":
			error.name = "InvalidHTTPResponseError";
			break;
		case "FETCH_ERROR":
			error.name = "FetchError";
			break;
		case "INVALID_MANIFEST":
			error.name = "InvalidManifestError";
			break;
		case "UNSUPPORTED_FORMAT":
			error.name = "UnsupportedFormatError";
			break;
	}
	displayError(error);
} else if (result.type !== "manifest") {
	const error = new Error(`"${result.type}" resource is not supported`);
	error.name = "UnsupportedTypeError";
	displayError(error);
}
const rawManifest = result.rawResource;
const manifest = result.resource;

console.log(result);

const manifestLabel = manifest.getLabel();
const manifestSummary = manifest.getSummary();
const manifestRequiredStatement = getRequiredStatement(manifest.source);
const manifestRights = manifest.source.rights
	? [manifest.source.rights]
	: rawManifest.license
		? Array.isArray(rawManifest.license)
			? rawManifest.license
			: [rawManifest.license]
		: [];
if (
	manifestLabel ||
	manifestSummary ||
	manifestRequiredStatement ||
	manifestRights.length
) {
	const infoCard = new MetadataCard("Resource Info");
	if (manifestLabel) {
		infoCard.addMetadatum("Label", manifestLabel);
	}
	if (manifestSummary) {
		infoCard.addMetadatum("Summary", manifestSummary);
	}
	if (manifestRequiredStatement) {
		infoCard.addMetadatum(
			manifestRequiredStatement.label,
			manifestRequiredStatement.value,
		);
	}
	let licenseNum = 0;
	let rightsStatementNum = 0;
	let licenseOrRightsStatementNum = 0;
	for (const right of manifestRights) {
		const normalizedRight = right.toLowerCase();
		const label = normalizedRight.match(/\blicenses?\b/)
			? manifestRights.length > 1
				? `License #${++licenseNum}`
				: "License"
			: normalizedRight.match(/\brights?-?(?:statements?)?\b/)
				? manifestRights.length > 1
					? `Rights Statement #${++rightsStatementNum}`
					: "Rights Statement"
				: manifestRights.length > 1
					? `License or Rights Statement #${++licenseOrRightsStatementNum}`
					: "License or Rights Statement";
		infoCard.addLink(label, right);
	}
	infoCard.appendTo(infoColumn);
}

const manifestMetadata = manifest.getMetadata();
if (manifestMetadata.length) {
	const metadataCard = new MetadataCard("Resource Metadata");
	for (const metadatum of manifestMetadata) {
		metadataCard.addMetadatum(metadatum.label || "", metadatum.value || "");
	}
	metadataCard.appendTo(infoColumn);
}

const manifestProviders = getProviders(manifest.source);
let providerNum = 0;
for (const provider of manifestProviders) {
	const providerCard = new MetadataCard(
		provider.label || manifestProviders.length > 1
			? `Resource Provider #${++providerNum}`
			: "Resource Provider",
	);
	let logoNum = 0;
	for (const logo of provider.logos) {
		providerCard.addImage(
			provider.logos.length > 1 ? `Logo #${++logoNum}` : "Logo",
			logo.getImageURL(),
		);
	}
	// TODO: Render homepage
	providerCard.appendTo(infoColumn);
}

/** Pretty-print canvas labels like "page4" as "Page 4" */
const prettifyCanvasLabel = (label: string | undefined) =>
	label
		? label.toLowerCase().startsWith("page") &&
			!Number.isNaN(label.substring(4))
			? `Page ${label.substring(4)}`
			: label
		: undefined;

const CANVAS_ID_PARAM = "canvasId";
const getCanvasLink = (id: string) => {
	const searchParams = new URLSearchParams(location.search);
	searchParams.set(CANVAS_ID_PARAM, id);
	return "?" + searchParams.toString();
};

const canvasesCard = new ListCard("Canvases");
const manifestCanvases = manifest.canvases;
const canvasIDs: string[] = [];
for (const canvas of manifestCanvases) {
	if (canvasIDs.includes(canvas.id)) {
		// Prevent duplicates.
		continue;
	}

	canvasIDs.push(canvas.id);
	canvasesCard.addItem(
		prettifyCanvasLabel(canvas.getLabel()) || `Canvas #${canvasIDs.length}`,
		getCanvasLink(canvas.id),
		canvas.getThumbnailURL({
			size: 48,
			fit: "contain",
		}),
	);
}
// Note: canvasesCard is appended to the DOM later below.

const manifestStructures = manifest.structure;
for (const structure of manifestStructures) {
	const structureLabel = structure.getLabel();
	const structureCard = new ListCard(
		"Structure" + (structureLabel ? `: ${structureLabel}` : ""),
	);
	for (const canvas of structure.canvases) {
		let canvasIDIndex = canvasIDs.indexOf(canvas.id);
		if (canvasIDIndex === -1) {
			canvasIDs.push(canvas.id);
			canvasIDIndex = canvasIDs.length - 1;
		}

		structureCard.addItem(
			prettifyCanvasLabel(canvas.getLabel()) || `Canvas #${canvasIDIndex + 1}`,
			getCanvasLink(canvas.id),
			canvas.getThumbnailURL({
				size: 48,
				fit: "contain",
			}),
		);
	}
	structureCard.appendTo(sequencesColumn);
}

canvasesCard.appendTo(sequencesColumn);

const displayCanvas = (id: string) => {
	canvasColumn.innerHTML = ""; // TODO: Make accessible

	let canvas = manifest.canvases.find((canvas) => canvas.id === id);
	if (!canvas) {
		canvas = manifest.canvases[0];
	}
	if (!canvas) {
		return;
	}

	const canvasLabel = prettifyCanvasLabel(canvas.getLabel());
	const canvasCard = new CanvasCard(
		"Canvas",
		canvasLabel || "Canvas Image",
		canvas.getImageURL({
			size: {
				w: canvas.width,
				// Clamp height: 400px <= 50vh <= Full
				h: Math.min(
					Math.max(400, Math.ceil(window.innerHeight / 2)),
					canvas.height,
				),
			},
		}),
		canvas.getImageURL({
			size: "full",
		}),
	);
	canvasCard.appendTo(canvasColumn);

	const canvasWidth = canvas.width;
	const canvasHeight = canvas.height;
	if (canvasLabel || canvasWidth != null || canvasHeight != null) {
		const infoCard = new MetadataCard("Canvas Info");
		if (canvasLabel) {
			infoCard.addMetadatum("Label", canvasLabel);
		}
		if (canvasWidth != null || canvasHeight != null) {
			const decimalFormatter = new Intl.NumberFormat(
				document.documentElement.lang || "en",
			);
			if (canvasWidth != null && canvasHeight != null) {
				infoCard.addMetadatum(
					"Size",
					`${decimalFormatter.format(canvasWidth)} × ${decimalFormatter.format(
						canvasHeight,
					)}`,
				);
			} else if (canvasWidth != null) {
				infoCard.addMetadatum("Width", decimalFormatter.format(canvasWidth));
			} else if (canvasHeight != null) {
				infoCard.addMetadatum("Height", decimalFormatter.format(canvasHeight));
			}
		}
		infoCard.appendTo(canvasColumn);
	}

	const canvasMetadata = canvas.getMetadata();
	if (canvasMetadata.length) {
		const metadataCard = new MetadataCard("Canvas Metadata");
		for (const metadatum of canvasMetadata) {
			metadataCard.addMetadatum(metadatum.label || "", metadatum.value || "");
		}
		metadataCard.appendTo(canvasColumn);
	}
};

// Display start canvas, determined by URL params or manifest, with a fallback
// to the first one.
const searchParams = new URLSearchParams(location.search);
const searchParamsCanvasID = searchParams.get(CANVAS_ID_PARAM);
if (searchParamsCanvasID && canvasIDs.includes(searchParamsCanvasID)) {
	displayCanvas(searchParamsCanvasID);
} else if (
	manifest.source.start?.id &&
	canvasIDs.includes(manifest.source.start.id)
) {
	displayCanvas(manifest.source.start.id);
} else if (canvasIDs[0]) {
	displayCanvas(canvasIDs[0]);
}

// Disable loading spinner and signal that content has finished loading.
mainGrid.ariaBusy = "false";
loadingSpinner.hidden = true;
