import "beercss";
import "./styles/custom.css";
import { parse as parseSchema } from "valibot";
import { MetadataCard, Spacer } from "./lib/components.ts";
import { dataColumn } from "./lib/elements.ts";
import { manifestUrl } from "./lib/manifest-url.ts";
import { ManifestSchema } from "./lib/schemas.ts";
import { displayError } from "./utils/error.ts";
import { stringifyLanguageProperty } from "./utils/language.ts";

const manifest = await fetch(manifestUrl)
	.then((response) => response.json())
	.then((data) =>
		parseSchema(ManifestSchema, data, {
			abortEarly: true,
			abortPipeEarly: true,
		}),
	)
	.catch(displayError);

if (manifest.label || manifest.description) {
	const resourceCard = new MetadataCard("Resource");
	if (manifest.label) {
		resourceCard.addMetadata(
			"Label",
			stringifyLanguageProperty(manifest.label),
		);
	}
	if (manifest.description) {
		resourceCard.addMetadata(
			"Description",
			stringifyLanguageProperty(manifest.description),
		);
	}
	resourceCard.appendTo(dataColumn);
}

if (manifest.metadata?.length) {
	const metadataCard = new MetadataCard("Metadata");
	for (const data of manifest.metadata) {
		metadataCard.addMetadata(
			stringifyLanguageProperty(data.label),
			stringifyLanguageProperty(data.value),
		);
	}
	metadataCard.appendTo(dataColumn);
}

if (manifest.seeAlso) {
	const linksCard = new MetadataCard("Links");
	for (const seeAlso of Array.isArray(manifest.seeAlso)
		? manifest.seeAlso
		: [manifest.seeAlso]) {
		let seeAlsoLabel =
			typeof seeAlso === "string"
				? "See also"
				: seeAlso.label
					? stringifyLanguageProperty(seeAlso.label)
					: "See also";
		const seeAlsoLink = typeof seeAlso === "string" ? seeAlso : seeAlso["@id"];

		if (typeof seeAlso !== "string") {
			seeAlsoLabel += ` (${seeAlso.format})`;
		}

		linksCard.addLink(seeAlsoLabel, seeAlsoLink);
	}
	linksCard.appendTo(dataColumn);
}

const dataSpacer = new Spacer("large");
dataSpacer.appendTo(dataColumn);
