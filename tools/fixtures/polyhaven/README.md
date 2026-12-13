# Poly Haven mock fixtures

Used by `tools/polyhaven.mjs` when `POLYHAVEN_MOCK=1` (this folder) or `POLYHAVEN_MOCK=<dir>`. No network.
The JSON files have the shape of the Poly Haven API answers (`/assets?t=hdris`, `/info/<id>`, `/files/<id>`), cut down to
the fields the tool reads.

| File | Stands in for |
|---|---|
| `assets-hdris.json` | `GET api.polyhaven.com/assets?t=hdris` (two entries) |
| `info-fixture_sky.json` | `GET api.polyhaven.com/info/fixture_sky` |
| `files-fixture_sky.json` | `GET api.polyhaven.com/files/fixture_sky` (one 1k `.hdr` with its md5) |
| `fixture_sky_1k.hdr` | the download from `dl.polyhaven.org` |

`fixture_sky_1k.hdr` is a 16x8 Radiance gradient written by `make_fixture_hdr.mjs` in this folder. It is generated
here, it is **not** a Poly Haven asset, and it is covered by the repository's MIT licence. Regenerate it with
`node tools/fixtures/polyhaven/make_fixture_hdr.mjs`; the md5 in `files-fixture_sky.json` must then be updated.
Rows that `polyhaven.mjs` writes from a mock download carry `mock=1` in `assets/library/LICENSES.csv`.
