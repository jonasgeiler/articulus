import "beercss";
import "./styles/custom.css";
import type { CozyCanvas, GetImageURLOpts } from "cozy-iiif";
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
	manifestRights.length ||
	manifest.source.navDate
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
	if (manifest.source.navDate) {
		infoCard.addMetadatum("Navigation Date", manifest.source.navDate);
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
		manifestProviders.length > 1
			? `Resource Provider #${++providerNum}`
			: "Resource Provider",
	);
	if (provider.label) {
		providerCard.addMetadatum("Label", provider.label);
	}
	let homepageNum = 0;
	for (const homepage of provider.homepages) {
		if (homepage.url) {
			providerCard.addLink(
				provider.homepages.length > 1
					? `Homepage #${++homepageNum}`
					: "Homepage",
				homepage.url,
				homepage.label,
			);
		}
	}
	let logoNum = 0;
	for (const logo of provider.logos) {
		providerCard.addImage(
			provider.logos.length > 1 ? `Logo #${++logoNum}` : "Logo",
			logo.getImageURL(),
		);
	}
	providerCard.appendTo(infoColumn);
}

/** Pretty-print canvas labels like "page4" as "Page 4" */
const prettifyCanvasLabel = (label: string | undefined) => {
	if (!label) {
		return undefined;
	}

	const normalizedLabel = label.toLowerCase();

	// Print labels like "page4" as "Page 4".
	if (label.length >= 5 && normalizedLabel.startsWith("page")) {
		const pageNumber = label.substring(4);
		if (!Number.isNaN(pageNumber)) {
			return `Page ${pageNumber}`;
		}
	}

	// Print labels like "[4]r" as "Folio 4r".
	if (
		label.length >= 4 &&
		normalizedLabel[0] === "[" &&
		normalizedLabel.at(-2) === "]"
	) {
		const side = label.at(-1);
		if (side === "r" || side === "v") {
			const folioNumber = label.slice(1, -2);
			if (!Number.isNaN(folioNumber)) {
				return `Folio ${folioNumber}${side}`;
			}
		}
	}

	return label;
};

const CANVAS_ID_PARAM = "canvasId";
const getCanvasLink = (id: string) => {
	const searchParams = new URLSearchParams(location.search);
	searchParams.set(CANVAS_ID_PARAM, id);
	return "?" + searchParams.toString();
};

const canvasMarkers: Record<string, string[]> = {};
for (const structure of manifest.structure) {
	const structureLabel = structure.getLabel();
	if (!structureLabel) {
		continue;
	}

	for (const canvas of structure.canvases) {
		canvasMarkers[canvas.id] ||= [];
		canvasMarkers[canvas.id]?.push(structureLabel);
	}
}

const canvasesCard = new ListCard("Canvases");
const manifestCanvases = manifest.canvases;
const canvasIDs: string[] = [];
for (const canvas of manifestCanvases) {
	if (canvasIDs.includes(canvas.id)) {
		// Prevent duplicates.
		continue;
	}

	canvasIDs.push(canvas.id);
	// TODO: Add onclick handler which changes canvas without reload.
	//   Should clear canvas column and mark as busy, display new canvas and mark as loaded, and push URL to history
	canvasesCard.addItem(
		prettifyCanvasLabel(canvas.getLabel()) || `Canvas #${canvasIDs.length}`,
		getCanvasLink(canvas.id),
		canvas.getThumbnailURL({
			size: 56,
			fit: "contain",
		}),
		canvasMarkers[canvas.id],
	);
}
canvasesCard.appendTo(sequencesColumn);

const displayCanvas = (canvasID?: string) => {
	// Determine canvas data to render.
	if (manifest.canvases.length === 0) {
		return;
	}
	let canvas: CozyCanvas | undefined;
	if (canvasID) {
		canvas = manifest.canvases.find((canvas) => canvas.id === canvasID);
	}
	if (!canvas) {
		const searchParams = new URLSearchParams(location.search);
		const searchParamsCanvasID = searchParams.get(CANVAS_ID_PARAM);
		if (searchParamsCanvasID) {
			canvas = manifest.canvases.find(
				(canvas) => canvas.id === searchParamsCanvasID,
			);
		}
	}
	if (!canvas && manifest.source.start?.id) {
		const startCanvasID = manifest.source.start.id;
		canvas = manifest.canvases.find((canvas) => canvas.id === startCanvasID);
	}
	if (!canvas && manifest.canvases[0]) {
		canvas = manifest.canvases[0];
	}
	if (!canvas) {
		return;
	}

	canvasColumn.innerHTML = ""; // TODO: Make accessible

	const canvasLabel = prettifyCanvasLabel(canvas.getLabel());
	const canvasImageOpts: GetImageURLOpts = {
		size: {
			w: canvas.width,
			// Clamp height: 400px <= 50vh <= Full
			h: Math.min(
				Math.max(400, Math.ceil(window.innerHeight / 2)),
				canvas.height,
			),
		},
	};
	const fullImageOpts: GetImageURLOpts = {
		size: "full",
	};
	const canvasCard = new CanvasCard(
		"Canvas",
		canvasLabel || "Canvas Image",
		canvas.getImageURL(canvasImageOpts) ||
			canvas.getThumbnailURL(canvasImageOpts),
		canvas.getImageURL(fullImageOpts) || canvas.getThumbnailURL(fullImageOpts),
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
		const markers = canvasMarkers[canvas.id];
		if (markers) {
			infoCard.addMetadatum(
				"In Structure" + (markers.length > 1 ? "s" : ""),
				markers.join(", "),
			);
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

displayCanvas();

// Disable loading spinner and signal that content has finished loading.
mainGrid.ariaBusy = "false";
loadingSpinner.hidden = true;
