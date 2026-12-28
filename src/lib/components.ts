import { setHTML } from "../utils/sanitize.ts";

export class Card {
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

export class MetadataCard extends Card {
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

	public addLink(label: string, href: string) {
		const labelEl = document.createElement("dt");
		labelEl.classList.add("medium-text", "bold", "tertiary-text");
		setHTML(labelEl, label);
		this.#metadataEl.appendChild(labelEl);

		const linkContainerEl = document.createElement("dd");
		linkContainerEl.classList.add("large-text");

		const linkEl = document.createElement("a");
		linkEl.classList.add("link");
		linkEl.href = href;
		setHTML(linkEl, href);
		linkContainerEl.appendChild(linkEl);

		this.#metadataEl.appendChild(linkContainerEl);
	}

	public addImage(label: string, src: string) {
		const labelEl = document.createElement("dt");
		labelEl.classList.add("medium-text", "bold", "tertiary-text");
		setHTML(labelEl, label);
		this.#metadataEl.appendChild(labelEl);

		const imageContainerEl = document.createElement("dd");

		const imageEl = document.createElement("img");
		imageEl.classList.add("small-width", "small-height");
		imageEl.src = src;
		imageEl.alt = label;
		imageContainerEl.appendChild(imageEl);

		this.#metadataEl.appendChild(imageContainerEl);
	}
}
