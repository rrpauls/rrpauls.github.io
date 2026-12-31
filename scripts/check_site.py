"""Validate static HTML, local site references, and sitemap targets."""

import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

import html5lib

SITE = "https://rrpauls.github.io"


def check_site(root):
    errors = []
    pages = {}
    anchors = {}
    for path in sorted(root.glob("*.html")):
        parser = html5lib.HTMLParser(namespaceHTMLElements=False)
        page = parser.parse(path.read_text(encoding="utf-8"))
        pages[path.name] = page
        ids = [node.get("id") for node in page.iter() if "id" in node.attrib]
        anchors[path.name] = set(ids)
        if len(ids) != len(anchors[path.name]):
            errors.append(f"{path.name}: duplicate HTML id")
        for (line, column), code, _ in parser.errors:
            errors.append(f"{path.name}:{line}:{column}: {code}")

    def check_reference(source, reference):
        target = urlsplit(urljoin(f"{SITE}/{source}", reference))
        if (target.scheme, target.netloc) != ("https", "rrpauls.github.io"):
            return
        path = unquote(target.path)
        # This GitHub Pages project is built and deployed by a separate repo.
        if path.startswith("/esra-website/"):
            return
        relative = path.lstrip("/")
        if path.endswith("/"):
            relative += "index.html"
        resolved = (root / relative).resolve()
        fragment = unquote(target.fragment)
        if not resolved.is_relative_to(root.resolve()) or not resolved.is_file():
            errors.append(f"{source}: missing target {reference}")
        elif fragment and relative in anchors and fragment not in anchors[relative]:
            errors.append(f"{source}: missing fragment {reference}")

    for source, page in pages.items():
        for node in page.iter():
            for attr in ("href", "src"):
                if attr in node.attrib:
                    check_reference(source, node.get(attr))
            if node.get("property") == "og:image" or node.get("name") == "twitter:image":
                check_reference(source, node.get("content", ""))

    sitemap = root / "sitemap.xml"
    for loc in ET.parse(sitemap).findall(".//{*}loc"):
        check_reference(sitemap.name, loc.text or "")
    return errors


if __name__ == "__main__":
    errors = check_site(Path(__file__).resolve().parents[1])
    if errors:
        sys.exit("\n".join(errors))
    print("HTML, local links and sitemap targets passed.")
