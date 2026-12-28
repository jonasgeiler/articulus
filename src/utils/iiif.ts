import type {
	InternationalString,
	MetadataItem,
	ResourceProvider,
} from "@iiif/presentation-3";
import { getStringValue, parseImageResource } from "cozy-iiif/core";

type RequiredStatement = MetadataItem | null | undefined;
export interface ResourceWithRequiredStatement {
	requiredStatement?: RequiredStatement;
	"@requiredStatement"?: RequiredStatement;
}

export interface SimplifiedRequiredStatement {
	readonly label: string;
	readonly value: string;
}

export function getRequiredStatement(
	resource: ResourceWithRequiredStatement,
	locale = "en",
): SimplifiedRequiredStatement | undefined {
	const requiredStatement =
		resource.requiredStatement || resource["@requiredStatement"];
	if (!requiredStatement) {
		return undefined;
	}
	return {
		label:
			getStringValue(requiredStatement.label, locale) || "Required Statement",
		value: getStringValue(requiredStatement.value, locale) || "(N/A)",
	};
}

type Provider = ResourceProvider[] | null | undefined;
export interface ResourceWithProvider {
	provider?: Provider;
	"@provider"?: Provider;
}

export function getProviders(resource: ResourceWithProvider, locale = "en") {
	const providers = resource.provider || resource["@provider"];
	if (!providers || providers.length === 0) {
		return [];
	}
	return providers.map((provider) => ({
		label: getStringValue(provider.label, locale) || undefined,
		homepages:
			provider.homepage
				?.map((homepage) =>
					homepage.type === "Text"
						? {
								label:
									getStringValue(
										(homepage as unknown as { label: InternationalString })
											.label,
									) || "",
								url: homepage.id,
							}
						: undefined,
				)
				.filter((homepage) => !!homepage) ?? [],
		logos:
			provider.logo
				?.map((logo) =>
					logo.type === "Image" || logo.type === "SpecificResource"
						? parseImageResource(logo)
						: undefined,
				)
				.filter((logo) => !!logo) ?? [],
	}));
}
