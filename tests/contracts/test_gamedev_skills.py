"""Validate the vendored GameDev collection without running third-party code."""

from pathlib import Path
import re
import unittest

import yaml


ROOT = Path(__file__).resolve().parents[2]
SKILLS = ROOT / ".agents" / "skills"
ROUTER = SKILLS / "router"


class GameDevSkillsTest(unittest.TestCase):
    def test_project_routing(self):
        for doc in ("AGENTS.md", "AGENT_GUIDE.md"):
            self.assertIn(".agents/skills/router/SKILL.md", (ROOT / doc).read_text("utf-8"))
        self.assertIn("AGENT_GUIDE.md", (ROOT / "AGENTS.md").read_text("utf-8"))
        self.assertIn("## Rule Zero", (ROOT / "AGENT_GUIDE.md").read_text("utf-8"))

    def test_router_and_specialists(self):
        router = (ROUTER / "SKILL.md").read_text("utf-8")
        index = router.split("## All skills\n", 1)[1].split("\n## ", 1)[0]
        names = re.findall(r"`([a-z0-9-]+)`", index)
        self.assertEqual(len(set(names)), 82)
        self.assertNotIn("router", names)
        table = (ROUTER / "references/routing-table.md").read_text("utf-8")
        rows = re.findall(r"^\| `([a-z0-9-]+)` \|", table, re.MULTILINE)
        self.assertCountEqual(rows, names)
        for name in ["router", *names]:
            with self.subTest(skill=name):
                directory = SKILLS / name
                text = (directory / "SKILL.md").read_text("utf-8")
                header, body = text.removeprefix("---\n").split("\n---\n", 1)
                self.assertTrue(text.startswith("---\n"))
                metadata = yaml.safe_load(header)
                self.assertEqual(metadata["name"], name)
                self.assertTrue(metadata["description"].strip())
                self.assertTrue(body.strip())
                # Ignore code examples such as MIGRATIONS[v](data).
                prose = re.sub(r"^```.*?^```", "", body, flags=re.MULTILINE | re.DOTALL)
                for link in re.findall(r"\[[^\]\n]+\]\(([^)]+)\)", prose):
                    path = link.split("#", 1)[0]
                    if path and "://" not in path:
                        self.assertTrue((directory / path).exists(), f"{name}: {link}")


if __name__ == "__main__":
    unittest.main()
