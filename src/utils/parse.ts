import {
	Cozy,
	type CozyCanvas,
	type CozyCollection,
	type CozyImageInfo,
	type CozyManifest,
} from "cozy-iiif";

/** Custom version of {@link import("cozy-iiif").CozyParseResult} with raw resource. */
export type ParseResult<Raw> =
	| {
			type: "collection";
			url: string;
			rawResource: Raw;
			resource: CozyCollection;
	  }
	| { type: "manifest"; url: string; rawResource: Raw; resource: CozyManifest }
	| {
			type: "iiif-image";
			url: string;
			rawResource: Raw;
			resource: CozyImageInfo;
	  }
	| { type: "canvas"; rawResource: Raw; resource: CozyCanvas }
	| { type: "plain-image"; url: string }
	| { type: "webpage"; url: string }
	| {
			type: "error";
			code:
				| "INVALID_URL"
				| "INVALID_HTTP_RESPONSE"
				| "FETCH_ERROR"
				| "INVALID_MANIFEST"
				| "UNSUPPORTED_FORMAT";
			message: string;
	  };

/**
 * Custom version of {@link import("cozy-iiif").Cozy.parseURL} that returns
 * the raw JSON too and handles parse errors properly.
 * @param input URL of the resource to fetch and parse.
 */
export async function fetchAndParseURL<Raw>(
	input: string,
): Promise<ParseResult<Raw>> {
	try {
		new URL(input);
	} catch {
		return {
			type: "error",
			code: "INVALID_URL",
			message: "The provided input is not a valid URL",
		};
	}

	let response: Response;
	try {
		response = await fetch(input);
		if (!response.ok) {
			return {
				type: "error",
				code: "INVALID_HTTP_RESPONSE",
				message: `Server responded: HTTP ${response.status} ${
					response.statusText ? `(${response.statusText})` : ""
				}`,
			};
		}
	} catch (error) {
		return {
			type: "error",
			code: "FETCH_ERROR",
			message:
				error instanceof Error ? error.message : "Failed to fetch resource",
		};
	}

	const contentType = response.headers.get("content-type");
	if (contentType?.startsWith("image/")) {
		return {
			type: "plain-image",
			url: input,
		};
	}
	if (contentType?.includes("text/html")) {
		return {
			type: "webpage",
			url: input,
		};
	}

	let rawJSON: Raw;
	try {
		rawJSON = await response.json();
	} catch {
		return {
			type: "error",
			code: "UNSUPPORTED_FORMAT",
			message: "Could not parse resource",
		};
	}

	const result = Cozy.parse(rawJSON, input) as unknown as ParseResult<Raw>;
	if (
		result.type === "collection" ||
		result.type === "manifest" ||
		result.type === "iiif-image" ||
		result.type === "canvas"
	) {
		result.rawResource = rawJSON;
	}
	return result;
}
