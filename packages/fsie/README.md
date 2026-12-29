# ForgeX Speech Intelligence Engine (FSIE)

FSIE is a reusable, deterministic, local **text-in/text-out** TypeScript engine.

It accepts text from any source (including a speech-recognition provider) and can:
- convert spoken punctuation and layout commands into text formatting;
- normalise spacing and sentence capitalisation;
- apply explicitly supplied, user-approved phrase corrections;
- report which correction rules were actually applied.

## What FSIE does not do

FSIE does not capture audio, perform speech recognition, download or load a model, call a server, access a network, read or write storage, or collect training data. It has no runtime service or external runtime dependency.

Speech recognition providers such as device/browser recognition, an optional Whisper model, or a future ForgeX SR are separate systems. They can pass their recognised text to FSIE.

## Use

Build the package with TypeScript, then install the resulting package directory or tarball in another TypeScript/JavaScript app:

```ts
import { processSpeechText } from "@forgex/fsie";

const result = processSpeechText("hello forgex period", {
  corrections: [{ heard: "forgex", replacement: "ForgeX" }],
});

console.log(result.text); // "Hello ForgeX."
console.log(result.appliedCorrections);
```

Corrections are supplied by the host app. FSIE does not persist them; each app can keep its own correction profile locally. Words without an explicit correction remain unchanged.

## Package

- Package name: `@forgex/fsie`
- Current version: `0.1.0`
- Runtime: TypeScript/JavaScript; no model, hosting, or runtime network requirement.
- Build: `npm run build` from this directory.
