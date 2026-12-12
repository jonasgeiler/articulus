# Articulus IIIF Viewer

> A simple viewer for IIIF, rewritten from a previous learning project to be
> more flexible and capable.

This is a rewrite of [onb-api-iiif-viewer], which was focused only on the
[ÖNB-API-IIIF][onb-api-iiif] and not very flexible and adaptable to other IIIF
APIs. While finishing that project, I got an idea how to make the interface
easier to use and also how to make the code more adaptable to other media,
not just books.

While this project SHOULD work for any IIIF APIs, however I am still testing it
mainly with the [ÖNB-API-IIIF][onb-api-iiif] for now. This will hopefully change
within time, once I add some unit tests and discover more interesting IIIF APIs.

> [!TIP]
> #### Try it out over at:
> ### https://articulus.jonasgeiler.com

## Local development

Install dependencies:

```sh
pnpm install
```

Run development server:

```sh
pnpm run dev
```

## AI Usage Disclosure

This project is human-made, with a few exceptions where I consulted
[ChatGPT] for some design decisions or assistance with particular
issues, as long as the information could not be quickly found elsewhere.\
The [language utils file] is the only AI-generated part of the codebase,
which I did to save some time. I wanted to learn about IIIF after all, not
[RFC 4647] language tag matching algorithms.\
However, I ensure that all AI-generated code is reviewed by a human
before implementation.\
To the best of my knowledge, no other AI has been used in the development
process.\
All code not mentioned here was written by myself using my wet thinking brain 🧠.

[onb-api-iiif-viewer]: https://github.com/jonasgeiler/onb-api-iiif-viewer
[onb-api-iiif]: https://iiif.onb.ac.at/api/
[ChatGPT]: https://chatgpt.com/
[language utils file]: ./src/utils/language.ts
[RFC 4647]: https://datatracker.ietf.org/doc/html/rfc4647
