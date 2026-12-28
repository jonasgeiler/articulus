import "beercss";
import "./styles/custom.css";
import { ListCard, MetadataCard } from "./lib/components.ts";
import { infoColumn, sequencesColumn } from "./lib/elements.ts";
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
	const basicInfoCard = new MetadataCard("Basic info");
	if (manifestLabel) {
		basicInfoCard.addMetadatum("Label", manifestLabel);
	}
	if (manifestSummary) {
		basicInfoCard.addMetadatum("Summary", manifestSummary);
	}
	if (manifestRequiredStatement) {
		basicInfoCard.addMetadatum(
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
		basicInfoCard.addLink(label, right);
	}
	basicInfoCard.appendTo(infoColumn);
}

const manifestMetadata = manifest.getMetadata();
if (manifestMetadata.length) {
	const metadataCard = new MetadataCard("Metadata");
	for (const metadatum of manifest.getMetadata()) {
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

const canvasesCard = new ListCard("Canvases");
const manifestCanvases = manifest.canvases;
const canvasIds: string[] = [];
for (const canvas of manifestCanvases) {
	if (canvasIds.includes(canvas.id)) {
		// Prevent duplicates.
		continue;
	}

	canvasIds.push(canvas.id);
	canvasesCard.addItem(
		prettifyCanvasLabel(canvas.getLabel()) || `Canvas #${canvasIds.length}`,
		`#canvas=${canvas.id}`,
		canvas.getThumbnailURL({
			size: { h: 48, w: 48 },
			fit: "contain",
		}),
	);
}
canvasesCard.appendTo(sequencesColumn);

const manifestStructures = manifest.structure;
for (const structure of manifestStructures) {
	const structureCard = new ListCard(structure.getLabel() || "Structure");
	for (const canvas of structure.canvases) {
		let canvasIdIndex = canvasIds.indexOf(canvas.id);
		if (canvasIdIndex === -1) {
			canvasIds.push(canvas.id);
			canvasIdIndex = canvasIds.length - 1;
		}

		structureCard.addItem(
			prettifyCanvasLabel(canvas.getLabel()) || `Canvas #${canvasIdIndex + 1}`,
			`#canvas=${canvas.id}`,
			canvas.getThumbnailURL({
				size: { h: 48, w: 48 },
				fit: "contain",
			}),
		);
	}
	structureCard.appendTo(sequencesColumn);
}
