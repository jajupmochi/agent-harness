# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
"""Aggregate local skill metadata and plugin registrations without running any of them.

Only read SKILL.md frontmatter. For repeated names, compare bounded file digests in
memory. Shared targets count once per device and inode. Never emit paths, names,
config values, parser exceptions, file contents or hashes. No cache is consulted.
"""
from collections import Counter, defaultdict
import errno
from hashlib import sha256
from itertools import islice
import json
import os
from pathlib import Path
import stat
import sys
import tomllib

try:
    import yaml
except ImportError:
    raise SystemExit("Local auditing requires Python 3.11+ with PyYAML.") from None


MAX_DEPTH = 10
MAX_ENTRIES = 4096  # per root, including directories and ignored siblings
HEADER_BYTES = 16 * 1024
FILE_BYTES = 2 * 1024**2
HASH_BYTES = 32 * 1024**2
COUNTS = ("skill_files", "empty_files", "empty_directories", "missing_names",
          "missing_descriptions", "malformed", "broken_links", "cycles",
          "skipped_targets", "system_excluded", "synced_excluded", "limits", "read_errors")
PARSE_ERRORS = (ValueError, OSError, RuntimeError, yaml.YAMLError, OverflowError)


def profile(variable, fallback):
    raw = os.environ.get(variable, str(fallback))
    path = Path(raw)
    if not path.is_absolute() or path == Path(path.anchor) or ".." in path.parts:
        return None
    return path


def identity(info):
    return info.st_dev, info.st_ino, info.st_size, info.st_mtime_ns


def reserved(target):
    """Never descend into private or built-in stores, including through visible aliases."""
    parts = [part.casefold() for part in target.parts]
    return (any(p in {".system", ".trash", ".remember", ".ssh", ".aws", ".git"} for p in parts)
            or ("skills", "synced") in zip(parts, parts[1:]))


def header(stream):
    """Compose YAML nodes without constructing objects or expanding aliases."""
    first = stream.readline(HEADER_BYTES)
    if not first:
        return None
    if first.rstrip(b"\r\n") != b"---":
        raise ValueError
    data = bytearray()
    while len(data) < HEADER_BYTES:
        line = stream.readline(HEADER_BYTES - len(data))
        if not line:
            raise ValueError
        if line.rstrip(b"\r\n") == b"---":
            break
        data.extend(line)
    else:
        raise ValueError
    node = yaml.compose(data.decode("utf-8"), Loader=yaml.SafeLoader)
    if not isinstance(node, yaml.MappingNode):
        raise ValueError
    fields = {}
    for key, value in node.value:
        if not isinstance(key, yaml.ScalarNode) or key.value not in ("name", "description"):
            continue
        if key.value in fields or not isinstance(value, yaml.ScalarNode) or value.tag != "tag:yaml.org,2002:str":
            raise ValueError
        fields[key.value] = value.value.strip()
    return fields


def scan(root, host, names, seen):
    """Follow linked skills, with explicit depth, visit and file type limits."""
    counts = Counter(dict.fromkeys(COUNTS, 0))
    if root is None:
        return {"status": "invalid_root", **counts}
    try:
        root.lstat()
    except FileNotFoundError:
        return {"status": "missing", **counts}
    except OSError:
        counts["read_errors"] += 1
        return {"status": "partial", **counts}
    remaining = MAX_ENTRIES

    def read_skill(path, info):
        target = path.resolve(strict=True)
        if not stat.S_ISREG(info.st_mode) or target.name != "SKILL.md" or reserved(target):
            counts["skipped_targets"] += 1
            return
        counts["skill_files"] += 1
        key = identity(info)
        seen[key] += 1
        try:
            with path.open("rb") as stream:
                meta = header(stream)
        except (ValueError, RuntimeError, yaml.YAMLError, OverflowError):
            counts["malformed"] += 1
            return
        if meta is None:
            counts["empty_files"] += 1
            return
        name = meta.get("name")
        if not name:
            counts["missing_names"] += 1
            if host == "claude":
                name = path.parent.name
        if not meta.get("description"):
            counts["missing_descriptions"] += 1
        if name:
            names[name].append((key, path))

    def visit(folder, ancestry, depth):
        nonlocal remaining
        if depth > MAX_DEPTH or not remaining:
            counts["limits"] += 1
            return
        try:
            info = folder.stat()
            if not stat.S_ISDIR(info.st_mode) or reserved(folder.resolve(strict=True)):
                counts["skipped_targets"] += 1
                return
            key = (info.st_dev, info.st_ino)
            if key in ancestry:
                counts["cycles"] += 1
                return
            with os.scandir(folder) as children:
                entries = list(islice(children, remaining + 1))
            if len(entries) > remaining:
                counts["limits"] += 1
                entries.pop()
            remaining -= len(entries)
            if not entries and depth:
                counts["empty_directories"] += 1
            for item in sorted(entries, key=lambda e: e.name):
                if item.name == ".system" and host == "codex_home":
                    counts["system_excluded"] += 1
                    continue
                if host == "claude" and item.name.casefold() == "synced":
                    counts["synced_excluded"] += 1
                    continue
                if item.name.startswith(".") or item.name in ("node_modules", "__pycache__"):
                    continue
                path = Path(item.path)
                try:
                    if item.name == "SKILL.md":
                        read_skill(path, item.stat())
                    elif item.is_dir(follow_symlinks=True):
                        visit(path, ancestry | {key}, depth + 1)
                    elif item.is_symlink():
                        item.stat()  # distinguish dangling links from ordinary data files
                except FileNotFoundError:
                    counts["broken_links" if item.is_symlink() else "read_errors"] += 1
                except (OSError, RuntimeError) as exc:
                    counts["cycles" if getattr(exc, "errno", None) == errno.ELOOP else "read_errors"] += 1
        except FileNotFoundError:
            counts["broken_links" if folder.is_symlink() else "read_errors"] += 1
        except OSError:
            counts["read_errors"] += 1

    visit(root, set(), 0)
    status = "partial" if counts["limits"] or counts["read_errors"] else "ok"
    return {"status": status, **counts}


def compare(names, seen):
    """Compare only equal declared names. A truncated or changed file is inconclusive."""
    remaining = HASH_BYTES
    summary = dict(skill_files=sum(seen.values()), shared_targets=sum(n > 1 for n in seen.values()),
                   duplicate_names=0, identical_names=0, conflicting_names=0, unresolved_names=0)
    for references in names.values():
        if len(references) == 1:
            continue
        summary["duplicate_names"] += 1
        entries = dict(references)
        if len(entries) == 1:
            summary["identical_names"] += 1
            continue
        fingerprints = set()
        for expected, path in entries.items():
            if expected[2] > min(remaining, FILE_BYTES):
                break
            remaining -= expected[2]
            try:
                with path.open("rb") as stream:
                    if identity(os.fstat(stream.fileno())) != expected:
                        break
                    content = stream.read(expected[2] + 1)
                    if len(content) != expected[2] or identity(os.fstat(stream.fileno())) != expected:
                        break
                    fingerprints.add(sha256(content).digest())
            except OSError:
                break
        else:
            summary["identical_names" if len(fingerprints) == 1 else "conflicting_names"] += 1
            continue
        summary["unresolved_names"] += 1
    return summary


def distinct(pairs):
    """Treat ambiguous JSON object keys as unreadable instead of last-value-wins."""
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError
    return result


def registrations(base, host):
    """Report configuration flags, never a claim about runtime activation."""
    result = dict(enabled=0, disabled=0, unknown=0, duplicate_registrations=0, source_errors=0)
    if base is None:
        result["source_errors"] = 1
        return result

    def load(relative, key):
        file = base / relative
        try:
            info = file.stat()
            if (not stat.S_ISREG(info.st_mode) or info.st_size > FILE_BYTES
                    or file.resolve(strict=True).name != file.name):
                raise ValueError
            with file.open("rb") as stream:
                data = stream.read(FILE_BYTES + 1)
            if len(data) > FILE_BYTES:
                raise ValueError
            obj = tomllib.loads(data.decode()) if file.suffix == ".toml" else json.loads(data, object_pairs_hook=distinct)
            if not isinstance(obj, dict) or not isinstance(obj.get(key, {}), dict):
                raise ValueError
            return obj.get(key, {})
        except FileNotFoundError:
            result["source_errors"] += int(file.is_symlink())
        except PARSE_ERRORS:
            result["source_errors"] += 1
        return {}

    if host == "codex":
        flags = {k: v.get("enabled") if isinstance(v, dict) else None
                 for k, v in load("config.toml", "plugins").items()}
    else:
        flags = load("settings.json", "enabledPlugins")
        for name, records in load("plugins/installed_plugins.json", "plugins").items():
            if not isinstance(records, list) or not records or not all(isinstance(r, dict) for r in records):
                result["source_errors"] += 1
                continue
            result["duplicate_registrations"] += len(records) - 1
            flags.setdefault(name, None)
    for value in flags.values():
        result["enabled" if value is True else "disabled" if value is False else "unknown"] += 1
    return result


def audit():
    home = Path.home()
    codex = profile("CODEX_HOME", home / ".codex")
    claude = profile("CLAUDE_CONFIG_DIR", home / ".claude")
    xdg = profile("XDG_CONFIG_HOME", home / ".config")
    bases = {"codex_agents": home / ".agents", "codex_home": codex, "claude": claude,
             "opencode": xdg / "opencode" if xdg else None}
    names, seen = defaultdict(list), Counter()
    roots = {key: scan(base / "skills" if base else None, key, names, seen) for key, base in bases.items()}
    return {"scope": "personal-files-and-registrations", "roots": roots, "summary": compare(names, seen),
            "plugins": {"codex": registrations(codex, "codex"), "claude": registrations(claude, "claude")}}


if __name__ == "__main__":
    if len(sys.argv) != 1:
        raise SystemExit("Usage: python3 -I -B scripts/audit_local_skills.py")
    print(json.dumps(audit(), sort_keys=True, indent=2))
