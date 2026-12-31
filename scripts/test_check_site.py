import tempfile
import unittest
from pathlib import Path

from check_site import check_site


class LinkCheckTest(unittest.TestCase):
    def test_broken_local_links_are_reported(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "sitemap.xml").write_text("<urlset/>", encoding="utf-8")
            (root / "index.html").write_text(
                '<!doctype html><title>Fixture</title>'
                '<a href="missing.html">Missing file</a>'
                '<a href="#missing">Missing anchor</a>'
                '<a href="https://example.com/missing">External</a>',
                encoding="utf-8",
            )
            self.assertEqual(check_site(root), [
                "index.html: missing target missing.html",
                "index.html: missing fragment #missing",
            ])


class CasePagesTest(unittest.TestCase):
    def test_static_metadata_and_language_links(self):
        import xml.etree.ElementTree as ET

        import html5lib

        root = Path(__file__).resolve().parents[1]
        origin = "https://rrpauls.github.io/"
        sitemap = {loc.text for loc in ET.parse(root / "sitemap.xml").findall(".//{*}loc")}
        titles, descriptions = set(), set()
        for stem, project in (("case-study", "Chat CMS"), ("productshot", "ProductShot AI")):
            paths = {lang: f"{stem}{suffix}.html"
                     for lang, suffix in (("en", ""), ("ru", ".ru"), ("lv", ".lv"))}
            for lang, path in paths.items():
                with self.subTest(path=path):
                    page = html5lib.parse((root / path).read_text(encoding="utf-8"),
                                         namespaceHTMLElements=False)
                    title = page.findtext("./head/title")
                    description = page.find('./head/meta[@name="description"]').get("content")
                    self.assertIn(project, title)
                    self.assertIn(project, description)
                    self.assertEqual(page.get("lang"), lang)
                    self.assertEqual(page.find('./head/link[@rel="canonical"]').get("href"), origin + path)
                    for key, value in (("title", title), ("description", description), ("url", origin + path)):
                        self.assertEqual(page.find(f'./head/meta[@property="og:{key}"]').get("content"), value)
                    self.assertIn(origin + path, sitemap)
                    self.assertEqual({link.get("hreflang"): link.get("href")
                                      for link in page.findall('.//nav[@class="language-switcher"]/a')},
                                     paths)
                    titles.add(title)
                    descriptions.add(description)
        self.assertEqual(len(titles), 6)
        self.assertEqual(len(descriptions), 6)
