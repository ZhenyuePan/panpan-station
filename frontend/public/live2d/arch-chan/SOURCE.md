# Arch-chan

Model by RavioliMavioli. The [archived source](https://github.com/Speykious/arch-chan/tree/ed43dcf7e88d56f79d2e42fecb084bf6923f44e0)
distributes the Live2D and Inochi2D models under [CC0 1.0](LICENSE.md).
The runtime assets are the unmodified Live2D files from that revision.
The small avatar is a rendered pose of the same rig.

The browser uses the independent TypeScript runtime
[@doki-land/live2d 0.1.0](https://www.npmjs.com/package/@doki-land/live2d/v/0.1.0)
and its core, loader and renderer packages. Their published package metadata
and READMEs specify CC0-1.0. No Live2D Cubism SDK binaries are included.
No affiliation with or endorsement by Arch Linux or Live2D is implied.

Runtime provenance was checked against the 0.1.0 npm releases. All four
tarballs are pinned by integrity hash in frontend/package-lock.json. Their
package.json and README.md files identify CC0-1.0. The repository link now
redirects to oovm/live2d, whose projects/live2d/package.json shows 0.0.0 (MIT)
and whose root License.md states AGPL-3.0. This site does not build the runtime
from that checkout. Recheck the specific release before changing the pins.
