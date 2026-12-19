import assert from "node:assert/strict";
import test from "node:test";
import { pageMetadata, readPageSeo } from "../src/lib/seo";

test("directory pages use their own canonical and sharing URL", () => {
  const path = "/categories/tax-and-compliance/services";
  const meta = pageMetadata("Tax and Compliance", "Explore filing services.", path);
  assert.equal(meta.alternates?.canonical, path);
  assert.equal(meta.openGraph?.url, path);
  assert.equal(meta.openGraph?.title, "Tax and Compliance | Zaicom Global");
  assert.equal(meta.twitter?.title, meta.openGraph?.title);
});

test("existing pages with missing or blank overrides keep their defaults", () => {
  for (const document of [null, {}, { root: { props: { title: "  ", noIndex: "false" } } }]) {
    assert.deepEqual(readPageSeo(document), {
      title: "", description: "", ogImage: "", noIndex: false,
    });
  }
});

test("editor visibility and title overrides are read consistently", () => {
  const seo = readPageSeo({ root: { props: { title: " GST Registration ", noIndex: true } } });
  assert.equal(seo.title, "GST Registration");
  assert.equal(seo.noIndex, true);
});
