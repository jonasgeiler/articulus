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

	public addMetadatum(label: string, value: string) {
		const labelEl = document.createElement("dt");
		labelEl.classList.add("medium-text", "bold", "tertiary-text", "linkify");
		setHTML(labelEl, label);
		this.#metadataEl.appendChild(labelEl);

		const valueEl = document.createElement("dd");
		valueEl.classList.add("large-text", "linkify");
		setHTML(valueEl, value);
		this.#metadataEl.appendChild(valueEl);
	}

	public addLink(label: string, href: string, linkText?: string) {
		const labelEl = document.createElement("dt");
		labelEl.classList.add("medium-text", "bold", "tertiary-text", "linkify");
		setHTML(labelEl, label);
		this.#metadataEl.appendChild(labelEl);

		const linkContainerEl = document.createElement("dd");
		linkContainerEl.classList.add("large-text");

		const linkEl = document.createElement("a");
		linkEl.classList.add("link");
		linkEl.href = href;
		setHTML(linkEl, linkText || href);
		linkContainerEl.appendChild(linkEl);

		this.#metadataEl.appendChild(linkContainerEl);
	}

	public addImage(label: string, src: string) {
		const labelEl = document.createElement("dt");
		labelEl.classList.add("medium-text", "bold", "tertiary-text", "linkify");
		setHTML(labelEl, label);
		this.#metadataEl.appendChild(labelEl);

		const imageContainerEl = document.createElement("dd");

		const imageEl = document.createElement("img");
		imageEl.classList.add("max-responsive");
		imageEl.loading = "lazy";
		imageEl.src = src;
		imageEl.alt = label;
		imageContainerEl.appendChild(imageEl);

		this.#metadataEl.appendChild(imageContainerEl);
	}
}

export class ListCard extends Card {
	readonly #listEl: HTMLUListElement;

	constructor(title: string) {
		super(title);
		this.#listEl = document.createElement("ul");
		this.#listEl.classList.add("list", "border", "no-margin");
		this.cardEl.appendChild(this.#listEl);
	}

	public addItem(
		label: string,
		href?: string,
		thumbnailSrc?: string,
		markers?: string[],
	) {
		const itemContainerEl = document.createElement("li");
		const itemEl = document.createElement(href ? "a" : "span");
		itemEl.classList.add("medium-padding");
		if (href && "href" in itemEl) {
			itemEl.href = href;
			itemEl.target = "_self";
		}

		if (thumbnailSrc) {
			const thumbnailEl = document.createElement("img");
			thumbnailEl.classList.add("large", "fit-contain");
			thumbnailEl.loading = "lazy";
			thumbnailEl.src = thumbnailSrc;
			thumbnailEl.alt = label;
			itemEl.appendChild(thumbnailEl);
		}

		const textContainerEl = document.createElement("div");
		textContainerEl.classList.add("max");
		const labelEl = document.createElement("div");
		setHTML(labelEl, label);
		textContainerEl.appendChild(labelEl);
		if (markers) {
			for (const marker of markers) {
				const markerEl = document.createElement("span");
				markerEl.classList.add("chip", "marker");
				setHTML(markerEl, marker);
				textContainerEl.appendChild(markerEl);
			}
		}
		itemEl.appendChild(textContainerEl);

		itemContainerEl.appendChild(itemEl);
		this.#listEl.appendChild(itemContainerEl);
	}
}

export class CanvasCard extends Card {
	constructor(
		title: string,
		label: string,
		canvasSrc: string,
		fullSrc: string,
	) {
		super(title);

		const viewBtnEl = document.createElement("a");
		viewBtnEl.classList.add("button", "responsive", "vertical-margin");
		viewBtnEl.href = fullSrc;
		viewBtnEl.target = "_blank";
		viewBtnEl.rel = "noopener noreferrer";

		const viewBtnIconEl = document.createElement("i");
		viewBtnIconEl.ariaHidden = "true";
		viewBtnIconEl.innerHTML = "open_in_new";
		viewBtnEl.appendChild(viewBtnIconEl);

		const viewBtnTextEl = document.createElement("span");
		const viewBtnTextNode = document.createTextNode("Open full view");
		viewBtnTextEl.appendChild(viewBtnTextNode);
		viewBtnEl.appendChild(viewBtnTextNode);

		this.cardEl.appendChild(viewBtnEl);

		const canvasEl = document.createElement("img");
		canvasEl.classList.add(
			"full-width",
			"fit-contain",
			"screen-50",
			"secondary-container",
			"padding",
		);
		canvasEl.loading = "eager";
		canvasEl.src = canvasSrc;
		canvasEl.alt = label;
		this.cardEl.appendChild(canvasEl);
	}
}
