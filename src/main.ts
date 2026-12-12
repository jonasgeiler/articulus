import "beercss";
import "./styles/custom.css";
import { parse as parseSchema } from "valibot";
import { dataColumn } from "./lib/elements.ts";
import { manifestUrl } from "./lib/manifest-url.ts";
import { ManifestSchema } from "./lib/schemas.ts";
import { displayError } from "./utils/error.ts";
import { stringifyLanguageProperty } from "./utils/language.ts";
import { setHTML } from "./utils/sanitize.ts";

const manifest = await fetch(manifestUrl)
	.then((response) => response.json())
	.then((data) =>
		parseSchema(ManifestSchema, data, {
			abortEarly: true,
			abortPipeEarly: true,
		}),
	)
	.catch(displayError);

console.log(manifest);

class Card {
	protected readonly cardContainerEl: HTMLElement;
	protected readonly cardEl: HTMLDetailsElement;

	constructor(title: string) {
		this.cardContainerEl = document.createElement("article");

		this.cardEl = document.createElement("details");
		this.cardEl.open = true;

		const titleEl = document.createElement("summary");
		titleEl.classList.add("bold", "secondary-text", "upper");
		const titleTextNode = document.createTextNode(title);
		titleEl.appendChild(titleTextNode);
		this.cardEl.appendChild(titleEl);

		this.cardContainerEl.appendChild(this.cardEl);
	}

	public appendTo(parentEl: HTMLElement) {
		parentEl.appendChild(this.cardContainerEl);
	}
}

class MetadataCard extends Card {
	readonly #metadataEl: HTMLDListElement;

	constructor(title: string) {
		super(title);
		this.#metadataEl = document.createElement("dl");
		this.cardEl.appendChild(this.#metadataEl);
	}

	public addMetadata(label: string, value: string) {
		const labelEl = document.createElement("dt");
		labelEl.classList.add("medium-text", "bold", "tertiary-text");
		setHTML(labelEl, label);
		this.#metadataEl.appendChild(labelEl);

		const valueEl = document.createElement("dd");
		valueEl.classList.add("large-text", "linkify");
		setHTML(valueEl, value);
		this.#metadataEl.appendChild(valueEl);
	}

	public addLink(label: string, link: string, info?: string) {
		const labelEl = document.createElement("dt");
		labelEl.classList.add("medium-text", "bold", "tertiary-text");
		setHTML(labelEl, label);
		this.#metadataEl.appendChild(labelEl);

		const linkContainerEl = document.createElement("dd");
		linkContainerEl.classList.add("large-text");

		const linkEl = document.createElement("a");
		linkEl.classList.add("link");
		linkEl.href = link;
		setHTML(linkEl, link);
		linkContainerEl.appendChild(linkEl);

		if (info) {
			const infoEl = document.createElement("span");
			setHTML(infoEl, ` (${info})`);
			linkContainerEl.appendChild(infoEl);
		}

		this.#metadataEl.appendChild(linkContainerEl);
	}
}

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
		const seeAlsoLabel =
			typeof seeAlso === "string"
				? "See also"
				: seeAlso.label
					? stringifyLanguageProperty(seeAlso.label)
					: "See also";
		const seeAlsoLink = typeof seeAlso === "string" ? seeAlso : seeAlso["@id"];
		const seeAlsoInfo =
			typeof seeAlso === "string" ? undefined : seeAlso.format;

		linksCard.addLink(seeAlsoLabel, seeAlsoLink, seeAlsoInfo);
	}
	linksCard.appendTo(dataColumn);
}
