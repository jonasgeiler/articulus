import "beercss";
import "./styles/custom.css";
import { manifestUrl } from "./lib/manifest-url.ts";
import { displayError } from "./utils/error.ts";
import { parse as parseSchema } from "valibot";
import { ManifestSchema } from "./lib/schemas.ts";

const manifest = await fetch(manifestUrl)
	.then((response) => response.json())
	.then((data) => parseSchema(ManifestSchema, data, {
		abortEarly: true,
		abortPipeEarly: true,
	}))
	.catch(displayError);

console.log(manifest);
