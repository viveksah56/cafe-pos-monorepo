"""Write reproducible project trees without build outputs or local secrets."""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "docs" / "structure"
EXCLUDED_DIRECTORIES = {
    ".agents", ".codex", ".dart_tool", ".git", ".gradle", ".idea",
    ".symlinks", "__pycache__", "build", "coverage", "dist", "generated",
    "node_modules", "Pods", "ephemeral",
}
EXCLUDED_FILES = {
    ".DS_Store", ".flutter-plugins-dependencies", "Generated.xcconfig",
    "GeneratedPluginRegistrant.h", "GeneratedPluginRegistrant.java",
    "GeneratedPluginRegistrant.m", "flutter_export_environment.sh",
    "local.properties",
}


def include(path):
    if path.is_dir():
        return path.name not in EXCLUDED_DIRECTORIES
    if path.name.startswith(".env"):
        return path.name == ".env.example"
    return path.name not in EXCLUDED_FILES and path.suffix not in {".iml", ".log"}


def tree(path, prefix=""):
    entries = sorted(
        (entry for entry in path.iterdir() if include(entry)),
        key=lambda item: (not item.is_dir(), item.name.casefold()),
    )
    for index, entry in enumerate(entries):
        last = index == len(entries) - 1
        label = entry.name + ("/" if entry.is_dir() else "")
        yield prefix + ("└── " if last else "├── ") + label
        if entry.is_dir() and not entry.is_symlink():
            yield from tree(entry, prefix + ("    " if last else "│   "))


scopes = {
    "project": ("Project", ROOT),
    "backend": ("Backend", ROOT / "backend"),
    "frontend": ("Frontend", ROOT / "frontend"),
    "mobile": ("Flutter app", ROOT / "app"),
    "docs": ("Documentation", ROOT / "docs"),
}
for filename, (title, directory) in scopes.items():
    (OUTPUT / f"{filename}.md").touch(exist_ok=True)
for filename, (title, directory) in scopes.items():
    lines = [f"# {title} file tree", "", "```text", directory.name + "/", *tree(directory), "```", ""]
    (OUTPUT / f"{filename}.md").write_text("\n".join(lines), encoding="utf-8")
